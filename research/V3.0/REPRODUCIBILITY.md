# Reproducibility
- R008: see its run report and archive provenance. Historical replay was performed by the project, not an external party.
- A001: from its evidence directory, run `python -m unittest -v` and `sha256sum -c checksums.sha256`. In a copy of that directory, regenerate with `python experiment.py > raw.csv` and `python summarize.py > summary.json`, then recheck hashes. Python 3.12.16, standard library only; no seeded sampling.
