# Software Supply-Chain Audit and SBOM Layer

SODPUB 1.57.0 adds a software supply-chain audit and SBOM layer.

## Purpose

SODPUB is intended for scientific reuse and repository deposit. Reuse requires transparency about dependencies, licenses, lockfile integrity, vulnerability audit planning, and build provenance. This layer adds these artifacts to every evidence package.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `supply-chain/dependency-inventory.json` | Dependency inventory derived from package.json and package-lock.json. |
| `supply-chain/sbom-spdx.json` | SPDX-style software bill of materials. |
| `supply-chain/license-compliance-report.json` | License review and compliance report. |
| `supply-chain/vulnerability-audit-plan.json` | Vulnerability audit plan for npm dependencies. |
| `supply-chain/package-lock-integrity-summary.json` | package-lock integrity summary. |
| `supply-chain/build-provenance-attestation.json` | Local build provenance attestation draft. |
| `supply-chain/dependency-risk-register.json` | Supply-chain dependency risk register. |
| `supply-chain/supply-chain-readiness-gate.json` | Readiness gate for software supply-chain publication. |
| `supply-chain/supply-chain-api-contract.json` | API contract for supply-chain artifacts. |

## API

```text
GET /api/jobs/:jobId/supply-chain
```

## Important Limitation

The vulnerability audit plan documents required audit commands. The deterministic evidence generation does not query external vulnerability databases.

## Scientific Role

This layer strengthens SODPUB as reusable research software because external users can inspect dependencies, licenses, build provenance, and supply-chain readiness.
