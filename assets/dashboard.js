/* Chile Digital Inclusion · explorador territorial (TechScope Chile).
 * Data contract: chile_digital_inclusion_communes_2026_integrated.csv (346 comunas)
 * and chile_communes.geojson (345 polígonos; Antártica 12202 sin geometría).
 * The map loads the web-simplified derivative chile_communes_web.geojson and
 * falls back to the analytical layer if it is unavailable.
 */
const MASTER_INTEGRATED = 'data/communal_master/chile_digital_inclusion_communes_2026_integrated.csv';
const MASTER_BASE = 'data/communal_master/chile_digital_inclusion_communes_2026.csv';
const GEO_URL = 'geo/chile_communes_web.geojson';
const GEO_FALLBACK_URL = 'geo/chile_communes.geojson';
const SECTOR_URL = 'data/subtel_sector_2026/sector_snapshot_2026q3.csv';
const AGE_USE_URL = 'data/subtel_longitudinal/subtel_internet_use_by_age_2025.csv';
const FINANCE_URL = 'data/economics/telecom_financials_2024_2026.csv';
const QUARTERS = ['2026q1', '2026q2', '2026q3'];
const LATEST_Q = QUARTERS[QUARTERS.length - 1];
const PREVIOUS_Q = { '2026q1': '2025q4', '2026q2': '2026q1', '2026q3': '2026q2' };
const DELTA_KEY = { '2026q1': 'q4_to_q1', '2026q2': 'q1_to_q2', '2026q3': 'q2_to_q3' };

const CENSO = { source: 'Censo 2024 · capa Atlas', period: '2024' };
const RED = { source: 'SUBTEL · registros públicos de red', period: 'mar 2025' };
const indicators = {
  hogares_sin_internet_pct: { group: 'Acceso y hogares', label: 'Hogares sin Internet', unit: '%', digits: 1, higherConcern: true, ...CENSO },
  hogares_trampa_movil_pct: { group: 'Acceso y hogares', label: 'Dependencia móvil (proxy)', unit: '%', digits: 1, higherConcern: true, ...CENSO },
  hogares_con_internet_fija_pct: { group: 'Acceso y hogares', label: 'Hogares con Internet fija', unit: '%', digits: 1, higherConcern: false, ...CENSO },
  hogares_con_computador_pct: { group: 'Acceso y hogares', label: 'Hogares con computador', unit: '%', digits: 1, higherConcern: false, ...CENSO },
  hogares_rurales_pct: { group: 'Contexto social', label: 'Ruralidad de hogares', unit: '%', digits: 1, higherConcern: true, ...CENSO },
  pct_hogares_con_mayores: { group: 'Contexto social', label: 'Hogares con personas mayores', unit: '%', digits: 1, higherConcern: true, ...CENSO },
  pct_hogares_con_discapacidad: { group: 'Contexto social', label: 'Hogares con discapacidad', unit: '%', digits: 1, higherConcern: true, ...CENSO },
  mobile_5g_operators_present_2025m03: { group: 'Infraestructura', label: 'Operadores con registros 5G · mar 2025', unit: ' de 4', digits: 0, higherConcern: false, zeroClass: true, ...RED },
  mobile_5g_point_records_2025m03: { group: 'Infraestructura', label: 'Registros de red 5G · mar 2025', unit: '', digits: 0, higherConcern: false, zeroClass: true, ...RED },
  mobile_4g_operators_present_2025m03: { group: 'Infraestructura', label: 'Operadores con registros 4G · mar 2025', unit: ' de 4', digits: 0, higherConcern: false, zeroClass: true, ...RED },
  mobile_4g_point_records_2025m03: { group: 'Infraestructura', label: 'Registros de red 4G · mar 2025', unit: '', digits: 0, higherConcern: false, zeroClass: true, ...RED },
  fixed_access_public_operators_present: { group: 'Infraestructura', label: 'Operadores con trazado RedAcceso público', unit: '', digits: 0, higherConcern: false, zeroClass: true, source: 'SUBTEL · RedAcceso', period: 'capa pública vigente' },
  subtel_fixed_residential_per_100_censo_households_2026m09: { group: 'Infraestructura', label: 'Conexiones fijas residenciales por 100 hogares · sep 2026', unit: '', digits: 1, higherConcern: false, zeroClass: true, source: 'SUBTEL / Censo 2024', period: 'sep 2026' },
};
const OOKLA_BASE = {
  ookla_mobile_download_mbps: { label: 'Ookla móvil · descarga', unit: ' Mbps', digits: 1, higherConcern: false },
  ookla_mobile_upload_mbps: { label: 'Ookla móvil · subida', unit: ' Mbps', digits: 1, higherConcern: false },
  ookla_mobile_latency_ms: { label: 'Ookla móvil · latencia', unit: ' ms', digits: 1, higherConcern: true },
  ookla_fixed_download_mbps: { label: 'Ookla fijo · descarga', unit: ' Mbps', digits: 1, higherConcern: false },
  ookla_fixed_upload_mbps: { label: 'Ookla fijo · subida', unit: ' Mbps', digits: 1, higherConcern: false },
  ookla_fixed_latency_ms: { label: 'Ookla fijo · latencia', unit: ' ms', digits: 1, higherConcern: true },
};
for (const q of QUARTERS) {
  const ql = quarterLabel(q);
  for (const [base, spec] of Object.entries(OOKLA_BASE)) {
    indicators[`${base}_${q}`] = { ...spec, group: 'Desempeño observado (Ookla)', label: `${spec.label} · ${ql}`, source: 'Ookla Open Data', period: ql, quarter: q };
  }
  for (const net of ['mobile', 'fixed']) {
    indicators[`ookla_${net}_download_delta_pct_${DELTA_KEY[q]}`] = {
      group: 'Variación trimestral (Ookla)', label: `Ookla ${net === 'mobile' ? 'móvil' : 'fijo'} · variación de descarga ${quarterLabel(PREVIOUS_Q[q])} → ${ql}`,
      unit: '%', digits: 1, higherConcern: false, signed: true, diverging: true, source: 'Ookla Open Data', period: ql, quarter: q, delta: true,
    };
  }
}

