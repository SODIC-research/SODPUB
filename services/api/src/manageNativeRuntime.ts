import {renderNativeRuntime,verifyNativeRuntime,NativeRuntimeError} from './nativeRuntime.js';
import {NativeRuntimeEnvironmentError} from './nativeRuntimeEnvironment.js';
import {NodeRuntimeError} from './nodeRuntimeFiles.js';
const usage=`Private native API/frontend start configuration. No execution, install, service start or ownership recovery.
node services/api/dist/manageNativeRuntime.js render --request FILE --request-sha256 SHA --output NEW_DIRECTORY --all-processes-stopped true
node services/api/dist/manageNativeRuntime.js verify --directory DIRECTORY --manifest-sha256 SHA --assembly NATIVE_CANDIDATE --all-processes-stopped true
Keep all consumers of the selected candidate/state stopped. Existing data verification temporarily uses ownership metadata.
Requests, resolved launch environments and source files remain private/unredacted. Partial output is retained.`;
async function main(){
  const[command,...args]=process.argv.slice(2);if(command==='--help'&&!args.length){process.stdout.write(usage+'\n');return;}
  const allowed:Record<string,string[]>={render:['--request','--request-sha256','--output','--all-processes-stopped'],verify:['--directory','--manifest-sha256','--assembly','--all-processes-stopped']};
  if(!command||!Object.hasOwn(allowed,command)||args.length!==allowed[command].length*2)throw new Error(usage);
  const values=new Map<string,string>();for(let i=0;i<args.length;i+=2){if(!allowed[command].includes(args[i])||values.has(args[i])||!args[i+1]||args[i+1].startsWith('--'))throw new Error(usage);values.set(args[i],args[i+1]);}
  const get=(key:string)=>values.get(key)!,controller=new AbortController(),stop=()=>controller.abort();process.once('SIGINT',stop);process.once('SIGTERM',stop);
  try{const confirmedStopped=get('--all-processes-stopped')==='true',result=command==='render'?await renderNativeRuntime({requestFile:get('--request'),requestSha256:get('--request-sha256'),output:get('--output'),confirmedStopped,signal:controller.signal})
    :await verifyNativeRuntime({directory:get('--directory'),manifestSha256:get('--manifest-sha256'),assemblyDirectory:get('--assembly'),confirmedStopped,signal:controller.signal});process.stdout.write(JSON.stringify(result,null,2)+'\n');
  }finally{process.removeListener('SIGINT',stop);process.removeListener('SIGTERM',stop);}
}
main().catch(error=>{process.stderr.write(error instanceof Error&&error.message===usage?usage+'\n':JSON.stringify({error:error instanceof NativeRuntimeError||error instanceof NativeRuntimeEnvironmentError||error instanceof NodeRuntimeError?error.message:'native-runtime-unavailable-keep-partial-output-offline'})+'\n');process.exitCode=1;});
