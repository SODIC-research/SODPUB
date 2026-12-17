import { createInterface } from 'node:readline';
import { startNativeReplacement, NativeReplacementError } from './nativeReplacement.js';
import { inspectNativeReplacement } from './nativeReplacementInspection.js';

const usage=`Private explicit native candidate replacement. START EXECUTES the new retained API/frontend against an independent restored data copy.
node services/api/dist/manageNativeReplacement.js start --request FILE --request-sha256 SHA --output NEW_DIRECTORY --all-processes-stopped true
node services/api/dist/manageNativeReplacement.js inspect --directory DIRECTORY --report replacement-start.json|replacement-stop.json --report-sha256 SHA
The request must bind a stopped predecessor continuation, new independently prepared restored runtime and all maintenance acknowledgements.
Same declared SODPUB version only. All old file content and directories must survive; exactly one checked new restoration receipt is additive.
Use q + Enter, SIGINT, SIGTERM or SIGHUP to request ordinary owned-child drain. Keep this controller alive until actual exit.
No automatic retry, rollback, data transformation, routing switch, Docker action, external reconciliation, forced kill or ownership recovery.
Retain both original installation and all private output, including partial failures. Inspection reads only local retained proof/history bytes.`;

async function main() {
  const [command,...args]=process.argv.slice(2);
  if (command==='--help'&&!args.length) {process.stdout.write(usage+'\n');return;}
  const flags:Record<string,string[]>={start:['--request','--request-sha256','--output','--all-processes-stopped'],inspect:['--directory','--report','--report-sha256']};
  if (!command||!Object.hasOwn(flags,command)||args.length!==flags[command].length*2) throw new Error(usage);
  const values=new Map<string,string>();
  for (let i=0;i<args.length;i+=2) {
    if (!flags[command].includes(args[i])||values.has(args[i])||!args[i+1]||args[i+1].startsWith('--')) throw new Error(usage);
    values.set(args[i],args[i+1]);
  }
  const get=(key:string)=>values.get(key)!,controller=new AbortController(),stop=()=>{if(!controller.signal.aborted)controller.abort();};
  const write=(v:unknown)=>process.stdout.write(JSON.stringify(v)+'\n');
  const broken=()=>{process.exitCode=1;stop();};process.stdout.on('error',broken);process.stderr.on('error',broken);
  for (const name of ['SIGINT','SIGTERM','SIGHUP'] as const) process.on(name,stop);
  let input:ReturnType<typeof createInterface>|undefined;
  try {
    if (command==='inspect') {
      const report=get('--report');if(report!=='replacement-start.json'&&report!=='replacement-stop.json')throw new Error(usage);
      write(await inspectNativeReplacement({directory:get('--directory'),report,reportSha256:get('--report-sha256'),signal:controller.signal}));return;
    }
    if (get('--all-processes-stopped')!=='true') throw new Error(usage);
    if (process.stdin.isTTY) {input=createInterface({input:process.stdin,terminal:false});input.on('line',line=>{if(line.trim().toLowerCase()==='q')stop();});}
    const running=await startNativeReplacement({requestFile:get('--request'),requestSha256:get('--request-sha256'),output:get('--output'),confirmedStopped:true,
      signal:controller.signal,onProgress:write});
    write({directory:running.directory,file:running.startup.file,manifestSha256:running.startup.manifestSha256,state:running.startup.report.state});
    const stopped=await running.closed;
    write({directory:running.directory,file:stopped.file,manifestSha256:stopped.manifestSha256,state:stopped.report.state,continuation:stopped.report.continuation});
    if (running.startup.report.state!=='listening-observed'||stopped.report.state!=='stopped-confirmed'||!stopped.report.continuation) process.exitCode=1;
  } finally {
    input?.close();for (const name of ['SIGINT','SIGTERM','SIGHUP'] as const) process.off(name,stop);
    // Output error handlers remain installed until exit so a late broken pipe still requests drain.
  }
}
main().catch(error=>{process.stderr.write(error instanceof Error&&error.message===usage?usage+'\n':JSON.stringify({error:error instanceof NativeReplacementError?error.message:'native-replacement-unavailable-keep-partial-output'})+'\n');process.exitCode=1;});
