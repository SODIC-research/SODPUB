# Standards Compliance and Interoperability Layer

SODPUB 1.15.0 adds a standards compliance and interoperability layer.

## Purpose

SODPUB already generates many standards-oriented artifacts. This layer makes the relationship between generated artifacts and standards explicit. It documents coverage, vocabulary usage, profile-conformance gaps, interoperability risks, and citation support for manuscripts.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `compliance/standards-coverage-matrix.json` | Coverage matrix for CSVW, DCAT, DCAT-AP.de, PROV-O, SHACL, DQV, and RO-Crate-oriented evidence. |
| `compliance/profile-conformance-roadmap.json` | Roadmap from lightweight checks toward stricter profile validation. |
| `compliance/vocabulary-usage-index.json` | RDF vocabulary prefix and artifact usage index. |
| `compliance/interoperability-risk-assessment.json` | Interoperability risk register for publication readiness. |
| `compliance/standards-citation-map.json` | Standards-to-artifact citation support for manuscript writing. |

## API

```text
GET /api/jobs/:jobId/compliance
```

## Scientific Role

The compliance layer improves SODPUB as a dissertation contribution because it explicitly connects software artifacts to relevant interoperability standards and documents which parts are implemented as lightweight checks versus strict conformance validation.
