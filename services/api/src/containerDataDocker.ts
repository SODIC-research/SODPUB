import { spawn } from 'node:child_process';
import { CONTAINER_DATA_LIMITS as limits, isInstallationCapacity,
  type InstallationCapacity, type ContainerDataPassLegacy, type ContainerDataPass } from '@sodpub/core';
import { readContainerDataTar, type ContainerDataSink } from './containerDataTar.js';

/** One fixed read-only archive request. Cancellation stops only the owned CLI client, then waits for its actual close. */
export async function streamContainerApiData(context:string,containerId:string,signal:AbortSignal,sink?:ContainerDataSink,capacity:InstallationCapacity='standard'):Promise<ContainerDataPass>{
  if(!isInstallationCapacity(capacity)||!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(context)||!/^[a-f0-9]{64}$/.test(containerId))throw new Error('container-data-source-invalid');
  const deadline=AbortSignal.any([signal,AbortSignal.timeout(limits.operationMs)]);deadline.throwIfAborted();
  const child=spawn('docker',['--context',context,'container','cp',containerId+':/app/data','-'],{shell:false,windowsHide:true,stdio:['ignore','pipe','pipe']});
  let failed=false,closed=false,stderr=0,timer:ReturnType<typeof setTimeout>|undefined;
  const complete=new Promise<number|null>(resolve=>child.once('close',code=>{closed=true;resolve(code);}));
  const stop=()=>{failed=true;if(!closed)child.kill('SIGTERM');child.stdout.destroy();child.stderr.destroy();
    if(!closed&&!timer){timer=setTimeout(()=>{if(!closed)child.kill('SIGKILL');},1000);timer.unref();}};
  child.once('error',stop);child.stderr.on('error',stop);child.stdout.on('error',stop);
  child.stderr.on('data',(part:Buffer)=>{stderr+=part.length;if(stderr>65536)stop();});
  deadline.addEventListener('abort',stop,{once:true});if(deadline.aborted)stop();
  try{
    const observed=await readContainerDataTar(child.stdout,deadline,sink,capacity),exitCode=await complete;
    if(failed||deadline.aborted||exitCode!==0)throw new Error('container-data-stream-unconfirmed');
    const initial:ContainerDataPassLegacy={schemaVersion:'sodpub-container-data-pass-1',at:new Date().toISOString(),...observed,cli:{completed:true,exitCode:0}};
    return capacity==='research'?{...initial,schemaVersion:'sodpub-container-data-pass-2',capacity:'research'}:initial;
  }catch(error){stop();await complete;throw error;}
  finally{deadline.removeEventListener('abort',stop);if(timer)clearTimeout(timer);}
}
