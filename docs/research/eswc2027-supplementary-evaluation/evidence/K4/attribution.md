# K4 source and modifications

Deutscher Wetterdienst (DWD), Climate Data Center, *Tägliche Stationsbeobachtungen (KL)*, station 00011 Donaueschingen (Landeplatz), [historical archive](https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/daily/kl/historical/tageswerte_KL_00011_19800901_20251231_hist.zip), retrieved 2 October 2026 according to the retained intake, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The K4 sample selects 20 of 366 eligible days in 2024, keeps five source fields and adds a study row identifier. CSV serialization changed. See the [selection](source.selection.json) and [intake](source.intake.json).

W1 documents the retained review and CSV replay. M1 uses a separate review, trims three fields per row and generates a new graph. Both are technical transformations of the sample. The original source note is `data/eswc2027-resource-evaluation/2026-12-15-run-03/inputs/K4/source.md`.
