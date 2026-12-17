/** Only a same-origin override is supported; credentials and arbitrary remote destinations are never read here. */
export function frontendApiBase(buildDefault: string): string {
  const value = (window as unknown as { __SODPUB_FRONTEND_RUNTIME__?: unknown }).__SODPUB_FRONTEND_RUNTIME__;
  return value && typeof value === 'object' && !Array.isArray(value) && 'schemaVersion' in value && value.schemaVersion === 'sodpub-frontend-runtime-1'
    && 'apiBaseUrl' in value && value.apiBaseUrl === '' ? '' : buildDefault;
}
