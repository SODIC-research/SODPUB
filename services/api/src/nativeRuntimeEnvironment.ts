import path from 'node:path';
import { createRequire } from 'node:module';
import { parse as parseDotenv } from 'dotenv';
import { NATIVE_RUNTIME_LIMITS as limits, NATIVE_HOST_ENVIRONMENT, nativeEnvironmentMap, isNativeHostEnvironment, nativeHttpOrigin,
  type NativeRuntimeRequest, type NativeHostEnvironment, type NativeRuntimeDefinition, type NativeEnvironmentChange, type InstallationMaterialization } from '@sodpub/core';
import { runtimeDirectory, runtimeFile, runtimeJson, runtimeDigest as hash } from './nodeRuntimeFiles.js';
export class NativeRuntimeEnvironmentError extends Error { constructor(code = 'native-runtime-environment-unavailable') { super(code); } }
const fail = (code: string): never => { throw new NativeRuntimeEnvironmentError(code); };
const proof = (v: {bytes:number;sha256:string}) => ({bytes:v.bytes,sha256:v.sha256});
export function captureNativeHostEnvironment(request: NativeRuntimeRequest): NativeHostEnvironment {
  const values: Record<string,string> = Object.create(null);
  for (const key of [...request.hostEnvironment].sort()) { const value = process.env[key]; if (value === undefined) return fail('native-runtime-selected-host-variable-missing'); values[key] = value; }
  const result: NativeHostEnvironment = {schemaVersion:'sodpub-native-host-environment-1',values};
  if (!isNativeHostEnvironment(result)) return fail('native-runtime-selected-host-values-invalid'); return result;
}
export function checkedNativeHostEnvironment(request: NativeRuntimeRequest, value: unknown): NativeHostEnvironment {
  if (!isNativeHostEnvironment(value) || JSON.stringify(Object.keys(value.values).sort()) !== JSON.stringify([...request.hostEnvironment].sort())
    || Object.keys(value.values).some(k=>!(NATIVE_HOST_ENVIRONMENT as readonly string[]).includes(k.toUpperCase()))) return fail('native-runtime-host-snapshot-mismatch'); return value;
}
async function parserEvidence(signal: AbortSignal): Promise<NativeRuntimeDefinition['parser']> {
  const require = createRequire(import.meta.url), main = await runtimeFile(require.resolve('dotenv'),signal,{maximum:limits.metadataBytes});
  const pkg = await runtimeJson(require.resolve('dotenv/package.json'),signal,limits.metadataBytes), value = pkg.value;
  if (!value || typeof value !== 'object' || !('version' in value) || typeof value.version !== 'string' || value.version.length > 80) return fail('native-runtime-parser-evidence-unavailable');
  return {version:value.version,node:process.version,main:proof(main),package:proof(pkg)};
}
export type NativeEnvironmentInput = {request:NativeRuntimeRequest; installationDirectory:string; materialization:InstallationMaterialization;
  dataDirectory:string; profile:{id:string;directory:string}|null; emptyEnvironmentFile:string; host:NativeHostEnvironment};
