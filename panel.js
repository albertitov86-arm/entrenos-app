/* Pantallas nuevas. montarPanel recibe los datos y devuelve ver() y redibuja(). */
function montarPanel(DATA){
const D=DATA,P=D.panel,S=P.serie,E=P.estadisticas,L=D.plan,I=D.informes;
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';').replace(/[\u2600-\u27BF\uFE0F]|\p{Extended_Pictographic}/gu,'').trim();
const f=(n,d=0)=>n==null?'–':Number(n).toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d});
const dt=s=>new Date(s+'T12:00:00'),iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const HOY=iso(new Date()),dias=(a,b)=>Math.round((dt(b)-dt(a))/864e5),mas=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return iso(d)};
const fc=s=>dt(s).toLocaleDateString('es-ES',{day:'numeric',month:'short'}),fl=s=>dt(s).toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'});
const hm=h=>{const m=Math.round(h*60);return (m>=60?Math.floor(m/60)+' h ':'')+(m%60||m<60?m%60+' min':'')};
const sum=a=>a.reduce((x,y)=>x+(y||0),0),med=a=>{a=a.filter(x=>x!=null);return a.length?sum(a)/a.length:null},may=s=>s[0].toUpperCase()+s.slice(1);
const DEP={Carretera:'#3987e5',Gravel:'#d95926',MTB:'#199e70',Rodillo:'#c98500',Correr:'#d55181',Fuerza:'#9085e9',Otros:'#8d8b86'},CT={Nadar:'#2fb5c4'},BICI=['Carretera','Gravel','MTB','Rodillo'];
const TIPO={Ride:'Carretera',GravelRide:'Gravel',MountainBikeRide:'MTB',VirtualRide:'Rodillo'};
const ZC={Z1:'#8d8b86',Z2:'#3987e5',Z3:'#199e70',Z4:'#c98500',Z5:'#d95926','Z6+':'#d55181'},ZN={Z1:'Recuperación',Z2:'Resistencia',Z3:'Tempo',Z4:'Umbral',Z5:'VO2máx','Z6+':'Anaeróbico'};
const ACC='#6B93FF',GR='#A3A19C',FU='intervals.icu',FG='intervals.icu, datos de Garmin';
/* ---- piezas ---- */
let cola=[];
const ch=fn=>`<div class="ch" data-c="${cola.push(fn)-1}"></div>`;
const num=(n,d=0,u='')=>`<span class="cn" data-n="${n??''}" data-d="${d}">${f(n,d)}</span>${u?`<small>${u}</small>`:''}`;
const card=(t,{tag='',tc='',cl='',pie=FU,viejo=0},b)=>`<section class="card ${cl}"><div class="cab"><h2>${t}</h2>${tag?`<span class="pill ${tc}">${tag}</span>`:''}</div>${b}${pie&&(viejo||pie.includes('id='))?`<div class="pie ${viejo?'viejo':''}">${pie}</div>`:''}</section>`;
const big=(...a)=>`<div class="big">${num(...a)}</div>`;
const ley=o=>`<div class="ley">${o.map(([n,c])=>`<span><i style="background:${c}"></i>${n}</span>`).join('')}</div>`;
const T=$('#tip'),tip=(e,h)=>{T.innerHTML=h;T.style.opacity=1;const w=T.offsetWidth,x=e.clientX+16;T.style.left=Math.max(8,x+w>innerWidth-8?e.clientX-w-16:x)+'px';T.style.top=Math.max(8,Math.min(innerHeight-T.offsetHeight-8,e.clientY-T.offsetHeight-14))+'px'},noTip=()=>T.style.opacity=0;
const tr=(n,c,v)=>`<div><i style="background:${c}"></i>${n}: ${v}</div>`;
const grupos={};
/* líneas: series=[{n,c,v,d,u,dash}] */
const linea=({x,s,h=150,min,max,ref,refs=[],fx=v=>v,gr,marcas=[],relleno})=>(el,an)=>{
 const W=el.clientWidth,pl=34,pr=8,pt=10,pb=22,all=s.flatMap(q=>q.v).concat(refs.map(r=>r.v)).filter(v=>v!=null);
 let lo=min??Math.min(...all),hi=max??Math.max(...all);if(min==null){const g=(hi-lo)*.12||1;lo-=g;hi+=g}else if(max==null)hi*=1.08;
 const X=i=>pl+i/(x.length-1||1)*(W-pl-pr),Y=v=>pt+(1-(v-lo)/(hi-lo))*(h-pt-pb);
 const paso=[1,2,5,10,20,25,50,100,200].find(p=>(hi-lo)/p<=4)||500;let g='';
 for(let v=Math.ceil(lo/paso)*paso;v<=hi;v+=paso)g+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#34363A" stroke-width="${v===0&&lo<0?1.5:.7}"/><text x="${pl-7}" y="${Y(v)+4}" text-anchor="end">${v}</text>`;
 const nt=W<340?3:5;for(let k=0;k<nt;k++){const i=Math.round(k*(x.length-1)/(nt-1));g+=`<text x="${X(i)}" y="${h-4}" text-anchor="${k?k==nt-1?'end':'middle':'start'}">${fx(x[i])}</text>`}
 refs.forEach(r=>g+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(r.v)}" y2="${Y(r.v)}" stroke="${r.c||GR}" stroke-dasharray="3 4"/><text x="${W-pr}" y="${Y(r.v)-5}" text-anchor="end">${r.n}</text>`);
 marcas.forEach(m=>g+=`<line x1="${X(m.i)}" x2="${X(m.i)}" y1="${pt}" y2="${h-pb}" stroke="${ACC}" stroke-dasharray="2 3"/><text x="${X(m.i)-5}" y="${pt+9}" text-anchor="end">${m.n}</text>`);
 s.forEach(q=>{let d='',on=0;q.v.forEach((v,i)=>{if(v==null){on=0;return}d+=(on?'L':'M')+X(i).toFixed(1)+','+Y(v).toFixed(1);on=1});g+=`<path class="ln" d="${d}" fill="none" stroke="${q.c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`});
 g+=`<g class="cr" visibility="hidden"><line y1="${pt}" y2="${h-pb}" stroke="#F2F0EC" stroke-opacity=".5"/>${s.map(q=>`<circle r="4.5" fill="${q.c}" stroke="#1D1E20" stroke-width="2"/>`).join('')}</g>`;
 el.innerHTML=`<svg height="${h}" role="img" aria-label="${s.map(q=>q.n).join(', ')}">${g}</svg>`;
 if(an&&!RM)$$('.ln',el).forEach(p=>{const l=p.getTotalLength();p.animate([{strokeDasharray:l+' '+l,strokeDashoffset:l},{strokeDasharray:l+' '+l,strokeDashoffset:0}],{duration:1000,easing:'ease-out'})});
 const cr=$('.cr',el),pon=i=>{if(i==null)return cr.setAttribute('visibility','hidden');cr.setAttribute('visibility','visible');const a=cr.firstChild;a.setAttribute('x1',X(i));a.setAttribute('x2',X(i));s.forEach((q,k)=>{const c=cr.children[k+1],v=q.v[i];c.setAttribute('visibility',v==null?'hidden':'inherit');if(v!=null){c.setAttribute('cx',X(i));c.setAttribute('cy',Y(v))}})};
 const G=gr?(grupos[gr]??=[]):[];const yo={pon,s};G.push(yo);
 const sv=$('svg',el);sv.onpointermove=sv.onpointerdown=e=>{const r=sv.getBoundingClientRect(),i=Math.max(0,Math.min(x.length-1,Math.round((e.clientX-r.left-pl)/(W-pl-pr)*(x.length-1))));G.forEach(o=>o.pon(i));tip(e,`<b>${fx(x[i],1)}</b>`+G.flatMap(o=>o.s).map(q=>tr(q.n,q.c,q.v[i]==null?'sin dato':f(q.v[i],q.d||0)+(q.u||''))).join(''))};
 sv.onpointerleave=()=>{G.forEach(o=>o.pon(null));noTip()};
};
/* barras apiladas: capas=[{n,c,v}] */
const barras=({x,capas,h=150,u='',d=0,fx=v=>v,ref,hi=-1,tipx=()=>''})=>(el,an)=>{
 const W=el.clientWidth,pl=34,pt=12,pb=22,n=x.length,t=x.map((_,i)=>sum(capas.map(c=>c.v[i]))),mx=Math.max(...t,ref?.v||0)*1.08||1,bw=(W-pl)/n,Y=v=>pt+(1-v/mx)*(h-pt-pb);
 const paso=[1,2,5,10,20,50,100,200,250,500].find(p=>mx/p<=4)||1000;let g='';
 for(let v=0;v<=mx;v+=paso)g+=`<line x1="${pl}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="#34363A" stroke-width=".7"/><text x="${pl-7}" y="${Y(v)+4}" text-anchor="end">${v}</text>`;
 const cada=Math.ceil(n/(W/52));
 x.forEach((q,i)=>{let b=0;const w=Math.min(28,bw-3),x0=pl+i*bw+(bw-w)/2;g+=`<g class="ba" style="transform-origin:0 ${Y(0)}px">`;const vis=capas.filter(c=>c.v[i]>0);vis.forEach((c,k)=>{const y1=Y(b),y2=Y(b+c.v[i]);b+=c.v[i];const hh=Math.max(1,y1-y2-(k?2:0));g+=`<rect x="${x0}" y="${y2}" width="${w}" height="${hh}" rx="${Math.min(4,hh/2)}" fill="${c.c}" ${hi>=0&&hi!==i&&capas.length<2?'opacity=".55"':''}/>`});g+='</g>';if((n-1-i)%cada===0)g+=`<text x="${x0+w/2}" y="${h-4}" text-anchor="middle">${fx(q)}</text>`});
 if(ref)g+=`<line x1="${pl}" x2="${W}" y1="${Y(ref.v)}" y2="${Y(ref.v)}" stroke="#F2F0EC" stroke-dasharray="3 4"/><text x="${W}" y="${Y(ref.v)-5}" text-anchor="end">${ref.n}</text>`;
 el.innerHTML=`<svg height="${h}" role="img" aria-label="${capas.map(c=>c.n).join(', ')}">${g}</svg>`;
 if(an&&!RM)$$('.ba',el).forEach((b,i)=>b.animate([{transform:'scaleY(0)'},{transform:'none'}],{duration:600,delay:i*18,fill:'backwards',easing:'cubic-bezier(.2,.7,.2,1)'}));
 const sv=$('svg',el);sv.onpointermove=sv.onpointerdown=e=>{const i=Math.floor((e.clientX-sv.getBoundingClientRect().left-pl)/bw);if(i<0||i>=n)return noTip();tip(e,`<b>${tipx(x[i])||fx(x[i])}</b>`+(capas.filter(c=>c.v[i]>0).map(c=>tr(c.n,c.c,f(c.v[i],d)+u)).join('')||'<div>Sin actividad</div>'))};sv.onpointerleave=noTip;
};
const donut=(o,u,d=1)=>(el,an)=>{const t=sum(o.map(a=>a[1]));let a0=0,g='';o.forEach(([n,v,c])=>{const l=v/t*100;g+=`<circle data-t="${esc(n)}|${f(v,d)}${u}|${f(l)}|${c}" cx="60" cy="60" r="48" fill="none" stroke="${c}" stroke-width="14" pathLength="100" stroke-dasharray="${Math.max(.5,l-1)} 100" stroke-dashoffset="${-a0}"/>`;a0+=l});
 el.innerHTML=`<div class="donut"><svg viewBox="0 0 120 120" style="transform:rotate(-90deg)">${g}</svg><div>${o.map(([n,v,c])=>`<div class="fil"><span><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:${c};margin-right:7px"></i>${n}</span><b>${f(v,d)}${u}</b></div>`).join('')}</div></div>`;
 $$('circle',el).forEach(c=>{if(an&&!RM)c.animate([{strokeDasharray:'0 100'},{strokeDasharray:c.getAttribute('stroke-dasharray')}],{duration:900,easing:'ease-out'});c.onpointermove=c.onpointerdown=e=>{const [n,v,p,k]=c.dataset.t.split('|');tip(e,`<b>${n}</b>${tr(p+' %',k,v)}`)};c.onpointerleave=noTip})};
