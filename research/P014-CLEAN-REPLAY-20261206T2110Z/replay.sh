#!/usr/bin/env bash
set -euo pipefail
export OPENBLAS_NUM_THREADS=1
for p in tuning fit cal score analysis.json; do
 if [[ -e "$p" ]]; then printf 'Refusing preexisting artifact: %s\n' "$p"; exit 1; fi
done
python - <<'PY'
import numpy,scipy,platform,sys,zlib
assert platform.python_version()=="3.12.16"
assert numpy.__version__=="2.3.5" and scipy.__version__=="1.17.0"
print(platform.python_version(),numpy.__version__,scipy.__version__,zlib.ZLIB_RUNTIME_VERSION,platform.machine(),platform.system())
PY
sha256sum -c source.sha256
python -m unittest -v test_stage
{ time python tune-inputs/tune.py tune tuning; } > tuning-run.log 2>&1
sha256sum -c tuning.sha256
{ time python stage.py fit formal fit; } > fit-replay.log 2>&1
fit=$(sha256sum fit/seal.json|cut -d' ' -f1)
{ time python stage.py cal formal cal --fitdir fit --fit-token "$fit"; } > cal-replay.log 2>&1
sha256sum -c pretest.sha256
cal=$(sha256sum cal/seal.json|cut -d' ' -f1)
{ time python evaluate.py formal score fit cal "$fit" "$cal" --tuning-keys tuning/keys.json; } > score-replay.log 2>&1
token=$(sha256sum score/seal.json|cut -d' ' -f1)
{ time python analyze.py score analysis.json "$token"; } > analyze-replay.log 2>&1
sha256sum -c score.sha256
printf 'Tuning (2), pretest (13), and score (7) deterministic outputs match. No new sample.\n'
