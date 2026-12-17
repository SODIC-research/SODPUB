import {NATIVE_SERVICE_LIMITS as limits,type NativeServiceRequest,type NativeServiceSelection} from '@sodpub/core';
export class NativeServiceError extends Error{constructor(code='native-service-unavailable'){super(code);}}
/** systemd argument quoting, not shell quoting. The first command token disables environment substitution. */
function argument(value:string){
  if(!value||value===';'||/[\u0000-\u001f\u007f]/.test(value))throw new NativeServiceError('native-service-argument-unsupported');
  return '"'+value.replaceAll('\\','\\\\').replaceAll('"','\\"').replaceAll('%','%%')+'"';
}
export function nativeServiceArguments(request:NativeServiceRequest,selected:NativeServiceSelection){
  return [selected.entry,selected.previous?'resume':'start','--runtime',selected.source.runtimeDirectory,'--runtime-sha256',selected.source.runtimeSha256,
    '--assembly',selected.source.assemblyDirectory,'--output',selected.runOutput,'--actor',request.actor,'--rationale',request.rationale,'--all-processes-stopped','true',
    ...(selected.previous?['--previous',selected.previous.directory,'--previous-sha256',selected.previous.manifestSha256]:[])];
}
export function nativeServiceUnit(request:NativeServiceRequest,selected:NativeServiceSelection){
  const command=[argument(':'+selected.executable),...nativeServiceArguments(request,selected).map(argument)].join(' ');
  const text=['# SODPUB: one explicit native start/resume request; rendered, not installed.','[Unit]',
    'Description='+request.unit.description.replaceAll('%','%%'),'After=network.target','','[Service]','Type=exec','ExitType=cgroup',
    'User='+request.unit.user,'Group='+request.unit.group,'WorkingDirectory=/','UMask=0077','Environment=NODE_ENV=production',
    'UnsetEnvironment=NODE_OPTIONS NODE_PATH NODE_CHANNEL_FD NODE_CHANNEL_SERIALIZATION_MODE NODE_UNIQUE_ID SODPUB_DEVELOPMENT_SESSION DOTENV_KEY LD_PRELOAD LD_LIBRARY_PATH DYLD_INSERT_LIBRARIES DYLD_LIBRARY_PATH',
    'ExecStart='+command,'Restart=no','KillMode=mixed','KillSignal=SIGTERM','SendSIGHUP=no','SendSIGKILL=no','TimeoutStopSec=infinity',
    'StandardInput=null','StandardOutput=journal','StandardError=journal','SyslogIdentifier='+request.unit.id,
    '# No Install section: do not enable/reuse this fixed output request on boot.',''].join('\n');
  const bytes=Buffer.from(text);if(bytes.length>limits.unitBytes)throw new NativeServiceError('native-service-unit-limit');return bytes;
}