export async function resolveNativeEnvironment(input: NativeEnvironmentInput, signal: AbortSignal) {
  const {request,materialization} = input, environment: Record<string,string> = Object.create(null), names = new Map<string,string>();
  const sources: NativeRuntimeDefinition['sources'] = [], changes: NativeEnvironmentChange[] = [];
  const set = (name:string,value:string,kind:NativeEnvironmentChange['kind'],sourceId:string|null,replace=false) => {
    const previousName = names.get(name.toUpperCase()); if (previousName !== undefined && !replace) fail('native-runtime-colliding-environment-inputs');
    const beforeSha256 = previousName === undefined ? null : hash(environment[previousName]);
    if (previousName !== undefined && previousName !== name) delete environment[previousName];
    environment[name]=value;names.set(name.toUpperCase(),name);changes.push({name,kind,sourceId,beforeSha256,afterSha256:hash(value)});
  };
  for (const [name,value] of Object.entries(checkedNativeHostEnvironment(request,input.host).values).sort(([a],[b])=>a<b?-1:a>b?1:0)) set(name,value,'host',null);
  for (const source of request.environmentFiles) {
    signal.throwIfAborted(); const selected = materialization.configuration.find(c=>c.id===source.id); if (!selected) return fail('native-runtime-environment-configuration-missing');
    const file = path.join(input.installationDirectory,...selected.path.split('/')), raw = await runtimeFile(file,signal,{maximum:limits.configurationBytes,retain:true});
    if (raw.bytes !== selected.proof.bytes || raw.sha256 !== selected.proof.sha256) fail('native-runtime-environment-source-pin-mismatch');
    let values: unknown;
    try {const text=new TextDecoder('utf-8',{fatal:true}).decode(raw.data);values=source.format==='json'?JSON.parse(text):parseDotenv(text);}
    catch {return fail('native-runtime-environment-source-invalid');}
    if (!nativeEnvironmentMap(values)) return fail('native-runtime-environment-source-values-invalid');
    sources.push({id:source.id,format:source.format,file,proof:proof(raw)});
    for (const [name,value] of Object.entries(values).sort(([a],[b])=>a<b?-1:a>b?1:0)) set(name,value,'configuration',source.id);
  }
  for (const name of Object.keys(request.environmentOverrides).sort()) {
    signal.throwIfAborted(); const value=request.environmentOverrides[name]; let resolved:string,sourceId:string|null=null;
    if (value.kind==='literal') resolved=value.value;
    else if (value.kind==='profile') {
      const profile=materialization.profiles.find(p=>p.id===value.id);if(!profile)return fail('native-runtime-bound-profile-missing');sourceId=value.id;
      resolved=await runtimeDirectory(path.join(input.installationDirectory,...profile.directory.split('/')));
    } else {
      let file:string,expected:{bytes:number;sha256:string};
      if(value.kind==='configuration') {
        const selected=materialization.configuration.find(c=>c.id===value.id);if(!selected)return fail('native-runtime-bound-configuration-missing');
        file=path.join(input.installationDirectory,...selected.path.split('/'));expected=selected.proof;sourceId=value.id;
      } else {
        if(request.data!=='restored'||!materialization.apiData)return fail('native-runtime-bound-data-file-needs-restoration');
        const selected=materialization.inventory.files.find(f=>f.path==='api-data/'+value.path);if(!selected)return fail('native-runtime-bound-data-file-missing');
        file=path.join(input.dataDirectory,...value.path.split('/'));expected=selected;sourceId=value.path;
      }
      const actual=await runtimeFile(file,signal);if(actual.bytes!==expected.bytes||actual.sha256!==expected.sha256)fail('native-runtime-bound-file-changed');resolved=file;
    }
    set(name,resolved,'override',sourceId,true);
  }
  const managed: Record<string,string> = {NODE_ENV:'production',PORT:String(request.api.port),SODPUB_BIND_HOST:request.api.host,SODPUB_NATIVE_RUNTIME_CONTRACT:'sodpub-api-native-1',
    SODPUB_DATA_DIR:input.dataDirectory,SODPUB_AUTO_APPROVE:'false',SODPUB_SHUTDOWN_TIMEOUT_MS:String(request.api.shutdownTimeoutMs),
    SODPUB_FRONTEND_HEALTH_URL:nativeHttpOrigin(request.frontend.host,request.frontend.port)+'/healthz',DOTENV_CONFIG_PATH:input.emptyEnvironmentFile};
  if(input.profile)managed.SODPUB_DCAT_PROFILE_CACHE=input.profile.directory;
  else {
    const old=names.get('SODPUB_DCAT_PROFILE_CACHE');
    if(old!==undefined){changes.push({name:old,kind:'removed',sourceId:null,beforeSha256:hash(environment[old]),afterSha256:null});delete environment[old];names.delete('SODPUB_DCAT_PROFILE_CACHE');}
  }
  for(const [name,value] of Object.entries(managed))set(name,value,'managed',null,true);
  if(!nativeEnvironmentMap(environment)||changes.length>limits.changes)return fail('native-runtime-resolved-environment-limit');
  const frontendEnvironment=Object.fromEntries([...Object.entries(input.host.values).sort(([a],[b])=>a<b?-1:a>b?1:0),['NODE_ENV','production']]);
  return {apiEnvironment:Object.fromEntries(Object.entries(environment).sort(([a],[b])=>a<b?-1:a>b?1:0)),frontendEnvironment,sources,changes,parser:await parserEvidence(signal)};
}