const anillo=(v,c,txt)=>(el,an)=>{el.innerHTML=`<svg viewBox="0 0 120 120" style="max-width:150px;margin:auto"><circle cx="60" cy="60" r="50" fill="none" stroke="#34363A" stroke-width="9"/><circle class="a" cx="60" cy="60" r="50" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round" pathLength="100" stroke-dasharray="${v} 100" transform="rotate(-90 60 60)"/><text x="60" y="70" text-anchor="middle" style="font-size:32px;font-weight:300;fill:#F2F0EC">${f(v)}</text></svg>`;if(an&&!RM)$('.a',el).animate([{strokeDasharray:'0 100'},{strokeDasharray:v+' 100'}],{duration:1000,easing:'ease-out'});const s=$('svg',el);s.onpointermove=s.onpointerdown=e=>tip(e,txt);s.onpointerleave=noTip};
/* ---- datos derivados ---- */
const uSal=[...S].reverse().find(p=>p.hrv!=null||p.sueno!=null),faltan=uSal?dias(uSal.d,P.generado_dia):0,viejo=faltan>1;
const sem=E.semanas,esta=sem.at(-1),pas=sem.at(-2),hT=w=>sum(Object.values(w.h)),kB=w=>sum(BICI.map(b=>w.km[b]||0));
const plan=D.planificados,obj=P.objetivos.filter(o=>o.fecha>=HOY).map(o=>({...o,dias:dias(HOY,o.fecha)}));
const prox=plan.filter(s=>s.fecha>=HOY).sort((a,b)=>a.fecha<b.fecha?-1:1),les=D.lesiones.filter(l=>l.activa),ult=I[0];
const FA='Derivado en parte de datos de dispositivos Garmin.';
const nh=S.filter(p=>p.sueno!=null).slice(-7),s7=med(nh.map(p=>p.sueno));
const avisoLes=les.length?`<p class="mut" style="margin:8px 0 0">Tienes una lesión activa (${esc(les[0].gravedad)}). Confirma esta carga con tu médico o fisio.</p>`:'';
const perfil=p=>(el,an)=>{const W=el.clientWidth,h=96,t=sum(p.map(q=>q[0])),mx=Math.max(110,...p.flatMap(q=>[q[1],q[2]]));let x=0,g='';p.forEach(([s,a,b])=>{const w=s/t*W,m=(a+b)/2,z=m<56?'Z1':m<76?'Z2':m<91?'Z3':m<106?'Z4':m<121?'Z5':'Z6+';g+=`<path d="M${x},${h}V${h-a/mx*h}L${x+w-1.5},${h-b/mx*h}V${h}Z" fill="${ZC[z]}" data-t="${z}, ${ZN[z]}|${Math.round(s/60)} min|${a===b?f(a):f(a)+' a '+f(b)} % FTP"/>`;x+=w});el.innerHTML=`<svg height="${h}">${g}</svg>`;$$('path',el).forEach((c,i)=>{if(an&&!RM){c.style.transformOrigin='0 '+h+'px';c.animate([{transform:'scaleY(0)'},{transform:'none'}],{duration:500,delay:i*30,fill:'backwards'})}c.onpointermove=c.onpointerdown=e=>{const a=c.dataset.t.split('|');tip(e,`<b>${a[0]}</b>${a[1]}<br>${a[2]}`)};c.onpointerleave=noTip})};
const sesion=(s,cl='')=>{const ya=I.some(i=>i.fecha===s.fecha);return card(s.fecha===HOY?'Sesión de hoy':'Próxima sesión',{cl,tag:ya?'Ya has salido hoy':s.fecha===HOY?'':may(fc(s.fecha)),tc:ya?'ok':''},`<div class="tit">${esc(s.titulo)}</div><div class="datos"><i>${icono('reloj',14)}${hm(s.duracion_s/3600)}</i><i>${icono('barras',14)}${s.tss} TSS</i></div>${ch(perfil(s.perfil))}${les.length?'<p class="mut" style="margin:10px 0 0;font-size:13px">Con la lesión activa, confírmala con tu médico o fisio.</p>':''}`)};
/* ---- lista diaria ---- */
const KL='p27-lista',lee=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},pon=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let lista=lee(KL,['Entreno del día','Movilidad','Dormir 7 horas o más']),hechoHoy=lee('p27-'+HOY,[]);
const pintaLista=()=>{const e=$('#lista');if(!e)return;const q=$('#hbt');q.innerHTML=lista.map((t,i)=>`<button type="button" class="${hechoHoy.includes(t)?'on':''}" aria-pressed="${hechoHoy.includes(t)}" data-h="${i}">${icono('bien',17)}${esc(t)}</button>`).join('');$$('button',q).forEach((b,i)=>b.onclick=()=>{const t=lista[i];hechoHoy=hechoHoy.includes(t)?hechoHoy.filter(z=>z!==t):[...hechoHoy,t];pon('p27-'+HOY,hechoHoy);pintaLista()});e.innerHTML=lista.map((t,i)=>`<div class="chk"><span>${esc(t)}</span><button type="button" data-b="${i}" aria-label="Quitar ${esc(t)}">×</button></div>`).join('')||'<p class="mut">Añade tu primer hábito.</p>';
 $$('button',e).forEach(b=>b.onclick=v=>{v.preventDefault();lista.splice(+b.dataset.b,1);pon(KL,lista);pintaLista()})};
