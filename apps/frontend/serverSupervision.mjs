const protocol = 'sodpub-development-1';
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
/** Private parent control; the HTTP server exposes no shutdown route.
 * @param {{host:string,port:number,apiOrigin:URL}} options
 * @param {()=>Promise<{server:import('node:http').Server,stop:()=>Promise<void>}>} start */
export async function runFrontend(options,start) {
  const session=process.env.SODPUB_DEVELOPMENT_SESSION,supervised=session!==undefined;
  if(supervised&&(!uuid.test(session)||!process.send||!process.connected))throw new Error('frontend-private-control-required');
  /** @type {Awaited<ReturnType<typeof start>>|undefined} */ let running;
  /** @type {Promise<void>|undefined} */ let stopping;
  let requested=false;
  /** @type {Set<string>} */ const requests=new Set();
  /** @param {Record<string,unknown>} message */
  const notify=async message=>{
    const send=process.send;if(!supervised||!send||!process.connected)return false;
    return new Promise(resolve=>{try{send.call(process,{protocol,session,pid:process.pid,...message},error=>resolve(!error));}catch{resolve(false);}});
  };
  const unhook=()=>{process.off('message',message);process.off('disconnect',disconnected);if(!supervised){process.off('SIGINT',signal);process.off('SIGTERM',signal);process.off('SIGHUP',signal);}};
  const finish=()=>{
    requested=true;const current=running;if(!current)return Promise.resolve();
    if(!stopping)stopping=(async()=>{
      let clean=true;try{await current.stop();}catch{clean=false;process.exitCode=1;process.stderr.write('Frontend stop unconfirmed\n');}
      for(const requestId of requests)await notify({type:'stopped',requestId,clean});
      unhook();if(supervised&&process.connected)process.disconnect();
    })();return stopping;
  };
  const signal=()=>{if(!supervised)void finish();};
  const disconnected=()=>{void finish();};
  /** @param {unknown} input */
  const message=input=>{
    if(!input||typeof input!=='object')return;
    const value=/** @type {Record<string,unknown>} */(input);
    if(value.protocol!==protocol||value.session!==session||value.type!=='stop'||typeof value.requestId!=='string'||!uuid.test(value.requestId))return;
    if(requests.size<8)requests.add(value.requestId);void finish();
  };
  process.on('SIGINT',signal);process.on('SIGTERM',signal);process.on('SIGHUP',signal);
  if(supervised){
    const broken=()=>{process.exitCode=1;void finish();};process.stdout.on('error',broken);process.stderr.on('error',broken);
    process.on('message',message);process.once('disconnect',disconnected);
  }
  try {
    running=await start();
    running.server.on('error',()=>{process.stderr.write('Frontend listener unavailable\n');process.exitCode=1;void finish();});
    if(requested)await finish();
    else {
      const address=running.server.address();
      if(supervised&&!await notify({type:'ready',port:address&&typeof address==='object'?address.port:null,shutdownTimeoutMs:300000,bindAddress:address&&typeof address==='object'?address.address:null,
        nativeRuntimeContract:'sodpub-frontend-node-1',supervisionContract:protocol,apiOrigin:options.apiOrigin.origin}))await finish();
      else process.stdout.write('SODPUB native frontend ready on port '+options.port+'; API availability is checked separately.\n');
    }
  } catch(error){process.exitCode=1;if(running)await finish();else unhook();throw error;}
}
