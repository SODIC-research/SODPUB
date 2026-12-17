import {isEvidenceProfile,type EvidenceProfileId} from './evidenceProfile.js';
import path from "node:path";
import { v4 as uuidv4 } from "uuid";
import { copyOriginalCsv, createPipelinePaths, prepareJobDirectories } from "./fs.js";
import { completePipelineAfterReview, runInitialPipeline } from "./pipeline.js";

const argumentsForRun=process.argv.slice(2);
let evidenceProfile:EvidenceProfileId|undefined;
const profileIndex=argumentsForRun.indexOf('--evidence-profile');
if(profileIndex>=0){
  const value=argumentsForRun[profileIndex+1];
  if(!isEvidenceProfile(value)||argumentsForRun.lastIndexOf('--evidence-profile')!==profileIndex)throw new Error('Use --evidence-profile dataset|full');
  evidenceProfile=value;argumentsForRun.splice(profileIndex,2);
}
if(argumentsForRun.length>2)throw new Error('Unexpected CLI arguments');
const input=argumentsForRun[0];
const baseDir=argumentsForRun[1]??'./data';

if (!input) {
  console.error("Usage: node dist/cli.js <dataset.csv> [dataDir] [--evidence-profile dataset|full]");
  process.exit(1);
}

const jobId = uuidv4();
const paths = createPipelinePaths(path.resolve(baseDir), jobId);
await prepareJobDirectories(paths);
await copyOriginalCsv(path.resolve(input), paths);
await runInitialPipeline({
  ...(evidenceProfile===undefined?{}:{evidenceProfile}),
  jobId,
  title: path.basename(input),
  description: "CLI run",
  originalCsvPath: paths.originalCsvPath,
  metadataDir: paths.metadataDir,
  provenanceDir: paths.provenanceDir,
  validationDir: paths.validationDir
});
const result = await completePipelineAfterReview({
  ...(evidenceProfile===undefined?{}:{evidenceProfile}),
  jobId,
  title: path.basename(input),
  description: "CLI run",
  originalCsvPath: paths.originalCsvPath,
  improvedCsvPath: paths.improvedCsvPath,
  metadataDir: paths.metadataDir,
  provenanceDir: paths.provenanceDir,
  validationDir: paths.validationDir,
  reportDir: paths.reportDir,
  jobDir: paths.jobDir,
  packagePath: paths.packagePath,
  decisions: null
});
console.log(JSON.stringify({ jobId, packagePath: result.packagePath }, null, 2));