/* ---- pantallas ---- */
const cab=(a,b,h)=>`<div class="fecha">${may(fl(HOY))} / ${App.cuando()}</div><h1>${a} <em>${b}</em></h1><p class="hechos">${h.join('<i>/</i>')}</p>`;
const est=t=>t<-20?['bad','Fatiga alta']:t<-10?['warn','Algo cargado']:['ok','Fatiga baja'];
/* ---- piezas visuales ---- */
const COLE={good:'#3DBE5A',warning:'#F0B429',serious:'#EC835A',critical:'#F0605A'};
const chip=(ic,c,t=17)=>`<span class="tic" style="--c:${c}">${icono(ic,t)}</span>`;
const aro=(v,mx,c,txt,sub,cl='')=>`<div class="aro ${cl}"><svg viewBox="0 0 120 120" role="img" aria-label="${sub}: ${txt.replace(/<[^>]*>/g,' ')}"><circle cx="60" cy="60" r="51" fill="none" stroke="#2b2d31" stroke-width="10"/>${v==null?'':`<circle class="arc" cx="60" cy="60" r="51" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round" pathLength="100" stroke-dasharray="${Math.max(1,Math.min(100,v/mx*100))} 100" transform="rotate(-90 60 60)"/>`}</svg><b>${txt}</b><span>${sub}</span></div>`;
const chispa=(v,c)=>{const q=v.map((y,i)=>[i,y]).filter(p=>p[1]!=null);if(q.length<2)return '';const a=q.map(p=>p[1]),lo=Math.min(...a),hi=Math.max(...a),X=i=>i/(v.length-1)*96+2,Y=y=>27-(y-lo)/((hi-lo)||1)*22;return `<svg class="chi" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path d="${q.map((p,k)=>(k?'L':'M')+X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join('')}" fill="none" stroke="${c}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg>`};
const barrita=(v,mx,c)=>`<div class="bta"><i style="width:${Math.max(2,Math.min(100,v/mx*100))}%;background:${c}"></i></div>`;
/* baldosa: icono, dato grande y un dibujo. `ir` es un enlace; `ev`, un botón */
const bal=(ic,c,n,v,u,{dib='',sub='',ir='',ev='',on=0}={})=>{const d=`<div class="bcab">${chip(ic,c)}<span>${n}</span></div><div class="bval">${v}${u?`<small>${u}</small>`:''}</div>${sub?`<div class="bsub">${sub}</div>`:''}${dib}`;return ir?`<a class="card bal" href="${ir}">${d}</a>`:ev?`<button class="card bal ${on?'on':''}" aria-pressed="${!!on}" ${ev}>${d}</button>`:`<div class="card bal">${d}</div>`};
const pleg=(ic,t,b)=>`<details class="card s4 plg"><summary>${icono(ic,18)}<span>${t}</span></summary>${b}</details>`;
const GRU=[['entrenos','Resumen'],['analizador','Análisis'],['fuerza','Fuerza'],['pruebas','Pruebas'],['resumen','Mi año']];
const top=(t,s='',x='')=>`<div class="tope"><div><div class="fecha">${s||may(fl(HOY))}</div><h1>${t}</h1></div>${x}${App.refresca()}</div>`;
const topG=(id,s)=>top('Entrenos',s)+`<nav class="subn" aria-label="Apartados de Entrenos">${GRU.map(([k,n])=>`<a href="#${k}" class="${k===id?'on':''}" ${k===id?'aria-current="page"':''}>${n}</a>`).join('')}</nav>`;
const filaE=i=>{const t=TIPO[i.tipo]||i.tipo,hay=recorridos?.rutas?.some(r=>r.id===i.id);return `<${hay?`button onclick="location.hash='recorridos';rcAbre('${esc(i.id)}')"`:'div'} class="fen">${chip('bici',DEP[t]||GR,18)}<span class="fnm"><b>${esc(i.nombre)}</b><small>${may(fc(i.fecha))}${i.avg?` · ${i.avg} W`:''}${i.fc_media?` · ${i.fc_media} ppm`:''}</small></span><strong>${hm(i.duracion_min/60)}</strong></${hay?'button':'div'}>`};
/* ---- Hoy ---- */
const tira=()=>{const l=mas(HOY,-((dt(HOY).getDay()+6)%7)),he=hechas();return `<a class="card s4 lk" href="#calendario"><div class="tira">${['L','M','X','J','V','S','D'].map((n,k)=>{const d=mas(l,k),h=he.filter(i=>i.fecha===d),p=plan.some(s=>s.fecha===d),i=h.find(x=>!x.wod)||h[0],c=i&&(CT[i.tipo]||DEP[i.deporte]||DEP.Otros);return `<div class="${d===HOY?'hoy':''}"><small>${n}</small><span class="${i?'':p?'pre':'vac'}" ${i?`style="background:${c}"`:''} role="img" aria-label="${i?esc(i.tipo):p?'Sesión prevista':'Sin actividad'}">${i?icoDep(i.tipo,17):p?icoDep('Carretera',16):''}</span></div>`}).join('')}</div><div class="lin"><span>${hm(hT(esta))} esta semana</span><span class="mut">meta ${D.metas.horas_semana} h</span></div>${barrita(hT(esta),D.metas.horas_semana,ACC)}</a>`};
const hoy=()=>{const d=P.disposicion,cD=viejo?GR:d.puntos>=70?COLE.good:d.puntos>=45?COLE.warning:COLE.critical,bb=uSal&&uSal.bb_max,peor=d.factores.filter(x=>x.estado!=='good')[0],IF={Forma:['sube','Forma'],HRV:['pulso','VFC'],'Pulso reposo':['salud','Pulso'],'Sueño':['luna','Sueño']};
 return top(`Hola, Alberto`,'',climaHoy(true))+vVolcado()+`<div class="grid">${climaHoy()}
 <a class="card s4 lk" href="#salud"><div class="aros">${aro(uSal?.sueno,8,'#9085e9',`${f(uSal?.sueno,1)}<small>h</small>`,'Sueño')}${aro(d.puntos,100,cD,f(d.puntos),'Disposición','gr')}${bb!=null?aro(bb,100,'#3987e5',f(bb),'Batería'):aro(uSal?.hrv,Math.max(P.hoy.hrv_base||1,1),'#199e70',`${f(uSal?.hrv)}<small>ms</small>`,'VFC')}</div>
 ${viejo?`<p class="frs"><b>Datos del ${fc(uSal.d)}.</b> Falta sincronizar Garmin.</p>`:`<div class="semf">${d.factores.map(x=>`<span style="--c:${COLE[x.estado]||GR}">${icono(IF[x.nombre]?.[0]||'pulso',16)}${IF[x.nombre]?.[1]||esc(x.nombre)}</span>`).join('')}</div><p class="frs">${peor?`<b>${IF[peor.nombre]?.[1]||esc(peor.nombre)}:</b> ${esc(peor.texto)}.`:`<b>${est(P.hoy.tsb)[1]}.</b> Todo en orden.`}${les.length?' La nota no cuenta tu lesión.':''}</p>`}</a>`+
 tira()+(prox[0]?sesion(prox[0],'s4'):'')+tiempoHoy()+nutricionHoy()+
 (obj[0]?bal('bandera','#F0605A','Prueba',obj[0].dias,'días',{ir:'#pruebas',sub:esc(obj[0].nombre)}):'')+
 (()=>{const k=sum(E.meses.filter(m=>m.mes.startsWith(HOY.slice(0,4))).map(kB));return bal('ruta','#6B93FF','Bici este año',f(k),'km',{ir:'#resumen',sub:`${f(k/D.metas.km_anio*100)} % de tu meta`,dib:barrita(k,D.metas.km_anio,ACC)})})()+
 (!ult?'':(()=>{const r=recorridos?.rutas?.find(x=>x.id===ult.id);return `<${r?`button onclick="location.hash='recorridos';rcAbre('${esc(ult.id)}')"`:`a href="#analizador"`} class="card s4 lk ulti">${r?rcMini(r.m):chip('bici',ACC,22)}<span class="fnm"><small>Último entreno · ${fc(ult.fecha)}</small><b>${esc(ult.nombre)}</b><span class="datos">${[['reloj',hm(ult.duracion_min/60)],r&&['ruta',f(r.km,1)+' km'],ult.avg&&['rayo',ult.avg+' W'],ult.fc_media&&['salud',ult.fc_media+' ppm']].filter(Boolean).map(([i,t])=>`<i>${icono(i,14)}${t}</i>`).join('')}</span></span></${r?'button':'a'}>${dias(ult.fecha,HOY)<=7?`<section class="card s4">${vRpe(ult)}</section>`:''}`})())+
 `<section class="card s4"><div class="cab"><h2>Lista diaria</h2></div><div id="hbt" class="hbt"></div><details class="edl"><summary>Editar lista</summary><div id="lista"></div><form id="nueva"><input id="nh" aria-label="Nuevo hábito" placeholder="Nuevo hábito" maxlength="50"><button class="btn p">Añadir</button></form></details></section></div>`};
