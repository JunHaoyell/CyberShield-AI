# CyberShield AI · V3.0 strict delivery workspace

**Private, synthetic, and frozen for internal handoff.** No release, third-party reproduction, or actionable real-system deployment is implied. The P013 original and P019 single verification are independent *evaluation batteries of the same trained models*, not separate training samples and not candidates for pooling.

1. [Current status](../RESEARCH_STATE.md), [full protocol](../RESEARCH_PROTOCOL.md), [registry](../EXPERIMENT_REGISTRY.csv), [configuration](configs/README.md) and [verified strict-run Git objects](experiments/registry.csv).
2. [Results](results/processed/README.md), [raw evidence](results/raw/README.md), [logs](logs/README.md) and [reproduction](../REPRODUCIBILITY.md).
3. [Figures](figures/README.md), [Verified references](literature/README.md), [English draft](paper/README.md).

## Offline inputs and dry check

Use an authorized local clone that contains the commit history of the private research branch. From this directory, on the audited Linux x86_64 setup with Python 3.12.16, install the pinned NumPy/SciPy versions into a clean environment if needed. The staging utility reads local Git objects; it does not fetch or contact a service.

```sh
sha256sum -c checksums.sha256
python src/materialize.py src/source-manifest.json /tmp/cybershield-dry --tree ../../..
(cd /tmp/cybershield-dry/bench && sha256sum -c source.sha256 && sha256sum -c tuning-sources.sha256 && bash run.sh && python guarded.py check)
```

Use a nonexisting destination. The manifest binds each staged file to an immutable commit, a Git blob SHA-1 and a SHA-256. The footprint is small because large raw archives remain in their immutable run directories. Dry tests and read-only analysis from archived data are allowed. Do not run the locked P019 collection again or change its protocol. The private manuscript, reference audit, and CLI-verified figures are linked above. See the [P025 signed-off internal evidence and historical process deviation](../STRICT_FINAL_DELIVERY.md).
