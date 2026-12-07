#!/usr/bin/env bash
set -euo pipefail
export OPENBLAS_NUM_THREADS=1
for d in fit cal tuning review-formal review-analysis.json; do
  if [[ -e "$d" ]]; then printf 'Refusing nonempty path %s\n' "$d"; exit 1; fi
done
grep -E '  (.+\.py|plan\.json|frozen-inputs\.json|tuning-summary\.json|run\.sh)$' p018-checksums.sha256 > frozen-source.sha256
sha256sum -c frozen-source.sha256
sha256sum -c tuning-sources.sha256
bash run.sh
python guarded.py check
{ time python tune-inputs/tune.py tune tuning; } > tuning-run.log 2>&1
sha256sum -c tuning.sha256
{ time python stage.py fit formal fit; } > fit-run.log 2>&1
{ time python stage.py cal formal cal --fitdir fit --fit-token "$(sha256sum fit/seal.json|cut -d' ' -f1)"; } > cal-run.log 2>&1
sha256sum -c pretest.sha256
{ time python guarded.py formal --fit fit --cal cal --tuning-keys tuning/keys.json --out review-formal; } > score-run.log 2>&1
{ time python analyze.py review-formal review-analysis.json "$(sha256sum review-formal/seal.json|cut -d' ' -f1)"; } > analyze-run.log 2>&1
ln -s review-formal score
ln -s review-analysis.json analysis.json
ln -s tuning/keys.json tuning-keys.json
python audit_score.py . > audit.json
cat review-formal/review-receipt.json
