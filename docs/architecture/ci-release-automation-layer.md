# CI and Release Automation Layer

SODPUB 1.48.0 adds a CI and release automation layer.

## Purpose

SODPUB is intended for scientific reuse and dissertation-grade evaluation. This layer makes repository-level quality assurance explicit through CI workflows, release workflows, branch protection guidance, dependency update policy, reproducible build attestation, container build matrix, and release tagging policy.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `ci/github-ci-workflow-spec.json` | GitHub CI workflow specification. |
| `ci/github-release-workflow-spec.json` | GitHub release workflow specification. |
| `ci/branch-protection-policy.json` | Recommended repository branch protection policy. |
| `ci/dependency-update-policy.json` | Dependency update and verification policy. |
| `ci/reproducible-build-attestation-plan.json` | Reproducible build attestation plan. |
| `ci/container-build-matrix.json` | Container build matrix and smoke tests. |
| `ci/ci-quality-gate-status.json` | CI quality gate status placeholder. |
| `ci/release-tagging-policy.json` | Release tagging policy. |
| `ci/ci-release-api-contract.json` | API contract for CI release readiness. |

## Repository Files

```text
.github/workflows/ci.yml
.github/workflows/release.yml
```

## API

```text
GET /api/ci/release-readiness
```

## Scientific Role

This layer improves reuse because the repository now documents and automates the tests required before others rely on SODPUB as research software.
