import {inspectPortalRecordHistory} from './portalRecordInspection.js';
async function main(){const [command,...args]=process.argv.slice(2);
  if(command==='help'||command==='--help'){console.log('node packages/core/dist/portalRecordCli.js inspect --history <private-record-history.json> --sha256 <external-file-sha256>\nRead-only complete selection-prefix inspection. No portal/API request, original-receipt revalidation, RDF comparison, approval, publication or preserved-code execution.');return;}
  if(command!=='inspect'||args.length!==4)throw new Error('Use inspect with --history and --sha256; see --help');const options=new Map<string,string>();
  for(let i=0;i<args.length;i+=2){if(!['--history','--sha256'].includes(args[i])||options.has(args[i])||!args[i+1]||args[i+1].startsWith('--'))throw new Error('Unknown, duplicate or incomplete portal-record option');options.set(args[i],args[i+1]);}
  if(!options.has('--history')||!options.has('--sha256'))throw new Error('Both portal-record options required');console.log(JSON.stringify(await inspectPortalRecordHistory(options.get('--history')!,options.get('--sha256')!),null,2));
}
void main().catch(error=>{console.error(error instanceof Error?error.message:'Portal record history inspection failed');process.exitCode=1;});
