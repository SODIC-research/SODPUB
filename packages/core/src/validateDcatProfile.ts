import { assessDcatPackage, replayDcatAssessment } from "./dcatProfile.js";

try {
  const args = process.argv.slice(2);
  if (!((args[0] === "--replay" && args.length === 2) || (args[0] !== "--replay" && args.length === 3))) throw new Error("Usage: validateDcatProfile <package-directory> <profile-cache> <new-assessment-directory> | --replay <assessment-directory>");
  const result = args[0] === "--replay" ? await replayDcatAssessment(args[1]) : await assessDcatPackage(args[0], args[1], args[2]);
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.conforms ? 0 : 1;
} catch (error) {
  console.error(JSON.stringify({ status: "error", error: error instanceof Error ? error.message : String(error) }));
  process.exitCode = 2;
}
