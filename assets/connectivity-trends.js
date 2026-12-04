/* National adoption and performance: independent of map loading. */
(async function(){
const f=(v,d=1)=>Number(v).toLocaleString('es-CL',{maximumFractionDigits:d,minimumFractionDigits:d});
const put=(id,value)=>document.getElementById(id).textContent=value;
const finite=v=>v!==null&&v!==undefined&&String(v).trim()!==''&&Number.isFinite(Number(v));
const sign=v=>Number(v)>0?'+':'';
const axisNumber=v=>Math.abs(v)>=1e6?f(v/1e6,1)+' M':f(v,Number.isInteger(v)?0:1);
const periodLabel=p=>/Q[1-4]$/.test(p)?p.slice(-1)+'T '+p.slice(2,4):p.slice(0,4);
const chart=(id,rows,series)=>{
 const el=document.getElementById(id);el.textContent='';
 if(!rows.length){el.textContent='Datos no disponibles';return;}
 const W=560,H=235,m={top:25,right:23,bottom:40,left:55};
 const x=d3.scalePoint().domain(rows.map(r=>r.period)).range([m.left,W-m.right]);
 const y=d3.scaleLinear().domain([0,d3.max(rows,r=>d3.max(series,s=>finite(r[s.key])?Number(r[s.key]):null))||1]).nice().range([H-m.bottom,m.top]);
 const svg=d3.select(el).append('svg').attr('viewBox','0 0 '+W+' '+H).attr('role','img').attr('aria-label',series.map(s=>s.label).join(' y ')+' desde '+rows[0].period+' hasta '+rows.at(-1).period);
 svg.append('g').attr('transform','translate('+m.left+',0)').call(d3.axisLeft(y).ticks(4).tickFormat(axisNumber));
 const quarterly=/Q[1-4]$/.test(rows[0].period);
 const ticks=rows.filter((r,i)=>i===0||i===rows.length-1||(quarterly?i%4===0:r.period.endsWith('-01'))).map(r=>r.period);
 const uniqueTicks=ticks.filter((p,i)=>i===0||periodLabel(p)!==periodLabel(ticks[i-1]));
 svg.append('g').attr('transform','translate(0,'+(H-m.bottom)+')').call(d3.axisBottom(x).tickValues(uniqueTicks).tickFormat(periodLabel));
 series.forEach((s,i)=>{
 const valid=r=>finite(r[s.key]);
 svg.append('path').datum(rows).attr('fill','none').attr('stroke',s.color).attr('stroke-width',2.8).attr('d',d3.line().defined(valid).x(r=>x(r.period)).y(r=>y(Number(r[s.key]))));
 svg.selectAll('.point-'+i).data(rows.filter(valid)).join('circle').attr('class','point-'+i).attr('cx',r=>x(r.period)).attr('cy',r=>y(Number(r[s.key]))).attr('r',2.5).attr('fill',s.color).append('title').text(r=>r.period+' · '+s.label+': '+f(r[s.key],2));
 svg.append('text').attr('x',m.left+i*150).attr('y',14).attr('fill',s.color).attr('font-weight','bold').attr('font-size',12).text(s.label);
 });
};
try{
 const [adoption,snapshot,quality]=await Promise.all([d3.csv('data/subtel_sector_series/mobile_4g_5g_convergence_monthly.csv'),d3.csv('data/subtel_sector_2026/sector_snapshot_2026q3.csv'),d3.csv('data/ookla/chile_2024q1_2026q3_longitudinal.csv')]);
 const v=k=>Number(snapshot.find(r=>r.indicator===k)?.value);
 const a=adoption.at(-1),q=quality.filter(r=>r.network==='mobile').at(-1);
 put('lead-5g',f(v('accesses_5g')/1e6,2)+' M');
 put('lead-5g-note',sign(v('accesses_5g_yoy_growth'))+f(v('accesses_5g_yoy_growth'))+'% interanual · SUBTEL');
 put('lead-share',f(100*v('accesses_5g')/v('mobile_internet_all_technologies'))+'%');
 put('lead-speed',f(q.download_mbps_test_weighted,2)+' Mbps');put('lead-speed-note',f(q.download_qoq_pct)+'% trimestral · Ookla');
 put('lead-latency',f(q.latency_ms_test_weighted,1)+' ms');put('lead-latency-note',sign(q.latency_qoq_pct)+f(q.latency_qoq_pct)+'% trimestral · Ookla');
 put('crossover-note','Septiembre 2026: el 5G supera al 4G por '+f(Number(a.connections_5g)-Number(a.connections_4g),0)+' conexiones.');
 const header=document.getElementById('trend-adoption').previousElementSibling;
 const controls=document.createElement('div');controls.className='trend-range';
 const label=document.createElement('label');label.htmlFor='adoption-range';label.textContent='Período';
 const range=document.createElement('select');range.id='adoption-range';range.add(new Option('Desde 2021 (5G)','2021'));range.add(new Option('Serie completa','all'));controls.append(label,range);header.append(controls);
 const renderAdoption=()=>chart('trend-adoption',adoption.filter(r=>range.value==='all'||r.period>='2021-01').map(r=>({...r,g4:finite(r.connections_4g)?Number(r.connections_4g)/1e6:null,g5:finite(r.connections_5g)?Number(r.connections_5g)/1e6:null})),[{key:'g4',label:'4G · millones',color:'#71859b'},{key:'g5',label:'5G · millones',color:'#17324d'}]);
 range.addEventListener('change',renderAdoption);renderAdoption();
 const sel=document.getElementById('trend-metric');const refresh=()=>chart('trend-quality',quality.filter(r=>r.network==='mobile'),[{key:sel.value,label:sel.options[sel.selectedIndex].text,color:'#187c83'}]);sel.addEventListener('change',refresh);refresh();
}catch(err){put('trend-adoption','No se pudo cargar la serie.');put('trend-quality','No se pudo cargar la serie.');console.error(err);}
})();
