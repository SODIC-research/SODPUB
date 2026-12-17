import { ARCHIVAL_RELEASE_LIMITS, type ArchivalReleaseSummary } from "../../../../packages/core/src/archivalRelease.js";
import {ARCHIVAL_CASE_LIMITS,verifyArchivalCase} from '../../../../packages/core/src/archivalCase.js';
import {readWorkbenchDraftBytes} from './workbenchDraftClient.js';

export const digestArchivalBytes = async (bytes: Uint8Array) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes as Uint8Array<ArrayBuffer>))].map(value => value.toString(16).padStart(2, "0")).join("");
export function saveArchivalBytes(bytes: Uint8Array, filename: string, mime: string) {
  const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: mime }));
  const link = document.createElement("a"); link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
/** Original private companion; the separately downloaded ZIP remains independently pinned. */
export async function downloadArchivalCase(jobBase:string,release:ArchivalReleaseSummary,headers:Record<string,string>,signal:AbortSignal,stillCurrent:()=>boolean){
  if(release.jobId!==jobBase.split('/').at(-1))throw new Error('archive-case-job-mismatch');
  const response=await fetch(`${jobBase}/releases/${release.releaseId}/case`,{headers,signal,cache:'no-store',redirect:'error'}),sha=response.headers.get('X-SODPUB-Case-SHA256'),length=response.headers.get('Content-Length');
  if(!response.ok||!sha||!/^[a-f0-9]{64}$/.test(sha)||!length||!/^[1-9][0-9]*$/.test(length)||Number(length)>ARCHIVAL_CASE_LIMITS.companionBytes
    ||response.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json'||response.headers.get('X-SODPUB-Receipt-SHA256')!==release.receiptSha256||response.headers.get('X-SODPUB-Archive-SHA256')!==release.archive.sha256){await response.body?.cancel().catch(()=>undefined);throw new Error('archive-case-download-invalid');}
  const bytes=await readWorkbenchDraftBytes(response,ARCHIVAL_CASE_LIMITS.companionBytes,signal);
  if(bytes.length!==Number(length)||await digestArchivalBytes(bytes)!==sha)throw new Error('archive-case-download-mismatch');
  const checked=await verifyArchivalCase(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)),digestArchivalBytes,()=>signal.throwIfAborted());
  if(checked.receipt.jobId!==release.jobId||checked.receipt.releaseId!==release.releaseId||checked.companion.receipt.sha256!==release.receiptSha256||checked.receipt.archive.bytes!==release.archive.bytes||checked.receipt.archive.sha256!==release.archive.sha256)throw new Error('archive-case-selection-mismatch');
  signal.throwIfAborted();if(!stillCurrent())return false;saveArchivalBytes(bytes,`sodpub-case-${release.releaseId}-${sha}.json`,'application/json');return true;
}
export async function downloadArchivalVersion(jobBase: string, release: ArchivalReleaseSummary, headers: Record<string, string>) {
  if (release.archive.bytes > ARCHIVAL_RELEASE_LIMITS.browserDownloadBytes) throw new Error("archive-browser-size-limit");
  const response = await fetch(`${jobBase}/releases/${release.releaseId}/download`, { headers, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(300_000) });
  if (!response.ok || response.headers.get("X-SODPUB-Archive-SHA256") !== release.archive.sha256 || response.headers.get("X-SODPUB-Receipt-SHA256") !== release.receiptSha256
    || response.headers.get("Content-Length") !== String(release.archive.bytes) || !response.body) {
    await response.body?.cancel().catch(() => undefined); throw new Error("archive-download-unverified");
  }
  const reader = response.body.getReader(), chunks: Uint8Array[] = []; let length = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read(); if (done) break;
      length += value.length;
      if (length > release.archive.bytes || length > ARCHIVAL_RELEASE_LIMITS.browserDownloadBytes) throw new Error("archive-browser-size-limit");
      chunks.push(value);
    }
  } finally { await reader.cancel().catch(() => undefined); reader.releaseLock(); }
  if (length !== release.archive.bytes) throw new Error("archive-download-incomplete");
  const bytes = new Uint8Array(length); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  if (await digestArchivalBytes(bytes) !== release.archive.sha256) throw new Error("archive-download-hash-mismatch");
  saveArchivalBytes(bytes, `sodpub-${release.jobId}-${release.releaseId}.zip`, "application/zip");
}