/* ---- Salud: toca una baldosa y se abre su gráfico ---- */
let vS='sueno';
const salud=()=>{const q=S.slice(-14),B={sueno:['luna','#9085e9','Sueño','h',1],hrv:['pulso','#199e70','VFC','ms',0],fc:['salud','#d55181','Pulso reposo','ppm',0],bb_max:['rayo','#3987e5','Batería','',0]},ks=Object.keys(B).filter(k=>S.some(p=>p[k]!=null));if(!ks.includes(vS))vS=ks[0];
 const base={sueno:s7,hrv:P.hoy.hrv_base,fc:P.hoy.fc_base,bb_max:med(S.filter(p=>p.bb_max!=null&&p.d!==HOY).slice(-7).map(p=>p.bb_max))},uv=k=>[...S].reverse().find(p=>p[k]!=null)?.[k],x=S.slice(vS==='sueno'||vS==='bb_max'?-28:-60),[,c,n,u,de]=B[vS];
 const g=vS==='sueno'?barras({x:x.map(p=>p.d),capas:[{n,c,v:x.map(p=>p.sueno)}],u:' h',d:1,fx:fc,h:190,ref:{v:7,n:'7 h'}}):vS==='bb_max'?linea({x:x.map(p=>p.d),s:[{n:'Máximo',c,v:x.map(p=>p.bb_max)},{n:'Mínimo',c:'#d95926',v:x.map(p=>p.bb_min)}],h:190,min:0,max:100,fx:fc}):linea({x:x.map(p=>p.d),s:[{n,c,v:x.map(p=>p[vS]),u:' '+u}],fx:fc,h:190,refs:base[vS]?[{v:base[vS],n:'tu media'}]:[]});
 return top('Salud',uSal?`Noche del ${fc(uSal.d)}`:'')+`<div class="grid">`+(viejo?card('Falta sincronizar',{cl:'s4 aviso',tag:`${faltan} días`,tc:'warn'},`<p style="margin:10px 0 0">No hay sueño, VFC ni pulso desde el ${fc(uSal.d)}. Abre Garmin Connect para que sincronice y comprueba en intervals.icu que sigue activa la descarga de bienestar.</p>`):'')+
 ks.map(k=>{const v=uv(k),b=base[k],df=b&&v!=null?Math.round((v-b)/b*100):0;return bal(B[k][0],B[k][1],B[k][2],f(v,B[k][4]),B[k][3],{ev:`data-vs="${k}"`,on:k===vS,sub:Math.abs(df)<3?'Como tu media':`${Math.abs(df)} % ${df>0?'sobre':'bajo'} tu media`,dib:chispa(q.map(p=>p[k]),B[k][1])})}).join('')+
 `<section class="card s4"><div class="cab"><h2>${n}</h2><span class="pill">${x.length} días</span></div>${ch(g)}${vS==='bb_max'?ley([['Máximo del día',c],['Mínimo del día','#d95926']]):''}</section>`+
 pleg('plan','Mes a mes',(()=>{const g={};S.forEach(p=>(g[p.d.slice(0,7)]??=[]).push(p));return `<table><tr><th>Mes</th><th>Sueño</th><th>VFC</th><th>Pulso</th></tr>${Object.entries(g).map(([m,a])=>`<tr><td>${may(dt(m+'-15').toLocaleDateString('es-ES',{month:'long'}))}</td><td>${f(med(a.map(p=>p.sueno)),1)} h</td><td>${f(med(a.map(p=>p.hrv)))} ms</td><td>${f(med(a.map(p=>p.fc)))} ppm</td></tr>`).join('')}</table>`})())+
 (P.dispositivos?.length?pleg('reloj','Dispositivos',P.dispositivos.map(d=>`<div class="fil"><span>${esc(d.nombre)}</span><b>${fc(d.ultimo)}</b></div>`).join('')):'')+`</div>`};
let mesV=HOY.slice(0,7);
/* Lo hecho cada día: todas las actividades si el motor las envía; si no, solo las de bici con informe. Más lo apuntado en Fuerza. */
const hechas=()=>{const l=P.actividades?P.actividades.map(a=>({...a})):I.map(i=>({fecha:i.fecha,nombre:i.nombre,deporte:TIPO[i.tipo]||'Otros',tipo:TIPO[i.tipo]||'Otros',min:i.duracion_min}));
 return l.concat(Fuerza.sesiones.map(w=>({fecha:w.fecha,nombre:w.texto.replace(/\n/g,' / '),deporte:'Fuerza',tipo:'Fuerza',min:0,wod:1})))};
const cal=()=>{const a=dt(mesV+'-01'),n=new Date(a.getFullYear(),a.getMonth()+1,0).getDate(),off=(a.getDay()+6)%7,de=plan.filter(s=>s.fecha.startsWith(mesV)),he=hechas().filter(i=>i.fecha.startsWith(mesV)),bici=d=>he.some(i=>i.fecha===d&&BICI.includes(i.deporte)),pasadas=de.filter(s=>s.fecha<HOY),cum=pasadas.filter(s=>bici(s.fecha));
 const cuenta=he.filter(i=>!i.wod||!he.some(j=>!j.wod&&j.fecha===i.fecha&&j.deporte==='Fuerza'));
 let c='<b>L</b><b>M</b><b>X</b><b>J</b><b>V</b><b>S</b><b>D</b>'+'<div class="dia fuera"></div>'.repeat(off);
 for(let k=1;k<=n;k++){const d=`${mesV}-${String(k).padStart(2,'0')}`,p=de.filter(s=>s.fecha===d),h=he.filter(i=>i.fecha===d),g={};h.forEach(i=>{const q=g[i.tipo]??={m:0,c:CT[i.tipo]||DEP[i.deporte]||DEP.Otros};q.m+=i.min});
  c+=`<div class="dia ${d===HOY?'hoy':''}" data-t="<b>${esc(fl(d))}</b>${p.map(s=>'<div>Previsto: '+esc(esc(s.titulo))+', '+hm(s.duracion_s/3600)+'</div>').join('')}${h.map(i=>'<div>'+esc(esc(i.tipo))+': '+esc(esc(i.nombre))+(i.min?', '+i.min+' min':'')+(i.km?', '+f(i.km,1)+' km':'')+'</div>').join('')||(p.length?'':'<div>Sin actividad</div>')}"><u>${k}</u>${p.map(s=>`<span class="tag ${d<HOY&&!bici(d)?'n':''}">${icoDep('Carretera')}<em>${esc(s.titulo)}</em></span>`).join('')}${Object.entries(g).map(([t,q])=>`<span class="tag h" style="background:${q.c}">${icoDep(t)}<em>${esc(t)}${q.m?' '+q.m+"'":''}</em></span>`).join('')}</div>`}
 const w=[];if(P.proyeccion)P.proyeccion.serie.forEach(q=>{const l=mas(q.d,-((dt(q.d).getDay()+6)%7));let o=w.find(z=>z.l===l);if(!o)w.push(o={l,t:0});o.t+=q.tss});
 const mn=dt(mesV+'-15').toLocaleDateString('es-ES',{month:'long',year:'numeric'});
 const seg=sum(he.map(i=>i.min));
 return top(may(mn.split(' de ')[0]),`${cuenta.length} ${cuenta.length===1?'actividad':'actividades'}${seg?' · '+hm(seg/60):''} · ${new Set(he.map(i=>i.fecha)).size} días activos`)+`<div class="grid">`+
 `<section class="card s4"><div class="mesn"><button class="btn" id="ma" aria-label="Mes anterior">‹</button><b>${may(mn)}</b><button class="btn" id="mp" aria-label="Mes siguiente">›</button></div><div class="cal">${c}</div><div class="ley dley"><span><b style="background:#3a3c42;color:var(--tx)">${icoDep('Carretera')}</b>Previsto</span>${[...new Map(he.map(i=>[i.tipo,CT[i.tipo]||DEP[i.deporte]||DEP.Otros]))].map(([t,q])=>`<span><b style="background:${q}">${icoDep(t)}</b>${esc(t)}</span>`).join('')}</div>${pasadas.length>cum.length?`<span class="ley" style="margin-top:6px">Borde discontinuo: previsto y sin hacer.</span>`:''}</section>`+
 (w.length?pleg('barras','Carga prevista por semana',ch(barras({x:w.map(o=>o.l),capas:[{n:'TSS previsto',c:ACC,v:w.map(o=>o.t)}],fx:fc,tipx:s=>'Semana del '+fc(s),h:160}))):'')+`</div>`};
const ent=()=>{const de=mas(HOY,-14),r=I.filter(i=>i.fecha>=de),q=sem.slice(-8),t={};q.forEach(w=>Object.entries(w.h).forEach(([k,v])=>t[k]=(t[k]||0)+v));const o=Object.keys(DEP).filter(k=>t[k]).map(k=>[k,t[k],DEP[k]]),s12=sem.slice(-12),u=S.slice(-42),e=est(P.hoy.tsb),FT=P.ftp_hist;
 return topG('entrenos')+`<div class="grid">`+
 bal('sube',ACC,'Forma',f(P.hoy.ctl),'',{sub:'Carga crónica (CTL)',dib:chispa(u.map(p=>p.ctl),ACC)})+
 bal('aviso',e[0]==='ok'?COLE.good:e[0]==='warn'?COLE.warning:COLE.critical,'Fatiga',f(P.hoy.atl),'',{sub:e[1],dib:chispa(u.map(p=>p.atl),'#d95926')})+
 bal('rayo','#F0B429','FTP estimado',f(FT.at(-1)?.eftp),'W',{sub:`Configurado ${P.ftp} W`,dib:chispa(FT.map(p=>p.eftp),'#F0B429')})+
 bal('reloj','#9085e9','Esta semana',f(hT(esta),1),'h',{sub:`Meta ${D.metas.horas_semana} h`,dib:barrita(hT(esta),D.metas.horas_semana,'#9085e9')})+
 card('Horas por semana',{cl:'s4'},ch(barras({x:s12.map(w=>w.inicio),capas:Object.keys(DEP).map(k=>({n:k,c:DEP[k],v:s12.map(w=>w.h[k]||0)})).filter(c=>sum(c.v)),u:' h',d:1,fx:fc,tipx:s=>'Semana del '+fc(s),h:180,ref:{v:D.metas.horas_semana,n:'meta'}}))+ley(Object.keys(DEP).filter(k=>s12.some(w=>w.h[k])).map(k=>[k,DEP[k]])))+
 card('Últimas salidas',{cl:'s4'},`<div class="lfe">${r.slice(0,4).map(filaE).join('')||'<p class="mut">Sin salidas en dos semanas.</p>'}</div>`+(r.length>4?`<details class="edl"><summary>Ver ${r.length-4} más</summary><div class="lfe">${r.slice(4).map(filaE).join('')}</div></details>`:''))+
 pleg('sube','Forma y fatiga, 90 días',ch(linea({x:S.map(p=>p.d),s:[{n:'Forma (CTL)',c:ACC,v:S.map(p=>p.ctl),d:1},{n:'Fatiga (ATL)',c:'#d95926',v:S.map(p=>p.atl),d:1}],fx:fc,min:0,h:180}))+ley([['Forma (CTL)',ACC],['Fatiga (ATL)','#d95926']]))+
 pleg('rayo','Evolución del FTP',ch(linea({x:FT.map(p=>p.d),s:[{n:'FTP estimado',c:'#F0B429',v:FT.map(p=>p.eftp),u:' W'}],fx:fc,h:160})))+
 pleg('barras','Horas por deporte, 8 semanas',ch(donut(o,' h')))+`</div>`};
