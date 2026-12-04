/* National adoption and performance: independent of map loading. */
(async function(){
const f=(v,d=1)=>Number(v).toLocaleString('es-CL',{maximumFractionDigits:d,minimumFractionDigits:d});
const put=(id,value)=>document.getElementById(id).textContent=value;
const chart=(id,rows,series)=>{
 const el=document.getElementById(id);el.textContent='';
 if(!rows.length){el.textContent='Datos no disponibles';return;}
 const W=560,H=235,m={top:25,right:23,bottom:40,left:55};
 const x=d3.scalePoint().domain(rows.map(r=>r.period)).range([m.left,W-m.right]);
 const y=d3.scaleLinear().domain([0,d3.max(rows,r=>d3.max(series,s=>r[s.key]===''?null:Number(r[s.key])))||1]).nice().range([H-m.bottom,m.top]);
 const svg=d3.select(el).append('svg').attr('viewBox','0 0 '+W+' '+H).attr('role','img').attr('aria-label',series.map(s=>s.label).join(' y ')+' desde '+rows[0].period+' hasta '+rows.at(-1).period);
 svg.append('g').attr('transform','translate('+m.left+',0)').call(d3.axisLeft(y).ticks(4).tickFormat(d3.format('~s')));
 const ticks=rows.filter((r,i)=>i===0||i===rows.length-1||i%Math.ceil(rows.length/5)===0).map(r=>r.period);
 svg.append('g').attr('transform','translate(0,'+(H-m.bottom)+')').call(d3.axisBottom(x).tickValues(ticks));
 series.forEach((s,i)=>{
 const valid=r=>r[s.key]!==''&&Number.isFinite(Number(r[s.key]));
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
 put('lead-5g-note','+'+f(v('accesses_5g_yoy_growth'))+'% interanual · SUBTEL');
 put('lead-share',f(100*v('accesses_5g')/v('mobile_internet_all_technologies'))+'%');
 put('lead-speed',f(q.download_mbps_test_weighted,2)+' Mbps');put('lead-speed-note',f(q.download_qoq_pct)+'% trimestral · Ookla');
 put('lead-latency',f(q.latency_ms_test_weighted,1)+' ms');put('lead-latency-note','+'+f(q.latency_qoq_pct)+'% trimestral · Ookla');
 put('crossover-note','Septiembre 2026: el 5G supera al 4G por '+f(Number(a.connections_5g)-Number(a.connections_4g),0)+' conexiones.');
 chart('trend-adoption',adoption.map(r=>({...r,g4:Number(r.connections_4g)/1e6,g5:Number(r.connections_5g)/1e6})),[{key:'g4',label:'4G · millones',color:'#415c78'},{key:'g5',label:'5G · millones',color:'#187c83'}]);
 const sel=document.getElementById('trend-metric');const refresh=()=>chart('trend-quality',quality.filter(r=>r.network==='mobile'),[{key:sel.value,label:sel.options[sel.selectedIndex].text,color:'#187c83'}]);sel.addEventListener('change',refresh);refresh();
}catch(err){put('trend-adoption','No se pudo cargar la serie.');put('trend-quality','No se pudo cargar la serie.');console.error(err);}
})();
