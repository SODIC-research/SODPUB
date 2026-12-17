import {createInterface} from 'node:readline';
import {startNativeInstallation} from './nativeStart.js';
import {inspectNativeStart} from './nativeStartInspection.js';
import {NativeStartError} from './nativeStartStorage.js';
import {inspectNativeContinuation} from './nativeContinuation.js';
const usage=`Private foreground native API/frontend supervision. START EXECUTES the retained selected applications and persistent data.
node services/api/dist/manageNativeStart.js start --runtime DIRECTORY --runtime-sha256 SHA --assembly DIRECTORY --output NEW_DIRECTORY --actor NAME --rationale TEXT --all-processes-stopped true
node services/api/dist/manageNativeStart.js resume --runtime DIRECTORY --runtime-sha256 SHA --assembly DIRECTORY --previous PREVIOUS_RUN --previous-sha256 CONTINUATION_SHA --output NEW_DIRECTORY --actor NAME --rationale TEXT --all-processes-stopped true
node services/api/dist/manageNativeStart.js inspect --directory DIRECTORY --report native-start.json|native-stop.json --report-sha256 SHA
node services/api/dist/manageNativeStart.js inspect-continuation --directory DIRECTORY --manifest-sha256 SHA
Start requires a fully verified before-first-start candidate and explicit stopped-process declaration. Existing retained work may resume.
Use q + Enter in this foreground terminal, SIGINT, SIGTERM or SIGHUP to request cooperative stop. Keep the controller alive until actual exit.
No automatic restart, forced kill, ownership recovery, output overwrite or external-effects reconciliation.
Inspection checks one pinned history prefix. It does not observe current service availability or reopen original data/software paths.
Private unredacted environments and bounded logs stay in the output. Preserve partial output on any failure.`;
async function main(){
  const[command,...args]=process.argv.slice(2);if(command==='--help'&&!args.length){process.stdout.write(usage+'\n');return;}
  const startFlags=['--runtime','--runtime-sha256','--assembly','--output','--actor','--rationale','--all-processes-stopped'];
  const allowed:Record<string,string[]>={start:startFlags,resume:[...startFlags,'--previous','--previous-sha256'],inspect:['--directory','--report','--report-sha256'],'inspect-continuation':['--directory','--manifest-sha256']};
  if(!command||!Object.hasOwn(allowed,command)||args.length!==allowed[command].length*2)throw new Error(usage);
  const values=new Map<string,string>();for(let i=0;i<args.length;i+=2){if(!allowed[command].includes(args[i])||values.has(args[i])||!args[i+1]||args[i+1].startsWith('--'))throw new Error(usage);values.set(args[i],args[i+1]);}
  const get=(key:string)=>values.get(key)!,controller=new AbortController(),stop=()=>{if(!controller.signal.aborted)controller.abort();};
  for(const name of ['SIGINT','SIGTERM','SIGHUP']as const)process.on(name,stop);
  let input:ReturnType<typeof createInterface>|undefined;
  const write=(value:unknown)=>process.stdout.write(JSON.stringify(value)+'\n');
  // A broken output pipe requests drain; it is not a reason to abandon child handles or force exit.
  const broken=()=>{process.exitCode=1;stop();};process.stdout.on('error',broken);process.stderr.on('error',broken);
  try{
    if(command==='inspect-continuation'){
      const result=await inspectNativeContinuation(get('--directory'),get('--manifest-sha256'),controller.signal);
      write({state:'pinned-continuation-history-verified',directory:result.directory,manifestSha256:get('--manifest-sha256'),startupId:result.manifest.startupId,
        stationarySha256:result.stationary.tree.sha256,dataRevision:result.manifest.data.revision,dataFiles:result.manifest.data.inventory.files.length,
        dataBytes:result.manifest.data.inventory.bytes,currentAvailability:'not-observed',currentData:'not-opened',externalEffects:'not-reconciled'});return;
    }
    if(command==='inspect'){
      const report=get('--report');if(report!=='native-start.json'&&report!=='native-stop.json')throw new Error(usage);
      write(await inspectNativeStart({directory:get('--directory'),report,reportSha256:get('--report-sha256'),signal:controller.signal}));return;
    }
    if(get('--all-processes-stopped')!=='true')throw new Error(usage);
    if(process.stdin.isTTY){input=createInterface({input:process.stdin,terminal:false});input.on('line',line=>{if(line.trim().toLowerCase()==='q')stop();});}
    const running=await startNativeInstallation({runtimeDirectory:get('--runtime'),runtimeSha256:get('--runtime-sha256'),assemblyDirectory:get('--assembly'),output:get('--output'),actor:get('--actor'),rationale:get('--rationale'),confirmedStopped:true,
      previous:command==='resume'?{directory:get('--previous'),manifestSha256:get('--previous-sha256')}:undefined,
      signal:controller.signal,onProgress:event=>{write(event);}});
    write({directory:running.directory,...running.startup});
    const stopped=await running.closed;write({directory:running.directory,...stopped});
    if(running.startup.report.state!=='listening-observed'||stopped.report.state!=='stopped-confirmed'||stopped.report.reason!=='requested'||stopped.continuation.state!=='recorded-for-explicit-resume')process.exitCode=1;
  }finally{
    input?.close();for(const name of ['SIGINT','SIGTERM','SIGHUP']as const)process.off(name,stop);
    // Retain output error handlers until process exit; a pending pipe error must not become an uncaught exception.
  }
}
main().catch(error=>{process.stderr.write(error instanceof Error&&error.message===usage?usage+'\n':JSON.stringify({error:error instanceof NativeStartError?error.code:'native-start-unavailable-keep-partial-output'})+'\n');process.exitCode=1;});