const con=I.filter(i=>i.serie&&i.serie.w);let sel=0;
const ana=()=>{if(!con.length)return topG('analizador')+'<div class="card"><p class="mut" style="margin:0">Aparecerá aquí tu próximo entreno con potencia.</p></div>';const i=con[sel],s=i.serie,x=s.w.map((_,k)=>k*s.paso_s/60),fx=(v,l)=>f(v)+(l?' min':"'"),bl=Math.max(1,Math.round(300/s.paso_s)),tz=i.zonas||{},t=sum(Object.values(tz)),top=Object.entries(tz).sort((a,b)=>b[1]-a[1])[0];
 let sp='';for(let k=0;k<s.w.length;k+=bl){const a=s.w.slice(k,k+bl);if(a.length<bl/3)break;sp+=`<tr><td>${f(x[k])} a ${f(x[Math.min(k+bl,x.length)-1])} min</td><td>${f(med(a))} W</td><td>${f(med((s.hr||[]).slice(k,k+bl)))}</td><td>${f(med((s.cad||[]).slice(k,k+bl)))}</td></tr>`}
 const dc=i.decoupling,ld=dc==null?null:Math.abs(dc)<5?['ok','Estable','Tu pulso se mantuvo acompasado con la potencia.']:dc<10?['warn','Deriva moderada','El pulso subió respecto a la potencia en la segunda mitad.']:['bad','Deriva alta','El pulso subió claramente respecto a la potencia en la segunda mitad.'];
 return topG('analizador')+`<div style="margin-bottom:14px"><select id="sel" aria-label="Elegir sesión">${con.map((c,k)=>`<option value="${k}" ${k===sel?'selected':''}>${fc(c.fecha)}: ${esc(c.nombre)}</option>`).join('')}</select></div><div class="grid">`+card('',{cl:'s4 sint'},vRpe(i))+
 bal('reloj','#9085e9','Duración',f(i.duracion_min),'min',{sub:`${i.tss??'–'} TSS de carga`})+bal('rayo',ACC,'Potencia',f(i.avg),'W',{sub:`Normalizada ${i.np??'–'} W`})+bal('salud','#d55181','Pulso',f(i.fc_media),'ppm',{sub:'De media'})+(ld?bal('pulso',ld[0]==='ok'?COLE.good:ld[0]==='warn'?COLE.warning:COLE.critical,'Deriva',f(dc,1),'%',{sub:ld[1]}):'')+
 (t?card('Tiempo en zonas',{cl:'s4'},`<div class="zb" role="img" aria-label="Reparto del tiempo por zonas">${Object.entries(tz).filter(e=>e[1]>0).map(([k,v])=>`<i style="flex:${v};background:${ZC[k]}">${v/t>.09?k:''}</i>`).join('')}</div><div class="zl">${Object.entries(tz).filter(e=>e[1]>0).map(([k,v])=>`<span><i style="background:${ZC[k]}"></i>${k} ${ZN[k]}<b>${f(v/60)} min</b></span>`).join('')}</div>`):'')+
 card('Potencia',{cl:'s4'},ch(linea({x,s:[{n:'Potencia',c:ACC,v:s.w,u:' W'}],min:0,h:180,fx,gr:'a',refs:[{v:Math.round(P.ftp*.75),n:'techo Z2'}]})))+
 (s.hr?card('Pulso',{cl:'s4'},ch(linea({x,s:[{n:'Pulso',c:'#d55181',v:s.hr,u:' ppm'}],h:140,fx,gr:'a'}))):'')+
 (s.cad?pleg('giro','Cadencia',ch(linea({x,s:[{n:'Cadencia',c:'#c98500',v:s.cad,u:' rpm'}],min:0,h:140,fx,gr:'c'}))):'')+
 (ld?pleg('pulso','Qué significa la deriva',`<p style="margin:12px 0 0">${ld[2]}</p><p class="mut" style="margin-bottom:0">Solo orientativo. También influyen el calor, la hidratación, el descanso y los cambios de ritmo.</p>`):'')+
 pleg('lista','Tramos de 5 minutos',`<table><tr><th>Tramo</th><th>Potencia</th><th>Pulso</th><th>Cadencia</th></tr>${sp}</table>`)+`</div>`};
const fase=d=>d<=7?'Semana de carrera':d<=14?'Afinado':d<=42?'Específico':d<=84?'Construcción':'Base',FC={Base:'#3a3d44','Construcción':'#2f4578','Específico':'#4668b8',Afinado:'#6B93FF','Semana de carrera':'#b3c6ff'};
const pru=()=>{if(!obj.length)return topG('pruebas')+'<a class="card lk" href="#ajustes">No tienes pruebas próximas. Toca para añadir una.</a>';const y=P.proyeccion,fin=obj.at(-1),tot=fin.dias||1;
 const tl=(el)=>{const seg=[];for(let k=0;k<=tot;k++){const d=mas(HOY,k),o=obj.find(q=>q.fecha>=d),n=fase(dias(d,o.fecha));if(seg.at(-1)?.n!==n)seg.push({n,a:d,k:0});seg.at(-1).k++;seg.at(-1).b=d}
  el.innerHTML=`<div style="display:flex;gap:2px;height:46px">${seg.map(q=>`<div data-t="<b>${q.n}</b>${fc(q.a)} a ${fc(q.b)}" style="flex:${q.k};background:${FC[q.n]};border-radius:8px"></div>`).join('')}</div><div style="position:relative;height:${el.clientWidth<520?90:48}px;margin-top:6px;font-size:13px">${obj.map((o,i)=>`<span style="position:absolute;top:${el.clientWidth<520&&i%2?44:0}px;right:${100-o.dias/tot*100}%;text-align:right;border-right:2px solid var(--acc);padding-right:7px;line-height:1.35">${esc(o.nombre.split(' ').slice(0,3).join(' '))}<br><span class="mut">${fc(o.fecha)}</span></span>`).join('')}</div>${ley(Object.entries(FC).filter(([n])=>seg.some(q=>q.n===n)))}`};
 const z=[['Z1',0,55],['Z2',56,75],['Z3',76,90],['Z4',91,105],['Z5',106,120],['Z6+',121,0]];
 return topG('pruebas')+`<div class="grid">`+
 obj.map((o,i)=>bal('bandera',i?'#9085e9':'#F0605A',may(fc(o.fecha)),o.dias,'días',{sub:esc(o.nombre)})).join('')+
 card('Camino a tus pruebas',{cl:'s4',tag:fase(obj[0].dias)},ch(tl))+
 (les.length?`<div class="card s4 aviso avl">${chip('venda','#F0B429',20)}<p>Lesión activa (${esc(les[0].gravedad)}). Estas previsiones no la tienen en cuenta: confirma la carga con tu médico o fisio.</p></div>`:'')+
 card('Próximas sesiones',{cl:'s4',tag:L.semana?`Semana ${L.semana}`:''},`<div class="lfe">${prox.map(s=>`<div class="fen">${chip('bici',ACC,18)}<span class="fnm"><b>${esc(s.titulo)}</b><small>${may(fl(s.fecha))}</small></span><strong>${hm(s.duracion_s/3600)}</strong></div>`).join('')||'Nada previsto'}</div>`)+
 (y?card('Forma prevista',{cl:'s4',tag:'Si haces todo'},ch(linea({x:y.serie.map(p=>p.d),s:[{n:'Forma (CTL)',c:ACC,v:y.serie.map(p=>p.ctl),d:1},{n:'Fatiga (ATL)',c:'#d95926',v:y.serie.map(p=>p.atl),d:1}],fx:fc,min:0,h:200,marcas:obj.map(o=>({n:fc(o.fecha),i:y.serie.findIndex(p=>p.d===o.fecha)})).filter(m=>m.i>=0)}))+ley([['Forma (CTL)',ACC],['Fatiga (ATL)','#d95926']])):'')+
 pleg('rayo',`Tus zonas de potencia, FTP ${P.ftp} W`,`<div class="esc">${z.map(([n,a,b],k)=>`<div><i style="background:${ZC[n]};width:${28+k*14}%">${n}</i><span>${ZN[n]}</span><b>${b?(a?f(a*P.ftp/100)+' a ':'Hasta ')+f(b*P.ftp/100):'Más de '+f(1.2*P.ftp)} W</b></div>`).join('')}</div>`)+`</div>`};
