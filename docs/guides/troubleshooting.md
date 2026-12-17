# Troubleshooting

## Evidence validation fails

Run `npm run validate:demo` and inspect `manifest.json` plus `checksums-sha256.txt`.

## Package is stale

Run:

```text
POST /api/jobs/:jobId/package-refresh/run
```

## Release freeze is blocked

Inspect `release-freeze/release-freeze-readiness.json` and resolve every blocking gate.

## External validators are skipped

Set `SODPUB_ENABLE_EXTERNAL_VALIDATORS=true` and install the required validator tools.
