import { mkdir, readFile, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { createExternalValidatorCommandAvailability, createExternalValidatorExecutionSummary, createExternalValidatorNormalizedIssues } from "@sodpub/core";

const execFileAsync = promisify(execFile);

export type ValidatorRunResult = {
  dryRun: boolean;
  enabled: boolean;
  executionState: string;
  results: Array<{
    id: string;
    label: string;
    command: string;
    executed: boolean;
    exitCode: number | null;
    rawOutputPath: string;
    stdoutBytes?: number;
    stderrBytes?: number;
    error?: string;
  }>;
};

const splitCommand = (command: string) => command.match(/(?:[^\s"]+|"[^"]*")+/g)?.map((part) => part.replace(/^"|"$/g, "")) ?? [];

const commandLookupTool = () => process.platform === "win32" ? "where" : "which";

const checkCommandAvailability = async (validators: Array<{ id: string; commandTemplate: string }>) => {
  const availability: Record<string, { available: boolean; resolvedCommand?: string | null; error?: string | null }> = {};
  for (const validator of validators) {
    const command = splitCommand(validator.commandTemplate)[0];
    if (!command) {
      availability[validator.id] = { available: false, resolvedCommand: null, error: "No command in template." };
      continue;
    }
    try {
      const result = await execFileAsync(commandLookupTool(), [command], { timeout: 5000, maxBuffer: 1024 * 1024 });
      availability[validator.id] = { available: true, resolvedCommand: String(result.stdout ?? "").split(/\r?\n/).find(Boolean) ?? command, error: null };
    } catch (error) {
      availability[validator.id] = { available: false, resolvedCommand: null, error: error instanceof Error ? error.message : "Command not available." };
    }
  }
  return availability;
};

export const runExternalValidators = async (jobDir: string, options?: { dryRun?: boolean }): Promise<ValidatorRunResult> => {
  const dryRun = options?.dryRun ?? true;
  const enabled = process.env.SODPUB_ENABLE_EXTERNAL_VALIDATORS === "true";
  const runPlanPath = path.join(jobDir, "validation", "external-validator-run-plan.json");
  const runPlan = JSON.parse(await readFile(runPlanPath, "utf-8")) as {
    validators?: Array<{ id: string; label: string; commandTemplate: string; rawOutputPath: string }>
  };
  const validators = runPlan.validators ?? [];
  const results: ValidatorRunResult["results"] = [];
  const commandAvailability = await checkCommandAvailability(validators);

  await writeFile(
    path.join(jobDir, "validation", "external-validator-command-availability.json"),
    JSON.stringify(createExternalValidatorCommandAvailability(validators, commandAvailability), null, 2),
    "utf-8"
  );

  for (const validator of validators) {
    const commandParts = splitCommand(validator.commandTemplate);
    const command = commandParts[0];
    const args = commandParts.slice(1);
    const rawOutputPath = path.join(jobDir, validator.rawOutputPath);
    await mkdir(path.dirname(rawOutputPath), { recursive: true });

    if (dryRun || !enabled || !command || commandAvailability[validator.id]?.available !== true) {
      results.push({
        id: validator.id,
        label: validator.label,
        command: validator.commandTemplate,
        executed: false,
        exitCode: null,
        rawOutputPath: validator.rawOutputPath,
        error: !enabled && !dryRun
          ? "External validators disabled. Set SODPUB_ENABLE_EXTERNAL_VALIDATORS=true."
          : commandAvailability[validator.id]?.available === false && !dryRun
            ? `Validator command unavailable: ${command}`
            : undefined
      });
      continue;
    }

    try {
      const output = await execFileAsync(command, args, { cwd: jobDir, timeout: 120000, maxBuffer: 10 * 1024 * 1024 });
      const raw = `${output.stdout ?? ""}${output.stderr ? `\n--- STDERR ---\n${output.stderr}` : ""}`;
      await writeFile(rawOutputPath, raw, "utf-8");
      results.push({
        id: validator.id,
        label: validator.label,
        command: validator.commandTemplate,
        executed: true,
        exitCode: 0,
        rawOutputPath: validator.rawOutputPath,
        stdoutBytes: Buffer.byteLength(output.stdout ?? "", "utf-8"),
        stderrBytes: Buffer.byteLength(output.stderr ?? "", "utf-8")
      });
    } catch (error) {
      const err = error as { stdout?: string; stderr?: string; code?: number; message?: string };
      const raw = `${err.stdout ?? ""}${err.stderr ? `\n--- STDERR ---\n${err.stderr}` : ""}${err.message ? `\n--- ERROR ---\n${err.message}` : ""}`;
      await writeFile(rawOutputPath, raw, "utf-8");
      results.push({
        id: validator.id,
        label: validator.label,
        command: validator.commandTemplate,
        executed: true,
        exitCode: typeof err.code === "number" ? err.code : 1,
        rawOutputPath: validator.rawOutputPath,
        stdoutBytes: Buffer.byteLength(err.stdout ?? "", "utf-8"),
        stderrBytes: Buffer.byteLength(err.stderr ?? "", "utf-8"),
        error: err.message
      });
    }
  }

  const normalized = {
    schemaVersion: "sodpub-external-validator-results-1.37.0",
    generatedAt: new Date().toISOString(),
    executionState: dryRun ? "dry-run" : enabled ? "executed" : "disabled",
    conforms: results.every((result) => result.exitCode === 0 || result.executed === false),
    results
  };

  const rawOutputs: Record<string, string> = {};
  for (const result of results) {
    const rawPath = path.join(jobDir, result.rawOutputPath);
    try {
      rawOutputs[result.id] = await readFile(rawPath, "utf-8");
    } catch {}
  }

  const resultPayload = { dryRun, enabled, executionState: normalized.executionState, results };
  await writeFile(path.join(jobDir, "validation", "external-validator-results.json"), JSON.stringify(normalized, null, 2), "utf-8");
  await writeFile(path.join(jobDir, "validation", "external-validator-normalized-issues.json"), JSON.stringify(createExternalValidatorNormalizedIssues(resultPayload, rawOutputs), null, 2), "utf-8");
  await writeFile(path.join(jobDir, "validation", "external-validator-execution-summary.json"), JSON.stringify(createExternalValidatorExecutionSummary(resultPayload), null, 2), "utf-8");
  return resultPayload;
};