const res=()=>{const ya=P.generado_dia.slice(0,4),an=E.meses.some(m=>m.mes.startsWith(ya)&&m.n)?ya:String(ya-1),M=E.meses.filter(m=>m.mes.startsWith(an)),t={};M.forEach(m=>Object.entries(m.h).forEach(([k,v])=>t[k]=(t[k]||0)+v));const H=sum(M.map(hT)),K=sum(M.map(kB)),W=sem.filter(w=>mas(w.inicio,6)>=an+'-01-01'&&w.inicio<=an+'-12-31');if(!M.length||!W.length)return topG('resumen',`Año ${ya}`)+'<div class="card"><p class="mut" style="margin:0">Aparecerá aquí tu primera actividad del año.</p></div>';const mj=W.reduce((a,b)=>hT(b)>hT(a)?b:a),mm=M.reduce((a,b)=>kB(b)>kB(a)?b:a),cero=M.filter(m=>!m.n),nm=m=>dt(m+'-15').toLocaleDateString('es-ES',{month:'long'}),mx=Math.max(...W.map(hT));let r=0,rm=0;W.forEach(w=>{r=w.n?r+1:0;rm=Math.max(rm,r)});
 const col=h=>h?`color-mix(in oklab,${ACC} ${Math.round(22+78*h/mx)}%,#2b2d31)`:'#2b2d31';
 return topG('resumen',`Año ${an}`)+(an!==ya?`<p class="mut" style="margin:-4px 0 12px;font-size:13px">${ya} aparecerá con tu primera actividad.</p>`:'')+`<div class="grid">`+
 bal('bici',ACC,'En bici',f(K),'km',{sub:`${f(K/D.metas.km_anio*100)} % de ${f(D.metas.km_anio)} km`,dib:barrita(K,D.metas.km_anio,ACC)})+
 bal('reloj','#9085e9','Tiempo',f(H),'h',{sub:`${sum(M.map(m=>m.n))} actividades`,dib:chispa(M.map(hT),'#9085e9')})+
 bal('monte','#EC835A','Desnivel',f(sum(M.map(m=>m.desnivel))),'m',{sub:`${f(sum(M.map(m=>m.desnivel))/8849,1)} veces el Everest`})+
 bal('estrella','#F0B429','Mejor racha',rm,'semanas',{sub:'seguidas con actividad'})+
 (P.dias?card('Cada día del año',{cl:'s4'},(()=>{const v=Object.entries(P.dias).filter(([d])=>d.startsWith(an)).map(e=>e[1]),mxd=Math.min(180,Math.max(1,...v)),o0=(dt(an+'-01-01').getDay()+6)%7;let h='<i style="visibility:hidden"></i>'.repeat(o0);for(let d=an+'-01-01';d<=an+'-12-31';d=mas(d,1)){const m=P.dias[d]||0;h+=`<i style="${d>P.generado_dia?'opacity:.35;':''}background:${m?col(mx*Math.min(1,m/mxd)):'#2b2d31'}" data-t="<b>${may(fl(d))}</b>${m?m+' min':'Sin actividad'}"></i>`}return `<div class="anual">${h}</div>`+ley([['Sin actividad','#2b2d31'],['Menos',col(mx*.1)],['Más',col(mx)]])})()):'')+
 card('Horas por mes',{cl:'s4'},ch(barras({x:M.map(m=>m.mes),capas:Object.keys(DEP).map(k=>({n:k,c:DEP[k],v:M.map(m=>m.h[k]||0)})).filter(c=>sum(c.v)),u:' h',d:1,h:200,fx:m=>nm(m).slice(0,3),tipx:m=>may(nm(m))})))+
 pleg('barras','Horas por deporte',ch(donut(Object.keys(DEP).filter(k=>t[k]).map(k=>[k,t[k],DEP[k]]),' h')))+
 pleg('estrella','Tus mejores marcas',`<div class="fil"><span>Semana con más horas<br><small class="mut">Semana del ${fc(mj.inicio)}</small></span><b>${f(hT(mj),1)} h</b></div><div class="fil"><span>Mejor mes en bici<br><small class="mut">${may(nm(mm.mes))}</small></span><b>${f(kB(mm))} km</b></div>`+(cero.length?`<p class="mut" style="margin:12px 0 0;font-size:13px">Sin ninguna actividad registrada en ${cero.map(m=>nm(m.mes)).join(', ')}.</p>`:''))+`</div>`};
