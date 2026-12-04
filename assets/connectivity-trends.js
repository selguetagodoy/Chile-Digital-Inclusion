/* National adoption and performance series: independent of map loading.
 * All headline figures and notes are derived from the published CSV files so
 * that a new SUBTEL month or Ookla quarter updates the text automatically. */
(async function () {
  const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const f = (v, d = 1) => Number(v).toLocaleString('es-CL', { maximumFractionDigits: d, minimumFractionDigits: d });
  const signed = (v, d = 1) => (Number(v) > 0 ? '+' : Number(v) < 0 ? '−' : '') + f(Math.abs(Number(v)), d);
  const month = p => { const [y, m] = String(p).split('-'); return `${MONTHS[Number(m) - 1]} ${y}`; };
  const quarter = p => String(p).replace(/^(\d{4})Q(\d)$/, 'Q$2 $1');
  const put = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function table(el, rows, cols, caption) {
    const details = document.createElement('details');
    details.className = 'chart-table';
    details.innerHTML = `<summary>Ver datos del gráfico en tabla</summary><div class="chart-table-scroll" tabindex="0" role="region" aria-label="Datos del gráfico (desplazable)"><table><caption class="sr-only">${esc(caption)}</caption><thead><tr>${cols.map(c => `<th scope="col">${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${cols.map(c => `<td>${esc(c.fmt(r))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    el.after(details);
  }

  function chart(id, rows, series, opts = {}) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = '';
    el.nextElementSibling?.classList.contains('chart-table') && el.nextElementSibling.remove();
    if (!rows.length) { el.textContent = 'Datos no disponibles'; return; }
    const W = 620, H = opts.height || 250, m = { top: 30, right: 28, bottom: 34, left: 48 };
    const x = d3.scalePoint().domain(rows.map(r => r.period)).range([m.left, W - m.right]);
    const vals = rows.flatMap(r => series.map(s => r[s.key])).filter(v => v !== null && Number.isFinite(v));
    const yMax = opts.yMax ?? d3.max(vals);
    const y = d3.scaleLinear().domain([opts.yMin ?? 0, yMax || 1]).nice().range([H - m.bottom, m.top]);
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
      .attr('aria-label', opts.aria || `${series.map(s => s.label).join(' y ')} desde ${opts.fmtX(rows[0].period)} hasta ${opts.fmtX(rows.at(-1).period)}`);
    svg.append('g').attr('class', 'grid').attr('transform', `translate(${m.left},0)`).call(d3.axisLeft(y).ticks(4).tickSize(-(W - m.left - m.right)).tickFormat(opts.fmtY || d3.format('~s')))
      .call(g => g.select('.domain').remove());
    const every = Math.ceil(rows.length / 6);
    const ticks = rows.filter((r, i) => i === rows.length - 1 || (rows.length - 1 - i) % every === 0).map(r => r.period);
    svg.append('g').attr('class', 'axis-x').attr('transform', `translate(0,${H - m.bottom})`).call(d3.axisBottom(x).tickValues(ticks).tickFormat(opts.fmtX).tickSizeOuter(0));
    if (opts.annotate) {
      const a = opts.annotate;
      const ax = x(a.period);
      if (ax !== undefined) {
        svg.append('line').attr('class', 'annotation-line').attr('x1', ax).attr('x2', ax).attr('y1', m.top - 6).attr('y2', H - m.bottom);
        svg.append('text').attr('class', 'annotation-text').attr('x', Math.min(ax, W - m.right - 4)).attr('y', m.top - 10).attr('text-anchor', ax > W * 0.7 ? 'end' : 'start').text(a.text);
      }
    }
    series.forEach((s, i) => {
      const valid = r => r[s.key] !== null && Number.isFinite(r[s.key]);
      svg.append('path').datum(rows).attr('fill', 'none').attr('stroke', s.color).attr('stroke-width', s.width || 2.4)
        .attr('stroke-dasharray', s.dash || null).attr('d', d3.line().defined(valid).x(r => x(r.period)).y(r => y(r[s.key])));
      const last = [...rows].reverse().find(valid);
      if (last) {
        svg.append('circle').attr('cx', x(last.period)).attr('cy', y(last[s.key])).attr('r', 3.5).attr('fill', s.color);
        if (!opts.noEndLabels) svg.append('text').attr('class', 'end-label').attr('x', x(last.period) - 6).attr('y', y(last[s.key]) + (s.labelDy ?? -8)).attr('text-anchor', 'end').attr('fill', s.color).text(`${s.short || s.label} ${opts.fmtV(last[s.key])}`);
      }
    });
    const legend = svg.append('g').attr('transform', `translate(${m.left},12)`);
    let lx = 0;
    series.forEach(s => {
      const g = legend.append('g').attr('transform', `translate(${lx},0)`);
      g.append('rect').attr('width', 12).attr('height', 3).attr('y', -4).attr('fill', s.color);
      const t = g.append('text').attr('x', 16).attr('class', 'legend-text').text(s.label);
      lx += 26 + s.label.length * 6.2;
    });
    // Hover/focus tooltip
    const focus = svg.append('g').attr('class', 'focus').style('display', 'none');
    focus.append('line').attr('class', 'focus-line').attr('y1', m.top).attr('y2', H - m.bottom);
    const tip = d3.select(el).append('div').attr('class', 'chart-tip').attr('role', 'status').style('display', 'none');
    const show = period => {
      const r = rows.find(d => d.period === period);
      if (!r) return;
      const px = x(period);
      focus.style('display', null).select('line').attr('x1', px).attr('x2', px);
      tip.style('display', 'block').html(`<strong>${esc(opts.fmtX(period))}</strong>${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.label)}: ${r[s.key] === null ? 'N/D' : esc(opts.fmtV(r[s.key]))}</span>`).join('')}`)
        .style('left', `${(px / W) * 100}%`);
    };
    svg.append('rect').attr('x', m.left).attr('y', m.top).attr('width', W - m.left - m.right).attr('height', H - m.top - m.bottom).attr('fill', 'transparent')
      .on('mousemove', ev => {
        const [mx] = d3.pointer(ev);
        const nearest = x.domain().reduce((a, b) => Math.abs(x(b) - mx) < Math.abs(x(a) - mx) ? b : a);
        show(nearest);
      })
      .on('mouseleave', () => { focus.style('display', 'none'); tip.style('display', 'none'); });
    table(el, rows, [{ label: 'Período', fmt: r => opts.fmtX(r.period) }, ...series.map(s => ({ label: s.label, fmt: r => r[s.key] === null ? 'N/D' : opts.fmtV(r[s.key]) }))], opts.aria || id);
  }

  try {
    const [adoption, snapshot, quality, tech] = await Promise.all([
      d3.csv('data/subtel_sector_series/mobile_4g_5g_convergence_monthly.csv'),
      d3.csv('data/subtel_sector_2026/sector_snapshot_2026q3.csv'),
      d3.csv('data/ookla/chile_2024q1_2026q3_longitudinal.csv'),
      d3.csv('data/subtel_sector_series/mobile_connections_by_technology_monthly.csv').catch(() => []),
    ]);
    const v = k => Number(snapshot.find(r => r.indicator === k)?.value);
    const a = adoption.at(-1);
    const mobileQ = quality.filter(r => r.network === 'mobile');
    const q = mobileQ.at(-1);
    const latestMonth = month(a.period);
    put('lead-5g', f(Number(a.connections_5g) / 1e6, 2) + ' M');
    put('lead-5g-note', `${signed(v('accesses_5g_yoy_growth'))}% interanual · SUBTEL · ${latestMonth}`);
    put('lead-share', f(100 * v('accesses_5g') / v('mobile_internet_all_technologies')) + '%');
    put('lead-speed', f(q.download_mbps_test_weighted, 1) + ' Mbps');
    put('lead-speed-note', `${signed(q.download_qoq_pct)}% vs trimestre anterior · Ookla · ${quarter(q.period)}`);
    put('lead-latency', f(q.latency_ms_test_weighted, 1) + ' ms');
    put('lead-latency-note', `${signed(q.latency_qoq_pct)}% vs trimestre anterior · Ookla · ${quarter(q.period)}`);

    const cross = adoption.find(r => Number(r.connections_5g) > Number(r.connections_4g));
    const gap = Number(a.connections_5g) - Number(a.connections_4g);
    const crossText = cross
      ? `${month(cross.period)}: primer mes en que las conexiones 5G superan a las 4G (${signed(gap, 0)} conexiones 5G − 4G en ${latestMonth}).`
      : `${latestMonth}: las conexiones 4G superan a las 5G por ${f(-gap, 0)}.`;
    put('crossover-note', crossText);
    put('insight-fallback-5g', crossText);

    const adoptionRows = adoption.map(r => ({ period: r.period, g4: Number(r.connections_4g) / 1e6, g5: Number(r.connections_5g) / 1e6 }));
    chart('trend-adoption', adoptionRows, [
      { key: 'g4', label: '4G', color: '#4b6584', dash: '5 3', labelDy: -8 },
      { key: 'g5', label: '5G', color: '#127c84', labelDy: 16 },
    ], { fmtX: month, fmtV: x => f(x, 2) + ' M', fmtY: d => d + ' M', annotate: cross ? { period: cross.period, text: `Cruce 5G > 4G · ${month(cross.period)}` } : null, aria: `Conexiones 4G y 5G en millones, ${month(adoption[0].period)} a ${latestMonth}. ${crossText}` });

    if (tech.length) {
      const shareRows = tech.filter(r => r.period >= '2019-12').map(r => {
        const total = Number(r.mobile_connections_total);
        const s = k => r[k] === '' ? null : 100 * Number(r[k]) / total;
        return { period: r.period, s2: s('connections_2g'), s3: s('connections_3g'), s4: s('connections_4g'), s5: s('connections_5g') };
      });
      chart('trend-share', shareRows, [
        { key: 's4', label: '4G', color: '#4b6584', dash: '5 3' },
        { key: 's5', label: '5G', color: '#127c84', labelDy: 16 },
        { key: 's3', label: '3G', color: '#b0793a', width: 1.8 },
        { key: 's2', label: '2G', color: '#8a929c', width: 1.4, labelDy: 14 },
      ], { fmtX: month, fmtV: x => f(x, 1) + '%', fmtY: d => d + '%', yMax: 100, height: 230, aria: 'Participación porcentual de 2G, 3G, 4G y 5G en conexiones móviles' });
    } else put('trend-share', 'Serie por tecnología no disponible.');

    const sel = document.getElementById('trend-metric');
    const meta = {
      download_mbps_test_weighted: { label: 'Descarga', unit: ' Mbps', d: 1, qoq: 'download_qoq_pct' },
      upload_mbps_test_weighted: { label: 'Subida', unit: ' Mbps', d: 1, qoq: 'upload_qoq_pct' },
      latency_ms_test_weighted: { label: 'Latencia', unit: ' ms', d: 1, qoq: 'latency_qoq_pct' },
    };
    const refresh = () => {
      const key = sel.value; const mt = meta[key];
      const rows = mobileQ.map(r => ({ period: r.period, v: r[key] === '' ? null : Number(r[key]) }));
      const peak = rows.reduce((p, r) => (r.v !== null && (p === null || (key.startsWith('latency') ? r.v < p.v : r.v > p.v)) ? r : p), null);
      chart('trend-quality', rows, [{ key: 'v', label: `${mt.label} móvil`, color: '#127c84' }],
        { fmtX: quarter, fmtV: x => f(x, mt.d) + mt.unit, fmtY: d => d + mt.unit, yMin: 0, annotate: peak ? { period: peak.period, text: `${key.startsWith('latency') ? 'Mínimo' : 'Máximo'} de la serie · ${quarter(peak.period)}` } : null, aria: `${mt.label} móvil observada por Ookla, ${quarter(rows[0].period)} a ${quarter(rows.at(-1).period)}` });
    };
    sel.addEventListener('change', refresh);
    refresh();
  } catch (err) {
    put('trend-adoption', 'No se pudo cargar la serie.');
    put('trend-quality', 'No se pudo cargar la serie.');
    console.error(err);
  }
})();
