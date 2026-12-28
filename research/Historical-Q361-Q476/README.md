# Historical CyberShield research data archive

This supplemental archive preserves every independently accessible historical CyberShield ZIP checkpoint recovered from the owner's research library on 2026-12-28: **117 archives (Q361–Q476 inclusive, plus original R008), 7,434 member file records**, including raw data, code, configs, logs, tests, failures and negative results. The complete Q477 final deliverable is separately available at [Phase-II-Q477](../Phase-II-Q477/README.md).

Content-addressed storage deduplicates identical bytes across rounds without dropping data from any round. Each record in HISTORY_INDEX.json preserves its original member path, original SHA-256, public SHA-256, size and exact content locator. The public pack contains 3,697 unique supplemental objects; 1,450 member records refer to identical objects within the final Q477 archive. A few diagnostic runtime path prefixes were masked; affected checksum manifests were updated and every change explicitly indexed (81 member records across archives). Two generated Python bytecode caches were excluded; their Python source is retained. No scientific data or negative result was excluded. Original archive SHA-256 values are recorded in ARCHIVES.tsv; reconstructed public member files are verifiable, not asserted to regenerate the original ZIP container metadata.

**Coverage boundary:** the existing `main` research history through Q211 and [research/dot-v3](https://github.com/JunHaoyell/CyberShield-AI/tree/research/dot-v3/research) through Q218 remain intact. Independent complete Q219–Q360 checkpoint archives were not found in the currently accessible file inventory. Some earlier data are present as later embedded evidence, but coverage of every individual missing round has not been verified. No raw data for missing rounds were invented.

## Reconstruct and verify every accessible checkpoint

From the cloned repository, run in `research/Phase-II-Q477`:

```sh
python3 reconstruct.py
unzip CyberShield-Q477-public.zip
```

Then from `research/Historical-Q361-Q476`:

```sh
python3 reconstruct.py
mkdir history
unzip CyberShield-Historical-Data-public.zip -d history
python3 restore_history.py --pack history --final ../Phase-II-Q477/Q477/final
# Example: restore an exact member tree for one round, using a new path:
python3 restore_history.py --pack history --final ../Phase-II-Q477/Q477/final --archive Q361.zip --out Q361-restored
```

See [ARCHIVES.tsv](ARCHIVES.tsv) for all archived names, original ZIP SHA-256 and counts. The historical research is isolated and synthetic; its results are not claims of real-network defense or learned algorithm superiority.