const VIEWS = {
  continental: { label: 'Chile continental', bounds: [[-56.1, -76.2], [-17.4, -66.3]] },
  norte: { label: 'Norte (Arica – Atacama)', bounds: [[-29.6, -71.8], [-17.4, -67.0]] },
  centro: { label: 'Centro (Coquimbo – Maule)', bounds: [[-36.5, -72.9], [-29.0, -69.8]] },
  sur: { label: 'Sur (Ñuble – Los Lagos)', bounds: [[-44.1, -74.6], [-36.0, -70.9]] },
  austral: { label: 'Austral (Aysén – Magallanes)', bounds: [[-56.1, -76.2], [-43.6, -66.3]] },
  rapanui: { label: 'Rapa Nui', bounds: [[-27.22, -109.47], [-27.04, -109.21]] },
  juanfernandez: { label: 'Juan Fernández', bounds: [[-33.82, -80.82], [-33.58, -78.75]] },
};
const COLORS = {
  nodata: '#c8ced6', excluded: '#eef1f4', zero: '#d9c7a3', selected: '#0b1f33',
  seqGood: ['#e3eef6', '#b3cfe3', '#6fa3c8', '#2f6f9f', '#0f3f66'],
  seqConcern: ['#fdf0dc', '#f9d09a', '#ef9a59', '#d1572b', '#97260f'],
  diverging: ['#a6361c', '#e5967a', '#f2efe9', '#7fb0cf', '#1f5f8f'],
};

let map;
let master = [];
let sector = [];
let ageUse = [];
let financials = [];
let byCode = new Map();
let regionNames = new Map();
let geoLayer;
let geojsonData;
let selectedIndicator = `ookla_mobile_download_mbps_${LATEST_Q}`;
let selectedCommuneCode = null;
let legend;
let syncingURL = false;
let urlActive = false; // the URL reflects state only after the visitor interacts or arrives with a shared link

