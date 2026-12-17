import {inspectArchivalCase,prepareArchivalCase,inspectPreparedArchivalCase} from './archivalCaseFiles.js';
async function main(){
  const args=process.argv.slice(2),usage='archivalCaseCli.js inspect|prepare --companion <case.json> --sha256 <external-companion-sha256> --zip <archive.zip> [--output <new-private-directory>]\narchivalCaseCli.js inspect-prepared --directory <prepared-directory> --sha256 <external-completion-sha256>';
  if(args.length===1&&args[0]==='--help'){console.log(usage);return;}
  const [mode,...rest]=args;if(!['inspect','prepare','inspect-prepared'].includes(mode)||rest.length%2)throw new Error(usage);const options=new Map<string,string>();
  for(let i=0;i<rest.length;i+=2){if(options.has(rest[i])||!rest[i+1])throw new Error(usage);options.set(rest[i],rest[i+1]);}
  const expected=mode==='inspect-prepared'?['--directory','--sha256']:['--companion','--sha256','--zip',...(mode==='prepare'?['--output']:[])];if(options.size!==expected.length||expected.some(k=>!options.has(k)))throw new Error(usage);
  const result=mode==='inspect-prepared'?await inspectPreparedArchivalCase(options.get('--directory')!,options.get('--sha256')!):mode==='prepare'
    ?await prepareArchivalCase(options.get('--companion')!,options.get('--sha256')!,options.get('--zip')!,options.get('--output')!)
    :await inspectArchivalCase(options.get('--companion')!,options.get('--sha256')!,options.get('--zip')!);
  console.log(JSON.stringify(result,null,2));
}
void main().catch(error=>{console.error(error instanceof Error?error.message:'Archive case handoff failed');process.exitCode=1;});
