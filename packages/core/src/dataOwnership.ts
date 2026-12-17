/** Cooperative single-API ownership, not a distributed lease or fencing token. */
export const API_DATA_OWNERSHIP_LIMITS = { fileBytes: 8192, recoveryBytes: 65536, recoveries: 200, checkIntervalMs: 2000 } as const;
export type ApiDataOwnerRecord = {
  schemaVersion: 'sodpub-api-data-owner-1'; id: string; startedAt: string; pid: number; hostname: string; version: string;
};
export type ApiDataOwnershipObservation = {
  schemaVersion: 'sodpub-api-data-ownership-observation-1'; state: 'held' | 'closing' | 'lost' | 'released';
  owner: ApiDataOwnerRecord; checkedAt: string; error: string | null;
  semantics: { coordination: 'cooperating-single-api'; automaticTakeover: false; distributedFencing: false };
};
