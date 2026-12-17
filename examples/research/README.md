# Synthetic scoring fixture

These files are software test data, not participant observations or evidence of research effectiveness. The assessor IDs in `reference.json` are explicitly synthetic.

The source contains a seeded header defect, a hypothetical natural value defect, a correct value and an unresolved ambiguous date. The mixed output repairs the first two, damages the correct value and edits the ambiguous date. It also reorders rows. Expected results: four changed targets, three assessable changes, two correct repairs, one introduced error, one ambiguous change; repair precision 2/3 and recall 1. The ambiguous date is excluded from precision and recall.

After building:

```bash
npm run study:score -- examples/research/reference.json examples/research/original.csv examples/research/mixed-output.csv
```

Use independently assessed real datasets and freeze their reference files before the main study. Do not use this fixture as a study corpus.
