/* National adoption and performance — editorial chart system. */
(async function(){
const f=(v,d=1)=>Number(v).toLocaleString('es-CL',{maximumFractionDigits:d,minimumFractionDigits:d});
const put=(id,value)=>document.getElementById(id).textContent=value;
const finite=v=>v!==null&&v!==undefined&&String(v).trim()!==''&&Number.isFinite(Number(v));
const sign=v=>Number(v)>0?'+':'';
const axisNumber=v=>Math.abs(v)>=1e6?f(v/1e6,1)+' M':f(v,Number.isInteger(v)?0:1);
const periodLabel=p=>/Q[1-4]$/i.test(p)?p.slice(-1)+'T '+p.slice(2,4):p.slice(0,4);
const month=p=>{const [y,m]=p.split('-').map(Number);return new Intl.DateTimeFormat('es-CL',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(y,m-1,1)));};
const sorted=rows=>[...rows].sort((a,b)=>a.period.localeCompare(b.period));

// Standalone SVG/PNG: preserve the plotted geometry, inline computed chart styles and add provenance.
function attachChartExport(el,svg,title,source,note,options={}){
 const ns='http://www.w3.org/2000/svg',make=(tag,attrs={})=>{const node=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));return node;};
 const wrapText=(value,max=112)=>{const lines=[];let line='';for(const word of String(value||'').split(/\s+/)){if(line&&line.length+word.length+1>max){lines.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)lines.push(line);return lines;};
 function build(){
  const vb=svg.viewBox.baseVal, width=1200, pad=48, chartW=width-pad*2, chartH=chartW*vb.height/vb.width;
  const titles=wrapText(title,64), notes=wrapText(note,118), sources=wrapText(source,118);
  const legend=options.legend||[], legendCols=2, legendRows=Math.ceil(legend.length/legendCols);
  const legendTop=76+titles.length*37;
  const top=legendTop+legendRows*30+(legendRows?10:0), height=top+chartH+24+(notes.length+sources.length)*23+48;
  const out=make('svg',{xmlns:ns,width,height,viewBox:'0 0 '+width+' '+height});
  out.append(make('rect',{width,height,fill:'#f7f6f2'}));
  const text=(str,x,y,size,color,weight='400')=>{const t=make('text',{x,y,'font-family':'Arial, sans-serif','font-size':size,fill:color,'font-weight':weight});t.textContent=str;out.append(t);};
  text('TECHSCOPE CHILE  /  OBSERVATORIO DE CONECTIVIDAD',pad,36,15,'#087e78','700');
  titles.forEach((line,i)=>text(line,pad,76+i*37,30,'#101d30','700'));
  legend.forEach((item,i)=>{
   const x=pad+(i%legendCols)*chartW/legendCols,y=legendTop+Math.floor(i/legendCols)*30;
   const mark=make('line',{x1:x,x2:x+25,y1:y-5,y2:y-5,stroke:item.color,'stroke-width':3});
   if(item.dash)mark.setAttribute('stroke-dasharray','5 4');
   out.append(mark);text(item.name,x+35,y,18,'#101d30','600');
  });
  const copy=svg.cloneNode(true);
  const original=[svg,...svg.querySelectorAll('*')],cloned=[copy,...copy.querySelectorAll('*')];
  const props=['fill','stroke','stroke-width','stroke-dasharray','stroke-linecap','stroke-linejoin','opacity','fill-opacity','stroke-opacity','font-size','font-weight','text-anchor','dominant-baseline'];
  original.forEach((node,i)=>{const c=getComputedStyle(node);for(const prop of props){const val=c.getPropertyValue(prop);if(val)cloned[i].style.setProperty(prop,val);}cloned[i].style.fontFamily='Arial, sans-serif';});
  copy.setAttribute('x',pad);copy.setAttribute('y',top);copy.setAttribute('width',chartW);copy.setAttribute('height',chartH);out.append(copy);
  let y=top+chartH+30;out.append(make('line',{x1:pad,x2:width-pad,y1:y-18,y2:y-18,stroke:'#bac7c7'}));
  for(const line of [...sources,...notes]){text(line,pad,y,16,'#536273');y+=23;}
  text('selguetagodoy.github.io/techscope-chile/conectividad/',pad,height-18,14,'#164e63');
  return {xml:new XMLSerializer().serializeToString(out),width,height};
 }
 const actions=document.createElement('div');actions.className='chart-export-actions';actions.setAttribute('role','group');actions.setAttribute('aria-label','Exportar gráfico');
 const feedback=document.createElement('span');feedback.setAttribute('role','status');
 const save=(blob,name)=>{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const stem=options.stem||'techscope-'+el.id.replace(/^trend-/,'');
 for(const format of ['SVG','PNG']){const b=document.createElement('button');b.type='button';b.textContent='Descargar '+format;b.onclick=async()=>{b.disabled=true;feedback.textContent='';try{const {xml,width,height}=build(),blob=new Blob([xml],{type:'image/svg+xml;charset=utf-8'});if(format==='SVG'){save(blob,stem+'.svg');return;}const url=URL.createObjectURL(blob);try{const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url;});const canvas=document.createElement('canvas');canvas.width=Math.round(width*2);canvas.height=Math.round(height*2);const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,canvas.width,canvas.height);const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!png)throw Error('PNG no disponible');save(png,stem+'.png');}finally{URL.revokeObjectURL(url);}}catch(err){feedback.textContent='No se pudo exportar el gráfico.';}finally{b.disabled=false;}};actions.append(b);}actions.append(feedback);el.append(actions);
}

