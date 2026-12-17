import {renderNativeService,inspectNativeService} from './nativeService.js';
import {NativeServiceError} from './nativeServiceModel.js';
const usage=`Private Linux systemd 250+ native unit rendering. No install, enable, service start, systemd invocation or retained-code execution.
node services/api/dist/manageNativeService.js render --request FILE --request-sha256 SHA --output NEW_DIRECTORY
node services/api/dist/manageNativeService.js inspect --directory DIRECTORY --manifest-sha256 SHA
The selected candidate must contain the declared compiled native controller. The generated unit executes it only when an operator starts the unit later.
The request authorizes one explicit future start/resume after stopping all consumers; it is no current stopped/readiness observation.
No Install section, automatic restart/latest-run selection, forced kill or ownership recovery. Keep partial outputs and inputs private.`;
async function main(){
  const[command,...args]=process.argv.slice(2);if(command==='--help'&&!args.length){process.stdout.write(usage+'\n');return;}
  const allowed:Record<string,string[]>={render:['--request','--request-sha256','--output'],inspect:['--directory','--manifest-sha256']};
  if(!command||!Object.hasOwn(allowed,command)||args.length!==allowed[command].length*2)throw new Error(usage);
  const values=new Map<string,string>();for(let i=0;i<args.length;i+=2){if(!allowed[command].includes(args[i])||values.has(args[i])||!args[i+1]||args[i+1].startsWith('--'))throw new Error(usage);values.set(args[i],args[i+1]);}
  const get=(key:string)=>values.get(key)!,controller=new AbortController(),stop=()=>controller.abort();
  for(const name of ['SIGINT','SIGTERM','SIGHUP']as const)process.on(name,stop);
  try{const result=command==='render'?await renderNativeService({requestFile:get('--request'),requestSha256:get('--request-sha256'),output:get('--output'),signal:controller.signal})
    :await inspectNativeService({directory:get('--directory'),manifestSha256:get('--manifest-sha256'),signal:controller.signal});process.stdout.write(JSON.stringify(result,null,2)+'\n');
  }finally{for(const name of ['SIGINT','SIGTERM','SIGHUP']as const)process.off(name,stop);}
}
main().catch(error=>{process.stderr.write(error instanceof Error&&error.message===usage?usage+'\n':JSON.stringify({error:error instanceof NativeServiceError?error.message:'native-service-unavailable-keep-partial-output'})+'\n');process.exitCode=1;});
