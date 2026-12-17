'use strict';
(() => {
  const text = {
    de: {
      heading: 'Unabhängiger Service-Status', intro: 'Beobachtet konfigurierte Dienste auch dann, wenn die API nicht erreichbar ist.', language: 'Sprache',
      key: 'Monitor-Schlüssel, falls eingerichtet', connect: 'Verbinden / Ansicht aktualisieren', clear: 'Ansicht und Schlüssel leeren',
      'scope-http-status': 'HTTP-Status-Prüfung', 'scope-http-text': 'HTTP mit Textkriterium', 'scope-http-json': 'HTTP mit JSON-Kriterien', 'scope-tcp-connect': 'Nur TCP-Verbindung', observer: 'Prüfschleife noch nicht aktuell oder intern fehlerhaft.',
      services: 'Dienste', changes: 'Letzte Statuswechsel', time: 'Zeit', service: 'Dienst', state: 'Zustand', finding: 'Meldung',
      scope: 'Proben zeigen Erreichbarkeit beziehungsweise den konfigurierten Health-Zustand. Sie prüfen keine Veröffentlichung, Job-Ergebnisse oder vollständige Dienstfunktion.',
      memory: 'Beobachtungen bleiben im Arbeitsspeicher und beginnen nach einem Monitor-Neustart neu. Kein wissenschaftliches Audit oder vollständiger Verfügbarkeitsnachweis.',
      up: 'Probe erfolgreich', down: 'Nicht verfügbar', degraded: 'Abweichender Zustand', disabled: 'Nicht aktiviert', unknown: 'Noch unbekannt', stale: 'Beobachtung veraltet',
      waiting: 'Noch keine Probe abgeschlossen', matched: 'Erwartete HTTP-Antwort erhalten', connected: 'TCP-Verbindung angenommen; Anmeldung/Funktion nicht geprüft',
      'http-status': 'Unerwarteter HTTP-Status', 'body-mismatch': 'Antwort entspricht nicht der Health-Erwartung', 'body-limit': 'Health-Antwort überschreitet die Grenze',
      timeout: 'Prüfzeit überschritten', dns: 'Hostname nicht auflösbar', connection: 'Verbindung fehlgeschlagen', tls: 'TLS-Prüfung fehlgeschlagen', cancelled: 'Prüfung abgebrochen',
      'http-text': 'HTTP mit Textkriterium', 'http-json': 'HTTP mit JSON-Kriterien', 'tcp-connect': 'Nur TCP-Verbindung', checks: 'Proben', passed: 'erfolgreich', failed: 'fehlgeschlagen/abweichend',
      checked: 'Zuletzt geprüft', since: 'Monitor-Start', dropped: 'Ältere Wechsel außerhalb des Fensters', retained: 'Aufbewahrte Wechsel', interval: 'Prüfintervall',
      checking: 'Hintergrundprüfung läuft', loaded: 'Ansicht geladen', network: 'Monitor nicht erreichbar oder Antwort ungültig. Vorhandene Werte sind keine aktuelle Beobachtung.',
      unauthorized: 'Monitor-Schlüssel erforderlich oder ungültig. Er ist unabhängig vom API-Zugangsschlüssel.', empty: 'Keine Statuswechsel vorhanden.',
      cleared: 'Ansicht geleert. Zum Laden erneut verbinden.', failures: 'Interne Prüffehler', skipped: 'Überlappende Prüftermine ausgelassen'
    },
    en: {
      heading: 'Independent service status', intro: 'Observes configured services even when the API is unavailable.', language: 'Language',
      key: 'Monitor key, if configured', connect: 'Connect / refresh view', clear: 'Clear view and key', services: 'Services', changes: 'Recent status changes',
      'scope-http-status': 'HTTP status check', 'scope-http-text': 'HTTP with text criterion', 'scope-http-json': 'HTTP with JSON criteria', 'scope-tcp-connect': 'TCP connection only', observer: 'Probe loop not yet current or affected by an internal error.',
      time: 'Time', service: 'Service', state: 'State', finding: 'Finding',
      scope: 'Probes report reachability or the configured health condition. They do not verify publication, job results or complete service functionality.',
      memory: 'Observations remain in memory and start anew after a monitor restart. This is not a scientific audit or a complete availability record.',
      up: 'Probe passed', down: 'Unavailable', degraded: 'Unexpected condition', disabled: 'Not enabled', unknown: 'Not yet known', stale: 'Observation stale',
      waiting: 'No probe completed yet', matched: 'Expected HTTP response received', connected: 'TCP connection accepted; login/function not checked',
      'http-status': 'Unexpected HTTP status', 'body-mismatch': 'Response does not match the health expectation', 'body-limit': 'Health response exceeds the limit',
      timeout: 'Probe timed out', dns: 'Hostname cannot be resolved', connection: 'Connection failed', tls: 'TLS verification failed', cancelled: 'Probe cancelled',
      'http-text': 'HTTP with text criterion', 'http-json': 'HTTP with JSON criteria', 'tcp-connect': 'TCP connection only', checks: 'Probes', passed: 'passed', failed: 'failed/unexpected',
      checked: 'Last checked', since: 'Monitor started', dropped: 'Older changes outside the window', retained: 'Retained changes', interval: 'Probe interval',
      checking: 'Background checks running', loaded: 'View loaded', network: 'Monitor unavailable or response invalid. Retained values are not a current observation.',
      unauthorized: 'Monitor key required or invalid. It is independent of the API access key.', empty: 'No status changes yet.', cleared: 'View cleared. Connect again to load.',
      failures: 'Internal probe errors', skipped: 'Overlapping probe schedules skipped'
    }
  };
  const $ = id => document.getElementById(id), states = ['up', 'down', 'degraded', 'disabled', 'unknown'];
  const scopes = ['http-status', 'http-text', 'http-json', 'tcp-connect'];
  const codes = ['waiting', 'disabled', 'matched', 'connected', 'http-status', 'body-mismatch', 'body-limit', 'timeout', 'dns', 'connection', 'tls', 'cancelled'];
  let locale = navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en', key = '', enabled = true, snapshot = null, error = '', generation = 0, request = null;
  const t = id => text[locale][id] ?? id;
  const stamp = value => value ? new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'medium' }).format(new Date(value)) : '—';
  const node = (tag, value, className) => { const element = document.createElement(tag); if (value !== undefined) element.textContent = String(value); if (className) element.className = className; return element; };
  const count = value => Number.isSafeInteger(value) && value >= 0;
  const date = value => typeof value === 'string' && value.length <= 40 && Number.isFinite(Date.parse(value));
  function valid(value) {
    if (!value || value.schemaVersion !== 'sodpub-independent-status-1' || typeof value.bootId !== 'string' || !/^[a-f0-9-]{36}$/.test(value.bootId)
      || !date(value.startedAt) || !date(value.observedAt) || typeof value.version !== 'string' || value.version.length > 40
      || !/^[a-f0-9]{64}$/.test(value.configurationSha256) || value.persistence !== 'memory' || typeof value.checking !== 'boolean' || typeof value.observerHealthy !== 'boolean'
      || !count(value.intervalMs) || !count(value.timeoutMs) || !count(value.skippedPolls) || !count(value.internalFailures)
      || !Array.isArray(value.targets) || !value.targets.length || value.targets.length > 20 || !Array.isArray(value.events) || value.events.length > 200
      || value.eventWindow?.scope !== 'since-monitor-start' || value.eventWindow.limit !== 200 || !count(value.eventWindow.lastSequence)
      || !count(value.eventWindow.dropped) || value.eventWindow.lastSequence - value.events.length !== value.eventWindow.dropped) return false;
    const ids = new Set();
    for (const target of value.targets) {
      if (!target || typeof target.id !== 'string' || !/^[a-z][a-z0-9-]{0,31}$/.test(target.id) || ids.has(target.id) || typeof target.label !== 'string' || target.label.length > 120
        || typeof target.endpoint !== 'string' || target.endpoint.length > 2048 || !states.includes(target.state) || !codes.includes(target.code) || !scopes.includes(target.scope)
        || typeof target.stale !== 'boolean' || typeof target.enabled !== 'boolean' || !count(target.samples) || !count(target.passed) || !count(target.failed)
        || target.samples !== target.passed + target.failed || !count(target.durationMs) || target.checkedAt !== undefined && !date(target.checkedAt)) return false;
      ids.add(target.id);
    }
    return value.events.every((event, index) => event && ids.has(event.targetId) && date(event.at) && states.includes(event.state) && codes.includes(event.code)
      && count(event.sequence) && event.sequence === value.eventWindow.dropped + index + 1)
      && (value.events[0]?.sequence ?? null) === value.eventWindow.firstSequence;
  }
  function render() {
    document.documentElement.lang = locale; $('language').value = locale;
    document.querySelectorAll('[data-text]').forEach(element => { element.textContent = t(element.dataset.text); });
    $('connect').disabled = !!request; $('error').hidden = !error; $('error').textContent = error ? t(error) : '';
    $('summary').replaceChildren(); $('targets').replaceChildren(); $('events').replaceChildren(); $('window').textContent = ''; $('source').textContent = '';
    if (!snapshot) { $('activity').textContent = error === 'cleared' ? '' : request ? t('checking') : ''; return; }
    if (!error && !snapshot.observerHealthy) { $('error').hidden = false; $('error').textContent = t('observer'); }
    $('activity').textContent = `${t('loaded')}: ${stamp(snapshot.observedAt)} · ${t('interval')}: ${snapshot.intervalMs / 1000}s${snapshot.checking ? ' · ' + t('checking') : ''}`;
    for (const state of states) { const card = node('div', t(state)); card.append(node('strong', snapshot.targets.filter(target => target.state === state).length)); $('summary').append(card); }
    for (const target of snapshot.targets) {
      const card = node('article', undefined, 'card ' + target.state + (target.stale || error ? ' stale' : ''));
      card.append(node('h3', target.label), node('span', t(target.state), 'badge'), node('span', t('scope-' + target.scope), 'badge'));
      if (target.stale || error) card.append(node('p', t('stale')));
      card.append(node('p', t(target.code) + (target.httpStatus ? ' · HTTP ' + target.httpStatus : '')), node('code', target.endpoint),
        node('p', `${t('checked')}: ${stamp(target.checkedAt)} · ${target.durationMs} ms`),
        node('p', `${t('checks')}: ${target.samples} · ${t('passed')}: ${target.passed} · ${t('failed')}: ${target.failed}`));
      $('targets').append(card);
    }
    $('window').textContent = `${t('since')}: ${stamp(snapshot.startedAt)} · ${t('retained')}: ${snapshot.events.length}/200 · ${t('dropped')}: ${snapshot.eventWindow.dropped}`;
    const labels = new Map(snapshot.targets.map(target => [target.id, target.label]));
    for (const event of [...snapshot.events].reverse()) { const row = node('tr'); for (const value of [stamp(event.at), labels.get(event.targetId), t(event.state), t(event.code) + (event.httpStatus ? ' · HTTP ' + event.httpStatus : '')]) row.append(node('td', value)); $('events').append(row); }
    if (!snapshot.events.length) { const row = node('tr'), cell = node('td', t('empty')); cell.colSpan = 4; row.append(cell); $('events').append(row); }
    $('source').textContent = `SODPUB ${snapshot.version} · ${snapshot.bootId} · ${snapshot.configurationSha256} · ${t('failures')}: ${snapshot.internalFailures} · ${t('skipped')}: ${snapshot.skippedPolls}`;
  }
  async function bytes(response, signal) {
    if (Number(response.headers.get('content-length')) > 262144 || !response.body) throw new Error('response');
    const reader = response.body.getReader(), parts = []; let size = 0;
    try { while (true) { signal.throwIfAborted(); const next = await reader.read(); if (next.done) break; size += next.value.length; if (size > 262144) throw new Error('response'); parts.push(next.value); }
      const result = new Uint8Array(size); let offset = 0; for (const part of parts) { result.set(part, offset); offset += part.length; }
      return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(result));
    } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
  }
  async function load() {
    if (request || !enabled || document.hidden) return;
    const captured = generation, controller = new AbortController(); request = controller; render();
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]);
      const response = await fetch('/api/status', { signal, redirect: 'error', cache: 'no-store', credentials: 'omit', headers: key ? { Authorization: 'Bearer ' + key } : {} });
      if (response.status === 401) { await response.body?.cancel(); if (captured === generation) { snapshot = null; error = 'unauthorized'; enabled = false; } return; }
      if (!response.ok) { await response.body?.cancel(); throw new Error('response'); }
      const value = await bytes(response, signal);
      if (captured !== generation || controller.signal.aborted) return;
      if (!valid(value)) throw new Error('response');
      snapshot = value; error = '';
    } catch { if (captured === generation && !controller.signal.aborted) error = 'network'; }
    finally { if (request === controller) { request = null; render(); } }
  }
  function reset() { generation++; request?.abort(); request = null; snapshot = null; key = ''; enabled = false; error = 'cleared'; render(); }
  $('connect').addEventListener('click', () => { generation++; request?.abort(); request = null; snapshot = null; key = $('key').value; enabled = true; error = ''; void load(); });
  $('key').addEventListener('input', reset);
  $('key').addEventListener('keydown', event => { if (event.key === 'Enter') $('connect').click(); });
  $('clear').addEventListener('click', () => { $('key').value = ''; reset(); });
  $('language').addEventListener('change', () => { locale = $('language').value === 'de' ? 'de' : 'en'; render(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void load(); });
  window.addEventListener('pagehide', () => { generation++; request?.abort(); });
  setInterval(() => void load(), 5000); render(); void load();
})();
