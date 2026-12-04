from pathlib import Path
import csv,json,subprocess
def edit(path, pairs):
 p=Path(path); s=p.read_text(encoding='utf-8')
 for a,b in pairs:
  if a not in s: print('not found:',path,a)
  s=s.replace(a,b)
 p.write_text(s,encoding='utf-8')
def read(p):
 with open(p,encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))
def write(p,rows):
 with open(p,'w',encoding='utf-8',newline='') as f:
  w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
S=Path('data/subtel_sector_series'); F=Path('data/fixed_infrastructure_2026')
sources={r['dataset']:r['source_url'] for r in read(S/'source_manifest_2026_09.csv')}
print('source keys',sources.keys())
fixed=read(S/'fixed_connections_monthly.csv'); mobile=read(S/'mobile_connections_by_technology_monthly.csv')
f=fixed[-1]; m=mobile[-1]; oldf=next(r for r in fixed if r['period']=='2025-09'); oldm=next(r for r in mobile if r['period']=='2025-09')
assert f['period']==m['period']=='2026-09'
snap=read(S/'fixed_technology_snapshot_2026_09.csv')
print('snapshot',snap)
fiber=next(r for r in snap if r['technology']=='FTTX_FIBER')
pdf='https://www.subtel.gob.cl/wp-content/uploads/2026/12/Informe-del-Sector-Telecomunicaciones-Sep26-VF.pdf'
release={'households_fixed_pct':{'national':70.7,'urban':77.6,'rural':26.8},'rolling_traffic_eb':{'fixed':{'2026-09':39.641},'mobile':{'2026-09':8.0085}}}
print('release',release)
rows=[]
def add(ind,v,unit,basis,source,typ='observed',page='',notes=''):
 rows.append(dict(period='2026-09',indicator=ind,value=v,unit=unit,statistic_type=typ,universe_or_basis=basis,source_page=page,source_url=source,notes=notes))
fu=sources['fixed']; mu=sources['mobile']
add('fixed_internet_accesses',f['fixed_connections_total'],'connections','all fixed internet accesses',fu)
add('mobile_internet_3g4g5g_accesses',m['connections_3g_4g_5g'],'connections','3G+4G+5G mobile accesses',mu)
add('mobile_internet_all_technologies',m['mobile_connections_total'],'connections','2G+3G+4G+5G mobile accesses',mu)
for g in ('2g','3g','4g','5g'):add('accesses_'+g,m['connections_'+g],'connections',g+' accesses',mu)
add('accesses_4g_minus_5g_gap',int(m['connections_4g'])-int(m['connections_5g']),'connections','4G minus 5G',mu,'derived')
add('fiber_connections',fiber['connections'],'connections','FTTx connections',fu)
add('fiber_share_fixed_connections',fiber['share_pct'],'percent','all fixed connections',fu,'derived')
add('fixed_internet_yoy_growth',round((int(f['fixed_connections_total'])/int(oldf['fixed_connections_total'])-1)*100,6),'percent','September 2026 vs September 2025',fu,'derived')
add('mobile_internet_yoy_growth',round((int(m['connections_3g_4g_5g'])/int(oldm['connections_3g_4g_5g'])-1)*100,6),'percent','3G+4G+5G September 2026 vs September 2025',mu,'derived')
for g in ('4g','5g'):add('accesses_'+g+'_yoy_growth',round((int(m['connections_'+g])/int(oldm['connections_'+g])-1)*100,6),'percent',g+' September 2026 vs September 2025',mu,'derived')
for region in ('national','urban','rural'):add('fixed_household_penetration_'+region,release['households_fixed_pct'][region],'percent','SUBTEL estimate; residential connections and census households',pdf,'official_estimate',notes='Not unique households observed')
for name in ('fixed','mobile'):
 r=read(S/(name+'_data_traffic_monthly.csv'))[-1]
 add(name+'_traffic_monthly',r[name+'_traffic_total_tb'],'TB','September monthly traffic',sources[name+'_traffic'])
 add(name+'_traffic_12m',release['rolling_traffic_eb'][name]['2026-09'],'exabytes','12 months ending September 2026',pdf)
add('fixed_residential_connections',4666347,'connections','sum of reported residential connections by commune',fu,'derived')
write('data/subtel_sector_2026/sector_snapshot_2026q3.csv',rows)
print('q3 rows',len(rows))
