"""Offline provenance, source review and seed-level statistical audit."""
import ast
import csv
import hashlib
import json
import re
from pathlib import Path
import numpy as np
from scipy import stats
root=Path('.')
allowed=set('argparse collections copy csv dataclasses fractions gzip hashlib itertools json math pathlib re resource shutil statistics subprocess sys tempfile time unittest numpy scipy actor rl source_sim stage preflight mix_exact evaluate analyze ablate'.split())
sources=sorted(root.glob('bench/**/*.py'))+[Path('materialize.py')]
imports=set()
for p in sources:
    tree=ast.parse(p.read_text())
    for n in ast.walk(tree):
        names=([x.name.split('.')[0] for x in n.names] if isinstance(n,ast.Import) else [n.module.split('.')[0]] if isinstance(n,ast.ImportFrom) else [])
        assert set(names)<=allowed,(p,names)
        assert 'subprocess' not in names or p.name=='materialize.py',p
        imports.update(names)
        if isinstance(n,ast.Call):
            f=ast.unparse(n.func)
            assert f not in ('eval','exec','__import__','os.system','importlib.import_module','subprocess.Popen'),(p,f)
            if f=='subprocess.run':
                assert p.name=='materialize.py' and isinstance(n.args[0],ast.List)
                assert [ast.literal_eval(x) for x in n.args[0].elts[:2]]==['git','-C']
                assert ast.literal_eval(n.args[0].elts[3])=='show'
for p in root.glob('bench/*.sh'):
    assert not re.search(r'\b(curl|wget|ssh|scp|rsync|nc|docker|kubectl)\b|https?://',p.read_text()),p
js=Path('renderer.mjs').read_text()
assert set(re.findall(r"from '(node:[a-z_]+)'",js))=={'node:fs','node:child_process','node:path'}
assert re.findall(r"execFileSync\('git',\['-C',repository,'([^']+)'",js)==['show','hash-object']
assert len(re.findall(r'execFileSync\(',js))==2
print('Static source checks:',len(sources),'Python files,',len(list(root.glob('bench/*.sh'))),'shell scripts, 1 JS file')
print('Imports:', ', '.join(sorted(imports)))
plan=json.loads(Path('bench/plan.json').read_text())
a=plan['analysis']; seed_ids=plan['training_seed_ids']
assert len(seed_ids)==len(set(seed_ids))==24 and plan['horizon']==100 and plan['hard_budget_ticks']==5
assert len(set(x['domain'] for x in plan['partitions'].values()))==len(plan['partitions'])
rng=np.random.default_rng(a['bootstrap_seed'])
draws=rng.integers(0,len(seed_ids),(a['bootstrap_reps'],len(seed_ids)))
summary=[]
for bat in ('P013','P019'):
    folder=Path('evidence')/bat
    with (folder/'seed-results.csv').open(newline='') as f:
        entries=list(csv.DictReader(f))
    expected=json.loads((folder/'audit.json').read_text())['results']
    assert len(entries)==144
    assert len({(x['split'],x['method'],x['seed']) for x in entries})==144
    for split in ('id','ood'):
        assert expected[split]['episodes']==709632
        assert expected[split]['underlying_violations']==0
        ps=[]
        outs=[]
        for method in ('fixed_q','greedy_probe_q','shielded_actor'):
            sub=sorted([x for x in entries if (x['split'],x['method'])==(split,method)],key=lambda x:int(x['seed']))
            assert [int(x['seed']) for x in sub]==seed_ids
            assert all(int(x['violations_for_gate'])==0 for x in sub)
            e=expected[split]['methods'][method]
            vals={}
            for metric in ('risk','down'):
                v=np.array([float(x[metric+'_delta']) for x in sub])
                assert np.allclose(v,[float(x['candidate_'+metric])-float(x['comparator_'+metric]) for x in sub],rtol=0,atol=1e-12)
                ci=np.percentile(v[draws].mean(1),[2.5,97.5])
                p=e[metric+'_delta']
                assert np.allclose([v.mean(),np.median(v),v.std(ddof=1),*ci],[p['mean'],p['median'],p['sample_sd'],*p['ci95_percentile']],rtol=0,atol=1e-11)
                vals[metric]=v
            effect=vals['risk'].mean()/vals['risk'].std(ddof=1)
            row={'battery':bat,'split':split,'method':method,'n':len(sub),'risk_delta':float(vals['risk'].mean()),'down_delta':float(vals['down'].mean()),'paired_standardized_risk':float(effect)}
            if split=='id':
                margin=a['downtime_equivalence_ticks']
                less=lambda y,b:stats.ttest_1samp(y,b,alternative='less').pvalue
                p=[less(vals['risk'],-a['risk_practical_ticks']),less(vals['down'],margin),less(-vals['down'],margin)]
                assert np.allclose(p,e['p_components'],rtol=1e-8,atol=1e-14)
                assert np.allclose(stats.ttest_1samp(vals['down'],0).confidence_interval(.90),e['downtime_ci90_tost'],rtol=0,atol=1e-12)
                ps.append(max(p));outs.append(e['p_holm'])
            summary.append(row)
        if split=='id':
            rank=sorted(range(3),key=lambda i:ps[i]); adjust=[0.0]*3; prev=0
            for j,i in enumerate(rank):
                prev=max(prev,min(1.0,(3-j)*ps[i]));adjust[i]=prev
            assert np.allclose(adjust,outs,atol=1e-12) and adjust==[1,1,1]
print('Seed table checks: 288 rows, 12 groups, both separate batteries; ID Holm all 1.000')
Path('seed-audit.json').write_text(json.dumps(summary,indent=2)+'\n')