/* ---- fuerza: del texto del WOD a músculos ---- */
const MU={pecho:'Pecho',hombros:'Hombros',trapecio:'Trapecio',dorsales:'Espalda',biceps:'Bíceps',triceps:'Tríceps',antebrazo:'Antebrazo',abdomen:'Abdomen',oblicuos:'Oblicuos',lumbar:'Lumbar',gluteos:'Glúteos',cuadriceps:'Cuádriceps',isquios:'Isquios',aductores:'Aductores',gemelos:'Gemelos'};
/* [palabras, músculos principales (1 serie), secundarios (media serie)]. Lo más específico va primero. */
const EJ=[
['bar muscle|ring muscle|muscle ?up','dorsales triceps','pecho biceps antebrazo abdomen'],['handstand|pino|hspu','hombros triceps','trapecio'],
['thruster','cuadriceps hombros','gluteos triceps'],['wall ?ball|balon','cuadriceps hombros','gluteos'],['devil|man ?maker','hombros gluteos','pecho isquios triceps'],['burpee','pecho cuadriceps','triceps hombros abdomen gemelos'],
['peso muerto rumano|rdl|buenos dias|good morning','isquios gluteos','lumbar'],['sumo','gluteos isquios aductores','lumbar trapecio cuadriceps'],['peso muerto|deadlift','isquios gluteos lumbar','trapecio antebrazo cuadriceps'],
['snatch|arrancada','gluteos hombros trapecio','isquios cuadriceps lumbar'],['clean.*jerk|dos tiempos','gluteos cuadriceps hombros','trapecio isquios triceps'],['clean|cargada','gluteos cuadriceps trapecio','isquios lumbar'],['jerk|push press','hombros triceps','cuadriceps'],
['swing','gluteos isquios','lumbar hombros'],['hip ?thrust|puente|empuje de cadera','gluteos','isquios'],['femoral|leg curl|nordic','isquios',''],['extension.* cuadriceps|leg extension','cuadriceps',''],['adductor|aductor|copenhag','aductores',''],
['zancada|lunge|split squat|bulgara','cuadriceps gluteos','isquios aductores'],['prensa|leg press','cuadriceps','gluteos'],['pistol','cuadriceps gluteos','aductores'],['sentadilla|squat|goblet','cuadriceps gluteos','aductores lumbar'],
['box jump|salto.* cajon|box|cajon|step ?up','cuadriceps gluteos','gemelos'],['comba|double under|dobles|single under|gemelo|talones|calf','gemelos',''],
['face ?pull|pajaro|posterior','hombros trapecio',''],['remo.* menton|upright','trapecio hombros',''],['remo erg|remoergo|row(er|ing)?( |$).*(cal|m)|(cal|m|metros) (de )?(remo|row)','dorsales cuadriceps','isquios biceps'],['remo|row','dorsales','biceps trapecio'],
['dominada|pull ?up|chin ?up|jalon|pulldown','dorsales biceps','antebrazo'],['rope climb|cuerda|trepa','dorsales biceps antebrazo','abdomen'],
['press frances|triceps|skull|patada','triceps',''],['press inclinado|press banca|press de banca|banca|bench|press plano|floor press','pecho triceps','hombros'],['apertura|fly|cruces|contractora','pecho',''],['fondo|dip','triceps pecho','hombros'],['flexion|push ?up|lagartija','pecho triceps','hombros abdomen'],
['press militar|strict press|shoulder press|press hombro|press de hombro|press arnold|overhead|ohp','hombros triceps','trapecio'],['elevacion.* lateral|lateral','hombros',''],['elevacion.* frontal','hombros',''],
['curl','biceps','antebrazo'],['encogimiento|shrug','trapecio','antebrazo'],['farmer|granjero|carry|maleta','antebrazo trapecio','oblicuos abdomen'],['muneca|agarre|colgado|dead ?hang','antebrazo',''],
['toes|t2b|ttb|pies a barra|rodillas a|knee','abdomen','dorsales antebrazo'],['plancha lateral|side plank|russian|giro|oblicuo|pallof|leñador|lenador','oblicuos','abdomen'],['plancha|plank|hollow|abdominal|sit ?up|crunch|v ?up|ab ?wheel|rueda|mountain','abdomen','oblicuos'],['superman|hiperext|lumbar|ghd','lumbar','gluteos'],
['ski','dorsales triceps','abdomen'],['bici|bike|assault|echo','cuadriceps','gluteos'],['correr|carrera|run','gemelos cuadriceps','isquios'],['trineo|sled','cuadriceps gluteos','gemelos'],['press','hombros triceps','pecho']
].map(e=>[new RegExp('\\b('+e[0]+')'),e[1].split(' ').filter(Boolean),e[2].split(' ').filter(Boolean)]);
const nrm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const leeWod=(txt,apr={})=>{
 const out=[];let av='',r0=1,e0=null;
 for(const li of String(txt).replace(/(\d),(\d)/g,'$1.$2').split('\n')){
  if(!li.trim()){r0=1;e0=null;continue}
  let R=r0,Q=e0,cab=0,hubo=0;
  for(let s of li.split(/[,;:+]|\sy\s/i)){
   let t=nrm(s),m;if(!t)continue;
   if(m=t.match(/\b(\d+(?:-\d+){2,})\b/)){Q=m[1].split('-').map(Number);R=1;cab=1;t=t.replace(m[0],' ')}
   if(m=t.match(/(\d+)\s*(rondas?|rounds?|rft|vueltas?)\b/)){R=+m[1];Q=null;cab=1;t=t.replace(m[0],' ')}
   if(/\bemom\b/.test(t)&&(m=t.match(/(\d+)/))){R=+m[1];cab=1;t=t.replace(/emom\s*(de\s*)?\d+\s*('|min\w*)?/,' ')}
   if(/\btabata\b/.test(t)){R=8;cab=1;t=t.replace('tabata',' ')}
   if(/\bamrap\b/.test(t)){cab=1;if(!/rondas?|rounds?/i.test(txt))av='Añade cuántas rondas hiciste, por ejemplo "6 rondas".';t=t.replace(/amrap\s*(de\s*)?(\d+\s*('|min\w*)?)?/,' ')}
   t=t.replace(/for time|por tiempo|\bwod\b/g,' ').replace(/\d+\s*('|min\w*)\s*$/,' ').trim();
   if(!/[a-z]{2}/.test(t))continue;
   let kg=null,ser,rep;if(m=t.match(/@?\s*(\d+(?:\.\d+)?)\s*(?:kg|kilos)\b/)||t.match(/@\s*(\d+(?:\.\d+)?)/)){kg=+m[1];t=t.replace(m[0],' ')}
   const largo=/\d\s*(m|metros|km|cal|cals|calorias|s|seg|segundos)\b/.test(t);
   if(m=t.match(/(\d+)\s*(?:x|×|series de)\s*(\d+)/)){ser=+m[1];rep=ser*m[2]}
   else if(m=t.match(/(\d+)\s*series/)){ser=+m[1];rep=0}
   else{m=t.match(/\d+/);const n=m&&!largo?+m[0]:0;if(Q&&!n){rep=Q.reduce((x,q)=>x+q,0);ser=Math.max(Q.length,Math.round(rep/10))}else{rep=R*n;ser=Math.max(R,Math.round(rep/10))}}
   const nom=t.replace(/\d+\s*(x|×|series de)\s*\d+|\d+\s*series( de)?|\d+(\.\d+)?/g,' ').replace(/^\s*(m|metros|km|cal|cals|s|seg)\s+(de )?/,'').replace(/[()"'.]/g,' ').replace(/\s+/g,' ').replace(/^\s*de /,'').trim();
   if(nom.length<2)continue;hubo=1;
   const e=apr[nom]?[0,[apr[nom]],[]]:EJ.find(q=>q[0].test(t));
   out.push({nom,ser:Math.min(ser,60),rep,kg,p:e?e[1]:null,s:e?e[2]:[]});
  }
  if(cab&&!hubo){r0=R;e0=Q}
 }
 return {ej:out,av};
};
const porMusculo=l=>{const m={};l.forEach(e=>{(e.p||[]).forEach(k=>m[k]=(m[k]||0)+e.ser);e.s.forEach(k=>m[k]=(m[k]||0)+e.ser/2)});return m};
/* figura propia: medio cuerpo que se refleja en espejo */
const CAB='M0,7C13,7 20,16 19.5,29C19.4,31 21.5,31 21,35C20.500,39 19,40 18,39.500C16,49 9,57 0,58Z';
const SIL='M0,50L11,48C10,59 13,65 24,69C38,73 48,75 51,88C54,103 54,121 55,137C60,151 62,171 60,189C63,196 62,207 57,212C52,212 50,203 51,191C45,177 42,161 42,146C40,134 39,122 38,112C36,126 31,138 29,150C29,163 34,173 35,189C37,212 34,240 29,262C27,270 27,277 27,284C29,300 27,320 21,344C20,352 23,361 25,369C25,377 10,378 9,371C10,361 10,352 9,344C5,322 4,304 6,284C6,262 3,236 2,204L0,198Z';
const BR='M44,109C47,106 50,102 50.500,98C52,111 53,125 52,136C49,139 45,138 44,135C42,125 42,116 44,109Z',AN='M44,142C47,145 51,144 53,141C58,154 59,171 57,187L52,188C47,174 44,158 44,142Z',HO='M28,73C40,73.500 49,79 49,93C48,99 46,103 43,107C42,96 37,84 28,77Z';
const FRE=[['trapecio','M10,59C12,66 17,69 25,71.500L10,74.500Z'],['hombros',HO],['pecho','M1.500,79C9,76 20,76 27,81C34,86 37,96 36.500,103C30,112 12,113 1.500,107Z'],['biceps',BR],['antebrazo',AN],
['abdomen','M1.500,112L13,114L13,125L1.500,125ZM1.500,128L13,128L13,140L1.500,140ZM1.500,143L13,143L14,156L1.500,156ZM1.500,159L14,159C14,170 8,182 1.500,189Z'],['oblicuos','M16,115C23,115 29,112 34,108C34,122 28,138 27,150C27,158 29,164 30,170C25,174 20,177 17,178C16,160 15,134 16,115Z'],
['cuadriceps','M30,182C36,200 35,226 28,254C25,262 21,260 20,252C18,228 21,204 30,182ZM18,194C19,214 17,238 18,254C15,261 10,259 9,250C7,228 10,208 18,194Z'],['aductores','M3,196C7,200 11,202 15,201C9,212 7,224 6,238C4,226 3,210 3,196Z'],['gemelos','M11,286C8,302 9,324 12,344L16,344C16,324 16,304 15,285ZM20,284C26,298 25,320 20,343L18,342C18,322 18,304 18,286Z']];
const ESP=[['trapecio','M1.500,54L9,57C10,65 16,69 25,72.500C19,82 10,94 1.500,122Z'],['hombros',HO],['dorsales','M25,84C31,90 35,99 36,108C34,124 27,140 14,149C7,146 5,138 4,127C10,108 17,94 25,84Z'],['triceps',BR],['antebrazo',AN],['lumbar','M3,133C4,143 7,149 13,153C16,160 18,166 17,172L1.500,171Z'],
['gluteos','M1.500,176C11,174 23,172 32,171C37,182 37,196 33,207C24,214 10,213 1.500,204Z'],['isquios','M22,216C27,216 31,213 34,210C34,228 31,246 27,260C23,264 21,254 20,244ZM4,211C10,215 15,216 19,216C20,232 19,248 15,261C10,259 7,238 4,211Z'],['gemelos','M18,283C25,281 28,289 26,306C24,318 21,326 18,324ZM8,284C12,280 16,281 16,285L16,326C11,326 7,314 7,304Z']];
const colM=(v,mx)=>v?`color-mix(in oklab,${ACC} ${Math.round(28+72*Math.min(1,v/mx))}%,#2b2d31)`:'#474a51';
const cuerpo=(m,sub)=>(el,an)=>{const mx=Math.max(6,...Object.values(m));
 const fig=(t,ps,x)=>`<g transform="translate(${x},0)"><g fill="#2d3035" stroke="#2d3035" stroke-width=".6"><path d="${CAB}"/><path d="${CAB}" transform="scale(-1,1)"/><path d="${SIL}"/><path d="${SIL}" transform="scale(-1,1)"/></g>${ps.map(([k,d])=>`<g class="mu" data-m="${k}" fill="${colM(m[k],mx)}"><path d="${d}"/><path d="${d}" transform="scale(-1,1)"/></g>`).join('')}<text x="0" y="398" text-anchor="middle">${t}</text></g>`;
 el.innerHTML=`<svg viewBox="0 0 270 404" style="display:block;width:100%;max-width:400px;margin:auto" role="img" aria-label="Mapa muscular: ${Object.entries(m).map(([k,v])=>MU[k]+' '+f(v,1)).join(', ')||'sin series'}">${fig('Frente',FRE,68)}${fig('Espalda',ESP,202)}</svg>`;
 $$('.mu',el).forEach((g,i)=>{const k=g.dataset.m;if(an&&!RM)g.animate([{opacity:0},{opacity:1}],{duration:500,delay:i*35,fill:'backwards'});g.onpointermove=g.onpointerdown=e=>tip(e,`<b>${MU[k]}</b>${m[k]?f(m[k],m[k]%1?1:0)+' series '+sub:'Sin series '+sub}`);g.onpointerleave=noTip})};
let bor=lee('p27-borrador',''),fW=HOY;
const rec=()=>{const d=mas(HOY,-27);return Fuerza.sesiones.filter(w=>w.fecha>=d&&w.fecha<=HOY).sort((a,b)=>b.fecha<a.fecha?-1:1)};
const EJW='5x5 press banca 60 kg\n4 rondas: 10 dominadas, 15 kb swings, 12 thrusters\n3x12 curl biceps';
const fue=()=>{const r=rec(),m=porMusculo(r.flatMap(w=>leeWod(w.texto,Fuerza.musculos).ej)),top=Object.entries(m).sort((a,b)=>b[1]-a[1]),sin=Object.keys(MU).filter(k=>!m[k]);
 return topG('fuerza',r.length?`${r.length} ${r.length===1?'sesión':'sesiones'} en 28 días · última, ${fc(r[0].fecha)}`:'')+`<div class="grid">`+
 `<section class="card s4"><div class="cab"><h2>Mapa muscular</h2><span class="pill" id="mt"></span></div><div id="mapa" class="ch2"></div>${ley([['Sin trabajar','#474a51'],['Pocas series',colM(1,8)],['Muchas series',colM(8,8)]])}</section>`+
 card('Apunta tu sesión',{cl:'s4',pie:'<span id="fest">'+Fuerza.estado()+'</span>'},`<textarea id="wod" aria-label="Escribe tu sesión" placeholder="5x5 press banca 60 kg&#10;4 rondas: 10 dominadas, 15 kb swings">${esc(bor).replace(/^\s+/,'')}</textarea><div class="acc"><input type="date" id="wf" aria-label="Fecha" value="${fW}" max="${HOY}"><button class="btn p" id="wg">Guardar</button><button class="btn" id="we">Probar ejemplo</button></div><div id="wr" aria-live="polite"></div>`)+
 pleg('musculo','Series por músculo',top.length?`<div style="margin-top:12px">${top.map(([k,v])=>`<div class="hb"><span>${MU[k]}</span><i><b style="width:${v/top[0][1]*100}%"></b></i><span>${f(v,v%1?1:0)}</span></div>`).join('')}</div>${sin.length?`<p class="mut" style="margin:12px 0 0;font-size:13px">Sin trabajar: ${sin.map(k=>MU[k].toLowerCase()).join(', ')}.</p>`:''}`:'<p class="mut">Aparecerán aquí cuando guardes una sesión.</p>'+'<p class="mut" style="margin:12px 0 0;font-size:13px">Cada 10 repeticiones cuentan como una serie. Los músculos secundarios suman media.</p>')+
 pleg('lista','Últimas sesiones',r.length?`<div style="margin-top:8px">${r.map(w=>{const e=leeWod(w.texto,Fuerza.musculos).ej,k=sum(e.map(q=>q.kg?q.kg*q.rep:0));return `<div class="fil"><span>${may(fl(w.fecha))}<br><span class="mut" style="font-size:13px">${esc(w.texto).replace(/\n/g,' / ')}</span></span><b>${f(sum(e.map(q=>q.ser)))} series${k?`<br><span class="mut" style="font-weight:400;font-size:13px">${f(k)} kg</span>`:''}<br><button class="del" data-w="${w.id}">Borrar</button></b></div>`}).join('')}</div>`:'<p class="mut">Todavía no has guardado ninguna.</p>')+`</div>`};
const vivo=an=>{const t=$('#wod');if(!t)return;const {ej,av}=leeWod(t.value,Fuerza.musculos),hay=t.value.trim()&&ej.length,no=[...new Set(ej.filter(e=>!e.p).map(e=>e.nom))];
 $('#mt').textContent=hay?'Esta sesión':'28 días';cuerpo(hay?porMusculo(ej):porMusculo(rec().flatMap(w=>leeWod(w.texto,Fuerza.musculos).ej)),hay?'en esta sesión':'en 28 días')($('#mapa'),an);
 $('#wr').innerHTML=(hay?`<div style="margin-top:12px">${ej.map(e=>`<div class="fil"><span>${esc(may(e.nom))}<br><span class="mut" style="font-size:13px">${e.p?e.p.map(k=>MU[k]).join(', '):'No lo reconozco'}</span></span><b>${e.ser} ${e.ser===1?'serie':'series'}${e.kg?`<br><span class="mut" style="font-weight:400;font-size:13px">${f(e.kg,e.kg%1?1:0)} kg</span>`:''}</b></div>`).join('')}</div>`:'')+(av?`<p class="mut">${av}</p>`:'')+no.map((n,i)=>`<label style="display:block;margin-top:10px">¿Qué trabaja "${esc(n)}"?<select data-n="${i}"><option value="">Elige un músculo</option>${Object.entries(MU).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>`).join('');
 $$('#wr select').forEach(s=>s.onchange=()=>{if(s.value){Fuerza.haz({op:'mus',k:no[+s.dataset.n],v:s.value});vivo()}})};
const enlazaF=an=>{const t=$('#wod');if(!t)return;vivo(an);t.oninput=()=>{bor=t.value;pon('p27-borrador',bor);vivo()};$('#wf').onchange=e=>fW=e.target.value||HOY;
 $('#we').onclick=()=>{if(t.value.trim()&&t.value!==EJW){$('#wr').insertAdjacentHTML('afterbegin','<p class="mut">Borra antes lo que has escrito para ver el ejemplo.</p>');return}t.value=EJW;t.oninput()};
 $('#wg').onclick=()=>{const v=t.value.trim();if(!v||!leeWod(v,Fuerza.musculos).ej.length){$('#wr').innerHTML='<p class="mut">Escribe al menos un ejercicio, por ejemplo "5x5 sentadilla".</p>';return}Fuerza.haz({op:'add',w:{id:Date.now(),fecha:fW>HOY?HOY:fW,texto:v}});bor='';pon('p27-borrador','');fW=HOY;ver()};
 $$('[data-w]').forEach(b=>b.onclick=()=>{if(b.textContent==='Borrar'){b.textContent='¿Seguro?';return}Fuerza.haz({op:'del',id:+b.dataset.w});ver(false)})};

const V={hoy:['Hoy',hoy,'<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>'],salud:['Salud',salud,'<path d="M12 20S3 14.5 3 8.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.500C21 14.500 12 20 12 20z"/>'],fuerza:['Fuerza',fue,'<path d="M6 7v10M3 9.500v5M18 7v10M21 9.500v5M6 12h12"/>'],calendario:['Calendario',cal,'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'],entrenos:['Entrenos',ent,'<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l4-8h5l3 8M10 8l3 8h-7M14 5h2l-1 3"/>'],analizador:['Analizador',ana,'<path d="M3 12h4l3-8 4 16 3-8h4"/>'],pruebas:['Pruebas',pru,'<path d="M5 21V4h13l-3 4.500 3 4.500H5"/>'],resumen:['Resumen del año',res,'<path d="M4 20V11M10 20V4M16 20v-7M21 20H3"/>']};
let act;
const dibuja=an=>{for(const k in grupos)delete grupos[k];$$('.ch').forEach(e=>e.clientWidth&&cola[+e.dataset.c](e,an))};
const ver=(an=true)=>{const k=location.hash.slice(1),id=V[k]?k:'hoy';if(act!==id)scrollTo(0,0);act=id;App.modo('nuevo');cola=[];noTip();$('#v').innerHTML=V[id][1]()+`<p class="nota">${FA} Orientativo, no sustituye a un profesional sanitario.</p>`;
 App.marca(id);
 if(an)$$('.card').forEach((c,i)=>{c.classList.add('in');c.style.animationDelay=i*50+'ms'});dibuja(an);
 if(an&&!RM)$$('.cn').forEach(e=>{const n=parseFloat(e.dataset.n),d=+e.dataset.d,t0=performance.now();if(isNaN(n))return;const p=t=>{const q=Math.min(1,(t-t0)/900);e.textContent=f(n*(1-(1-q)**3),d);if(q<1&&e.isConnected)requestAnimationFrame(p)};requestAnimationFrame(p)});
 $$('[data-t]:not(circle):not(path)').forEach(e=>{e.onpointermove=e.onpointerdown=v=>tip(v,e.dataset.t);e.onpointerleave=noTip});
 if(matchMedia('(hover:hover) and (pointer:fine)').matches&&!RM)$$('.card').forEach(c=>{c.onpointermove=e=>{const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height,a=Math.min(3,900/r.width);c.classList.add('hv');c.style.setProperty('--x',x*100+'%');c.style.setProperty('--y',y*100+'%');c.style.transform=`perspective(1000px) translateY(-4px) rotateX(${(.5-y)*a}deg) rotateY(${(x-.5)*a}deg)`};c.onpointerleave=()=>{c.classList.remove('hv');c.style.transform=''}});
 $$('.plg').forEach(d=>d.ontoggle=()=>d.open&&$$('.ch',d).forEach(e=>cola[+e.dataset.c](e,true)));$$('[data-vs]').forEach(b=>b.onclick=()=>{vS=b.dataset.vs;ver(false)});
 enlazaF(an);pintaLista();const n=$('#nueva');if(n)n.onsubmit=e=>{e.preventDefault();const v=$('#nh').value.trim();if(v&&!lista.includes(v)){lista.push(v);pon(KL,lista);pintaLista()}$('#nh').value=''};
 const m=q=>{const d=dt(mesV+'-15');d.setMonth(d.getMonth()+q);mesV=iso(d).slice(0,7);ver(false)};if($('#ma')){$('#ma').onclick=()=>m(-1);$('#mp').onclick=()=>m(1)}
 const s=$('#sel');if(s)s.onchange=()=>{sel=+s.value;ver()}};
return{ver,redibuja:()=>dibuja(false),es:k=>!!V[k],iconos:V};
}
