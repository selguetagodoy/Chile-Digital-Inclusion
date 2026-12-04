const MASTER_INTEGRATED = 'data/communal_master/chile_digital_inclusion_communes_2026_integrated.csv';
const MASTER_BASE = 'data/communal_master/chile_digital_inclusion_communes_2026.csv';
const GEO_URL = 'geo/chile_communes.geojson';
async function loadGeo() {
  if (document.querySelector('meta[name="techscope-geo-gzip"]') && typeof DecompressionStream==='function') {
    try {
      const r=await fetch(GEO_URL+'.gz');
      if(r.ok&&r.body) return await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();
    } catch(e) { console.warn('GeoJSON comprimido no disponible; se utiliza el original.'); }
  }
  return d3.json(GEO_URL);
}
const SECTOR_URL = 'data/subtel_sector_2026/sector_snapshot_2026q3.csv';
const AGE_USE_URL = 'data/subtel_longitudinal/subtel_internet_use_by_age_2025.csv';
const FINANCE_URL = 'data/economics/telecom_financials_2024_2026.csv';

const indicators = {
  hogares_sin_internet_pct: { label: 'Hogares sin Internet', unit: '%', digits: 1, higherConcern: true },
  hogares_trampa_movil_pct: { label: 'Dependencia móvil', unit: '%', digits: 1, higherConcern: true },
  hogares_con_internet_fija_pct: { label: 'Internet fija', unit: '%', digits: 1, higherConcern: false },
  hogares_con_computador_pct: { label: 'Hogares con computador', unit: '%', digits: 1, higherConcern: false },
  hogares_rurales_pct: { label: 'Ruralidad de hogares', unit: '%', digits: 1, higherConcern: true },
  pct_hogares_con_mayores: { label: 'Hogares con personas mayores', unit: '%', digits: 1, higherConcern: true },
  pct_hogares_con_discapacidad: { label: 'Hogares con discapacidad', unit: '%', digits: 1, higherConcern: true },
  mobile_5g_operators_present_2025m03: { label: 'Operadores con registros 5G · mar 2025', unit: ' de 4', digits: 0, higherConcern: false },
  mobile_5g_point_records_2025m03: { label: 'Registros de red 5G · mar 2025', unit: '', digits: 0, higherConcern: false },
  mobile_4g_operators_present_2025m03: { label: 'Operadores con registros 4G · mar 2025', unit: ' de 4', digits: 0, higherConcern: false },
  mobile_4g_point_records_2025m03: { label: 'Registros de red 4G · mar 2025', unit: '', digits: 0, higherConcern: false },
  fixed_access_public_operators_present: { label: 'Operadores con trazado RedAcceso público', unit: '', digits: 0, higherConcern: false },
  subtel_fixed_residential_per_100_censo_households_2026m09: { label: 'Conexiones fijas residenciales por 100 hogares · sep 2026', unit: '', digits: 1, higherConcern: false },
  ookla_fixed_download_mbps_2026q3: { label: 'Ookla fijo Q3 2026 · descarga', unit: ' Mbps', digits: 1, higherConcern: false },
  ookla_mobile_download_mbps_2026q3: { label: 'Ookla móvil Q3 2026 · descarga', unit: ' Mbps', digits: 1, higherConcern: false },
  ookla_fixed_latency_ms_2026q3: { label: 'Ookla fijo Q3 2026 · latencia', unit: ' ms', digits: 1, higherConcern: true },
  ookla_mobile_latency_ms_2026q3: { label: 'Ookla móvil Q3 2026 · latencia', unit: ' ms', digits: 1, higherConcern: true },
};

const map = L.map('map', { zoomControl: true }).setView([-33.45, -70.65], 4);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 18,
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

let master = [];
let sector = [];
let ageUse = [];
let financials = [];
let byCode = new Map();
let geoLayer;
let selectedIndicator = 'ookla_mobile_download_mbps_2026q3';
let selectedCommuneCode = null;
let legend;

function n(v) {
  if (v === null || v === undefined || String(v).trim() === '') return null;
  const x = Number(v);
  return Number.isFinite(x) ? x : null;
}

function sum(field) {
  return d3.sum(master, d => n(d[field]) || 0);
}

function pct(num, den) {
  return den ? (num / den * 100) : null;
}

function formatValue(value, spec = indicators[selectedIndicator]) {
  if (n(value) === null) return 'N/D';
  return `${Number(value).toLocaleString('es-CL', { minimumFractionDigits: spec.digits, maximumFractionDigits: spec.digits })}${spec.unit}`;
}

function formatInt(value) {
  if (n(value) === null) return 'N/D';
  return Math.round(Number(value)).toLocaleString('es-CL');
}

function formatCompact(value) {
  const x = n(value);
  if (x === null) return 'N/D';
  return new Intl.NumberFormat('es-CL', { notation: 'compact', maximumFractionDigits: 2 }).format(x);
}

async function loadMaster() {
  try {
    const rows = await d3.csv(MASTER_INTEGRATED);
    document.getElementById('data-status').textContent = 'Maestro integrado · Censo/Atlas + SUBTEL 4G/5G/RedAcceso + Mineduc + Ookla Q3 2026';
    return rows;
  } catch (err) {
    const rows = await d3.csv(MASTER_BASE);
    document.getElementById('data-status').textContent = 'Maestro base · capas territoriales complementarias no disponibles';
    return rows;
  }
}

async function loadSector() {
  try {
    return await d3.csv(SECTOR_URL);
  } catch (err) {
    console.warn('No se pudo cargar el snapshot sectorial SUBTEL', err);
    return [];
  }
}

async function loadAgeUse() {
  try {
    return await d3.csv(AGE_USE_URL);
  } catch (err) {
    console.warn('No se pudo cargar el uso de Internet por edad SUBTEL 2025', err);
    return [];
  }
}

async function loadFinancials() {
  try {
    return await d3.csv(FINANCE_URL);
  } catch (err) {
    console.warn('No se pudieron cargar los resultados financieros', err);
    return [];
  }
}

