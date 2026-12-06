# Reproducibility
- R008: see its run report and archive provenance. Historical replay was performed by the project, not an external party.
- A001: from its evidence directory, run `python -m unittest -v` and `sha256sum -c checksums.sha256`. In a copy of that directory, regenerate with `python experiment.py > raw.csv` and `python summarize.py > summary.json`, then recheck hashes. Python 3.12.16, standard library only; no seeded sampling.
- B001: from its directory run `python -m unittest -v`, `python model.py | cmp - exact.json`, and `sha256sum -c checksums.sha256` with Python 3.12.16. No dependencies or sampled results.
- C001: from its directory run `python -m unittest -v`, `python frontier.py | cmp - frontier.json`, and `sha256sum -c checksums.sha256`; exact with Python 3.12.16 standard library.
- D001: Python 3.12.16 / numpy==2.3.5. Run `python -m unittest -v`, `python audit.py` and `sha256sum -c checksums.sha256`; regenerate using `python experiment.py` in a copy. Packed raw gzip encodes three unsigned bytes per episode, in block CSV order.
- E001: Python 3.12.16 / NumPy 2.3.5. Run `python -m unittest -v`, `python audit.py`, `sha256sum -c checksums.sha256`; regenerate with `python experiment.py` in a copy. See E001 report for Q-table and episode serialization.
- F001: Python 3.12.16 / NumPy 2.3.5. Run `python -m unittest -v`, `python audit.py`, and `sha256sum -c checksums.sha256`; regenerate in a copy with `python diagnostic.py`. Old validation blocks 150–153 are regression checks, 170–173 are new dev only.
- G001: Python 3.12.16 / NumPy 2.3.5, bundled F001 tables. Run `python -m unittest -v`, `python audit.py` and `sha256sum -c checksums.sha256`; regenerate with `python experiment.py` in a copy. Wall-clock logs are excluded from deterministic hashes.
- H001: From its directory run `python -m unittest -v`, `python power.py | cmp - design_power.json`, and `sha256sum -c checksums.sha256`. Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0. No final simulation data used.
