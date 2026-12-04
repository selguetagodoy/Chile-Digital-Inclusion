from pathlib import Path
import json, hashlib, subprocess
p=Path('datapackage.json')
package=json.loads(p.read_text(encoding='utf-8'))
resources=package['resources']
extra={
 'subtel-sector-snapshot-2026q3':'data/subtel_sector_2026/sector_snapshot_2026q3.csv',
 'subtel-sector-longitudinal':'data/subtel_sector_series/sector_core_monthly_long.csv',
 'subtel-fixed-connections-commune-2026m09':'data/fixed_infrastructure_2026/commune_fixed_connections_2026_09.csv',
 'subtel-source-manifest-2026m09':'data/subtel_sector_series/source_manifest_2026_09.csv',
 'subtel-commune-alignment-2026m09':'data/fixed_infrastructure_2026/source_alignment_qa_2026_09.csv',
 'subtel-commune-source-mapping-2026m09':'data/fixed_infrastructure_2026/source_row_mapping_2026_09.csv',
 'subtel-market-comparisons':'data/subtel_sector_series/market_dynamics_comparisons_2024_2026.csv',
}
known={r['path'] for r in resources}
for name,path in extra.items():
 if path not in known:resources.append(dict(name=name,path=path,format='csv',mediatype='text/csv'))
for r in resources:
 raw=subprocess.check_output(['git','show',':'+r['path']])
 r['bytes']=len(raw)
 r['git_blob_sha']=hashlib.sha1(f'blob {len(raw)}\0'.encode()+raw).hexdigest()
p.write_text(json.dumps(package,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Data package hashes synchronized with staged Git blobs:',len(resources))
