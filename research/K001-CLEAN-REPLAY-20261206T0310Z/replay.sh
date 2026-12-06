#!/usr/bin/env bash
set -euo pipefail
test ! -e frozen
python --version
uname -sm
python -c 'import numpy, scipy, zlib; print(numpy.__version__, scipy.__version__,zlib.ZLIB_RUNTIME_VERSION)'
python -m unittest -v
time python staged.py fit frozen
cmp expected-fit-seal.json frozen/fit-seal.json
time python staged.py calibrate frozen
cmp expected-calibration-seal.json frozen/calibration-seal.json
python audit_prefreeze.py frozen final
seal="$(sha256sum expected-calibration-seal.json | cut -d" " -f1)"
time python staged.py evaluate frozen --seal "$seal"
python analyze.py frozen analyzed.json
sha256sum -c expected-output.sha256
