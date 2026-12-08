#!/usr/bin/env bash
set -euo pipefail
export OPENBLAS_NUM_THREADS=1
python -c 'import platform,numpy;print(platform.platform(),platform.python_version(),numpy.__version__)'
python -W error::ResourceWarning -m unittest -v test_ablate
time python stage.py fit formal fit
grep '  fit/' pretest.sha256 | sha256sum -c -
time python ablate.py fit dev
python -W error::ResourceWarning audit_raw.py dev > summary.json
