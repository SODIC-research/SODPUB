# SODPUB measurement model

SODPUB currently separates quality into four dimensions.

| Dimension | Meaning | Example metrics |
|---|---|---|
| Technical quality | Basic machine processability | malformed rows, empty headers, delimiter consistency |
| Completeness | Presence of values | missing values per column, empty columns |
| Consistency | Structural and value consistency | duplicate rows, datatype regularity, normalized values |
| Metadata quality | Availability of machine-readable metadata | CSVW, DCAT, DCAT-AP.de, PROV-O artifacts |

The prototype writes `quality-before.json`, `quality-after.json`, and `quality-delta.json`. These files make the improvement claim explicit and testable.

The score is intentionally transparent and simple in the prototype. For dissertation-level evaluation, the scoring model should be frozen before the comparative study and reported together with all weights, thresholds, and inclusion criteria.
