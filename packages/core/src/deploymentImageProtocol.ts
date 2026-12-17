import { deploymentHash, deploymentText } from './deploymentObservationProtocol.js';

/** Byte preservation and content binding, without a claim that an image has been restored or run. */
export const DEPLOYMENT_IMAGE_ARCHIVE_SCHEMA = 'sodpub-image-archive-1' as const;
export const DEPLOYMENT_IMAGE_LIMITS = {
  archiveBytes: 8 * 1024 * 1024 * 1024,
  entries: 8192,
  metadataBytes: 4 * 1024 * 1024,
  metadataTotal: 16 * 1024 * 1024,
  paxBytes: 64 * 1024,
  pathBytes: 1024,
  pathDepth: 16,
  jsonDepth: 64,
  jsonValues: 262144,
  indexDepth: 8,
  layers: 512,
  expandedBytes: 8 * 1024 * 1024 * 1024,
  stderrBytes: 65536,
  commandMs: 300000,
  inspectionMs: 300000,
  killGraceMs: 1000,
  chunkBytes: 64 * 1024,
} as const;

export type DeploymentImageArchive = {
  schemaVersion: typeof DEPLOYMENT_IMAGE_ARCHIVE_SCHEMA;
  imageId: string;
  bytes: number;
  sha256: string;
  format: 'docker-archive' | 'oci-archive';
  configSha256: string;
  os: string;
  architecture: string;
  variant: string | null;
  diffIds: string[];
  entries: number;
};

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const integer = (value: unknown, maximum: number) => Number.isSafeInteger(value) && Number(value) >= 0 && Number(value) <= maximum;
export const deploymentImageId = (value: unknown): value is string => typeof value === 'string' && /^sha256:[a-f0-9]{64}$/.test(value);
export const deploymentImageContext = (value: unknown): value is string => typeof value === 'string' && value.length <= 128 && /^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(value);

export function isDeploymentImageArchive(value: unknown): value is DeploymentImageArchive {
  const keys = ['schemaVersion', 'imageId', 'bytes', 'sha256', 'format', 'configSha256', 'os', 'architecture', 'variant', 'diffIds', 'entries'];
  return object(value) && Object.keys(value).length === keys.length && Object.keys(value).every(key => keys.includes(key))
    && value.schemaVersion === DEPLOYMENT_IMAGE_ARCHIVE_SCHEMA && deploymentImageId(value.imageId)
    && integer(value.bytes, DEPLOYMENT_IMAGE_LIMITS.archiveBytes) && Number(value.bytes) >= 1024 && Number(value.bytes) % 512 === 0
    && deploymentHash(value.sha256) && (value.format === 'docker-archive' || value.format === 'oci-archive')
    && deploymentHash(value.configSha256) && value.imageId === 'sha256:' + value.configSha256
    && deploymentText(value.os, 40) && deploymentText(value.architecture, 40)
    && (value.variant === null || deploymentText(value.variant, 80))
    && Array.isArray(value.diffIds) && value.diffIds.length <= DEPLOYMENT_IMAGE_LIMITS.layers && value.diffIds.every(deploymentImageId)
    && integer(value.entries, DEPLOYMENT_IMAGE_LIMITS.entries) && Number(value.entries) > 0;
}
