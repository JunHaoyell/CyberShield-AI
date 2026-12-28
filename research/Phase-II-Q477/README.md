# Phase II — Q477 frozen final research deliverable

**All research data and reproducible evidence are included**: the full public archival copy contains the original raw independent-seed training, validation, calibration, ID and OOD results, all supporting exact analyses and sensitivity/ablation results, code, logs, failure records, audit scripts, historical V0.1 evidence, paper, figures, and hash-pinned offline wheels. The archive is split into numbered 4 MiB parts for dependable Git transport; no data is downsampled. The public copy masks private runtime path prefixes in a few diagnostic logs only; raw scientific data are unchanged. See [publication note](PUBLICATION_NOTE.md) and [redaction manifest](PUBLICATION_REDACTIONS.json).

Read the [English manuscript](paper/manuscript.html), [final conclusion](FINAL_SCIENTIFIC_CONCLUSION.md), and [G01–G20 internal audit](FINAL_QUALITY_AUDIT.md). The preregistered algorithmic superiority criterion was **not achieved**. The shared gate guarantees the simulated hard downtime limit in this finite model only; this is not a claim of real-network capability or independent peer review.

## Download, verify and reconstruct
Clone this repository and run from this directory (Linux, macOS with Python 3):

```sh
python3 reconstruct.py
unzip CyberShield-Q477-public.zip
cd Q477/final
sha256sum -c checksums.sha256
```

Use the included `Q477/final/README.md` and reproduction guide to run the complete frozen experiment. The reconstruction script verifies each part and the full archive SHA-256 before retaining the reconstructed file. All data are synthetic and only offline defensive research is authorized.