function escapeFinanceText(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function financeNumber(value, fractionDigits = 0) {
  if (value === null || value === undefined || String(value).trim() === '') return 'N/D';
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 'N/D';
  return parsed.toLocaleString('es-CL', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}

const financeScopes = {
  chile_operations: 'Operaciones Chile',
  group_consolidated: 'Grupo consolidado · internacional',
  chile_revenue_segment: 'Ingresos Chile · sin EBITDA desagregado',
  southern_cone_segment: 'Cono Sur · Chile, Paraguay y Uruguay',
  chile_business_rating_adjusted: 'Chile · cifras ajustadas por S&P',
};
const financeEbitdaBases = {
  adjusted_company_reported: 'Ajustado · empresa',
  sp_global_ratings_adjusted: 'Ajustado · S&P',
  company_reported_excludes_ifrs15_16: 'Excluye IFRS 15/16',
  company_reported: 'Según reporte del emisor',
};

function renderFinancials() {
  const target = document.getElementById('finance-body');
  if (!target) return;
  if (!financials.length) {
    target.innerHTML = '<tr><td colspan="7">No hay resultados financieros disponibles.</td></tr>';
    return;
  }
  const view = document.getElementById('finance-filter')?.value || 'latest';
  let rows = [...financials];
  rows.sort((a, b) =>
    d3.descending(a.period_end, b.period_end) ||
    d3.ascending(a.company, b.company) ||
    d3.ascending(a.scope, b.scope)
  );
  if (view === 'latest') {
    const keys = new Set();
    rows = rows.filter(d => {
      const key = d.company + '|' + d.scope;
      if (keys.has(key)) return false;
      keys.add(key);
      return true;
    });
  }
  target.innerHTML = rows.map(d => {
    const caption = financeScopes[d.scope] || d.geography;
    const amount = financeNumber(d.revenue_clp_mm);
    const ebitda = financeNumber(d.ebitda_clp_mm);
    const margin = d.ebitda_margin_pct === '' ? 'N/D' : financeNumber(d.ebitda_margin_pct, 1) + '%';
    const capex = financeNumber(d.capex_clp_mm);
    const ebitdaBasis = financeEbitdaBases[d.ebitda_basis] || d.ebitda_basis;
    const safeURL = /^https:\/\/[a-z0-9.-]+\//i.test(d.source_url || '') ?
      escapeFinanceText(d.source_url) : null;
    const source = safeURL ?
      `<a href="${safeURL}" target="_blank" rel="noopener noreferrer" aria-label="Abrir fuente de ${escapeFinanceText(d.company)}">Ver fuente</a>` : 'N/D';
    return `<tr title="${escapeFinanceText(d.notes)}">
      <td><strong>${escapeFinanceText(d.company)}</strong><small>${escapeFinanceText(caption)}</small></td>
      <td>${escapeFinanceText(d.period)}</td>
      <td class="finance-num">${amount}</td>
      <td class="finance-num">${ebitda}<small>${escapeFinanceText(ebitdaBasis)}</small></td>
      <td class="finance-num">${margin}</td>
      <td class="finance-num">${capex}</td>
      <td>${source}</td>
    </tr>`;
  }).join('');
}

function setupFinanceFilter() {
  document.getElementById('finance-filter')?.addEventListener('change', renderFinancials);
}

function renderAgeUse() {
  const container = document.getElementById('age-use-bars');
  const gapEl = document.getElementById('age-use-gap');
  if (!container || !gapEl) return;

  const rows = ageUse
    .map(d => ({ ...d, age_order: Number(d.age_order), daily_use_pct: n(d.daily_use_pct) }))
    .filter(d => d.daily_use_pct !== null)
    .sort((a, b) => d3.ascending(a.age_order, b.age_order));

  if (!rows.length) {
    container.innerHTML = '<div class="age-empty">Sin datos disponibles</div>';
    gapEl.textContent = 'N/D';
    return;
  }

  container.innerHTML = rows.map(d => `
    <div class="age-row">
      <span class="age-label">${d.age_group}</span>
      <div class="age-track" aria-hidden="true"><span class="age-fill" style="width:${d.daily_use_pct}%"></span></div>
      <strong>${d.daily_use_pct.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</strong>
    </div>
  `).join('');

  const age3044 = rows.find(d => d.age_group === '30-44');
  const age60 = rows.find(d => d.age_group === '60+');
  if (age3044 && age60) {
    const gap = age3044.daily_use_pct - age60.daily_use_pct;
    gapEl.textContent = `${gap.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} pp`;
  } else {
    gapEl.textContent = 'N/D';
  }
}

function sectorValue(indicator) {
  const row = sector.find(d => d.indicator === indicator);
  return row ? n(row.value) : null;
}

function updateKPIs() {
  const households = sum('hogares_total');
  const validInternet = sum('hogares_validos_internet');
  const disconnected = sum('hogares_sin_internet_n');
  const fixed = sum('hogares_con_internet_fija_n');
  const computers = sum('hogares_con_computador_n');

  document.getElementById('kpi-households').textContent = formatInt(households);
  document.getElementById('kpi-disconnected').textContent = `${formatInt(disconnected)} · ${formatValue(pct(disconnected, validInternet), { digits: 1, unit: '%' })}`;
  document.getElementById('kpi-fixed').textContent = formatValue(pct(fixed, households), { digits: 1, unit: '%' });
  document.getElementById('kpi-computer').textContent = formatValue(pct(computers, households), { digits: 1, unit: '%' });
}

function updateSectorKPIs() {
  document.getElementById('kpi-sector-5g').textContent = formatCompact(sectorValue('accesses_5g'));
  document.getElementById('kpi-sector-fiber').textContent = formatValue(sectorValue('fiber_share_fixed_connections'), { digits: 1, unit: '%' });
  document.getElementById('kpi-sector-fixed-households').textContent = formatValue(sectorValue('fixed_household_penetration_national'), { digits: 1, unit: '%' });
  document.getElementById('kpi-sector-rural-fixed').textContent = formatValue(sectorValue('fixed_household_penetration_rural'), { digits: 1, unit: '%' });
}

function currentQuarter() {
  return document.getElementById('quarter-filter')?.value || '2026q3';
}
function quarterLabel(q) {
  return q.replace(/^(\d{4})q(\d)$/, 'Q$2 $1');
}
function observedTests(d, indicator = selectedIndicator) {
  const match = indicator.match(/^ookla_(fixed|mobile)_.*_(2026q[123])$/);
  return match && d ? n(d['ookla_'+match[1]+'_tests_'+match[2]]) : null;
}
function sampleValue(d, indicator) {
  if (!d) return null;
  const tests = observedTests(d, indicator);
  const min = Number(document.getElementById('tests-filter')?.value || 0);
  if (indicator.startsWith('ookla_') && (tests === null || tests <= 0 || tests < min)) return null;
  return n(d[indicator]);
}
function filteredValue(d) {
  if (!d) return null;
  const region = document.getElementById('region-filter')?.value || '';
  if (region && String(d.region) !== region) return null;
  return sampleValue(d, selectedIndicator);
}
function indicatorValues() {
  return master.map(filteredValue).filter(v => v !== null);
}
function rankedRows() {
  const order = document.getElementById('rank-order')?.value || 'concern';
  const descending = order === 'desc' || (order === 'concern' && indicators[selectedIndicator].higherConcern);
  return master.map(d => ({...d,_v:filteredValue(d)})).filter(d=>d._v!==null)
    .sort((a,b)=> (descending ? d3.descending(a._v,b._v):d3.ascending(a._v,b._v)) || String(a.comuna_nombre).localeCompare(String(b.comuna_nombre),'es'));
}
function shortRegion(name) {
  const x=String(name??'');
  if (/Libertador General Bernardo/i.test(x)) return "O’Higgins";
  if (/Ays[eé]n del General/i.test(x)) return "Aysén";
  if (/Magallanes y de la Ant/i.test(x)) return "Magallanes";
  if (/Metropolitana de Santiago/i.test(x)) return "Metropolitana";
  return x;
}
function setupMapViews() {
  const header=document.querySelector('#map')?.previousElementSibling;
  if(!header)return;
  const views=[
    ['Chile continental',[[-56.2,-76],[-17.3,-66]],4],
    ['Norte',[[-29.5,-72],[-17.3,-67]],7],
    ['Centro',[[-36,-73],[-29,-69]],8],
    ['RM / Gran Santiago',[[-33.67,-70.93],[-33.28,-70.42]],11],
    ['Sur',[[-44,-75],[-36,-70]],7],
    ['Austral',[[-56.2,-76],[-43.5,-66]],7],
    ['Rapa Nui',[[-27.22,-109.48],[-27.03,-109.23]],12],
    ['Juan Fernández',[[-33.82,-79.02],[-33.55,-78.7]],11]
  ];
  const group=document.createElement('div');group.className='map-views';group.setAttribute('role','group');group.setAttribute('aria-label','Encuadre geográfico');
  views.forEach(([label,bounds,maxZoom],i)=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-pressed',String(i===0));
    b.addEventListener('click',()=>{map.fitBounds(bounds,{maxZoom,padding:[12,12]});group.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));});group.append(b);
  });header.append(group);
  const scaleRow=document.createElement('div');scaleRow.className='map-scale-control';scaleRow.innerHTML='<label for="map-scale">Escala cromática</label><select id="map-scale"><option value="quantile">Cuantiles nacionales</option><option value="continuous">Intervalos iguales</option></select>';
  header.append(scaleRow);document.getElementById('map-scale').addEventListener('change',()=>renderMap(window.__geojson));renderMap(window.__geojson);
  map.fitBounds(views[0][1],{maxZoom:4,padding:[12,12]});
}
function setupFilters() {
  const region=document.getElementById('region-filter');
  const opts=[...new Map(master.map(d=>[String(d.region),d.region_nombre])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'es'));
  for(const [value,name] of opts) region.add(new Option(shortRegion(name),value));
  const dl=document.getElementById('communes-list');
  for(const d of master) {const o=document.createElement('option');o.value=d.comuna_nombre;dl.append(o);}
  const refresh=()=>{renderMap(window.__geojson);renderRanking();if(selectedCommuneCode!==null)updateDetail(selectedCommuneCode);renderComparison();};
  for(const id of ['region-filter','tests-filter','rank-order','rank-limit'])document.getElementById(id).addEventListener('change',refresh);
  region.addEventListener('change',()=>{
    if(!region.value){map.fitBounds([[-56.2,-76],[-17.3,-66]],{maxZoom:4,padding:[12,12]});return;}
    const layers=geoLayer.getLayers().filter(l=>String(byCode.get(Number(l.feature.properties.commune_code))?.region)===region.value);
    if(layers.length)map.fitBounds(L.featureGroup(layers).getBounds(),{maxZoom:10,padding:[24,24]});
    document.querySelectorAll('.map-views button').forEach(b=>b.setAttribute('aria-pressed','false'));
  });
  document.getElementById('quarter-filter').addEventListener('change',e=>{
    if(!selectedIndicator.startsWith('ookla_'))selectedIndicator='ookla_mobile_download_mbps_2026q3';
    selectedIndicator=selectedIndicator.replace(/2026q[123]$/,e.target.value);
    document.getElementById('indicator').value=selectedIndicator;refresh();
  });
  document.querySelectorAll('[data-metric]').forEach(b=>b.addEventListener('click',()=>{
    const q=document.getElementById('quarter-filter').value;
    selectedIndicator=b.dataset.metric.replace(/2026q3$/,q);document.getElementById('indicator').value=selectedIndicator;refresh();
  }));
  document.getElementById('export-filtered').addEventListener('click',()=>{
    const rows=rankedRows().map((d,i)=>({rank:i+1,commune_code:d.comuna,commune:d.comuna_nombre,region:d.region_nombre,indicator:selectedIndicator,value:d._v,unit:indicators[selectedIndicator].unit,period:selectedIndicator.match(/2026q[123]|2026m09|2025m03$/)?.[0] || 'ver metodología',tests:observedTests(d)??'',min_tests:selectedIndicator.startsWith('ookla_')?Number(document.getElementById('tests-filter').value):'',region_filter:document.getElementById('region-filter').value||'Chile'}));
    if(!rows.length)return;
    const a=document.createElement('a');const url=URL.createObjectURL(new Blob(['\uFEFF'+d3.csvFormat(rows)],{type:'text/csv;charset=utf-8'}));
    a.href=url;a.download=selectedIndicator+'_filtrado.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
}
for (const [key,spec] of Object.entries({...indicators})) if(key.endsWith('2026q3')) {
  for(const q of [1,2]) indicators[key.replace('2026q3','2026q'+q)]={...spec,label:spec.label.replace('Q3 2026','Q'+q+' 2026')};
}


function mapScaleValues() {
  // Keep the scale stable across regions for the same indicator, quarter and test threshold.
  return master.map(d => sampleValue(d, selectedIndicator)).filter(v => v !== null);
}
function mapState(d) {
  const region = document.getElementById('region-filter')?.value || '';
  if (d && region && String(d.region) !== region) return 'excluded';
  if (!d || n(d[selectedIndicator])===null) return 'missing';
  if (sampleValue(d, selectedIndicator)===null) return 'insufficient';
  return 'valid';
}
function makeScale() {
  const values=mapScaleValues().sort(d3.ascending);
  const [min,max]=d3.extent(values);
  const colors=indicators[selectedIndicator].higherConcern?['#f6e4d9','#e6bda8','#d49172','#b96546','#8e3828']:['#e3f0ed','#b2d6ce','#7bb6ae','#368a86','#164e63'];
  const mode=document.getElementById('map-scale')?.value||'quantile';
  if(!values.length){const f=()=> '#aebbc2';f.entries=[];f.description='Sin datos';return f;}
  if(min===max){const f=()=>colors[2];f.entries=[[min,max,colors[2]]];f.description='Valor constante';return f;}
  const raw=mode==='continuous'?d3.range(1,5).map(i=>min+(max-min)*i/5):d3.range(1,5).map(i=>d3.quantileSorted(values,i/5));
  const cuts=[...new Set(raw)].filter(v=>v>min&&v<max);
  const palette=Array.from({length:cuts.length+1},(_,i)=>colors[Math.round(4*i/Math.max(1,cuts.length))]);
  const f=d3.scaleThreshold(cuts,palette);
  const edges=[min,...cuts,max];f.entries=palette.map((color,i)=>[edges[i],edges[i+1],color]);f.description=mode==='continuous'?'Intervalos de igual amplitud':'Cuantiles nacionales (empates agrupados)';
  return f;
}
function updateLegend(scale) {
  if(legend)legend.remove();
  legend=L.control({position:'bottomright'});
  legend.onAdd=function(){
    const div=L.DomUtil.create('div','legend');
    const spec=indicators[selectedIndicator];
    const states='<div class="legend-row"><span class="legend-swatch" style="background:#aebbc2"></span>Sin información</div><div class="legend-row"><span class="legend-swatch" style="background:#e1c6a6;border:1px dotted #98734c"></span>Muestra insuficiente</div><div class="legend-row"><span class="legend-swatch" style="background:#f8f8f8;border:1px dashed #a6adb4"></span>Fuera de región</div><div class="legend-row"><span class="legend-swatch" style="background:white;border:2px solid #101d30"></span>Comuna seleccionada</div>';
    div.innerHTML='<strong>'+escapeFinanceText(spec.label)+'</strong>'+scale.entries.map(([lo,hi,color],i)=>'<div class="legend-row"><span class="legend-swatch" style="background:'+color+'"></span><span>'+formatValue(lo,spec)+(lo===hi?'':' – '+formatValue(hi,spec))+'</span></div>').join('')+'<div class="legend-row">'+scale.description+' · límites superiores exclusivos, salvo el último.</div>'+states;
    L.DomEvent.disableClickPropagation(div);L.DomEvent.disableScrollPropagation(div);return div;
  };
  legend.addTo(map);
}
function featureStyle(feature, scale) {
  const code=Number(feature.properties.commune_code),row=byCode.get(code),value=filteredValue(row),state=mapState(row),selected=code===selectedCommuneCode;
  return {color:selected?'#101d30':state==='excluded'?'#a6adb4':state==='insufficient'?'#98734c':'#fffefa',weight:selected?2.5:state==='insufficient'?1:0.65,dashArray:state==='excluded'?'2 3':state==='insufficient'?'1 3':null,opacity:1,fillOpacity:state==='excluded'?0.20:0.9,fillColor:state==='excluded'?'#f8f8f8':state==='missing'?'#aebbc2':state==='insufficient'?'#e1c6a6':scale(value)};
}

function popupHTML(code) {
  const d = byCode.get(Number(code));
  if (!d) return 'Sin datos comunales';
  const spec = indicators[selectedIndicator];
  return `
    <strong>${d.comuna_nombre}</strong><br>
    ${d.region_nombre}<br><br>
    ${spec.label}: <strong>${formatValue(filteredValue(d), spec)}</strong><br>
    ${mapState(d) === 'excluded' ? 'Fuera de la región seleccionada.<br>' : mapState(d) === 'missing' ? 'Sin información.<br>' : mapState(d)==='insufficient' ? 'Muestra insuficiente.<br>' : ''}
    ${selectedIndicator.startsWith('ookla_') ? 'Tests observados: '+formatInt(observedTests(d))+'<br>' : ''}
    Hogares: ${formatInt(d.hogares_total)}<br>
    Sin Internet: ${formatValue(n(d.hogares_sin_internet_pct), indicators.hogares_sin_internet_pct)}<br>
    Internet fija: ${formatValue(n(d.hogares_con_internet_fija_pct), indicators.hogares_con_internet_fija_pct)}<br>
    Registros 5G: ${formatInt(d.mobile_5g_point_records_2025m03)} · operadores: ${formatValue(n(d.mobile_5g_operators_present_2025m03), indicators.mobile_5g_operators_present_2025m03)}<br>
    Aulas Conectadas 2025: ${formatInt(d.mineduc_aulas_selected_establishments_2025)} seleccionados<br>
    RedAcceso público: ${formatInt(d.fixed_access_public_operators_present)} operadores/entidades con trazado<br>
    Computador: ${formatValue(n(d.hogares_con_computador_pct), indicators.hogares_con_computador_pct)}
  `;
}

function renderMap(geojson) {
  const scale = makeScale();
  if (geoLayer) geoLayer.remove();
  geoLayer = L.geoJSON(geojson, {
    style: f => featureStyle(f, scale),
    onEachFeature: (feature, layer) => {
      const code = Number(feature.properties.commune_code);
      layer.on('click', () => {
        selectedCommuneCode = code;
        layer.bindPopup(popupHTML(code)).openPopup();
        updateDetail(code);
        geoLayer.setStyle(f => featureStyle(f, scale));
      });
      layer.on('mouseover', () => layer.setStyle({ weight: code === selectedCommuneCode ? 3 : 2 }));
      layer.on('mouseout', () => geoLayer.resetStyle(layer));
    }
  }).addTo(map);
  updateLegend(scale);
}

function renderRanking() {
  const spec = indicators[selectedIndicator];
  const all=rankedRows();
  const limit=document.getElementById('rank-limit').value;
  const rows=limit==='all'?all:all.slice(0,Number(limit));
  const order=document.getElementById('rank-order').value;
  const maxValue=d3.max(all,d=>d._v)||0;
  document.getElementById('ranking-title').textContent=order==='desc'?'Mayor valor':order==='asc'?'Menor valor':spec.higherConcern?'Mayor presión observada':'Menor desempeño / disponibilidad';
  document.getElementById('ranking-subtitle').textContent=spec.label;
  const region = document.getElementById('region-filter').value;
  const universe = master.filter(d => !region || String(d.region) === region).length;
  const excluded = master.length - universe;
  document.getElementById('filter-status').textContent=all.length+' de '+universe+' comunas con datos válidos · '+rows.length+' en ranking · '+(universe-all.length)+' sin dato o bajo mínimo de tests'+(excluded?' · '+excluded+' fuera de región':'');
  document.getElementById('export-filtered').disabled=!all.length;
  document.getElementById('ranking-body').innerHTML = rows.map((d, i) => `
    <tr data-code="${d.comuna}" tabindex="0" aria-label="Ver ficha de ${escapeFinanceText(d.comuna_nombre)}">
      <td>${i + 1}</td>
      <td>${escapeFinanceText(d.comuna_nombre)}<br><small>${escapeFinanceText(shortRegion(d.region_nombre))}</small></td>
      <td class="value-cell">${formatValue(d._v, spec)}${selectedIndicator.startsWith('ookla_') ? '<br><small>'+formatInt(observedTests(d))+' tests</small>' : ''}${maxValue>0&&d._v>=0?'<span class="ranking-bar" aria-hidden="true"><i style="width:'+Math.min(100,100*d._v/maxValue)+'%"></i></span>':''}</td>
    </tr>
  `).join('') || '<tr><td colspan="3">No hay comunas con datos válidos para los filtros seleccionados.</td></tr>';

  document.querySelectorAll('#ranking-body tr[data-code]').forEach(tr => {
    tr.addEventListener('click', () => focusCommune(Number(tr.dataset.code)));
    tr.addEventListener('keydown', e => { if(e.key==='Enter'||e.key===' '){e.preventDefault();focusCommune(Number(tr.dataset.code));} });
  });
}

function updateDetail(code) {
  const d = byCode.get(Number(code));
  if (!d) return;
  document.getElementById('detail-title').textContent = `${d.comuna_nombre} · ${d.region_nombre}`;
  const q = currentQuarter();
  const label = quarterLabel(q);
  const items = [
    ['Indicador seleccionado · '+indicators[selectedIndicator].label, formatValue(filteredValue(d), indicators[selectedIndicator])],
    ['Hogares', formatInt(d.hogares_total)],
    ['Sin Internet', formatValue(n(d.hogares_sin_internet_pct), indicators.hogares_sin_internet_pct)],
    ['Dependencia móvil', formatValue(n(d.hogares_trampa_movil_pct), indicators.hogares_trampa_movil_pct)],
    ['Internet fija', formatValue(n(d.hogares_con_internet_fija_pct), indicators.hogares_con_internet_fija_pct)],
    ['Computador', formatValue(n(d.hogares_con_computador_pct), indicators.hogares_con_computador_pct)],
    ['Ruralidad', formatValue(n(d.hogares_rurales_pct), indicators.hogares_rurales_pct)],
    ['Mayores', formatValue(n(d.pct_hogares_con_mayores), indicators.pct_hogares_con_mayores)],
    ['Discapacidad', formatValue(n(d.pct_hogares_con_discapacidad), indicators.pct_hogares_con_discapacidad)],
    ['Registros 4G · mar 2025', formatInt(d.mobile_4g_point_records_2025m03)],
    ['Operadores 4G · mar 2025', formatValue(n(d.mobile_4g_operators_present_2025m03), indicators.mobile_4g_operators_present_2025m03)],
    ['Registros 5G · mar 2025', formatInt(d.mobile_5g_point_records_2025m03)],
    ['Operadores 5G · mar 2025', formatValue(n(d.mobile_5g_operators_present_2025m03), indicators.mobile_5g_operators_present_2025m03)],
    ['Aulas seleccionadas', formatInt(d.mineduc_aulas_selected_establishments_2025)],
    ['Aulas seleccionadas rurales', formatInt(d.mineduc_aulas_selected_rural_establishments_2025)],
    ['Aulas lista de espera', formatInt(d.mineduc_aulas_waitlist_establishments_2025)],
    ['Matrícula en seleccionados', formatInt(d.mineduc_aulas_selected_enrollment_2025)],
    ['Fijo residencial / 100 hogares', formatValue(n(d.subtel_fixed_residential_per_100_censo_households_2026m09), indicators.subtel_fixed_residential_per_100_censo_households_2026m09)],
    ['Conexiones fijas residenciales', formatInt(d.subtel_fixed_connections_residential_2026m09)],
    ['Operadores RedAcceso público', formatInt(d.fixed_access_public_operators_present)],
    ['Capas RedAcceso públicas', formatInt(d.fixed_access_public_layers_present)],
    ['Ookla fijo · '+label, formatValue(sampleValue(d,'ookla_fixed_download_mbps_'+q), indicators['ookla_fixed_download_mbps_'+q])],
    ['Ookla móvil · '+label, formatValue(sampleValue(d,'ookla_mobile_download_mbps_'+q), indicators['ookla_mobile_download_mbps_'+q])],
    ['Tests fijo · '+label, formatInt(d['ookla_fixed_tests_'+q])],
    ['Tests móvil · '+label, formatInt(d['ookla_mobile_tests_'+q])],
  ];
  document.getElementById('detail-grid').innerHTML = items.map(([label, value]) =>
    `<div class="detail-item"><span>${label}</span><strong>${value}</strong></div>`
  ).join('');
}

function focusCommune(code) {
  selectedCommuneCode = code;
  const d = byCode.get(code);
  if (!d) return;
  updateDetail(code);
  if (geoLayer) {
    geoLayer.eachLayer(layer => {
      if (Number(layer.feature.properties.commune_code) === code) {
        map.fitBounds(layer.getBounds(), { maxZoom: 9, padding: [20, 20] });
        layer.bindPopup(popupHTML(code)).openPopup();
      }
    });
    const scale = makeScale();
    geoLayer.setStyle(f => featureStyle(f, scale));
  }
}

function populateIndicatorSelect() {
  const select = document.getElementById('indicator');
  select.innerHTML = Object.entries(indicators).map(([key, spec]) => `<option value="${key}">${spec.label}</option>`).join('');
  select.value = selectedIndicator;
  select.addEventListener('change', () => {
    selectedIndicator = select.value;
    const q=selectedIndicator.match(/2026q[123]$/);
    if(q)document.getElementById('quarter-filter').value=q[0];
    renderMap(window.__geojson);
    renderRanking();
    if(selectedCommuneCode!==null)updateDetail(selectedCommuneCode);
    renderComparison();
  });
}

function referenceValue(rows, key) {
  // Averages are explicitly of eligible communes; never compare national totals with a commune.
  const valid=rows.map(d=>({d,v:sampleValue(d,key)})).filter(x=>x.v!==null);
  if(!valid.length)return {value:null,n:0,tests:null,method:'Sin datos válidos'};
  if(key.startsWith('ookla_')){
    const total=d3.sum(valid,x=>observedTests(x.d,key));
    return {value:total?d3.sum(valid,x=>x.v*observedTests(x.d,key))/total:null,n:valid.length,tests:total,method:'Media ponderada por tests de las comunas elegibles'};
  }
  return {value:d3.mean(valid,x=>x.v),n:valid.length,tests:null,method:'Media simple de comunas elegibles (no tasa de hogares ni total país)'};
}
const compareIds=['compare-a','compare-b','compare-c'];
function comparisonRows(){
  return compareIds.map(id=>byCode.get(Number(document.getElementById(id)?.value))).filter(Boolean);
}
function comparisonState(){
  const p=new URLSearchParams();
  p.set('indicador',selectedIndicator);
  for(const [id,key] of [['region-filter','region'],['tests-filter','tests'],['quarter-filter','trimestre'],['rank-order','orden'],['map-scale','escala'],['rank-limit','filas']])p.set(key,document.getElementById(id).value);
  compareIds.forEach((id,i)=>{const value=document.getElementById(id)?.value;if(value)p.set('comuna'+(i+1),value);});
  return p;
}
function restoreComparisonState(){
  const p=new URLSearchParams(location.search);
  if(!p.has('indicador')&&!p.has('comuna1'))return;
  const set=(id,key)=>{const el=document.getElementById(id),v=p.get(key);if(v!==null&&[...el.options].some(o=>o.value===v))el.value=v;};
  set('quarter-filter','trimestre');set('tests-filter','tests');set('region-filter','region');set('rank-order','orden');set('map-scale','escala');set('rank-limit','filas');
  if(Object.hasOwn(indicators,p.get('indicador'))){selectedIndicator=p.get('indicador');document.getElementById('indicator').value=selectedIndicator;const q=selectedIndicator.match(/\d{4}q[1-4]$/);if(q)document.getElementById('quarter-filter').value=q[0];}
  compareIds.forEach((id,i)=>set(id,'comuna'+(i+1)));
  renderMap(window.__geojson);renderRanking();if(selectedCommuneCode!==null)updateDetail(selectedCommuneCode);
}
function setupComparison() {
  const detail=document.querySelector('.panel.detail');
  if(!detail||document.getElementById('territorial-comparison'))return;
  const section=document.createElement('section');section.className='panel detail';section.id='territorial-comparison';
  section.innerHTML='<h2>Comparador territorial</h2><p>Compara hasta tres comunas con el mismo indicador y período. El comparador respeta el mínimo de tests, no el filtro regional del mapa. Las referencias se calculan sobre comunas elegibles.</p><div class="toolbar-group">'+compareIds.map((id,i)=>'<div><label for="'+id+'">Comuna '+String.fromCharCode(65+i)+(i===2?' (opcional)':'')+'</label><select id="'+id+'"></select></div>').join('')+'</div><div class="quick-actions"><button id="compare-current" type="button">Usar comuna seleccionada como A</button><button id="compare-share" type="button">Copiar enlace de comparación</button><button id="compare-export" type="button">Descargar comparación CSV</button></div><p id="comparison-status" class="status" aria-live="polite"></p><div id="comparison-visual" class="comparison-visual"></div><div id="comparison-result" class="detail-grid"></div><p id="comparison-feedback" role="status"></p>';
  detail.after(section);
  const rows=[...master].sort((a,b)=>String(a.comuna_nombre).localeCompare(String(b.comuna_nombre),'es'));
  for(const id of compareIds){const el=document.getElementById(id);el.add(new Option('Seleccionar comuna',''));for(const d of rows)el.add(new Option(d.comuna_nombre+' · '+shortRegion(d.region_nombre),String(Number(d.comuna))));el.addEventListener('change',renderComparison);}
  document.getElementById('compare-a').value=String(selectedCommuneCode??'');
  const defaultB=master.find(d=>Number(d.comuna)===5101&&Number(d.comuna)!==selectedCommuneCode);
  if(defaultB)document.getElementById('compare-b').value=String(Number(defaultB.comuna));
  document.getElementById('compare-current').onclick=()=>{document.getElementById('compare-a').value=String(selectedCommuneCode??'');renderComparison();};
  document.getElementById('compare-share').onclick=async()=>{const u=new URL(location.href);for(const k of ['comuna1','comuna2','comuna3'])u.searchParams.delete(k);for(const [k,v] of comparisonState())u.searchParams.set(k,v);u.hash='territorial-comparison';try{await navigator.clipboard.writeText(u.href);document.getElementById('comparison-feedback').textContent='Enlace copiado.';}catch{document.getElementById('comparison-feedback').textContent=u.href;}};
  document.getElementById('compare-export').onclick=()=>{const rows=comparisonRows();if(!rows.length)return;const ref=referenceValue(master,selectedIndicator);const spec=indicators[selectedIndicator];const data=rows.map(d=>{const v=sampleValue(d,selectedIndicator),reg=referenceValue(master.filter(x=>x.region===d.region),selectedIndicator);return {comuna:String(d.comuna).padStart(5,'0'),nombre:d.comuna_nombre,indicador:selectedIndicator,unidad:spec.unit,valor:v??'',tests:observedTests(d)??'',min_tests:document.getElementById('tests-filter').value,referencia_comunal_chile:ref.value??'',comunas_referencia:ref.n,metodo:ref.method,referencia_comunal_regional:reg.value??'',comunas_referencia_regional:reg.n};});const url=URL.createObjectURL(new Blob(['\uFEFF'+d3.csvFormat(data)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='comparacion_'+selectedIndicator+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  restoreComparisonState();renderComparison();
}
function renderComparison() {
  const result=document.getElementById('comparison-result');if(!result)return;
  const status=document.getElementById('comparison-status'),rows=comparisonRows(),spec=indicators[selectedIndicator];result.replaceChildren();
  document.getElementById('comparison-visual').replaceChildren();
  status.textContent=spec.label;
  const validSelection=rows.length>=2&&new Set(rows.map(d=>Number(d.comuna))).size===rows.length;
  document.getElementById('compare-export').disabled=!validSelection;
  if(!validSelection){status.textContent+=' · Selecciona dos o tres comunas distintas.';return;}
  const ref=referenceValue(master,selectedIndicator);
  const deltaSpec={...spec,unit:spec.unit==='%'?' pp':spec.unit===' de 4'?' operadores':spec.unit};
  const delta=(a,b)=>a===null||b===null?'N/D':(a-b>0?'+':'')+formatValue(a-b,deltaSpec);
  const add=(label,value,note)=>{const div=document.createElement('div');div.className='detail-item';const l=document.createElement('span');l.textContent=label;const v=document.createElement('strong');v.textContent=value;div.append(l,v);if(note){const n=document.createElement('small');n.textContent=note;div.append(n);}result.append(div);};
  add('Referencia comunal Chile',formatValue(ref.value,spec),ref.method+' · '+ref.n+' comunas'+(ref.tests!==null?' · '+formatInt(ref.tests)+' tests':''));
  const vals=rows.map(d=>sampleValue(d,selectedIndicator));
  renderComparisonVisual(rows,vals,ref,spec);
  rows.forEach((d,i)=>{const region=referenceValue(master.filter(x=>x.region===d.region),selectedIndicator);add(d.comuna_nombre+' · '+shortRegion(d.region_nombre),formatValue(vals[i],spec),(selectedIndicator.startsWith('ookla_')?formatInt(observedTests(d))+' tests · ':'')+'vs. ref. Chile: '+delta(vals[i],ref.value)+' · vs. ref. regional: '+delta(vals[i],region.value));});
  for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){const v=vals[i],b=vals[j];add('Diferencia '+String.fromCharCode(65+i)+' − '+String.fromCharCode(65+j),delta(v,b),v!==null&&b!==null&&b!==0?'Relativa sobre '+String.fromCharCode(65+j)+': '+((v-b)/b>0?'+':'')+formatValue(100*(v-b)/b,{digits:1,unit:'%'}):'Diferencia relativa no calculable.');}
}

function renderComparisonVisual(rows,vals,ref,spec){
  const el=document.getElementById('comparison-visual'),entries=rows.map((d,i)=>({name:d.comuna_nombre,value:vals[i],color:['#087e78','#49738c','#a8432b'][i]}));
  const valid=entries.filter(d=>d.value!==null);
  if(!valid.length)return;
  const nums=valid.map(d=>d.value);if(ref.value!==null)nums.push(ref.value);
  const lo=Math.min(0,...nums),hi=Math.max(0,...nums),span=hi-lo||1,position=v=>(v-lo)/span*100;
  const title=document.createElement('h3');title.textContent='Posición relativa de las comunas';el.append(title);
  const intro=document.createElement('p');intro.textContent='Referencia comunal Chile: '+formatValue(ref.value,spec)+' · '+ref.n+' comunas elegibles';el.append(intro);
  for(const d of entries){
    const line=document.createElement('div');line.className='compare-plot-row';
    const label=document.createElement('span');label.textContent=d.name;
    const track=document.createElement('div');track.className='compare-plot-track';track.setAttribute('aria-hidden','true');
    if(d.value!==null){const bar=document.createElement('span');bar.className='compare-plot-bar';bar.style.left=Math.min(position(0),position(d.value))+'%';bar.style.width=Math.abs(position(d.value)-position(0))+'%';bar.style.background=d.color;track.append(bar);}
    if(ref.value!==null){const mark=document.createElement('span');mark.className='compare-plot-ref';mark.style.left=position(ref.value)+'%';track.append(mark);}
    const value=document.createElement('strong');value.textContent=formatValue(d.value,spec);line.append(label,track,value);el.append(line);
  }
  const key=document.createElement('p');key.className='compare-plot-key';key.textContent='Línea discontinua: referencia Chile. Eje desde '+formatValue(lo,spec)+' hasta '+formatValue(hi,spec)+'.';el.append(key);
  renderComparisonHistory(el,rows,spec);
}

function renderComparisonHistory(el,rows,spec){
  if(!selectedIndicator.startsWith('ookla_'))return;
  const base=selectedIndicator.replace(/\d{4}q[1-4]$/,'');
  const periods=Object.keys(master[0]||{}).filter(k=>k.startsWith(base)&&/^\d{4}q[1-4]$/.test(k.slice(base.length))).map(k=>k.slice(base.length)).sort();
  if(periods.length<2)return;
  const series=rows.map((row,i)=>({name:row.comuna_nombre,color:['#087e78','#49738c','#a8432b'][i],values:periods.map(p=>sampleValue(row,base+p))}));
  const refs=periods.map(p=>referenceValue(master,base+p));
  series.push({name:'Referencia Chile',color:'#101d30',dash:true,values:refs.map(r=>r.value)});
  const values=series.flatMap(s=>s.values).filter(v=>v!==null&&Number.isFinite(v));
  if(!values.length)return;
  const box=document.createElement('section');box.className='compare-history';
  const metric=spec.label.replace(/\s+Q[1-4]\s+\d{4}/,'');
  const heading=document.createElement('h3');heading.textContent='Trayectoria trimestral';box.append(heading);
  const subtitle=document.createElement('p');subtitle.className='history-metric';subtitle.textContent=metric+' ('+spec.unit.trim()+')';box.append(subtitle);
  const note=document.createElement('p');note.textContent='Mismo indicador y mínimo de tests ('+document.getElementById('tests-filter').value+'). Cada trimestre tiene su propio universo de comunas elegibles; los segmentos ausentes no se interpolan.';box.append(note);
  const legend=document.createElement('div');legend.className='history-legend';
  for(const s of series){const item=document.createElement('span'),mark=document.createElement('i');mark.style.borderTop='3px '+(s.dash?'dashed':'solid')+' '+s.color;item.append(mark,document.createTextNode(s.name));legend.append(item);}box.append(legend);
  const W=Math.max(280,Math.min(850,el.clientWidth-40)),H=245,m={left:46,right:20,top:14,bottom:36};
  const x=d3.scalePoint().domain(periods).range([m.left,W-m.right]),y=d3.scaleLinear().domain([Math.min(0,...values),Math.max(...values,1)]).nice().range([H-m.bottom,m.top]);
  const svg=d3.select(box).append('svg').attr('viewBox','0 0 '+W+' '+H).attr('role','img').attr('aria-label','Trayectoria trimestral de '+series.map(s=>s.name).join(', '));
  svg.append('g').attr('transform','translate('+m.left+',0)').call(d3.axisLeft(y).ticks(4).tickSize(-(W-m.left-m.right)).tickFormat(v=>Number(v).toLocaleString('es-CL'))).call(g=>g.select('.domain').remove()).call(g=>g.selectAll('line').attr('stroke','#cdd9d5'));
  const tickPeriods=periods.filter((p,i)=>i===0||i===periods.length-1||i%Math.max(1,Math.ceil(periods.length/4))===0);
  svg.append('g').attr('transform','translate(0,'+(H-m.bottom)+')').call(d3.axisBottom(x).tickValues(tickPeriods).tickFormat(p=>p.slice(-1)+'T '+p.slice(2,4)).tickSize(0).tickPadding(10));
  for(const s of series){
    const data=periods.map((p,i)=>({p,v:s.values[i]}));
    svg.append('path').datum(data).attr('fill','none').attr('stroke',s.color).attr('stroke-width',2.5).attr('stroke-dasharray',s.dash?'5 4':null).attr('d',d3.line().defined(d=>d.v!==null).x(d=>x(d.p)).y(d=>y(d.v)));
    svg.selectAll(null).data(data.filter(d=>d.v!==null)).enter().append('circle').attr('cx',d=>x(d.p)).attr('cy',d=>y(d.v)).attr('r',3.5).attr('fill',s.color).append('title').text(d=>s.name+' · '+d.p+' · '+formatValue(d.v,spec));
  }
  const detail=document.createElement('details');detail.className='chart-data';const summary=document.createElement('summary');summary.textContent='Consultar trayectoria y universo por trimestre';detail.append(summary);
  const table=document.createElement('table');const head=table.createTHead().insertRow();
  for(const name of ['Trimestre',...series.map(s=>s.name),'Comunas ref.']){const th=document.createElement('th');th.scope='col';th.textContent=name;head.append(th);}
  const body=table.createTBody();periods.forEach((p,i)=>{const tr=body.insertRow();for(const v of [p,...series.map(s=>formatValue(s.values[i],spec)),String(refs[i].n)])tr.insertCell().textContent=v;});
  const wrap=document.createElement('div');wrap.className='chart-data-scroll';wrap.append(table);detail.append(wrap);box.append(detail);el.append(box);
  // Capture the same selected communes and threshold used in the rendered series.
  const threshold=document.getElementById('tests-filter').value;
  const exportTitle='Trayectoria trimestral · '+metric+' ('+spec.unit.trim()+')';
  const exportNote=periods[0]+' — '+periods.at(-1)+' · Mínimo '+threshold+' tests por comuna y trimestre. Referencia Chile ponderada por tests de comunas elegibles; el universo varía por trimestre. Mediciones voluntarias, no representativas de toda la población.';
  const attach=()=>{if(box.isConnected&&typeof window.TechScopeChartExport==='function'&&!box.querySelector('.chart-export-actions'))window.TechScopeChartExport(box,svg.node(),exportTitle,'Fuente: Ookla Open Data / maestro comunal integrado de TechScope Chile.',exportNote,{legend:series,stem:'techscope-trayectoria-'+base.replace(/_$/,'')});};
  if(window.TechScopeChartExport)attach();else window.addEventListener('techscope-chart-export-ready',attach,{once:true});
  const csv=document.createElement('button');csv.type='button';csv.className='history-csv';csv.textContent='Descargar trayectoria CSV';
  csv.onclick=()=>{
    const records=periods.flatMap((p,i)=>rows.map((row,j)=>({periodo:p,comuna:String(row.comuna).padStart(5,'0'),nombre:row.comuna_nombre,indicador:base+p,unidad:spec.unit.trim(),valor:series[j].values[i]??'',tests:observedTests(row,base+p)??'',min_tests:threshold,referencia_comunal_chile:refs[i].value??'',comunas_referencia:refs[i].n,tests_referencia:refs[i].tests??'',metodo_referencia:refs[i].method})));
    const url=URL.createObjectURL(new Blob(['\uFEFF'+d3.csvFormat(records)],{type:'text/csv;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download='techscope-trayectoria.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };box.append(csv);
}

function setupSearch() {
  const input = document.getElementById('commune-search');
  input.addEventListener('change', () => {
    const q = input.value.trim().toLocaleLowerCase('es-CL');
    const match = master.find(d => d.comuna_nombre.toLocaleLowerCase('es-CL') === q) ||
      master.find(d => d.comuna_nombre.toLocaleLowerCase('es-CL').includes(q));
    if (match) focusCommune(Number(match.comuna));
  });
}

async function init() {
  try {
    const [rows, geojson, sectorRows, ageRows, financialRows] = await Promise.all([loadMaster(), loadGeo(), loadSector(), loadAgeUse(), loadFinancials()]);
    master = rows;
    sector = sectorRows;
    ageUse = ageRows;
    financials = financialRows;
    byCode = new Map(master.map(d => [Number(d.comuna), d]));
    window.__geojson = geojson;
    populateIndicatorSelect();
    setupFilters();
    setupSearch();
    updateKPIs();
    updateSectorKPIs();
    renderAgeUse();
    setupFinanceFilter();
    renderFinancials();
    renderMap(geojson);
    setupMapViews();
    renderRanking();
    const first = master.find(d => d.comuna_nombre === 'Santiago') || master[0];
    if (first) { selectedCommuneCode=Number(first.comuna); updateDetail(selectedCommuneCode); }
    setupComparison();
  } catch (err) {
    console.error(err);
    document.getElementById('data-status').textContent = `Error cargando datos: ${err.message}`;
  }
}

init();
