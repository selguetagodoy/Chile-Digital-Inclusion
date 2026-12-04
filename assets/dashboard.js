const MASTER_INTEGRATED = 'data/communal_master/chile_digital_inclusion_communes_2026_integrated.csv';
const MASTER_BASE = 'data/communal_master/chile_digital_inclusion_communes_2026.csv';
const GEO_URL = 'geo/chile_communes.geojson';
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
  return sampleValue(d, selectedIndicator) === null ? 'missing' : 'valid';
}
function makeScale() {
  const values = mapScaleValues();
  const extent = d3.extent(values);
  if (!Number.isFinite(extent[0])) return () => '#cfd5dc';
  if (extent[0] === extent[1]) return () => '#517b93';
  const spec = indicators[selectedIndicator];
  const interpolator = spec.higherConcern ? d3.interpolateOrRd : d3.interpolateBlues;
  return d3.scaleSequential(interpolator).domain(extent);
}

function updateLegend(scale) {
  if (legend) legend.remove();
  legend = L.control({ position: 'bottomright' });
  legend.onAdd = function () {
    const div = L.DomUtil.create('div', 'legend');
    const values = mapScaleValues();
    const [min, max] = d3.extent(values);
    const spec = indicators[selectedIndicator];
    const states = '<div class="legend-row"><span class="legend-swatch" style="background:#cfd5dc"></span>N/D o bajo mínimo de tests</div><div class="legend-row"><span class="legend-swatch" style="background:#f8f8f8;border:1px dashed #a6adb4"></span>Fuera de región</div><div class="legend-row"><span class="legend-swatch" style="background:white;border:2px solid #17324d"></span>Comuna seleccionada</div>';
    if (!values.length) { div.innerHTML = "Sin datos para los filtros"+states; return div; }
    const steps = min === max ? [min] : d3.range(5).map(i => min + (max - min) * i / 4);
    div.innerHTML = `<strong>${spec.label}</strong>` + steps.map(v =>
      `<div class="legend-row"><span class="legend-swatch" style="background:${scale(v)}"></span><span>${formatValue(v, spec)}</span></div>`
    ).join('') + '<div class="legend-row">Escala nacional · mismo período y mínimo de tests</div>' + states;
    return div;
  };
  legend.addTo(map);
}

function featureStyle(feature, scale) {
  const code = Number(feature.properties.commune_code);
  const row = byCode.get(code);
  const value = filteredValue(row);
  const state = mapState(row);
  const selected = code === selectedCommuneCode;
  return {
    color: selected ? '#17324d' : state === 'excluded' ? '#a6adb4' : '#ffffff',
    weight: selected ? 3 : 0.7,
    dashArray: state === 'excluded' && !selected ? '2 3' : null,
    opacity: 1,
    fillOpacity: state === 'excluded' ? 0.20 : 0.85,
    fillColor: state === 'excluded' ? '#f8f8f8' : state === 'missing' ? '#cfd5dc' : scale(value),
  };
}

function popupHTML(code) {
  const d = byCode.get(Number(code));
  if (!d) return 'Sin datos comunales';
  const spec = indicators[selectedIndicator];
  return `
    <strong>${d.comuna_nombre}</strong><br>
    ${d.region_nombre}<br><br>
    ${spec.label}: <strong>${formatValue(filteredValue(d), spec)}</strong><br>
    ${mapState(d) === 'excluded' ? 'Fuera de la región seleccionada.<br>' : mapState(d) === 'missing' ? 'Sin dato o bajo el mínimo de tests.<br>' : ''}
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

function setupComparison() {
  const detail = document.querySelector('.panel.detail');
  if (!detail || document.getElementById('territorial-comparison')) return;
  const section = document.createElement('section');
  section.className='panel detail';
  section.id='territorial-comparison';
  section.style.marginTop='18px';
  section.innerHTML='<h2>Comparador territorial</h2><p>Selecciona dos comunas para comparar el mismo indicador y período. La comparación admite comunas de regiones distintas; respeta el mínimo de tests, no el filtro regional del mapa.</p><div class="toolbar-group"><div><label for="compare-a">Comuna A</label><select id="compare-a"></select></div><div><label for="compare-b">Comuna B</label><select id="compare-b"></select></div><div><button id="compare-current" type="button">Usar comuna seleccionada como A</button></div></div><p id="comparison-status" class="status" aria-live="polite"></p><div id="comparison-result" class="detail-grid"></div>';
  detail.after(section);
  const rows = [...master].sort((a,b)=>String(a.comuna_nombre).localeCompare(String(b.comuna_nombre),'es'));
  for (const id of ['compare-a','compare-b']) {
    const select=document.getElementById(id);
    select.add(new Option('Seleccionar comuna',''));
    for(const d of rows) select.add(new Option(d.comuna_nombre+' · '+d.region_nombre,String(Number(d.comuna))));
    select.addEventListener('change',renderComparison);
  }
  document.getElementById('compare-a').value=String(selectedCommuneCode??'');
  document.getElementById('compare-current').addEventListener('click',()=>{
    document.getElementById('compare-a').value=String(selectedCommuneCode??'');
    renderComparison();
  });
  renderComparison();
}
function renderComparison() {
  const result=document.getElementById('comparison-result');
  if(!result)return;
  const status=document.getElementById('comparison-status');
  const a=byCode.get(Number(document.getElementById('compare-a').value));
  const b=byCode.get(Number(document.getElementById('compare-b').value));
  result.replaceChildren();
  const spec=indicators[selectedIndicator];
  status.textContent=spec.label;
  if(!a||!b){status.textContent+=' · Selecciona dos comunas.';return;}
  if(Number(a.comuna)===Number(b.comuna)){status.textContent+=' · Selecciona dos comunas diferentes.';return;}
  const va=sampleValue(a,selectedIndicator), vb=sampleValue(b,selectedIndicator);
  const add=(label,value,note)=>{
    const div=document.createElement('div');div.className='detail-item';
    const l=document.createElement('span');l.textContent=label;
    const v=document.createElement('strong');v.textContent=value;
    div.append(l,v);
    if(note){const n=document.createElement('small');n.textContent=note;div.append(n);}
    result.append(div);
  };
  for(const [d,v] of [[a,va],[b,vb]]) add(d.comuna_nombre+' · '+d.region_nombre,formatValue(v,spec),selectedIndicator.startsWith('ookla_')?formatInt(observedTests(d))+' tests observados':'');
  const delta=va===null||vb===null?null:va-vb;
  const deltaSpec={...spec,unit:spec.unit==='%'?' pp':spec.unit===' de 4'?' operadores':spec.unit};
  add('Diferencia A − B',delta===null?'N/D':(delta>0?'+':'')+formatValue(delta,deltaSpec),delta===null?'Datos insuficientes para comparar.':'Diferencia absoluta en la unidad del indicador.');
  if(delta!==null&&vb>0) {const relative=delta/vb*100;add('Diferencia relativa A / B',(relative>0?'+':'')+formatValue(relative,{digits:1,unit:'%'}),'Base de comparación: comuna B.');}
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
    const [rows, geojson, sectorRows, ageRows, financialRows] = await Promise.all([loadMaster(), d3.json(GEO_URL), loadSector(), loadAgeUse(), loadFinancials()]);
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
