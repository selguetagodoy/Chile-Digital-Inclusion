from pathlib import Path
import csv, os, sys, hashlib, json, io
import openpyxl, requests
import build_subtel_sector_series_2026 as core
import build_subtel_market_dynamics_2026 as market
from qa_normalize_subtel_fixed_periods import dedupe_keep_latest_source_row
P='2026-09'
base='https://www.subtel.gob.cl/wp-content/uploads/2026/12/'
names={'fixed':'1_SERIES_CONEXIONES_INTERNET_FIJA_SEP26_091126.xlsx','mobile':'2_SERIES_CONEXIONES_INTERNET_MOVIL_SEP26_091126.xlsx','mobile_traffic':'3_SERIES_TRAFICO_DATOS_MOVILES_SEP26_091126.xlsx','fixed_traffic':'3_SERIES_TRAFICO_DATOS_FIJOS_SEP26_091126.xlsx'}
cache=Path(os.environ.get('SUBTEL_XLSX_DIR','.'))
raw={}
for k,n in names.items():
    p=cache/n
    if p.exists(): raw[k]=p.read_bytes()
    else:
        for i in range(5):
            try:
                r=requests.get(base+n,timeout=90,headers={'User-Agent':'Mozilla/5.0'}); r.raise_for_status()
                raw[k]=r.content; break
            except requests.RequestException:
                if i==4: raise
    assert raw[k][:2]==b'PK'
def wb(k): return openpyxl.load_workbook(io.BytesIO(raw[k]),read_only=True,data_only=True)
out=core.OUTDIR
f,m,mt,ft=(wb(k) for k in names)
def unique(rows,keys):
    return sorted(dedupe_keep_latest_source_row(rows,keys),key=lambda r:tuple(r[k] for k in keys))
fixed=unique(core.build_fixed_total(f),('period',))
mobile=unique(core.build_mobile(m),('period',))
mtraf=unique(core.build_traffic(mt,'9.1.TRAF_SENT','mobile_traffic'),('period',))
ftraf=unique(core.build_traffic(ft,'10.1.TRAF_SENT','fixed_traffic'),('period',))
snapshot=core.build_fixed_technology_snapshot(f,fixed[-1]['fixed_connections_total'],P)
datasets={'fixed_connections_monthly.csv':fixed,'mobile_connections_by_technology_monthly.csv':mobile,'mobile_data_traffic_monthly.csv':mtraf,'fixed_data_traffic_monthly.csv':ftraf}
for n,rows in datasets.items(): assert rows[-1]['period']==P and len(rows)==len({r['period'] for r in rows}),n
assert fixed[-1]['fixed_connections_total']==4935966
assert mobile[-1]['mobile_connections_total']==22913065
assert sum(mobile[-1]['connections_'+k] for k in ('2g','3g','4g','5g'))==mobile[-1]['mobile_connections_total']
assert sum(r['connections'] for r in snapshot if r['technology']!='TOTAL_FIXED_CONNECTIONS')==fixed[-1]['fixed_connections_total']
for n,rows in datasets.items():
    with (out/n).open(encoding='utf-8-sig') as h: old=list(csv.DictReader(h))
    assert {r['period'] for r in old}<={r['period'] for r in rows},n
long=core.build_long_core(fixed,snapshot,mobile,mtraf,ftraf)
with (out/'sector_core_monthly_long.csv').open(encoding='utf-8-sig') as h:
    long.extend(r for r in csv.DictReader(h) if r['series_group']=='fixed_technology_snapshot' and r['period']!=P)
long=unique(long,('period','series_group','indicator'))
datasets.update({'fixed_technology_snapshot_2026_09.csv':snapshot,'sector_core_monthly_long.csv':long,'sector_core_december_long_2000_2025.csv':[r for r in long if int(r['month'])==12 and int(r['year'])<=2025]})
qa=[]
for n,rows in datasets.items():
    core.write_csv(out/n,rows,list(rows[0]))
    qa.append({'dataset':n,'rows':len(rows),'first_period':min(r['period'] for r in rows),'last_period':max(r['period'] for r in rows)})
    print(n,len(rows),max(r['period'] for r in rows))
core.write_csv(out/'series_qa_2026_09.csv',qa,list(qa[0]))
manifest=[{'dataset':k,'period':P,'source_url':base+n,'sha256':hashlib.sha256(raw[k]).hexdigest(),'bytes':len(raw[k])} for k,n in names.items()]
core.write_csv(out/'source_manifest_2026_09.csv',manifest,list(manifest[0]))
print('September traffic',mtraf[-1],ftraf[-1])
# Market series: validate all source periods before publishing this layer.
market.LATEST_PERIOD=P
market.workbook=wb
market.main()
