import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { TFunction } from '../i18n.js';

const maximumBytes = 64 * 1024 * 1024;

/** Native navigation cannot attach a Bearer header. Keep protected resources out of URLs/storage. */
export default function AuthenticatedResourceLink({ href, headers, children, className, disabled = false, t }: {
  href: string; headers: Record<string, string>; children: ReactNode; className?: string; disabled?: boolean; t: TFunction;
}) {
  const [busy, setBusy] = useState(false), [error, setError] = useState<'resource.failed' | 'resource.tooLarge' | null>(null);
  const request = useRef<AbortController | null>(null), headersKey = JSON.stringify(headers);
  const protectedAccess = Object.keys(headers).some(key => key.toLowerCase() === 'authorization');
  const swagger = href.endsWith('/api/docs/swagger');
  useEffect(() => {
    setBusy(false); setError(null);
    return () => { request.current?.abort(); request.current = null; };
  }, [href, headersKey]);
  const download = async () => {
    if (busy || disabled || href === '#' || request.current) return;
    const controller = new AbortController(); request.current = controller; setBusy(true); setError(null);
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    try {
      // Swagger's own spec fetch would have no personal header. Download its contract for explicit import instead.
      const url = new URL(swagger ? href.replace(/swagger$/, 'openapi.json') : href, window.location.href);
      const response = await fetch(url, { headers: JSON.parse(headersKey), cache: 'no-store', redirect: 'error',
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(120_000)]) });
      if (!response.ok) throw new Error('resource.failed');
      const declared = response.headers.get('Content-Length');
      if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > maximumBytes)) throw new Error('resource.tooLarge');
      reader = response.body?.getReader();
      if (!reader) throw new Error('resource.failed');
      const chunks: BlobPart[] = []; let bytes = 0;
      while (true) {
        const next = await reader.read(); if (next.done) break;
        bytes += next.value.byteLength;
        if (bytes > maximumBytes) throw new Error('resource.tooLarge');
        chunks.push(new Uint8Array(next.value));
      }
      if (controller.signal.aborted || request.current !== controller) return;
      const path = url.searchParams.get('path') ?? url.pathname;
      let name = path.split('/').pop() || 'sodpub-resource';
      if (name === 'report') name = 'sodpub-report.html';
      else if (!name.includes('.')) name += '.json';
      name = name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 180);
      const blob = new Blob(chunks, { type: response.headers.get('Content-Type') || 'application/octet-stream' });
      const objectUrl = URL.createObjectURL(blob), anchor = document.createElement('a');
      try { anchor.href = objectUrl; anchor.download = name; document.body.append(anchor); anchor.click(); }
      finally { anchor.remove(); setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000); }
    } catch (failure) {
      if (!controller.signal.aborted && request.current === controller) setError(failure instanceof Error && failure.message === 'resource.tooLarge' ? 'resource.tooLarge' : 'resource.failed');
    } finally {
      controller.abort();
      if (reader) { await reader.cancel().catch(() => undefined); reader.releaseLock(); }
      if (request.current === controller) { request.current = null; setBusy(false); }
    }
  };
  if (!protectedAccess) return <a href={disabled ? undefined : href} className={className} aria-disabled={disabled}>{children}</a>;
  return <button type="button" className={['authenticatedResource', className].filter(Boolean).join(' ')} disabled={busy || disabled || href === '#'} aria-busy={busy}
    title={t(swagger ? 'resource.swagger' : 'resource.download')} onClick={() => void download()}>
    {swagger ? t('resource.swagger') : children}
    {busy && <small role="status">{t('resource.loading')}</small>}
    {error && <small role="alert">{t(error)}</small>}
  </button>;
}