function quarterLabel(q) {
  return String(q).replace(/^(\d{4})q(\d)$/, 'Q$2 $1');
}
function $(id) { return document.getElementById(id); }
function n(v) {
  if (v === null || v === undefined || String(v).trim() === '') return null;
  const x = Number(v);
  return Number.isFinite(x) ? x : null;
}
function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
const escapeFinanceText = esc;
function sum(field) { return d3.sum(master, d => n(d[field]) || 0); }
function pct(num, den) { return den ? (num / den * 100) : null; }
function fmtNumber(value, digits) {
  return Number(value).toLocaleString('es-CL', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
function formatValue(value, spec = indicators[selectedIndicator]) {
  if (n(value) === null) return 'N/D';
  const sign = spec.signed && Number(value) > 0 ? '+' : '';
  return `${sign}${fmtNumber(value, spec.digits)}${spec.unit}`;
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
function isOokla(key = selectedIndicator) { return key.startsWith('ookla_'); }
function minTests() { return Number($('tests-filter')?.value || 0); }
function currentQuarter() { return $('quarter-filter')?.value || LATEST_Q; }
function currentRegion() { return $('region-filter')?.value || ''; }

/* ---------- value resolution (single source of truth for every view) ---------- */
function observedTests(d, indicator = selectedIndicator) {
  const spec = indicators[indicator];
  if (!d || !spec?.quarter) return null;
  const net = indicator.includes('_fixed_') ? 'fixed' : 'mobile';
  return n(d[`ookla_${net}_tests_${spec.quarter}`]);
}
function previousTests(d, indicator) {
  const spec = indicators[indicator];
  const net = indicator.includes('_fixed_') ? 'fixed' : 'mobile';
  return n(d[`ookla_${net}_tests_${PREVIOUS_Q[spec.quarter]}`]);
}
/** Returns {state, value}. state ∈ value | zero | nodata | lowsample */
function resolve(d, indicator = selectedIndicator) {
  if (!d) return { state: 'nodata', value: null };
  const raw = n(d[indicator]);
  if (isOokla(indicator)) {
    const tests = observedTests(d, indicator);
    if (raw === null || tests === null || tests <= 0) return { state: 'nodata', value: null };
    const min = minTests();
    if (tests < min) return { state: 'lowsample', value: null, raw };
    if (indicators[indicator].delta) {
      const prev = previousTests(d, indicator);
      if (prev === null || prev < Math.max(min, 1)) return { state: 'lowsample', value: null, raw };
    }
  }
  if (raw === null) return { state: 'nodata', value: null };
  if (raw === 0 && indicators[indicator].zeroClass) return { state: 'zero', value: 0 };
  return { state: 'value', value: raw };
}
function sampleValue(d, indicator) { return resolve(d, indicator).value; }
function inRegion(d) {
  const region = currentRegion();
  return !region || String(d.region) === region;
}
function filteredValue(d) {
  if (!d || !inRegion(d)) return null;
  return sampleValue(d, selectedIndicator);
}
function indicatorValues() { return master.map(filteredValue).filter(v => v !== null); }
function rankedRows() {
  const order = $('rank-order')?.value || 'concern';
  const descending = order === 'desc' || (order === 'concern' && indicators[selectedIndicator].higherConcern);
  return master.map(d => ({ ...d, _v: filteredValue(d) })).filter(d => d._v !== null)
    .sort((a, b) => (descending ? d3.descending(a._v, b._v) : d3.ascending(a._v, b._v)) || String(a.comuna_nombre).localeCompare(String(b.comuna_nombre), 'es'));
}
function median(values) {
  const v = values.filter(x => x !== null);
  return v.length ? d3.median(v) : null;
}
function nationalMedian(indicator) { return median(master.map(d => sampleValue(d, indicator))); }
function regionalMedian(indicator, region) {
  return median(master.filter(d => String(d.region) === String(region)).map(d => sampleValue(d, indicator)));
}

/* ---------- loading ---------- */
async function loadMaster() {
  try {
    const rows = await d3.csv(MASTER_INTEGRATED);
    $('data-status').textContent = `Maestro integrado · ${rows.length} comunas · Censo 2024 + SUBTEL + Mineduc + Ookla ${quarterLabel(LATEST_Q)}`;
    return rows;
  } catch (err) {
    const rows = await d3.csv(MASTER_BASE);
    $('data-status').textContent = 'Maestro base · capas territoriales complementarias no disponibles';
    return rows;
  }
}
async function loadOptional(url, label) {
  try { return await d3.csv(url); } catch (err) { console.warn('No se pudo cargar ' + label, err); return []; }
}
async function loadGeo() {
  try { return await d3.json(GEO_URL); } catch (err) {
    console.warn('Geometría web no disponible; se usa la capa analítica completa', err);
    return d3.json(GEO_FALLBACK_URL);
  }
}

/* ---------- context panels (unchanged contract) ---------- */
function financeNumber(value, fractionDigits = 0) {
  if (value === null || value === undefined || String(value).trim() === '') return 'N/D';
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 'N/D';
  return fmtNumber(parsed, fractionDigits);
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
  const target = $('finance-body');
  if (!target) return;
  if (!financials.length) { target.innerHTML = '<tr><td colspan="7">No hay resultados financieros disponibles.</td></tr>'; return; }
  const view = $('finance-filter')?.value || 'latest';
  let rows = [...financials].sort((a, b) => d3.descending(a.period_end, b.period_end) || d3.ascending(a.company, b.company) || d3.ascending(a.scope, b.scope));
  if (view === 'latest') {
    const keys = new Set();
    rows = rows.filter(d => { const key = d.company + '|' + d.scope; if (keys.has(key)) return false; keys.add(key); return true; });
  }
  target.innerHTML = rows.map(d => {
    const caption = financeScopes[d.scope] || d.geography;
    const margin = d.ebitda_margin_pct === '' ? 'N/D' : financeNumber(d.ebitda_margin_pct, 1) + '%';
    const ebitdaBasis = financeEbitdaBases[d.ebitda_basis] || d.ebitda_basis;
    const safeURL = /^https:\/\/[a-z0-9.-]+\//i.test(d.source_url || '') ? esc(d.source_url) : null;
    const source = safeURL ? `<a href="${safeURL}" target="_blank" rel="noopener noreferrer" aria-label="Abrir fuente de ${esc(d.company)}">Ver fuente</a>` : 'N/D';
    return `<tr title="${esc(d.notes)}"><td><strong>${esc(d.company)}</strong><small>${esc(caption)}</small></td><td>${esc(d.period)}</td><td class="finance-num">${financeNumber(d.revenue_clp_mm)}</td><td class="finance-num">${financeNumber(d.ebitda_clp_mm)}<small>${esc(ebitdaBasis)}</small></td><td class="finance-num">${margin}</td><td class="finance-num">${financeNumber(d.capex_clp_mm)}</td><td>${source}</td></tr>`;
  }).join('');
}
function renderAgeUse() {
  const container = $('age-use-bars');
  const gapEl = $('age-use-gap');
  if (!container || !gapEl) return;
  const rows = ageUse.map(d => ({ ...d, age_order: Number(d.age_order), daily_use_pct: n(d.daily_use_pct) }))
    .filter(d => d.daily_use_pct !== null).sort((a, b) => d3.ascending(a.age_order, b.age_order));
  if (!rows.length) { container.innerHTML = '<div class="age-empty">Sin datos disponibles</div>'; gapEl.textContent = 'N/D'; return; }
  container.innerHTML = rows.map(d => `<div class="age-row"><span class="age-label">${esc(d.age_group)}</span><div class="age-track" aria-hidden="true"><span class="age-fill" style="width:${d.daily_use_pct}%"></span></div><strong>${fmtNumber(d.daily_use_pct, 1)}%</strong></div>`).join('');
  const a = rows.find(d => d.age_group === '30-44');
  const b = rows.find(d => d.age_group === '60+');
  gapEl.textContent = a && b ? `${fmtNumber(a.daily_use_pct - b.daily_use_pct, 1)} pp` : 'N/D';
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
  // Each rate keeps the denominator documented for its communal variable.
  $('kpi-households').textContent = formatInt(households);
  $('kpi-disconnected').textContent = `${formatInt(disconnected)} · ${formatValue(pct(disconnected, validInternet), { digits: 1, unit: '%' })}`;
  $('kpi-fixed').textContent = formatValue(pct(fixed, households), { digits: 1, unit: '%' });
  $('kpi-computer').textContent = formatValue(pct(computers, households), { digits: 1, unit: '%' });
}
function updateSectorKPIs() {
  $('kpi-sector-5g').textContent = formatCompact(sectorValue('accesses_5g'));
  $('kpi-sector-fiber').textContent = formatValue(sectorValue('fiber_share_fixed_connections'), { digits: 1, unit: '%' });
  $('kpi-sector-fixed-households').textContent = formatValue(sectorValue('fixed_household_penetration_national'), { digits: 1, unit: '%' });
  $('kpi-sector-rural-fixed').textContent = formatValue(sectorValue('fixed_household_penetration_rural'), { digits: 1, unit: '%' });
}

/* ---------- colour scale and map ---------- */
function palette(spec) { return spec.diverging ? COLORS.diverging : spec.higherConcern ? COLORS.seqConcern : COLORS.seqGood; }
function makeScale() {
  const spec = indicators[selectedIndicator];
  const values = indicatorValues().filter(v => !(spec.zeroClass && v === 0));
  const colors = palette(spec);
  const mode = $('scale-mode')?.value || 'quantile';
  if (!values.length) return { color: () => COLORS.nodata, breaks: [], mode };
  const [min, max] = d3.extent(values);
  if (min === max) return { color: () => colors[2], breaks: [min, max], mode: 'single' };
  if (spec.diverging) {
    const lim = Math.max(Math.abs(d3.quantile(values.slice().sort(d3.ascending), 0.05)), Math.abs(d3.quantile(values.slice().sort(d3.ascending), 0.95))) || 1;
    const thresholds = [-lim * 0.6, -lim * 0.15, lim * 0.15, lim * 0.6];
    const s = d3.scaleThreshold().domain(thresholds).range(colors);
    return { color: s, breaks: [min, ...thresholds, max], mode: 'diverging' };
  }
  if (mode === 'continuous') {
    const s = d3.scaleSequential(d3.interpolateRgbBasis(colors)).domain([min, max]);
    return { color: s, breaks: [min, max], mode };
  }
  const s = d3.scaleQuantile().domain(values).range(colors);
  const q = s.quantiles();
  return { color: s, breaks: [min, ...q, max], mode };
}
function featureStyle(feature, scale) {
  const code = Number(feature.properties.commune_code);
  const row = byCode.get(code);
  const selected = code === selectedCommuneCode;
  const base = { color: selected ? COLORS.selected : '#ffffff', weight: selected ? 2.6 : 0.45, opacity: 1 };
  if (!row || !inRegion(row)) return { ...base, fillColor: COLORS.excluded, fillOpacity: 0.55, color: selected ? COLORS.selected : '#f7f8fa' };
  const r = resolve(row, selectedIndicator);
  if (r.state === 'nodata') return { ...base, fillColor: 'url(#cdi-hatch-nodata)', fillOpacity: 1 };
  if (r.state === 'lowsample') return { ...base, fillColor: 'url(#cdi-hatch-low)', fillOpacity: 1 };
  if (r.state === 'zero') return { ...base, fillColor: COLORS.zero, fillOpacity: 0.9 };
  return { ...base, fillColor: scale.color(r.value), fillOpacity: 0.86 };
}
function ensurePatterns() {
  const svg = document.querySelector('#map svg.leaflet-zoom-animated');
  if (!svg || svg.querySelector('#cdi-hatch-nodata')) return;
  const ns = 'http://www.w3.org/2000/svg';
  const defs = document.createElementNS(ns, 'defs');
  defs.innerHTML = `<pattern id="cdi-hatch-nodata" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><rect width="6" height="6" fill="${COLORS.nodata}"/><line x1="0" y1="0" x2="0" y2="6" stroke="#8d96a1" stroke-width="1.4"/></pattern><pattern id="cdi-hatch-low" patternUnits="userSpaceOnUse" width="5" height="5"><rect width="5" height="5" fill="#f4f5f7"/><circle cx="2.5" cy="2.5" r="1" fill="#7a8591"/></pattern>`;
  svg.prepend(defs);
}
function legendSwatch(fill, cls = '') {
  return `<span class="legend-swatch ${cls}" style="background:${fill}"></span>`;
}
function updateLegend(scale) {
  if (legend) legend.remove();
  legend = L.control({ position: 'bottomright' });
  const spec = indicators[selectedIndicator];
  legend.onAdd = function () {
    const div = L.DomUtil.create('div', 'legend');
    L.DomEvent.disableClickPropagation(div);
    let rows = '';
    if (!scale.breaks.length) {
      rows = '<div class="legend-row">Sin datos para los filtros</div>';
    } else if (scale.mode === 'continuous') {
      const stops = d3.range(5).map(i => scale.breaks[0] + (scale.breaks[1] - scale.breaks[0]) * i / 4);
      rows = stops.map(v => `<div class="legend-row">${legendSwatch(scale.color(v))}<span>${formatValue(v, spec)}</span></div>`).join('');
    } else if (scale.mode === 'single') {
      rows = `<div class="legend-row">${legendSwatch(scale.color(scale.breaks[0]))}<span>${formatValue(scale.breaks[0], spec)}</span></div>`;
    } else {
      const b = scale.breaks;
      const colors = palette(spec);
      rows = colors.map((c, i) => b[i] === undefined ? '' : `<div class="legend-row">${legendSwatch(c)}<span>${formatValue(b[i], spec)} – ${formatValue(b[i + 1], spec)}</span></div>`).join('');
    }
    const states = [
      spec.zeroClass ? `<div class="legend-row">${legendSwatch(COLORS.zero)}<span>Valor cero observado</span></div>` : '',
      `<div class="legend-row">${legendSwatch('', 'hatch-nodata')}<span>Sin información en la fuente</span></div>`,
      isOokla() ? `<div class="legend-row">${legendSwatch('', 'hatch-low')}<span>Bajo el mínimo de tests</span></div>` : '',
      currentRegion() ? `<div class="legend-row">${legendSwatch(COLORS.excluded, 'excluded')}<span>Fuera de la región filtrada</span></div>` : '',
      `<div class="legend-row">${legendSwatch('#fff', 'selected')}<span>Comuna seleccionada</span></div>`,
    ].join('');
    const modeLabel = scale.mode === 'quantile' ? 'Quintiles comunales' : scale.mode === 'diverging' ? 'Escala divergente centrada en 0' : scale.mode === 'continuous' ? 'Escala continua' : '';
    const body = `<small>${esc(spec.source)} · ${esc(spec.period)}${modeLabel ? ' · ' + modeLabel : ''}</small>${rows}<hr>${states}`;
    const compact = window.matchMedia('(max-width: 720px)').matches;
    div.innerHTML = `<details${compact ? '' : ' open'}><summary><strong>${esc(spec.label)}</strong></summary>${body}</details>`;
    return div;
  };
  legend.addTo(map);
}
function popupHTML(code) {
  const d = byCode.get(Number(code));
  if (!d) return 'Sin datos comunales';
  const spec = indicators[selectedIndicator];
  const r = resolve(d, selectedIndicator);
  const stateNote = { nodata: 'Sin información en la fuente para este indicador.', lowsample: `Muestra bajo el mínimo de ${minTests()} tests.` }[r.state] || '';
  return `<strong>${esc(d.comuna_nombre)}</strong><br>${esc(d.region_nombre)}<br><br>${esc(spec.label)}: <strong>${formatValue(r.value, spec)}</strong><br>${stateNote ? esc(stateNote) + '<br>' : ''}${isOokla() ? 'Tests observados: ' + formatInt(observedTests(d)) + '<br>' : ''}Hogares: ${formatInt(d.hogares_total)} · Sin Internet: ${formatValue(n(d.hogares_sin_internet_pct), indicators.hogares_sin_internet_pct)}<br>Registros 5G (mar 2025): ${formatInt(d.mobile_5g_point_records_2025m03)}<br><a href="#detail-title">Ver ficha completa</a>`;
}
function renderMap() {
  const scale = makeScale();
  if (geoLayer) geoLayer.remove();
  geoLayer = L.geoJSON(geojsonData, {
    style: f => featureStyle(f, scale),
    onEachFeature: (feature, layer) => {
      const code = Number(feature.properties.commune_code);
      layer.on('click', () => {
        urlActive = true;
        selectedCommuneCode = code;
        layer.bindPopup(popupHTML(code)).openPopup();
        updateDetail(code);
        geoLayer.setStyle(f => featureStyle(f, scale));
        syncURL();
      });
      layer.on('mouseover', () => layer.setStyle({ weight: 2, color: '#0b1f33' }));
      layer.on('mouseout', () => layer.setStyle(featureStyle(feature, scale)));
    },
  }).addTo(map);
  ensurePatterns();
  updateLegend(scale);
}
function fitView(key) {
  const view = VIEWS[key] || VIEWS.continental;
  map.fitBounds(view.bounds, { padding: [8, 8] });
}
function fitRegion(region) {
  if (!geoLayer) return;
  if (!region) { fitView($('view-filter')?.value || 'continental'); return; }
  const layers = [];
  geoLayer.eachLayer(l => { const d = byCode.get(Number(l.feature.properties.commune_code)); if (d && String(d.region) === region) layers.push(l); });
  // Ignore remote islands when framing a region (Valparaíso includes Rapa Nui and Juan Fernández).
  const continental = layers.filter(l => l.getBounds().getCenter().lng > -76.5);
  const group = L.featureGroup(continental.length ? continental : layers);
  if (group.getLayers().length) map.fitBounds(group.getBounds(), { padding: [10, 10] });
}

/* ---------- ranking, detail ---------- */
function renderRanking() {
  const spec = indicators[selectedIndicator];
  const all = rankedRows();
  const limit = $('rank-limit').value;
  const rows = limit === 'all' ? all : all.slice(0, Number(limit));
  const order = $('rank-order').value;
  $('ranking-title').textContent = order === 'desc' ? 'Mayor valor' : order === 'asc' ? 'Menor valor' : spec.higherConcern ? 'Mayor presión observada' : 'Menor desempeño / disponibilidad';
  $('ranking-subtitle').textContent = `${spec.label} · ${spec.source}`;
  const universe = master.filter(inRegion);
  const states = d3.rollup(universe, v => v.length, d => resolve(d, selectedIndicator).state);
  const parts = [`${all.length} de ${universe.length} comunas con dato válido`];
  if (states.get('nodata')) parts.push(`${states.get('nodata')} sin información`);
  if (states.get('lowsample')) parts.push(`${states.get('lowsample')} bajo el mínimo de ${minTests()} tests`);
  if (states.get('zero')) parts.push(`${states.get('zero')} con valor cero`);
  $('filter-status').textContent = parts.join(' · ') + ` · ${rows.length} en ranking`;
  $('export-filtered').disabled = !all.length;
  $('ranking-body').innerHTML = rows.map((d, i) => `<tr data-code="${Number(d.comuna)}" tabindex="0" aria-label="Ver ficha de ${esc(d.comuna_nombre)}"${Number(d.comuna) === selectedCommuneCode ? ' class="is-selected"' : ''}><td>${i + 1}</td><td>${esc(d.comuna_nombre)}<br><small>${esc(d.region_nombre)}</small></td><td class="value-cell">${formatValue(d._v, spec)}${isOokla() ? '<br><small>' + formatInt(observedTests(d)) + ' tests</small>' : ''}</td></tr>`).join('')
    || '<tr><td colspan="3">No hay comunas con datos válidos para los filtros seleccionados.</td></tr>';
  document.querySelectorAll('#ranking-body tr[data-code]').forEach(tr => {
    tr.addEventListener('click', () => { urlActive = true; focusCommune(Number(tr.dataset.code)); });
    tr.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); urlActive = true; focusCommune(Number(tr.dataset.code)); } });
  });
}
function updateDetail(code) {
  const d = byCode.get(Number(code));
  if (!d) return;
  $('detail-title').textContent = `${d.comuna_nombre} · ${d.region_nombre}`;
  const q = currentQuarter();
  const label = quarterLabel(q);
  const spec = indicators[selectedIndicator];
  const selected = resolve(d, selectedIndicator);
  const nat = nationalMedian(selectedIndicator);
  const reg = regionalMedian(selectedIndicator, d.region);
  const items = [
    [`${spec.label}`, formatValue(selected.value, spec), `Mediana comunal regional ${formatValue(reg, spec)} · nacional ${formatValue(nat, spec)}`],
    ['Hogares (Censo 2024)', formatInt(d.hogares_total)],
    ['Sin Internet', formatValue(n(d.hogares_sin_internet_pct), indicators.hogares_sin_internet_pct)],
    ['Dependencia móvil (proxy)', formatValue(n(d.hogares_trampa_movil_pct), indicators.hogares_trampa_movil_pct)],
    ['Internet fija', formatValue(n(d.hogares_con_internet_fija_pct), indicators.hogares_con_internet_fija_pct)],
    ['Computador', formatValue(n(d.hogares_con_computador_pct), indicators.hogares_con_computador_pct)],
    ['Ruralidad', formatValue(n(d.hogares_rurales_pct), indicators.hogares_rurales_pct)],
    ['Hogares con personas mayores', formatValue(n(d.pct_hogares_con_mayores), indicators.pct_hogares_con_mayores)],
    ['Hogares con discapacidad', formatValue(n(d.pct_hogares_con_discapacidad), indicators.pct_hogares_con_discapacidad)],
    ['Registros 4G · mar 2025', formatInt(d.mobile_4g_point_records_2025m03), 'No equivale a torres únicas'],
    ['Operadores 4G · mar 2025', formatValue(n(d.mobile_4g_operators_present_2025m03), indicators.mobile_4g_operators_present_2025m03)],
    ['Registros 5G · mar 2025', formatInt(d.mobile_5g_point_records_2025m03), 'No equivale a cobertura'],
    ['Operadores 5G · mar 2025', formatValue(n(d.mobile_5g_operators_present_2025m03), indicators.mobile_5g_operators_present_2025m03)],
    ['Aulas Conectadas · seleccionados', formatInt(d.mineduc_aulas_selected_establishments_2025)],
    ['Aulas Conectadas · rurales', formatInt(d.mineduc_aulas_selected_rural_establishments_2025)],
    ['Aulas Conectadas · lista de espera', formatInt(d.mineduc_aulas_waitlist_establishments_2025)],
    ['Matrícula en seleccionados', formatInt(d.mineduc_aulas_selected_enrollment_2025)],
    ['Fijo residencial / 100 hogares · sep 2026', formatValue(n(d.subtel_fixed_residential_per_100_censo_households_2026m09), indicators.subtel_fixed_residential_per_100_censo_households_2026m09), 'Conexiones, no hogares únicos'],
    ['Conexiones fijas residenciales · sep 2026', formatInt(d.subtel_fixed_connections_residential_2026m09)],
    ['Operadores RedAcceso público', formatInt(d.fixed_access_public_operators_present)],
    [`Ookla fijo · descarga ${label}`, formatValue(sampleValue(d, 'ookla_fixed_download_mbps_' + q), indicators['ookla_fixed_download_mbps_' + q]), formatInt(d['ookla_fixed_tests_' + q]) + ' tests'],
    [`Ookla móvil · descarga ${label}`, formatValue(sampleValue(d, 'ookla_mobile_download_mbps_' + q), indicators['ookla_mobile_download_mbps_' + q]), formatInt(d['ookla_mobile_tests_' + q]) + ' tests'],
    [`Ookla móvil · latencia ${label}`, formatValue(sampleValue(d, 'ookla_mobile_latency_ms_' + q), indicators['ookla_mobile_latency_ms_' + q])],
  ];
  $('detail-grid').innerHTML = items.map(([l, v, note]) => `<div class="detail-item"><span>${esc(l)}</span><strong>${esc(v)}</strong>${note ? `<small>${esc(note)}</small>` : ''}</div>`).join('');
}
function focusCommune(code, { fly = true } = {}) {
  selectedCommuneCode = code;
  const d = byCode.get(code);
  if (!d) return;
  updateDetail(code);
  if (geoLayer) {
    let found = false;
    geoLayer.eachLayer(layer => {
      if (Number(layer.feature.properties.commune_code) === code) {
        found = true;
        if (fly) map.fitBounds(layer.getBounds(), { maxZoom: 9, padding: [20, 20] });
        layer.bindPopup(popupHTML(code)).openPopup();
      }
    });
    if (!found) $('data-status').textContent = `${d.comuna_nombre} no tiene polígono en la capa cartográfica BCN; sus datos están disponibles en la ficha y el ranking.`;
    const scale = makeScale();
    geoLayer.setStyle(f => featureStyle(f, scale));
  }
  renderRanking();
  syncURL();
}

