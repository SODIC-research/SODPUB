import { createWriteStream } from "node:fs";
import { Readable } from 'node:stream';
import { writeArtifactFile as writeFile, captureArtifactWrite } from './pipeline/artifactWrites.js';
import PDFDocument from "pdfkit";
import { REPORT_RENDER_LIMITS, type HtmlReportInput, type PdfReportInput, type PublicationReportBytes } from "./reportContract.js";
export { REPORT_RENDER_LIMITS } from "./reportContract.js";
export type { HtmlReportInput, PdfReportInput, PublicationReportBytes } from "./reportContract.js";


const htmlEscape = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const renderHtmlReport = (input: HtmlReportInput) => {
  const accepted = input.changes.filter((change) => change.accepted);
  const rejected = input.changes.filter((change) => !change.accepted);
  const rows = accepted.slice(0, 100).map((change) => `<tr><td>${htmlEscape(change.id)}</td><td>${htmlEscape(change.rule)}</td><td>${htmlEscape(change.column)}</td><td>${htmlEscape(change.oldValue)}</td><td>${htmlEscape(change.newValue)}</td><td>${change.confidence}</td></tr>`).join("");
  const semanticRows = input.validation.issues.filter((issue) => issue.source === "shacl").map((issue) => `<tr><td>${htmlEscape(issue.severity)}</td><td>${htmlEscape(issue.artifact ?? "")}</td><td>${htmlEscape(issue.focusNode ?? "")}</td><td>${htmlEscape(issue.path ?? "")}</td><td>${htmlEscape(issue.message)}</td></tr>`).join("");
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>SODPUB Report ${htmlEscape(input.jobId)}</title>
<style>
body{font-family:Arial,sans-serif;margin:40px;line-height:1.5;color:#172033}table{border-collapse:collapse;width:100%;margin-top:20px}td,th{border:1px solid #d9dde7;padding:8px;text-align:left}th{background:#f1f4f9}.score{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.card{border:1px solid #d9dde7;border-radius:12px;padding:16px;background:#fafbfe}.big{font-size:28px;font-weight:700}</style>
</head>
<body>
<h1>SODPUB Quality and Provenance Report</h1>
<p><strong>Job:</strong> ${htmlEscape(input.jobId)}</p>
<p><strong>Dataset:</strong> ${htmlEscape(input.title)}</p>
<h2>Quality Scores</h2>
<p>Method: ${htmlEscape(input.qualityAfter.measurement?.version ?? "legacy-unversioned")}. Descriptive indicators, not evidence of domain correctness or standards conformance. The overall score includes metadata enrichment.</p>
<p>Data indicators excluding metadata: ${input.qualityBefore.metrics.dataQuality ?? "not recorded"} before / ${input.qualityAfter.metrics.dataQuality ?? "not recorded"} after. See <a href="../validation/quality-methodology.json">quality-methodology.json</a> for criteria and limitations.</p>
<div class="score">
<div class="card"><div>Before</div><div class="big">${input.qualityBefore.overall}</div></div>
<div class="card"><div>After</div><div class="big">${input.qualityAfter.overall}</div></div>
<div class="card"><div>Accepted Suggestions</div><div class="big">${accepted.length}</div></div>
<div class="card"><div>Rejected Suggestions</div><div class="big">${rejected.length}</div></div>
</div>
<h2>Validation</h2>
<p>Internal CSVW-related checks passed: ${String(input.validation.csvwConformant)}</p>
<p>SHACL engine validation: ${input.validation.semanticValidation?.status === "completed" ? String(input.validation.shaclConformant) : "not run"}. Profile: ${htmlEscape(input.validation.semanticValidation?.profile ?? "none")}.</p>
<p>This checks the scoped SODPUB DCAT core profile, not full DCAT-AP.de or CSVW conformance. The validator result is a snapshot of the referenced metadata hashes. See <a href="../validation/shacl-validation.json">SHACL results</a> and <a href="../validation/shacl-shapes.ttl">executed shapes</a>.</p>
${semanticRows ? `<table><thead><tr><th>Severity</th><th>Artifact</th><th>Focus node</th><th>Property</th><th>Message</th></tr></thead><tbody>${semanticRows}</tbody></table>` : ""}
<h2>Accepted Suggestions (first 100)</h2>
<p>The complete review ledger is in provenance/review-decision-ledger.json. Actual changes, excluding accepted values equal to the source, are in provenance/changeset.json.</p>
<table><thead><tr><th>ID</th><th>Rule</th><th>Column</th><th>Old value</th><th>New value</th><th>Confidence</th></tr></thead><tbody>${rows}</tbody></table>
</body>
</html>`;
    return html;
};

export const createHtmlReport = async (filePath: string, input: HtmlReportInput) => {
  await writeFile(filePath, renderHtmlReport(input), "utf-8");
};

function drawPdfReport(doc: InstanceType<typeof PDFDocument>, input: PdfReportInput) {
  doc.fontSize(20).text("SODPUB Quality and Provenance Report");
  doc.moveDown();
  doc.fontSize(11).text(`Job: ${input.jobId}`);
  doc.text(`Dataset: ${input.title}`);
  doc.moveDown();
  doc.fontSize(14).text("Quality Scores");
  doc.fontSize(11).text(`Before overall score: ${input.qualityBefore.overall}`);
  doc.text(`After overall score: ${input.qualityAfter.overall}`);
  doc.text(`Method: ${input.qualityAfter.measurement?.version ?? "legacy-unversioned"}. Descriptive indicators; overall includes metadata enrichment. No claim of domain correctness or standards conformance.`);
  doc.text(`Data indicators excluding metadata: ${input.qualityBefore.metrics.dataQuality ?? "not recorded"} before / ${input.qualityAfter.metrics.dataQuality ?? "not recorded"} after.`);
  doc.text("Criteria and limitations: validation/quality-methodology.json in the evidence package.");
  doc.text(`Accepted suggestions: ${input.changes.filter((change) => change.accepted).length}`);
  doc.text(`Rejected suggestions: ${input.changes.filter((change) => !change.accepted).length}`);
  doc.text(`SHACL engine validation: ${input.validation?.semanticValidation?.status === "completed" ? String(input.validation.shaclConformant) : "not run"}. Profile: ${input.validation?.semanticValidation?.profile ?? "none"}.`);
  doc.text("Scope: SODPUB DCAT core shapes, not full DCAT-AP.de or CSVW. Details and input hashes: validation/shacl-validation.json.");
  for (const issue of (input.validation?.issues ?? []).filter((item) => item.source === "shacl")) doc.fontSize(9).text(`${issue.severity} | ${issue.artifact} | ${issue.focusNode} | ${issue.path ?? "node"}: ${issue.message}`);
  doc.moveDown();
  doc.fontSize(14).text("First 25 accepted suggestions");
  doc.fontSize(9).text("Full decisions: provenance/review-decision-ledger.json. Actual changes: provenance/changeset.json.");
  for (const change of input.changes.filter((item) => item.accepted).slice(0, 25)) {
    doc.fontSize(9).text(`${change.id} | ${change.rule} | ${change.column}: ${change.oldValue} -> ${change.newValue}`);
  }
  doc.end();
}

export const createPdfReport = async (filePath: string, input: PdfReportInput) => {
  await captureArtifactWrite(filePath, () => new Promise<void>((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48 });
    const stream = createWriteStream(filePath);
    stream.on("finish", () => resolve());
    stream.on("error", reject);
    doc.pipe(stream);
    drawPdfReport(doc, input);
  }));
};

/** Buffer calculation only; the caller retains all artifact paths and writes. */
export const renderPdfReport = (input: PdfReportInput): Promise<Buffer> => new Promise((resolve, reject) => {
  const doc = new PDFDocument({ margin: 48 });
  if (!(doc instanceof Readable)) { reject(new Error('PDF rendering requires its readable document stream.')); return; }
  let chunks: Buffer[] = [], bytes = 0, settled = false;
  const fail = (error: unknown) => {
    if (settled) return;
    settled = true; chunks = []; doc.destroy(); reject(error);
  };
  doc.on('error', fail);
  doc.on('data', (part: Buffer | Uint8Array) => {
    if (settled) return;
    const chunk = Buffer.isBuffer(part) ? part : Buffer.from(part);
    bytes += chunk.length;
    if (bytes > REPORT_RENDER_LIMITS.pdfBytes) { fail(new Error('PDF report exceeds the complete output byte budget.')); return; }
    chunks.push(chunk);
  });
  doc.once('end', () => {
    if (settled) return;
    settled = true;
    resolve(Buffer.concat(chunks, bytes)); chunks = [];
  });
  try { drawPdfReport(doc, input); } catch (error) { fail(error); }
});

/** Preserve successful-write capture and original HTML-then-PDF order in the owning process. */
export const writePublicationReportArtifacts = async (files: { html: string; pdf: string }, reports: PublicationReportBytes) => {
  await writeFile(files.html, reports.html, 'utf-8');
  await writeFile(files.pdf, reports.pdf);
};
