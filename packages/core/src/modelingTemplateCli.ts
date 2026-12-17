import {inspectModelingAdoption} from './modelingTemplateInspection.js';
async function main(){
  const args=process.argv.slice(2),usage='node packages/core/dist/modelingTemplateCli.js inspect --note <private-note.json> --sha256 <external-file-sha256>';
  if(args.length===1&&args[0]==='--help'){console.log(usage);return;}
  if(args.length!==5||args[0]!=='inspect')throw new Error(usage);
  const options=new Map<string,string>();for(let i=1;i<args.length;i+=2){if(!['--note','--sha256'].includes(args[i])||options.has(args[i])||!args[i+1])throw new Error(usage);options.set(args[i],args[i+1]);}
  if(options.size!==2)throw new Error(usage);const result=await inspectModelingAdoption(options.get('--note')!,options.get('--sha256')!);
  console.log(JSON.stringify(result,null,2));if(result.status!=='matched')process.exitCode=2;
}
void main().catch(error=>{console.error(error instanceof Error?error.message:'Modeling template inspection failed');process.exitCode=1;});
