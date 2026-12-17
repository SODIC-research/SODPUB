import path from 'node:path';
import { createCkanMetadataArtifacts, safeJsonWrite, type PublicationMetadataDraft } from '@sodpub/core';

// Called inside the metadata mutation lock, after the package has been marked stale.
export const refreshCkanMetadataArtifacts = async (jobDir: string, draft: PublicationMetadataDraft) => {
  for (const [file, artifact] of Object.entries(createCkanMetadataArtifacts(draft))) {
    await safeJsonWrite(path.join(jobDir, 'connectors', file), artifact);
  }
};
