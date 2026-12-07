#!/usr/bin/env bash
set -euo pipefail
export OPENBLAS_NUM_THREADS=1
PLAN=780a95bce697bcc216788adc685498c34e8238ec063d71ec8dce98df3038c1b5
python -c 'import platform,numpy,scipy;print(platform.platform(),platform.python_version(),numpy.__version__,scipy.__version__)'
python preflight.py plan.json --expected-sha256 "$PLAN"
if python preflight.py plan.json --expected-sha256 "invalid-digest" > bad-token.log 2>&1; then
    echo 'incorrect plan digest unexpectedly accepted'; exit 1
fi
grep -q 'plan digest mismatch' bad-token.log
test ! -e fit-one && test ! -e cal-one
python stage.py fit dry fit-one
python stage.py cal dry cal-one --fitdir fit-one --fit-token "$(sha256sum fit-one/seal.json|cut -d' ' -f1)"
sha256sum fit-one/seal.json cal-one/seal.json
python -m unittest -v test_stage test_evaluate test_edges test_preflight
