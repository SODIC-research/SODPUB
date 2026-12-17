import { captureContainerDataSnapshot, ContainerDataSnapshotError } from './containerDataSnapshot.js';
import { inspectContainerDataSnapshot } from './containerDataSnapshotInspection.js';
const usage=`Private stopped-container API-data capture. Capture performs fixed Docker observations and two read-only archive requests; it does not start/stop/exec a container.
node services/api/dist/manageContainerDataSnapshot.js capture --request FILE --request-sha256 SHA --output NEW_DIRECTORY
node services/api/dist/manageContainerDataSnapshot.js inspect --directory DIRECTORY --attempt-sha256 SHA [--result-sha256 SHA]
Use a pinned complete stop lifecycle and exact full API ID. Explicit exclusive maintenance/external-writer acknowledgements are required in the request.
Payload/root/entry/PAX bounds and two full content passes apply. Keep private staging, snapshots and partial output. No retry, cleanup, claim recovery or cross-version migration.
Inspection reads only local retained evidence; optional result pins bind the chosen final outcome. No daemon request is made by inspection.`;
async function main(){
  const [command,...args]=process.argv.slice(2);if(command==='--help'&&!args.length){process.stdout.write(usage+'\n');return;}
  const flags:Record<string,string[]>={capture:['--request','--request-sha256','--output'],inspect:['--directory','--attempt-sha256','--result-sha256']};
  if(!command||!Object.hasOwn(flags,command)||args.length%2)throw new Error(usage);
  const values=new Map<string,string>();for(let i=0;i<args.length;i+=2){if(!flags[command].includes(args[i])||values.has(args[i])||!args[i+1]||args[i+1].startsWith('--'))throw new Error(usage);values.set(args[i],args[i+1]);}
  if((command==='capture'?flags.capture:flags.inspect.slice(0,2)).some(k=>!values.has(k)))throw new Error(usage);
  const get=(k:string)=>values.get(k)!,controller=new AbortController(),stop=()=>{if(!controller.signal.aborted)controller.abort();};
  const broken=()=>{process.exitCode=1;stop();};process.stdout.on('error',broken);process.stderr.on('error',broken);for(const name of ['SIGINT','SIGTERM','SIGHUP']as const)process.on(name,stop);
  try{
    if(command==='inspect'){process.stdout.write(JSON.stringify(await inspectContainerDataSnapshot({directory:get('--directory'),attemptSha256:get('--attempt-sha256'),resultSha256:values.get('--result-sha256'),signal:controller.signal}))+'\n');return;}
    const saved=await captureContainerDataSnapshot({requestFile:get('--request'),requestSha256:get('--request-sha256'),output:get('--output'),signal:controller.signal});
    process.stdout.write(JSON.stringify({...(containerDataCapacity(saved.result)==='research'?{capacity:'research'}:{}),directory:saved.directory,resultSha256:saved.resultSha256,state:saved.result.state,attemptSha256:saved.result.attempt.sha256,snapshot:saved.result.snapshot})+'\n');
    if(saved.result.state!=='captured')process.exitCode=1;
  }finally{for(const name of ['SIGINT','SIGTERM','SIGHUP']as const)process.off(name,stop);}
}
main().catch(error=>{process.stderr.write(error instanceof Error&&error.message===usage?usage+'\n':JSON.stringify({error:error instanceof ContainerDataSnapshotError?error.message:'container-data-snapshot-unconfirmed-keep-partial-output'})+'\n');process.exitCode=1;});
import { containerDataCapacity } from '@sodpub/core';
