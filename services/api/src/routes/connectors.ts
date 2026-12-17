import { RouteDescriptor } from "./types.js";

export const connectorsRouteDescriptors: RouteDescriptor[] = [
  { method: 'GET', path: '/api/jobs/:jobId/portal-targets', auth: 'data-steward', audit: 'none', risk: 'medium', purpose: 'Read nonsecret configured portal profiles, exact selected configurations and retained change summaries; no network request.' },
  { method: 'POST', path: '/api/jobs/:jobId/portal-targets', auth: 'data-steward', audit: 'portal.target.changed', risk: 'critical', purpose: 'Explicit revision/configuration-bound CKAN/piveau selection with retained request ID/history and separate audit outcome. Does not publish, edit metadata or grant approval.' },
  { method: 'GET', path: '/api/jobs/:jobId/ckan/status', auth: 'data-steward', audit: 'none', risk: 'medium', purpose: 'Explicit source-bound read-only CKAN package/owned-field/resource comparison, optionally one unauthenticated origin-allowed result-CSV byte check. Does not publish or resolve historical attempts.' },
  { method: 'GET', path: '/api/jobs/:jobId/piveau/history', auth: 'data-steward', audit: 'none', risk: 'medium', purpose: 'Read the latest 50 local piveau transfer attempts without contacting the portal.' },
  { method: 'GET', path: '/api/jobs/:jobId/object-storage/history', auth: 'data-steward', audit: 'none', risk: 'medium', purpose: 'Read up to 50 local object-storage export receipts without contacting storage; requires data-steward access when authentication is enabled.' },
  { method: 'GET', path: '/api/jobs/:jobId/distribution/preview', auth: 'data-steward', audit: 'none', risk: 'medium', purpose: 'Preview only the reviewed result CSV, conditional-create storage target, prospective public URL and current publication gates; no remote access or metadata edit.' },
  { method: 'GET', path: '/api/jobs/:jobId/object-storage/preview', auth: 'data-steward', audit: 'none', risk: 'medium', purpose: 'Read current file-count, byte-count, destination and content-bound export revision without contacting storage; data-steward access.' },
  { method: 'POST', path: '/api/jobs/:jobId/object-storage/export-reviewed', auth: 'data-steward', audit: 'object_storage.exported', risk: 'critical', purpose: 'Explicit confirmed export of the current preview revision; rejects stale files or target with 409. Requires data-steward access.' },
  { method: 'GET', path: '/api/jobs/:jobId/piveau/status', auth: 'data-steward', audit: 'none', risk: 'medium', purpose: 'Manually query the currently configured piveau catalogue for dataset metadata; requires data-steward/admin. Does not verify indexing or local equivalence.' },
  { method: 'GET', path: '/api/jobs/:jobId/ckan/preview', auth: 'data-steward', audit: 'none', risk: 'medium', purpose: 'Preview current CKAN metadata, file hashes, target configuration and publication gates.' },
  { method: 'GET', path: '/api/jobs/:jobId/ckan/history', auth: 'data-steward', audit: 'none', risk: 'medium', purpose: 'Read the latest 50 local CKAN publication attempts and completed remote steps without contacting the portal.' },
  { method: 'GET', path: '/api/jobs/:jobId/piveau/preview', auth: 'data-steward', audit: 'none', risk: 'medium', purpose: 'Preview gated piveau metadata transfer without portal requests.' },
  { method: 'POST', path: '/api/jobs/:jobId/piveau/publish', auth: 'data-steward', audit: 'piveau.publication', risk: 'critical', purpose: 'Explicit revision-bound metadata transfer to an existing piveau catalogue; default dry-run.' },
  { method: "POST", path: "/api/jobs/:jobId/ckan/dry-run", auth: "publisher", audit: "ckan.dry_run.executed", risk: "medium", purpose: "Generate CKAN payload without remote mutation." },
  { method: "POST", path: "/api/jobs/:jobId/ckan/publish", auth: "publisher", audit: "ckan.publish.executed", risk: "critical", purpose: "Publish to CKAN when gates allow it." },
  { method: "POST", path: "/api/jobs/:jobId/rdf-store/export", auth: "publisher", audit: "rdf_store.export.executed", risk: "high", purpose: "Export RDF to a configured RDF store." },
  { method: "POST", path: "/api/jobs/:jobId/neo4j/import", auth: "publisher", audit: "neo4j.import.executed", risk: "high", purpose: "Import graph projection into Neo4j." },
];
// Public CSV distribution previews are local reads; transfer uses the existing retained operation routes.