/* ---------- comparator (up to three communes) ---------- */
const COMPARE_SLOTS = ['compare-a', 'compare-b', 'compare-c'];
function setupComparison() {
  const detail = document.querySelector('.panel.detail');
  if (!detail || $('territorial-comparison')) return;
  const section = document.createElement('section');
  section.className = 'panel detail comparison-panel';
  section.id = 'territorial-comparison';
  section.setAttribute('aria-labelledby', 'comparison-title');
  section.innerHTML = `<div class="comparison-head"><div><h2 id="comparison-title">Comparador territorial</h2><p>Hasta tres comunas, con el mismo indicador, período y unidad del mapa. Respeta el mínimo de tests; no aplica el filtro regional. Las diferencias se calculan respecto de la comuna A.</p></div><div class="comparison-actions"><button id="compare-current" type="button">Usar comuna seleccionada como A</button><button id="compare-export" type="button">Descargar comparación CSV</button></div></div><div class="toolbar-group compare-pickers">${COMPARE_SLOTS.map((id, i) => `<div><label for="${id}">Comuna ${'ABC'[i]}${i === 2 ? ' (opcional)' : ''}</label><select id="${id}"></select></div>`).join('')}</div><p id="comparison-status" class="status" aria-live="polite"></p><div class="comparison-scroll" tabindex="0" role="region" aria-label="Tabla de comparación (desplazable)"><table class="comparison-table"><caption class="sr-only">Comparación de indicadores entre comunas seleccionadas</caption><thead id="comparison-head"></thead><tbody id="comparison-body"></tbody></table></div><div id="comparison-result" class="detail-grid" hidden></div>`;
  detail.after(section);
  const rows = [...master].sort((a, b) => String(a.comuna_nombre).localeCompare(String(b.comuna_nombre), 'es'));
  for (const id of COMPARE_SLOTS) {
    const select = $(id);
    select.add(new Option('Seleccionar comuna', ''));
    for (const d of rows) select.add(new Option(d.comuna_nombre + ' · ' + d.region_nombre, String(Number(d.comuna))));
    select.addEventListener('change', () => { urlActive = true; renderComparison(); syncURL(); });
  }
  $('compare-current').addEventListener('click', () => { urlActive = true; $('compare-a').value = String(selectedCommuneCode ?? ''); renderComparison(); syncURL(); });
  $('compare-export').addEventListener('click', exportComparison);
}
function compareSelection() {
  return COMPARE_SLOTS.map(id => byCode.get(Number($(id)?.value))).filter(Boolean)
    .filter((d, i, arr) => arr.findIndex(x => Number(x.comuna) === Number(d.comuna)) === i);
}
function comparisonIndicators() {
  const q = indicators[selectedIndicator].quarter || currentQuarter();
  const keys = [selectedIndicator, 'hogares_sin_internet_pct', 'hogares_con_internet_fija_pct', 'hogares_con_computador_pct', 'hogares_trampa_movil_pct', 'hogares_rurales_pct', 'mobile_5g_point_records_2025m03', 'subtel_fixed_residential_per_100_censo_households_2026m09', `ookla_mobile_download_mbps_${q}`, `ookla_mobile_latency_ms_${q}`, `ookla_fixed_download_mbps_${q}`];
  return [...new Set(keys)].filter(k => indicators[k]);
}
function differenceText(a, b, spec) {
  if (a === null || b === null) return 'N/D';
  const abs = b - a;
  const unit = spec.unit === '%' ? ' pp' : spec.unit === ' de 4' ? ' operadores' : spec.unit;
  const absText = (abs > 0 ? '+' : '') + fmtNumber(abs, spec.digits) + unit;
  if (spec.unit === '%' || a === 0) return absText;
  const rel = abs / Math.abs(a) * 100;
  return `${absText} (${rel > 0 ? '+' : ''}${fmtNumber(rel, 1)}%)`;
}
function comparisonMatrix() {
  const sel = compareSelection();
  const keys = comparisonIndicators();
  return keys.map(key => {
    const spec = indicators[key];
    const vals = sel.map(d => sampleValue(d, key));
    return {
      key, spec, values: vals,
      tests: sel.map(d => isOokla(key) ? observedTests(d, key) : null),
      diffs: vals.slice(1).map(v => differenceText(vals[0], v, spec)),
      regional: sel.length ? regionalMedian(key, sel[0].region) : null,
      national: nationalMedian(key),
    };
  });
}
function renderComparison() {
  const head = $('comparison-head');
  const body = $('comparison-body');
  if (!head || !body) return;
  const status = $('comparison-status');
  const sel = compareSelection();
  if (sel.length < 2) {
    head.innerHTML = '';
    body.innerHTML = '';
    status.textContent = 'Selecciona al menos dos comunas diferentes para comparar.';
    $('compare-export').disabled = true;
    return;
  }
  $('compare-export').disabled = false;
  status.textContent = `${indicators[selectedIndicator].label} destacado · ${sel.length} comunas · medianas comunales calculadas con los mismos filtros de muestra.`;
  head.innerHTML = `<tr><th scope="col">Indicador</th>${sel.map((d, i) => `<th scope="col">${'ABC'[i]} · ${esc(d.comuna_nombre)}<small>${esc(d.region_nombre)}</small></th>`).join('')}${sel.slice(1).map((d, i) => `<th scope="col">Dif. ${'BC'[i]} − A</th>`).join('')}<th scope="col">Mediana regional (A)</th><th scope="col">Mediana nacional</th></tr>`;
  body.innerHTML = comparisonMatrix().map(r => `<tr${r.key === selectedIndicator ? ' class="is-selected"' : ''}><th scope="row">${esc(r.spec.label)}<small>${esc(r.spec.source)} · ${esc(r.spec.period)}</small></th>${r.values.map((v, i) => `<td>${formatValue(v, r.spec)}${r.tests[i] !== null ? `<small>${formatInt(r.tests[i])} tests</small>` : ''}</td>`).join('')}${r.diffs.map(t => `<td>${esc(t)}</td>`).join('')}<td>${formatValue(r.regional, r.spec)}</td><td>${formatValue(r.national, r.spec)}</td></tr>`).join('')
    + historyRows(sel);
}
function historyRows(sel) {
  const key = indicators[selectedIndicator].quarter ? selectedIndicator.replace(/_(2026q[123])$/, '') : 'ookla_mobile_download_mbps';
  if (indicators[selectedIndicator].delta) return '';
  const current = indicators[selectedIndicator].quarter;
  return QUARTERS.filter(q => !(current && q === current)).map(q => {
    const k = `${key}_${q}`;
    const spec = indicators[k];
    if (!spec) return '';
    const vals = sel.map(d => sampleValue(d, k));
    return `<tr class="history-row"><th scope="row">${esc(spec.label)}<small>Serie trimestral</small></th>${vals.map(v => `<td>${formatValue(v, spec)}</td>`).join('')}${vals.slice(1).map(v => `<td>${esc(differenceText(vals[0], v, spec))}</td>`).join('')}<td>${formatValue(regionalMedian(k, sel[0].region), spec)}</td><td>${formatValue(nationalMedian(k), spec)}</td></tr>`;
  }).join('');
}
function exportComparison() {
  const sel = compareSelection();
  if (sel.length < 2) return;
  const rows = [];
  for (const r of comparisonMatrix()) {
    sel.forEach((d, i) => rows.push({ indicator: r.key, label: r.spec.label, source: r.spec.source, period: r.spec.period, commune_code: Number(d.comuna), commune: d.comuna_nombre, region: d.region_nombre, value: r.values[i] ?? '', unit: r.spec.unit.trim(), tests: r.tests[i] ?? '', difference_vs_A: i ? r.diffs[i - 1] : '', regional_median_A: r.regional ?? '', national_median: r.national ?? '', min_tests: isOokla(r.key) ? minTests() : '' }));
  }
  downloadCSV(rows, 'comparacion_comunal.csv');
}

