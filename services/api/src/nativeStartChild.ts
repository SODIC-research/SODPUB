import path from 'node:path';
import {mkdir} from 'node:fs/promises';
import {spawn,type ChildProcess} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {NATIVE_START_LIMITS as limits,NATIVE_START_PROTOCOL as protocol,isNativeStartReady,type NativeStartRole,type NativeStartCode,type NativeStartService,type NativeProcessDefinition,type NativeStartReady} from '@sodpub/core';
import {runtimeFile,runtimeWrite,runtimeEncode as encode} from './nodeRuntimeFiles.js';
import {nativeLogSink,NativeStartError,type nativeStartJournal} from './nativeStartStorage.js';
type Journal=ReturnType<typeof nativeStartJournal>;
const stamp=()=>new Date().toISOString();
const host=(value:string)=>new URL('http://'+(value.includes(':')?'['+value+']':value)+':1').hostname;
export function nativeChild(options:{directory:string;role:NativeStartRole;definition:NativeProcessDefinition;journal:Journal;onFailure:(code:NativeStartCode)=>void;shouldStop:()=>boolean;signal:AbortSignal}) {
  const {role,definition,journal}=options,session=randomUUID();
  const state:NativeStartService={role,session,environment:null,spawnAttempted:false,spawnObserved:false,pid:null,ready:null,stopRequestId:null,stopAcknowledged:false,exit:null,closed:false,logs:null};
  let child:ChildProcess|undefined,stopping=false,resent=false,closing:Promise<void>|undefined;
  let resolveReady:(value:NativeStartReady)=>void=()=>{};const ready=new Promise<NativeStartReady>(resolve=>{resolveReady=resolve;});
  let resolveClosed:()=>void=()=>{};const closed=new Promise<void>(resolve=>{resolveClosed=resolve;});
  const record=(type:Parameters<Journal['append']>[0]['type'],code:NativeStartCode|null=null)=>journal.append({type,role,pid:state.pid,session,requestId:state.stopRequestId,code});
  const note=(type:Parameters<Journal['append']>[0]['type'],code:NativeStartCode|null=null)=>{void record(type,code).catch(()=>options.onFailure('journal-unavailable'));};
  const notifyFailure=(code:NativeStartCode)=>{note(code==='log-limit'?'log-limit':'observation-failed',code);options.onFailure(code);};
  const sendStop=async()=>{
    if(!child||state.closed||!state.spawnObserved)return;
    if(!child.connected){note('channel-disconnected','channel-lost');return;}
    // A failed journal cannot suppress the stop of a child already owned by this controller.
    await record('stop-sent').catch(()=>options.onFailure('journal-unavailable'));
    // This callback proves transmission only; acknowledgement and actual close remain separate.
    await new Promise<void>(resolve=>{
      const timer=setTimeout(()=>{note('observation-failed','channel-lost');resolve();},limits.sendMs);
      try{child!.send({protocol,session,type:'stop',requestId:state.stopRequestId},error=>{clearTimeout(timer);if(error)note('observation-failed','channel-lost');resolve();});}
      catch{clearTimeout(timer);note('observation-failed','channel-lost');resolve();}
    });
  };
  const start=async()=>{
    if(options.shouldStop())throw new NativeStartError('cancelled');
    const directory=path.join(options.directory,'roles',role);await mkdir(directory,{mode:0o700});
    const values={...definition.environment,SODPUB_DEVELOPMENT_SESSION:session};
    state.environment=await runtimeWrite(path.join(directory,'environment.json'),encode({schemaVersion:'sodpub-native-child-environment-1',role,session,values}),limits.metadataBytes);
    for(const selected of definition.files){const actual=await runtimeFile(selected.path,options.signal);if(actual.bytes!==selected.proof.bytes||actual.sha256!==selected.proof.sha256)throw new NativeStartError('spawn-unavailable');}
    if(options.shouldStop())throw new NativeStartError('cancelled');
    const output=await nativeLogSink(options.directory,role,'stdout',notifyFailure);
    let error:Awaited<ReturnType<typeof nativeLogSink>>|undefined;
    try {
      error=await nativeLogSink(options.directory,role,'stderr',notifyFailure);
      await record('spawn-admitted');if(options.shouldStop())throw new NativeStartError('cancelled');state.spawnAttempted=true;
      child=spawn(definition.executable,definition.args,{cwd:definition.cwd,env:values,shell:false,windowsHide:true,detached:process.platform==='win32',stdio:['ignore','pipe','pipe','ipc']});
    }catch(cause){
      const stdout=await output(null),stderr=error?await error(null):null;if(stderr)state.logs={stdout,stderr};state.closed=true;resolveClosed();throw cause instanceof NativeStartError?cause:new NativeStartError('spawn-unavailable');
    }
    const errorSink=error;if(!errorSink)throw new NativeStartError('log-unavailable');
    const logs=Promise.all([output(child.stdout),errorSink(child.stderr)]).then(([stdout,stderr])=>{state.logs={stdout,stderr};});
    void logs.catch(()=>notifyFailure('log-unavailable'));
    child.once('spawn',()=>{state.spawnObserved=true;state.pid=child!.pid??null;note('spawned');if(stopping)void sendStop().catch(()=>notifyFailure('journal-unavailable'));});
    child.once('error',()=>notifyFailure('spawn-unavailable'));
    child.on('message',message=>{
      if(!message||typeof message!=='object')return;const m=message as Record<string,unknown>;
      if(m.protocol!==protocol||m.session!==session||m.pid!==child!.pid)return;
      if(m.type==='ready'&&!state.ready){
        const candidate:unknown={port:m.port,bindAddress:m.bindAddress,nativeRuntimeContract:m.nativeRuntimeContract,supervisionContract:m.supervisionContract,apiOrigin:role==='api'?null:m.apiOrigin};
        const expectedPort=role==='api'?Number(definition.environment.PORT):Number(definition.args[definition.args.indexOf('--port')+1]);
        const expectedHost=role==='api'?definition.environment.SODPUB_BIND_HOST:definition.args[definition.args.indexOf('--host')+1];
        const expectedOrigin=role==='frontend'?definition.args[definition.args.indexOf('--api-origin')+1]:null;
        if(!isNativeStartReady(candidate,role)||candidate.port!==expectedPort||host(candidate.bindAddress)!==host(expectedHost)||candidate.apiOrigin!==expectedOrigin
          ||role==='api'&&m.shutdownTimeoutMs!==Number(definition.environment.SODPUB_SHUTDOWN_TIMEOUT_MS)){notifyFailure('ready-unavailable');return;}
        state.ready=candidate;note('ready');resolveReady(candidate);
        // A same-ID stop is sent again once handlers are demonstrably ready if cancellation came during module loading.
        if(stopping&&!resent){resent=true;void sendStop().catch(()=>notifyFailure('journal-unavailable'));}
      }
      if(m.type==='stopped'&&m.requestId===state.stopRequestId&&state.stopRequestId!==null&&m.clean===true&&!state.stopAcknowledged){state.stopAcknowledged=true;note('stop-acknowledged');}
    });
    child.once('exit',(code,signal)=>{state.exit={code,signal,at:stamp()};note('exited',!stopping?'child-exit':null);if(!stopping)options.onFailure('child-exit');});
    child.once('disconnect',()=>{note('channel-disconnected',!stopping?'channel-lost':null);if(!stopping)options.onFailure('channel-lost');});
    child.once('close',()=>{void logs.catch(()=>undefined).then(()=>{state.closed=true;resolveClosed();});});
  };
  return {start,snapshot:():NativeStartService=>structuredClone(state),
    async waitReady(interrupted:Promise<void>){
      let timer:ReturnType<typeof setTimeout>|undefined;
      try{const value=await Promise.race([ready,closed.then(()=>{throw new NativeStartError('ready-unavailable');}),interrupted.then(()=>{throw new NativeStartError('cancelled');}),
        new Promise<never>((_resolve,reject)=>{timer=setTimeout(()=>reject(new NativeStartError('ready-timeout')),limits.readyMs);})]);
        if(state.closed||state.exit)throw new NativeStartError('ready-unavailable');return value;
      }finally{if(timer)clearTimeout(timer);}
    },
    stop(){
      if(closing)return closing;stopping=true;
      closing=(async()=>{
        if(!state.spawnAttempted)return;
        state.stopRequestId??=randomUUID();await record('stop-requested').catch(()=>options.onFailure('journal-unavailable'));
        const notice=setTimeout(()=>note('stop-wait-unconfirmed','stop-unconfirmed'),role==='api'?Number(definition.environment.SODPUB_SHUTDOWN_TIMEOUT_MS)+5000:limits.frontendStopNoticeMs);
        try{await sendStop().catch(()=>options.onFailure('journal-unavailable'));await closed;}finally{clearTimeout(notice);}
      })();return closing;
    },closed};
}
