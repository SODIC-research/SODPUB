import path from 'node:path';
import { NATIVE_INSTALLATION_LIMITS, INSTALLATION_MATERIALIZATION_CAPACITIES,
  installationMaterializationCapacity, installationMaterializationLimits,
  isNativeInstallation, isInstallationMaterialization, preservationHash } from '@sodpub/core';
import { runtimeJson } from './nodeRuntimeFiles.js';

/** Read pinned parent/child headers only; callers retain their complete child/source verification. */
export async function readNativeInstallationInputs(directory: string, manifestSha256: string, signal: AbortSignal) {
  if (!preservationHash(manifestSha256)) throw new Error('native-installation-input-pin-invalid');
  const assemblyRaw = await runtimeJson(path.join(directory, 'native-installation.json'), signal, NATIVE_INSTALLATION_LIMITS.metadataBytes);
  const assembly = assemblyRaw.value;
  if (assemblyRaw.sha256 !== manifestSha256 || !isNativeInstallation(assembly)) throw new Error('native-installation-input-parent-invalid');
  const materializationRaw = await runtimeJson(path.join(directory, 'installation/installation.json'), signal,
    INSTALLATION_MATERIALIZATION_CAPACITIES.research.metadataBytes);
  const materialization = materializationRaw.value;
  if (materializationRaw.sha256 !== assembly.installation.manifestSha256 || !isInstallationMaterialization(materialization)
    || materialization.materializationId !== assembly.installation.materializationId) throw new Error('native-installation-input-child-invalid');
  const capacity = installationMaterializationCapacity(materialization);
  if (materializationRaw.bytes > installationMaterializationLimits(capacity).metadataBytes) throw new Error('native-installation-input-capacity-invalid');
  return { assemblyRaw, assembly, materializationRaw, materialization, capacity };
}
