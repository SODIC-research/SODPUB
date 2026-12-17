import {isEvidenceProfile} from './evidenceProfile.js';
import type { SodpubJobManifest } from './types.js';

export const JOB_MANIFEST_BYTE_LIMIT = 4 * 1024 * 1024;
export const JOB_MANIFEST_STATUSES = ['created', 'preparing', 'awaiting_review', 'running', 'completed', 'failed', 'paused', 'cancelled'] as const;
/** Structural file-view guard, not source integrity, pipeline completion or publication approval. */
export function isJobManifest(value: unknown): value is SodpubJobManifest {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const item = value as SodpubJobManifest;
  return typeof item.jobId === 'string' && item.jobId.length > 0 && (JOB_MANIFEST_STATUSES as readonly string[]).includes(item.status)
    && ['title', 'description', 'originalFileName', 'outputDir'].every(key => typeof (item as unknown as Record<string, unknown>)[key] === 'string')
    && typeof item.createdAt === 'string' && Number.isFinite(Date.parse(item.createdAt))
    && typeof item.updatedAt === 'string' && Number.isFinite(Date.parse(item.updatedAt))
    && (item.evidenceProfile===undefined||isEvidenceProfile(item.evidenceProfile))
    && (item.csvDelimiter === undefined || [';', ',', '\t', '|'].includes(item.csvDelimiter))
    && (item.packagePath === undefined || typeof item.packagePath === 'string') && (item.error === undefined || typeof item.error === 'string');
}
