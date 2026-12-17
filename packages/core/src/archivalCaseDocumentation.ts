import {ARCHIVAL_CASE_LIMITS as limits} from './archivalCase.js';
const sha={type:'string',pattern:'^[a-f0-9]{64}$'},uuid={type:'string',format:'uuid'};
const object=(properties:Record<string,unknown>)=>({type:'object',additionalProperties:false,properties,required:Object.keys(properties)});
export const archivalCaseSchemas={
  ArchivalCaseOriginal:object({bytes:{type:'integer',minimum:1,maximum:8*1024*1024},sha256:sha,base64:{type:'string',contentEncoding:'base64',maxLength:4*Math.ceil(8*1024*1024/3)}}),
  ArchivalCase:{...object({schemaVersion:{const:'sodpub-archival-case-1'},observedAt:{type:'string',format:'date-time'},jobId:uuid,releaseId:uuid,receipt:{$ref:'#/components/schemas/ArchivalCaseOriginal'},validation:{$ref:'#/components/schemas/ArchivalCaseOriginal'},
    archive:object({path:{const:'sodpub-output.zip'},bytes:{type:'integer',minimum:22,maximum:512*1024*1024},sha256:sha}),scope:{const:'retained-output-files-only-not-installation-restore-or-workflow-replay'}}),
    description:'Private companion <=24 MiB with exact original receipt and historical validation-report bytes. Preserve the separately pinned ZIP. No current validation, ZIP entry decoding, remote publication, signature or installation restore is asserted by this read.'}
};
export function archivalCaseOperation(method:string,path:string){
  if(method!=='GET'||path!=='/api/jobs/:jobId/releases/:releaseId/case')return null;
  return {parameters:['jobId','releaseId'].map(name=>({name,in:'path',required:true,schema:uuid})),responses:{
    '200':{description:'Original receipt/report companion after retained-file and ZIP-byte checks, without repeating ZIP decoding or validation. No query parameters. Two admitted computations/responses; cooperative '+limits.deadlineMs+' ms deadline.',
      headers:Object.fromEntries(['Content-Length','X-SODPUB-Case-SHA256','X-SODPUB-Receipt-SHA256','X-SODPUB-Archive-SHA256'].map(name=>[name,{schema:{type:'string'}}])),content:{'application/json':{schema:{$ref:'#/components/schemas/ArchivalCase'}}}},
    '400':{description:'Invalid UUID/query.'},'401':{description:'Configured access required.'},'403':{description:'Auditor-or-higher role required.'},'404':{description:'Selected original archive unavailable.'},'409':{description:'Damaged/changed/ambiguous retained archive.'},'413':{description:'Original/companion size limit.'},'429':{description:'Two admitted feature computations/responses already held.'},'503':{description:'Unavailable or unconfirmed bounded read.'}}};
}
