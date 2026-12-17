# Runtime Equivalence Harness and Signature Comparison Layer

SODPUB 1.39.0 adds a runtime equivalence harness and signature comparison layer.

## Purpose

SODPUB can now open guarded Zeebe worker subscriptions, but production mutation handlers should remain guarded until equivalence with local API execution is evidenced. This layer creates normalized runtime signatures and compares local API execution against Zeebe-dispatch execution.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `testing/runtime-equivalence-harness.json` | Runtime equivalence harness definition. |
| `testing/runtime-equivalence-signature-local.json` | Normalized local API runtime signature. |
| `testing/runtime-equivalence-signature-zeebe-dispatch.json` | Normalized Zeebe-dispatch runtime signature. |
| `testing/runtime-equivalence-comparison-result.json` | Strict and warning-level runtime equivalence comparison result. |
| `testing/runtime-equivalence-difference-policy.json` | Allowed and non-negotiable runtime difference policy. |
| `testing/runtime-equivalence-execution-plan.json` | Execution plan for runtime equivalence verification. |
| `testing/runtime-equivalence-harness-api-contract.json` | API contract for runtime equivalence harness endpoints. |

## API

```text
GET /api/jobs/:jobId/runtime-equivalence/harness
POST /api/jobs/:jobId/runtime-equivalence/compare
```

## Strict Dimensions

The harness treats these as strict equivalence dimensions:

- improved CSV checksum
- required artifact coverage
- after-processing quality score
- validation violation count
- accepted suggestion count

## Scientific Role

This layer is important because it defines how SODPUB can justify the claim that local API execution and Zeebe-backed execution are semantically equivalent.
