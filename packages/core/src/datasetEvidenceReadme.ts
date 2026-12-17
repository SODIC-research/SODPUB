import {EVIDENCE_REFERENCE_DIRECTORIES} from './evidenceProfile.js';
export function createDatasetEvidenceReadme(input:{jobId:string;title:string;description:string}){
  return `# SODPUB dataset evidence package

This is the explicitly selected dataset profile (sodpub-evidence-profile-1). It retains dataset processing, review, metadata, provenance, validation, reporting, integration and reproduction artifacts. It omits registered application/development reference roles in these root directories: ${EVIDENCE_REFERENCE_DIRECTORIES.join(', ')}.

The original request and reproduction binding retain this choice. Existing packages without a choice use the full legacy profile. No previous files are removed or converted by selecting a profile for a new job.

## Dataset

\`\`\`json
${JSON.stringify({jobId:input.jobId,title:input.title,description:input.description},null,2)}
\`\`\`

Use manifest.json for the complete declared artifact-role mapping and evidenceProfile scope. The checksum inventory covers actual retained files. An artifact-role declaration or completeness matrix does not by itself prove successful execution, semantic correctness, publication approval or a live portal outcome.

## Main artifacts

- original/dataset.csv and improved/dataset_improved.csv preserve source/result bytes.
- metadata/ contains the reviewed metadata and data dictionary; provenance/ retains actual decisions and execution bindings.
- validation/ and report/ retain the available computed findings and human-readable reports.
- reproducibility/ retains current source/decision/software bindings and explicit replay instructions.
- connectors/ retains configured publication previews and any later actual attempt evidence.

Follow the actual paths in manifest.json where a role has a more specific name. Optional later workflow artifacts exist only when their operation was performed. Generated plans are declarations, not observed empirical results or completed integrations.

Reproduction, package integrity, normative assessment, approval and external publication are separate steps. Preserve original software/dependencies/configuration and referenced dataset jobs separately for the scope of a claimed replay. This private evidence can include original values, actor assertions and sensitive metadata; no redaction is implied.
`;
}