window.TechScopeChartExport=attachChartExport;
window.dispatchEvent(new Event('techscope-chart-export-ready'));
const chart=(id,rows,series,options={})=>{
 const el=document.getElementById(id);el.replaceChildren();
 rows=sorted(rows);
 if(!rows.length){el.textContent='Datos no disponibles';return;}
 const W=Math.max(290,Math.round(el.clientWidth-24)),H=W<400?235:300,m={top:40,right:22,bottom:36,left:42};
 const x=d3.scalePoint().domain(rows.map(r=>r.period)).range([m.left,W-m.right]);
 const y=d3.scaleLinear().domain([0,d3.max(rows,r=>d3.max(series,s=>finite(r[s.key])?Number(r[s.key]):null))||1]).nice().range([H-m.bottom,m.top]);
 const svg=d3.select(el).append('svg').attr('viewBox','0 0 '+W+' '+H).attr('role','img').attr('aria-label',series.map(s=>s.label).join(' y ')+' desde '+rows[0].period+' hasta '+rows.at(-1).period);
 svg.append('g').attr('class','chart-grid').attr('transform','translate('+m.left+',0)').call(d3.axisLeft(y).ticks(4).tickSize(-(W-m.left-m.right)).tickFormat('')).call(g=>g.select('.domain').remove()).call(g=>g.selectAll('line').attr('stroke','#dfe5e3').attr('stroke-width',1));
 svg.append('g').attr('transform','translate('+m.left+',0)').call(d3.axisLeft(y).ticks(4).tickFormat(axisNumber).tickSize(0).tickPadding(8)).call(g=>g.select('.domain').remove());
 const quarterly=/Q[1-4]$/i.test(rows[0].period);
 const candidates=rows.filter((r,i)=>i===0||i===rows.length-1||(quarterly?i%4===0:r.period.endsWith('-01'))).map(r=>r.period);
 // One tick per rendered label, with explicit spacing and preference for the latest period.
 const unique=[...new Map(candidates.map(t=>[periodLabel(t),t])).values()];
 const ticks=[];
 for(const t of unique){if(!ticks.length||x(t)-x(ticks.at(-1))>=52){ticks.push(t);}else if(t===rows.at(-1).period&&ticks.length>1){ticks[ticks.length-1]=t;}}
 svg.append('g').attr('class','chart-x-axis').attr('transform','translate(0,'+(H-m.bottom)+')').call(d3.axisBottom(x).tickValues(ticks).tickFormat(periodLabel).tickSize(0).tickPadding(10));
 if(options.cross&&x(options.cross)!==undefined){svg.append('line').attr('x1',x(options.cross)).attr('x2',x(options.cross)).attr('y1',m.top).attr('y2',H-m.bottom).attr('stroke','#a8432b').attr('stroke-dasharray','4 4');svg.append('text').attr('x',Math.min(W-m.right,x(options.cross))).attr('y',29).attr('text-anchor','end').attr('fill','#a8432b').attr('font-size',10).text('Cruce 5G / 4G');}
 series.forEach((s,i)=>{
 const valid=r=>finite(r[s.key]);const pts=rows.filter(valid);if(!pts.length)return;
 svg.append('path').datum(rows).attr('fill','none').attr('stroke',s.color).attr('stroke-width',2.7).attr('stroke-linecap','round').attr('stroke-linejoin','round').attr('d',d3.line().defined(valid).x(r=>x(r.period)).y(r=>y(Number(r[s.key]))));
 svg.selectAll('.point-'+i).data(pts).join('circle').attr('class','point-'+i).attr('cx',r=>x(r.period)).attr('cy',r=>y(Number(r[s.key]))).attr('r',(r,j)=>j===pts.length-1?3.8:pts.length>25?0:2.5).attr('fill',s.color).append('title').text(r=>r.period+' · '+s.label+': '+f(r[s.key],2));
 const last=pts.at(-1);
 const label=s.label.split(' · ')[0];
 const lx=m.left+i*(W-m.left-m.right)/series.length;
 svg.append('line').attr('x1',lx).attr('x2',lx+13).attr('y1',12).attr('y2',12).attr('stroke',s.color).attr('stroke-width',3);
 svg.append('text').attr('x',lx+19).attr('y',16).attr('fill',s.color).attr('font-weight','600').attr('font-size',11).text(label+' '+f(last[s.key],1));
 });
 attachChartExport(el,svg.node(),id==='trend-adoption'?'Evolución de conexiones 4G y 5G':series[0].label+' · Internet móvil',id==='trend-adoption'?'Fuente: SUBTEL, series de conexiones móviles.':'Fuente: Ookla Open Data, serie nacional ponderada por tests.',(id==='trend-adoption'?'Conexiones, no personas únicas. Valores en millones. ':'Mediciones voluntarias; no representan exclusivamente 5G. ')+rows[0].period+' — '+rows.at(-1).period);
 const details=document.createElement('details');details.className='chart-data';const summary=document.createElement('summary');summary.textContent='Consultar tabla de datos';details.append(summary);
 const wrap=document.createElement('div');wrap.className='chart-data-scroll';const table=document.createElement('table');
 const head=table.createTHead().insertRow();for(const label of ['Período',...series.map(s=>s.label)]){const th=document.createElement('th');th.scope='col';th.textContent=label;head.append(th);}
 const body=table.createTBody();for(const row of rows){const tr=body.insertRow();for(const val of [row.period,...series.map(s=>finite(row[s.key])?f(row[s.key],2):'N/D')]){tr.insertCell().textContent=val;}}wrap.append(table);details.append(wrap);el.append(details);
};
try{
 const [rawAdoption,snapshot,quality]=await Promise.all([d3.csv('data/subtel_sector_series/mobile_4g_5g_convergence_monthly.csv'),d3.csv('data/subtel_sector_2026/sector_snapshot_2026q3.csv'),d3.csv('data/ookla/chile_2024q1_2026q3_longitudinal.csv')]);
 const adoption=sorted(rawAdoption),mobile=sorted(quality.filter(r=>r.network==='mobile'));
 const latest=sorted(snapshot).at(-1).period;
 const v=k=>{const value=snapshot.find(r=>r.period===latest&&r.indicator===k)?.value;return finite(value)?Number(value):null;};
 const a=adoption.at(-1),q=mobile.at(-1);
 put('lead-5g',f(v('accesses_5g')/1e6,2)+' M');
 put('lead-5g-note',sign(v('accesses_5g_yoy_growth'))+f(v('accesses_5g_yoy_growth'))+'% interanual · SUBTEL');
 put('lead-share',f(100*v('accesses_5g')/v('mobile_internet_all_technologies'))+'%');
 put('lead-speed',f(q.download_mbps_test_weighted,2)+' Mbps');put('lead-speed-note',sign(q.download_qoq_pct)+f(q.download_qoq_pct)+'% trimestral · Ookla');
 put('lead-latency',f(q.latency_ms_test_weighted,1)+' ms');put('lead-latency-note',sign(q.latency_qoq_pct)+f(q.latency_qoq_pct)+'% trimestral · Ookla');
 const gap=Number(a.connections_5g)-Number(a.connections_4g);
 put('crossover-note',month(a.period)+': el 5G '+(gap>0?'supera al 4G por '+f(gap,0)+' conexiones.':gap<0?'se sitúa por debajo del 4G en '+f(-gap,0)+' conexiones.':'iguala al 4G.'));
 const cross=adoption.find(r=>finite(r.connections_5g)&&finite(r.connections_4g)&&Number(r.connections_5g)>Number(r.connections_4g));
 const header=document.getElementById('trend-adoption').previousElementSibling;
 const controls=document.createElement('div');controls.className='trend-range';
 const label=document.createElement('label');label.htmlFor='adoption-range';label.textContent='Período';
 const range=document.createElement('select');range.id='adoption-range';range.add(new Option('Desde 2021 (5G)','2021'));range.add(new Option('Serie completa','all'));controls.append(label,range);header.append(controls);
 const renderAdoption=()=>chart('trend-adoption',adoption.filter(r=>range.value==='all'||r.period>='2021-01').map(r=>({...r,g4:finite(r.connections_4g)?Number(r.connections_4g)/1e6:null,g5:finite(r.connections_5g)?Number(r.connections_5g)/1e6:null})),[{key:'g4',label:'4G · millones',color:'#49738c'},{key:'g5',label:'5G · millones',color:'#087e78'}],{cross:cross?.period});
 const sel=document.getElementById('trend-metric');const refresh=()=>chart('trend-quality',mobile,[{key:sel.value,label:sel.options[sel.selectedIndex].text,color:'#087e78'}]);
 range.addEventListener('change',renderAdoption);sel.addEventListener('change',refresh);renderAdoption();refresh();
 let lastWidth=window.innerWidth;window.addEventListener('resize',()=>{if(Math.abs(window.innerWidth-lastWidth)>30){lastWidth=window.innerWidth;renderAdoption();refresh();}});
}catch(err){put('trend-adoption','No se pudo cargar la serie.');put('trend-quality','No se pudo cargar la serie.');console.error(err);}
})();
