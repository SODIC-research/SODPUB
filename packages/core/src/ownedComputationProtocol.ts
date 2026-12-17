/** Browser-safe process metadata; no Node entry, fork or algorithm executes on import. */
export const OWNED_COMPUTATION_LIMITS = {
  heapMb: 1024, startupMs: 60000, callbacks: 8, progressBytes: 1024 * 1024,
  resultBytes: 129 * 1024 * 1024, stderrTailBytes: 16384
} as const;
export type OwnedComputationRuntime = {
  protocol: string; requestId: string; controllerId: string; coreSha256: string;
  pid: number; parentPid: number; heapMb: number;
};
export type OwnedComputationObservation = OwnedComputationRuntime & {
  phase: 'spawned' | 'running' | 'exited'; startedAt: string; readyAt?: string;
  exitedAt?: string; exitCode?: number | null; signal?: string | null;
  stderr?: { bytes: number; sha256: string; tailBase64: string; truncated: boolean };
};
export type OwnedComputationFailure = { kind: 'csv' | 'review' | 'other'; message: string };
export type OwnedComputationFrame = { protocol: string; requestId: string; type: string; [key: string]: unknown };
export function ownedComputationFrame(value: unknown, protocol: string, requestId: string): value is OwnedComputationFrame {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && (value as OwnedComputationFrame).protocol === protocol && (value as OwnedComputationFrame).requestId === requestId
    && typeof (value as OwnedComputationFrame).type === 'string';
}