/* ---------- filters, URL state, export ---------- */
function downloadCSV(rows, filename) {
  if (!rows.length) return;
  const a = document.createElement('a');
  const url = URL.createObjectURL(new Blob(['﻿' + d3.csvFormat(rows)], { type: 'text/csv;charset=utf-8' }));
  a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function refresh({ refit = false } = {}) {
  urlActive = true;
  renderMap();
  if (refit) fitRegion(currentRegion());
  renderRanking();
  if (selectedCommuneCode !== null) updateDetail(selectedCommuneCode);
  renderComparison();
  syncURL();
}
function populateIndicatorSelect() {
  const select = $('indicator');
  const groups = d3.group(Object.entries(indicators), ([, spec]) => spec.group);
  select.innerHTML = [...groups].map(([group, entries]) => `<optgroup label="${esc(group)}">${entries.map(([key, spec]) => `<option value="${key}">${esc(spec.label)}</option>`).join('')}</optgroup>`).join('');
  select.value = selectedIndicator;
  select.addEventListener('change', () => {
    selectedIndicator = select.value;
    const q = indicators[selectedIndicator].quarter;
    if (q) $('quarter-filter').value = q;
    refresh();
  });
}
function setupFilters() {
  const region = $('region-filter');
  const opts = [...new Map(master.map(d => [String(d.region), d.region_nombre])).entries()].sort((a, b) => Number(a[0]) - Number(b[0]));
  for (const [value, name] of opts) { region.add(new Option(name, value)); regionNames.set(value, name); }
  const dl = $('communes-list');
  for (const d of master) { const o = document.createElement('option'); o.value = d.comuna_nombre; dl.append(o); }
  const view = $('view-filter');
  if (view && !view.options.length) for (const [k, v] of Object.entries(VIEWS)) view.add(new Option(v.label, k));
  view?.addEventListener('change', () => { $('region-filter').value = ''; fitView(view.value); refresh(); });
  region.addEventListener('change', () => refresh({ refit: true }));
  for (const id of ['tests-filter', 'rank-order', 'rank-limit', 'scale-mode']) $(id)?.addEventListener('change', () => refresh());
  $('quarter-filter').addEventListener('change', e => {
    const q = e.target.value;
    if (!indicators[selectedIndicator].quarter) selectedIndicator = `ookla_mobile_download_mbps_${q}`;
    else if (indicators[selectedIndicator].delta) selectedIndicator = selectedIndicator.replace(/(q4_to_q1|q1_to_q2|q2_to_q3)$/, DELTA_KEY[q]);
    else selectedIndicator = selectedIndicator.replace(/2026q[123]$/, q);
    $('indicator').value = selectedIndicator;
    refresh();
  });
  document.querySelectorAll('[data-metric]').forEach(b => b.addEventListener('click', () => {
    const q = $('quarter-filter').value;
    selectedIndicator = b.dataset.metric.replace(/2026q[123]$/, q);
    $('indicator').value = selectedIndicator;
    refresh();
  }));
  $('export-filtered').addEventListener('click', () => {
    const spec = indicators[selectedIndicator];
    const rows = rankedRows().map((d, i) => ({ rank: i + 1, commune_code: Number(d.comuna), commune: d.comuna_nombre, region: d.region_nombre, indicator: selectedIndicator, label: spec.label, value: d._v, unit: spec.unit.trim(), period: spec.period, source: spec.source, tests: observedTests(d) ?? '', min_tests: isOokla() ? minTests() : '', region_filter: regionNames.get(currentRegion()) || 'Chile' }));
    downloadCSV(rows, selectedIndicator + '_filtrado.csv');
  });
  $('copy-link')?.addEventListener('click', async () => {
    urlActive = true;
    syncURL();
    const status = $('share-status');
    try { await navigator.clipboard.writeText(location.href); status.textContent = 'Enlace copiado: reproduce indicador, filtros y comparación.'; }
    catch (err) { status.textContent = 'Copia el enlace desde la barra de direcciones.'; }
  });
}
function syncURL() {
  if (syncingURL || !urlActive || !master.length) return;
  const p = new URLSearchParams();
  p.set('ind', selectedIndicator);
  if (currentRegion()) p.set('reg', currentRegion());
  p.set('min', String(minTests()));
  if ($('rank-order').value !== 'concern') p.set('ord', $('rank-order').value);
  if ($('rank-limit').value !== '15') p.set('lim', $('rank-limit').value);
  if ($('scale-mode') && $('scale-mode').value !== 'quantile') p.set('esc', $('scale-mode').value);
  if (selectedCommuneCode !== null) p.set('c', String(selectedCommuneCode));
  const cmp = COMPARE_SLOTS.map(id => $(id)?.value).filter(Boolean);
  if (cmp.length) p.set('cmp', cmp.join(','));
  history.replaceState(null, '', `${location.pathname}?${p.toString()}${location.hash}`);
}
function readURL() {
  const p = new URLSearchParams(location.search);
  syncingURL = true;
  const ind = p.get('ind');
  if (ind && indicators[ind]) selectedIndicator = ind;
  const set = (id, value, valid) => { const el = $(id); if (el && value !== null && (!valid || valid(value))) el.value = value; };
  set('region-filter', p.get('reg'));
  set('tests-filter', p.get('min'), v => ['0', '30', '100', '300'].includes(v));
  set('rank-order', p.get('ord'), v => ['concern', 'desc', 'asc'].includes(v));
  set('rank-limit', p.get('lim'), v => ['15', '50', 'all'].includes(v));
  set('scale-mode', p.get('esc'), v => ['quantile', 'continuous'].includes(v));
  if (indicators[selectedIndicator].quarter) $('quarter-filter').value = indicators[selectedIndicator].quarter;
  $('indicator').value = selectedIndicator;
  const c = Number(p.get('c'));
  if (byCode.has(c)) selectedCommuneCode = c;
  const cmp = (p.get('cmp') || '').split(',').map(Number).filter(x => byCode.has(x)).slice(0, 3);
  cmp.forEach((code, i) => { $(COMPARE_SLOTS[i]).value = String(code); });
  syncingURL = false;
  urlActive = [...p.keys()].length > 0;
  return { hasRegion: !!p.get('reg'), hasCommune: byCode.has(c), hasCompare: cmp.length > 0 };
}
function setupSearch() {
  const input = $('commune-search');
  const go = () => {
    const q = input.value.trim().toLocaleLowerCase('es-CL');
    if (!q) return;
    const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('es-CL');
    const match = master.find(d => d.comuna_nombre.toLocaleLowerCase('es-CL') === q) || master.find(d => norm(d.comuna_nombre).includes(norm(q)));
    if (match) { urlActive = true; focusCommune(Number(match.comuna)); }
    else $('filter-status').textContent = `No se encontró la comuna «${input.value}».`;
  };
  input.addEventListener('change', go);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
}

async function init() {
  map = L.map('map', { zoomControl: true, minZoom: 3, worldCopyJump: false, scrollWheelZoom: false });
  map.on('focus', () => map.scrollWheelZoom.enable());
  map.on('blur', () => map.scrollWheelZoom.disable());
  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png', {
    maxZoom: 18, subdomains: 'abcd',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · &copy; <a href="https://carto.com/attributions">CARTO</a> · Límites comunales: BCN',
  }).addTo(map);
  fitView('continental');
  try {
    const [rows, geojson, sectorRows, ageRows, financialRows] = await Promise.all([
      loadMaster(), loadGeo(), loadOptional(SECTOR_URL, 'snapshot sectorial SUBTEL'), loadOptional(AGE_USE_URL, 'uso por edad SUBTEL 2025'), loadOptional(FINANCE_URL, 'resultados financieros'),
    ]);
    master = rows; sector = sectorRows; ageUse = ageRows; financials = financialRows; geojsonData = geojson;
    window.__geojson = geojson;
    byCode = new Map(master.map(d => [Number(d.comuna), d]));
    populateIndicatorSelect();
    setupFilters();
    setupSearch();
    updateKPIs();
    updateSectorKPIs();
    renderAgeUse();
    $('finance-filter')?.addEventListener('change', renderFinancials);
    renderFinancials();
    setupComparison();
    const state = readURL();
    if (selectedCommuneCode === null) {
      const first = master.find(d => d.comuna_nombre === 'Santiago') || master[0];
      selectedCommuneCode = Number(first.comuna);
    }
    if (!state.hasCompare) {
      const defaults = ['Santiago', 'Temuco', 'Alto Biobío'].map(name => master.find(d => d.comuna_nombre === name)).filter(Boolean);
      defaults.forEach((d, i) => { $(COMPARE_SLOTS[i]).value = String(Number(d.comuna)); });
    }
    renderMap();
    if (state.hasRegion) fitRegion(currentRegion());
    renderRanking();
    updateDetail(selectedCommuneCode);
    renderComparison();
    if (state.hasCommune) focusCommune(selectedCommuneCode, { fly: !state.hasRegion });
    syncURL();
    document.body.dataset.dashboardReady = 'true';
  } catch (err) {
    console.error(err);
    $('data-status').textContent = `Error cargando datos: ${err.message}`;
  }
}

init();
