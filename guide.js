const winter=typeof document!=='undefined'&&document.documentElement.dataset.edition==='winter';
import catalog from './catalog.js';
// Fixed resort coordinates only. Personal locations never enter the guide.
const api='https://api.itinemap.com/app/44/48/get-';
const forecast='https://api.open-meteo.com/v1/forecast?latitude=45.4,45.34,45.39,45.29,45.34,45.25,45.38&longitude=6.58,6.6,6.64,6.6,6.55,6.59,6.51&elevation=1700,2600,2100,2600,2200,2700,1550&timezone=Europe%2FParis&hourly=temperature_2m,wind_gusts_10m,visibility,weather_code,snowfall&forecast_days=2';
const areas=['Méribel','Mont Vallon','Courchevel','Val Thorens','Les Menuires','Orelle','Saint-Martin'];
const heights=[1700,2600,2100,2600,2200,2700,1550];
// Local geometry, forecast zone, Itinemap segments, advisory, category, relevant lift.
export const runs=[
 ['Combe du Vallon',1,[865],'Vermelha longa e ondulada. Aproveita a manhã com boa visibilidade.','alto','Mont Vallon'],
 ['Chamois',0,[830],'Chamois 2 é a parte larga para carving.','manhã','Adret'],
 ['Chapelets',2,[834],'Larga e regular em Moriond. Boa para carving depois de preparada.','alto','Chapelets'],
 ['Mauduit',0,[1082,1355,1356],'Descida longa até Chaudanne. Confirma a neve no troço inferior.','manhã','Saulire 2'],
 ['Christine',3,[850],'Vermelha tranquila em Péclet. Escolhe um dia de boa visibilidade.','alto','Péclet'],
 ['3 Marches',4,[698],'Curvas encadeadas para manter o ritmo.','alto','Roc 2'],
 ['Combe de la Saulire',2,[866,867,868,869],'Melhor à abertura, com a neve preparada. Evita se houver gelo.','manhã','Saulire 2'],
 ['Venturon',1,[1297,1341],'Vai cedo, antes de se formarem lombas.','manhã'],
 ['Lapin',0,[1037],'Entre árvores até Méribel Village. Confirma a cobertura em baixo.','bosque','Golf'],
 ['Renardeau',0,[1214,1361],'Opção mais suave na zona do Altiport.','bosque','Dent Burgin'],
 ['Mures Rouges',1,[1104],'Azul tranquila. Evita sair pela Ours com neve mole.','alto','Mûres Rouges'],
 ['Forêt',0,[939],'Cerca de 1 km quase plano depois de Fontany. Prefere subir pela cadeira Altiport.','plano','Altiport'],
 ['Ours',1,[1116,1117,1118],'Travessia plana para Mottaret. Com neve fresca podes ter de descalçar a prancha.','plano'],
 ['Les Ours',3,[1119],'Estreita, plana e frequentemente congestionada.','plano'],
 ['Col de la Loze',0,[855,856,1047],'Ligação plana para Courchevel. Verifica a alternativa pela Saulire.','plano'],
 ['Corniche',3,[877],'Tem troços sem inclinação.','plano'],
 ['Grand Lac',4,[960],'O final é muito plano.','plano'],
 ['Combe de Thorens',3,[860,861],'Pouca inclinação e muita gente na zona baixa.','plano'],
 ['Flocon',3,[1041],'Atenção às variantes com subidas curtas.','plano'],
 ['Hulotte',0,[978],'Regresso a Morel com boa cobertura. Alternativa desde Chaudanne na linha C.','regresso','Morel'],
 ['Aigle',0,[706,707],'Evita com gelo, neve mole ou muito movimento.','atenção'],
 ['Biche',0,[766,767,768],'Azul exigente. Prefere as primeiras descidas.','atenção'],
 ['Campagnol',1,[822],'Só para avançados, com boa visibilidade e neve preparada.','atenção'],
 ['Écureuil',0,[911],'Reserva para quando estiver acabada de preparar.','atenção'],
 ['Tétras',0,[1281],'Íngreme e técnica. Evita com neve dura ou irregular.','atenção'],
 ['Lac de la Chambre',1,[1030,1031,1342],'O regresso de Val Thorens congestiona ao fim do dia.','atenção'],
 ['Jean Blanc',2,[1009],'Só para experientes e com neve preparada.','atenção'],
 ['Grand Couloir',2,[958],'Só para especialistas. Entrada exposta e grande inclinação.','atenção'],
 ['Couloir Tournier',0,[957],'Só para especialistas. Entrada rochosa e passagem estreita.','atenção']
].map(([key,z,ids,note,type,lift])=>({key,z,ids,note,type,lift,name:({Chamois:'Chamois 2','Mures Rouges':'Mûres Rouges'})[key]||key}));
const index=new Map(catalog.map(x=>[x[0],x]));
export const primaryCount=new Set(catalog.filter(x=>x[3]).map(x=>x[1])).size;
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\bbd\b/g,'boulevard').replace(/\b(du|de|la|des|les|le)\b/g,'').replace(/[^a-z0-9]/g,'');
const distance=(a,b)=>Math.hypot((a[0]-b[0])*111200,(a[1]-b[1])*78200);
function zone([y,x]){
 if(y<45.26&&x>6.56)return 5;
 if(y<45.304&&x>=6.546)return 3;
 if(x>=6.61||y>45.412&&x>6.585)return 2;
 if(x<6.545&&y>45.35)return 6;
 if(x<6.55||y<45.353&&x<6.575)return 4;
 return y<45.355?1:0;
}
// Connect nearby sections only. Matching text alone conflates runs in different valleys.
function expand(){
 const used=new Set(runs.flatMap(r=>r.ids));
 const groups=[];
 for(const item of catalog){
  if(used.has(item[0]))continue;
  const close=groups.filter(g=>g.some(x=>x[1]===item[1]&&[x[4],x[5]].some(a=>[item[4],item[5]].some(b=>distance(a,b)<1700))));
  const group=close.shift()||[];
  if(!group.length)groups.push(group);
  group.push(item);
  for(const other of close){group.push(...other);groups.splice(groups.indexOf(other),1)}
 }
 const extra=groups.map(g=>{
  const [id,name,,,start,end]=g.reduce((a,b)=>a[6]>b[6]?a:b);
  const technical=/treino|entrainement|jardin|zen |park|slalom|stade|cross|practice|liberty ride|boarder|débutant|bump|freestyle|pixel area|fun ?slope|mission black|canyon/i.test(name);
  return {key:'run-'+id,name,z:zone([(start[0]+end[0])/2,(start[1]+end[1])/2]),ids:g.map(x=>x[0]),type:technical?'atenção':'network',note:technical?'Zona especial. Confirma as regras locais.':''};
 });
 return [...runs,...extra].map(r=>{
  const sections=r.ids.map(id=>index.get(id));
  const main=sections.reduce((a,b)=>a[6]>b[6]?a:b);
  const start=main[4],end=main[5],drop=start[2]-end[2];
  const bearing=(Math.atan2((end[1]-start[1])*.704,end[0]-start[0])*180/Math.PI+360)%360;
  const aspect=distance(start,end)>100&&drop>20?['N','NE','E','SE','S','SO','O','NO'][Math.round(bearing/45)%8]:'';
  const flat=main[6]>350&&drop>=0&&drop/main[6]<.06;
  const stats=main[6]?[(sections.length>1?'Troço principal':'Percurso'),main[6]+' m',drop>0?'↓ '+drop+' m':'',aspect?'orientação aprox. '+aspect:''].filter(Boolean).join(' · '):'';
  return {...r,start,end,sections,aspect,stats,flat:flat||r.type==='plano',primary:sections.some(x=>x[3])};
 });
}
export const network=expand();
function rating(r,w,ctx){
 const {known,open,expected,early,prepared,reported,level,hour,tomorrow,lift}=ctx;
 if(!known)return {score:null,why:'Estado por confirmar'};
 if(!open&&!(early&&expected))return {score:0,why:'Percurso sem abertura integral'};
 if(!w||(!tomorrow&&!reported))return {score:null,why:'Dados insuficientes'};
 let total=10;
 const notes=[];
 const minus=(value,label)=>{total-=value;notes.push(label+' −'+value)};
 if(early)minus(1,'Plano provisório');
 if(tomorrow)minus(1,'Preparação pendente');
 else if(!prepared)minus(level>=72?4:2,'Preparação incompleta');
 if(w.storm||w.rain)minus(5,'Trovoada ou chuva');
 if(w.fog)minus(r.type==='bosque'?2:4,'Visibilidade reduzida');
 else if(w.v<4000)minus(1,'Visibilidade limitada');
 if(w.snow)minus(1,'A nevar');
 if(w.g>=35)minus(w.wind?4:1,'Rajadas');
 if(r.lift&&!(lift?.opened||early&&lift?.openedScheduled))minus(2,'Remonte sem abertura confirmada');
 if(r.flat)minus(3,'Pouco declive');
 if(r.type==='manhã'&&hour>=12)minus(1,'Melhor de manhã');
 const temp=w.t+(heights[r.z]-(r.end[2]||heights[r.z]))*.006;
 if(temp>2)minus(temp>5?2:1,'Possível neve mole na chegada');
 if(hour>=12&&temp>0&&['S','SO','SE'].includes(r.aspect))minus(1,'Exposição a sul');
 if(level===73)minus(2,'Só para especialistas');
 if(r.type==='atenção')minus(1,'Atenção especial');
 if(hour>=15&&r.z>=2)minus(1,'Regresso a Méribel');
 return {score:Math.max(0,total),why:notes.join(' · ')||'Sem penalizações nos fatores avaliados'};
}
const mark=r=>r.score==null?'Sem nota':r.score+'/10';
const rank=(a,b)=>(b.score??-1)-(a.score??-1)||Number(b.prepared)-Number(a.prepared)||Number(b.type!=='network')-Number(a.type!=='network')||a.name.localeCompare(b.name);
const grades={70:'Verde',71:'Azul',72:'Vermelha',73:'Preta'};
const paris=d=>d.toLocaleString('sv-SE',{timeZone:'Europe/Paris'});
export function plan([tracks,lifts,weather],date=new Date(),readAt=date){
 const stamp=paris(readAt);
 if(stamp.slice(0,10)!==paris(date).slice(0,10)||Math.abs(date-readAt)>600000)tracks=lifts=null;
 const local=paris(date),h=+local.slice(11,13),tomorrow=h>=17,early=h<9||tomorrow;
 const hour=early?10:h,day=tomorrow?paris(new Date(+date+12*3600000)).slice(0,10):local.slice(0,10);
 const when=(tomorrow?'Amanhã': 'Hoje')+' · '+hour+'h';
 const zones=areas.map((_,z)=>{
  const w=weather?.[z]?.hourly,i=w?.time?.indexOf(day+'T'+String(hour).padStart(2,'0')+':00');
  const [t,g,v,c,s]=['temperature_2m','wind_gusts_10m','visibility','weather_code','snowfall'].map(k=>w?.[k]?.[i]);
  if(![t,g,v,c,s].every(Number.isFinite))return null;
  return {g,v,s,wind:g>=55,fog:v<1000||c===45||c===48,snow:s>0,rain:(c>=51&&c<=67)||(c>=80&&c<=82),storm:c>=95,t,
   label:Math.round(t)+' °C · rajadas '+Math.round(g)+' km/h · visibilidade '+(v<1000?Math.round(v)+' m':(Math.round(v/100)/10).toLocaleString('pt-PT')+' km')+(s>0?' · neve':'')};
 });
 const wind=zones.some(w=>w?.wind),poor=zones[0]?.fog||zones[0]?.snow||zones[1]?.fog||zones[1]?.snow;
 const current=new Map((tracks||[]).filter(Boolean).map(x=>[x.id,x]));
 const rows=network.map(r=>{
  const w=zones[r.z],parts=r.sections.map(([id,name])=>{
   const live=current.get(id);
   return live?.name===name?live:null;
  });
  const lift=r.lift&&lifts?.find(x=>x?.name===r.lift);
  const known=parts.every(x=>typeof x?.opened==='boolean'),open=known&&parts.every(x=>x.opened);
  // The provider exposes a flag per section, never the time of the groomer pass.
  const level=Math.max(...parts.map((x,i)=>x?.level||r.sections[i][2])),grade=grades[level]||'';
  const reported=known&&parts.every(x=>typeof x.groomed==='boolean');
  const prepared=!tomorrow&&reported&&parts.every(x=>x.groomed);
  const grooming=tomorrow?'Preparação de amanhã por confirmar':!reported?'Preparação desconhecida':
   prepared?'Preparada':parts.some(x=>x.groomed)?'Preparação parcial':'Não preparada';
  const ready=!!(open&&prepared&&!early);
  const status=!known?'Por confirmar':open?(early?'Confirmar horário':'Aberta'):parts.every(x=>x.opened||x.openedScheduled)?'Abertura prevista':parts.some(x=>x.opened)?'Abertura parcial':'Fechada';
  const state=[grade,status,grooming].filter(Boolean).join(' · ')+(lift?' · '+r.lift+(lift.opened?' em serviço':lift.openedScheduled?' previsto':' parado'):r.lift?' · remonte por confirmar':'');
  let reason='';
  if(w?.storm||w?.rain)reason='Previsão desfavorável';
  else if(wind&&r.type!=='bosque')reason='Rajadas fortes na região';
  else if((w?.fog||w?.snow||poor)&&r.type!=='bosque')reason='Possível perda de visibilidade';
  else if(r.z===0&&w?.t>4)reason='Possível neve mole em baixo';
  else if(hour>=12&&r.type==='manhã')reason='Preferível de manhã';
  else if(!early&&hour>=15&&r.z>=2)reason='Confirma as ligações de regresso';
  const expected=known&&parts.every(x=>x.opened||x.openedScheduled);
  const {score,why}=rating(r,w,{known,open,expected,early,prepared,reported,level,hour,tomorrow,lift});
  const candidate=!!lifts&&score>=6&&level<73&&!r.flat&&(r.type!=='network'||r.primary&&r.sections.some(x=>x[6]>=400))&&['bosque','alto','manhã','network'].includes(r.type)&&!reason&&w&&!wind&&
   known&&(tomorrow||prepared)&&parts.every(x=>x.opened||(early&&x.openedScheduled))&&
   (!r.lift||lift?.opened||(early&&lift?.openedScheduled));
  return {...r,area:areas[r.z],grade,status,grooming,ready,state,reason,candidate,open,prepared,
   weather:w?heights[r.z]+' m · '+w.label:'Sem previsão local',
   score,why};
 });
 const picks=rows.filter(r=>r.candidate).sort(rank).slice(0,3);
 const title=!tracks||!lifts?'Sem dados de abertura':wind?'Vento forte nos vales':picks.length?picks[0].area:zones.every(w=>!w)?'Sem previsão':'Sem seleção confirmada';
 const advice=wind?'Evita travessias entre vales.':!picks.length?'Consulta o boletim da estância.':poor&&picks[0].type==='bosque'?'Com neve ou nevoeiro, privilegia a floresta.':picks[0].note||picks[0].name+' · '+picks[0].why;
 return {rows,zones,picks,when,title,advice,early,tomorrow,stamp:stamp.slice(8,10)+'/'+stamp.slice(5,7)+' · '+stamp.slice(11,16)};
}

let pending,expires=0,readAt;
async function load(){
 const today=paris(new Date()).slice(0,10);
 if(!readAt||Date.now()>=expires||paris(readAt).slice(0,10)!==today){
  readAt=new Date();
  expires=Date.now()+300000;
  pending=Promise.all([api+'tracks?day='+today,api+'lifts?day='+today,forecast].map(async url=>{
   try{
    const res=await fetch(url,{signal:AbortSignal.timeout(8500),credentials:'omit',cache:'no-store'});
    if(res.ok&&Number(res.headers.get('Age'))<=600){
     const data=await res.json();
     if(Array.isArray(data))return data;
    }
   }catch{}
   return null;
  }));
 }
 const started=readAt;
 return plan(await pending,new Date(),started);
}
const links='<a href="https://m.itinemap.com/fr/les-3-vallees" target="_blank" rel="noreferrer">Estado oficial ›</a> · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo ›</a> · <a href="https://www.youtube.com/watch?v=A8hl0mqYaBw" target="_blank" rel="noreferrer">Guia ›</a>';
const heading=p=>`<small>Onde esquiar · ${p.when}</small><h3>${p.title}</h3><p>${p.advice}</p>
 <p class="gd-meta">${p.early?'Plano provisório. Confirma a abertura de manhã.':'Seleção por previsão, abertura e preparação indicadas.'} Consulta em França · ${p.stamp}. ${p.early&&!p.tomorrow?"Preparação indicada pela estância, sem data da máquina.":""}</p>`;
const note=p=>p.tomorrow?'A preparação de amanhã ainda não está confirmada.':'O mapa indica a preparação por troço, sem data da última passagem da máquina.';
const method=`<details class="gd-how"><summary>Como calculamos a nota</summary>
<p>Estimativa para snowboard. Parte de 10 e desconta por abertura incerta, preparação, tempo, declive e dificuldade. A orientação é aproximada entre os extremos do troço. A previsão é por zona. Só alguns percursos têm remonte associado.</p>
<p>0 se faltar abertura integral durante o serviço. Sem nota quando faltam dados essenciais. Antes da abertura, as notas são provisórias. A preparação de amanhã é desconhecida. Confirma a sinalização e os horários no local.</p></details>`;
const searchBox='<input class="gd-search" type="search" aria-label="Pesquisar pista ou zona" placeholder="Pesquisar pista ou zona" autocomplete="off">';
function match(r,term){return !term||norm([r.name,r.area,r.grade,...r.sections.map(x=>x[1])].join(' ')).includes(norm(term))}
function report(p){
 return `<details class="gd-report"><summary>Classificação · ${primaryCount} pistas e variantes</summary>
 ${searchBox}<div class="gd-modes">${['Todas','Verdes','Azuis','Vermelhas','Pretas'].map(m=>`<button data-grade="${m}">${m}</button>`).join('')}</div>
 <p class="gd-meta">${note(p)} Pretas só para especialistas.</p><div class="gd-list gd-ranking"></div></details>`;
}
let selected='';
function subscribe(el,draw){
 let alive=true;
 async function render(){if(!document.hidden){const p=await load();if(alive&&el.isConnected)draw(p)}}
 const tick=setInterval(render,300000);
 document.addEventListener('visibilitychange',render);
 render();
 return ()=>{alive=false;clearInterval(tick);document.removeEventListener('visibilitychange',render)};
}
export function homeGuide(el){
 let grade='Todas',term='',depth=15;
 return subscribe(el,p=>{
  const back=p.rows.find(r=>r.key==='Hulotte');
  const expanded=el.querySelector('.gd-report')?.open;
  el.innerHTML=heading(p)+`<div class="gd-list">${[...p.picks,p.rows.find(r=>r.key==='Forêt'),back].map(r=>`
  <a href="#montanha" data-run="${r.key}"><span>${r.name}<em>${r===back?'Regresso a Morel':r.type==='plano'?'Evitar de prancha · 1 km plano':[r.grade,r.grooming,r.weather].filter(Boolean).join(' · ')}</em></span><span><b>${mark(r)}</b><br>${r.status} ›</span></a>`).join('')}</div>
  ${report(p)}${method}<div class="gd-meta"><a href="#bus">Linha C para Morel ›</a> · ${links}</div>`;
  if(winter){
   const list=el.querySelector('.gd-list');
   list.replaceChildren();
   const title=el.querySelector('h3');
   title.textContent=p.picks.length?'Pistas do dia':p.title;
   el.querySelector('small').textContent=p.when+' · Hora local';
   if(p.picks.length&&!p.zones.some(w=>w?.storm||w?.wind||w?.fog))el.querySelector('p').remove();
   const forecastBox=document.createElement('div');forecastBox.className='weather14';
   for(const i of [0,1]){
    const cell=document.createElement('div'),w=p.zones[i];
    cell.append(areas[i]+' · '+heights[i]+' m');
    const number=document.createElement('b');
    number.textContent=w?Math.round(w.t)+' °C':'Sem dados';
    cell.append(number);
    if(w)cell.append('Rajadas '+Math.round(w.g)+' km/h',document.createElement('br'),'Neve '+w.s.toLocaleString('pt-PT')+' cm/h',document.createElement('br'),'Visib. '+(w.v>=1000?(w.v/1000).toFixed(1)+' km':Math.round(w.v)+' m'));
    forecastBox.append(cell);
   }
   const credit=document.createElement('a');credit.textContent='Previsão · Open-Meteo ↗';credit.href='https://open-meteo.com/';credit.target='_blank';credit.rel='noreferrer';forecastBox.append(credit);
   list.before(forecastBox);
   for(const r of p.picks){
    const a=document.createElement('a');a.href='#montanha';a.dataset.run=r.key;
    a.innerHTML=`<span>${r.name}<em>${r.area} · ${r.grade} · ${r.grooming}</em></span><span><b>${mark(r)}</b></span>`;
    list.append(a);
   }
   const extra=document.createElement('details');
   extra.className='gd-how';
   extra.innerHTML='<summary>Condições e regresso a Morel</summary>';
   for(const r of [p.rows.find(r=>r.key==='Forêt'),back]){
    const a=document.createElement('a');a.href='#montanha';a.dataset.run=r.key;
    a.textContent=r.name+' · '+r.status+' — '+r.note;extra.append(a)
   }
   extra.append(el.lastElementChild);
   el.append(extra);
   el.querySelector('.gd-report summary').textContent='Ver todas as pistas';
   const meta=el.querySelector('p.gd-meta');
   meta.textContent=p.early?'Previsão provisória · confirma a abertura antes de sair.':'Atualizado a '+p.stamp;
  }
  const panel=el.querySelector('.gd-report'),input=panel.querySelector('input'),out=panel.querySelector('.gd-ranking');
  function show(){
   panel.querySelectorAll('button[data-grade]').forEach(b=>b.setAttribute('aria-pressed',grade===b.dataset.grade));
   const rows=p.rows.filter(r=>(grade==='Todas'||r.grade===(grade==='Azuis'?'Azul':grade.slice(0,-1)))&&match(r,term)).sort(rank);
   out.innerHTML=rows.slice(0,depth).map(r=>`<a href="#montanha" data-run="${r.key}"><span>${r.name}<em>${r.area} · ${r.grade} · ${r.grooming}</em></span><span><b>${mark(r)}</b><br>${r.status} ›</span></a>`).join('')||'Sem resultados.';
   if(rows.length>depth){
    const more=document.createElement('button');more.textContent='Ver mais · '+depth+' de '+rows.length;
    more.onclick=()=>{depth+=30;show()};out.append(more);
   }
  }
  input.value=term;
  input.oninput=()=>{term=input.value;depth=15;show()};
  panel.querySelectorAll('[data-grade]').forEach(b=>b.onclick=()=>{grade=b.dataset.grade;depth=15;show()});
  panel.open=!!expanded;show();
  el.onclick=e=>{const a=e.target.closest('[data-run]');if(a)selected=a.dataset.run};
 });
}

const cache=new WeakMap();
export function geometry(features,r){
 let byName=cache.get(features);
 if(!byName){
  byName=new Map();
  for(const [name,grade,a] of features){
   if(!name||grade==='lift')continue;
   const key=norm(name),path=[];
   let lat=0,lon=0;
   for(let i=0;i<a.length;i+=2){lat+=a[i];lon+=a[i+1];path.push([lat/1e5,lon/1e5])}
   if(!byName.has(key))byName.set(key,[]);
   byName.get(key).push(path);
  }
  cache.set(features,byName);
 }
 const row=r.sections?r:network.find(x=>x.key===r.key);
 const mapped={'Eclipse':"L'Éclipse",'Fred Covili':'Fred Covili','Murette':'Murettes','M':'Piste M','Montagnettes':'Montagnette','Traversée des 2 Lacs':'Traversée Deux Lacs','Amoureux':'Boulevard des Amoureux','Boulevard Guri':'Boulevard Gury','Chamois 1':'Chamois','Lac Combes':'Lac des Combes','Vizelle - Combe':'Chemin Vizelle-Combe Saulire'};
 const key=norm(r.key.startsWith('run-')?mapped[r.name]||r.name:r.key);
 const paths=byName.get(key)||[];
 return paths.map(path=>r.key==='Chamois'?path.filter(x=>x[1]<=6.5885):r.name==='Chamois 1'?path.filter(x=>x[1]>=6.5885):path)
 .filter(path=>path.length>1&&row.sections.some(x=>path.some(pt=>distance(pt,x[4])<220||distance(pt,x[5])<220)));
}
export function mapGuide(el,map,features,manual,planView){
 let focus=selected,mode='Seleção',p,highlight=focus,term='';
 selected='';
 let firstSelection=!!focus;
 if(focus)manual();
 const layer=map&&L.layerGroup().addTo(map);
 if(map&&!map.getPane('guide'))map.createPane('guide').style.zIndex='390';
 function paint(){
  layer?.clearLayers();
  const list=p.rows.filter(r=>mode==='Todas'||(mode==='Seleção'?p.picks.includes(r):mode==='Preparadas'?r.ready&&['Vermelha','Preta'].includes(r.grade):mode==='Planos'?r.flat:mode==='Cuidados'?r.type==='atenção'||r.grade==='Preta':false));
  const active=p.rows.find(r=>r.key===focus);
  if(active&&!list.includes(active))list.push(active);
  el.innerHTML=heading(p)+`<div class="gd-modes">${['Seleção','Planos','Cuidados','Preparadas','Todas','Ocultar'].map(m=>`<button aria-pressed="${mode===m}">${m}</button>`).join('')}</div>
  ${searchBox}
  <div class="gd-info">${active?detail(active):list.length?list.length+' percursos destacados. Toca numa pista para consultar a nota.':mode==='Ocultar'?'Destaques ocultos.':'Sem sugestões neste momento. Escolhe uma pista para consultar.'}</div>
  <p class="gd-meta gd-scale"><b>8–10</b> · <b>5–7</b> · <b>0–4</b> · Sem nota · Notas · ponto = início aproximado</p>
  <div class="gd-meta">${mode==='Preparadas'?'Vermelhas e pretas abertas, preparadas em todos os troços. ':''}${note(p)}<br>${links}</div>${method}`;
  if(winter){
   const info=el.querySelector('.gd-info');
   const extra=document.createElement('details');
   extra.innerHTML='<summary>Estado, fontes e critérios</summary>';
   const modes=el.querySelector('.gd-modes'),scale=el.querySelector('.gd-scale');
   const search=el.querySelector('input');
   el.prepend(search,modes,info,scale);
   while(scale.nextElementSibling)extra.append(scale.nextElementSibling);
   el.append(extra);
  }
  const input=el.querySelector('input');
  const results=document.createElement('div');
  results.className='run-results';results.setAttribute('aria-label','Resultados de pistas');

  el.querySelector('.gd-modes').after(results);
  let count=6;
  function options(){
   const searching=!!term.trim();
   const matches=(searching?p.rows:mode==='Seleção'?p.picks:list).filter(r=>match(r,term)).sort(rank);
   if(searching)matches.sort((a,b)=>Number(norm(b.name).startsWith(norm(term)))-Number(norm(a.name).startsWith(norm(term))));
   el.querySelector('.gd-info').hidden=searching;
   el.querySelector('.gd-modes').hidden=searching;
   el.querySelector('.gd-scale').hidden=searching;
   results.replaceChildren();
   const hint=document.createElement('p');hint.setAttribute('role','status');
   hint.textContent=searching?(matches.length?matches.length+(matches.length===1?' resultado':' resultados'):'Sem resultados. Tenta outro nome ou zona.'):mode==='Seleção'?'Pistas do dia':mode;
   if(matches.length||searching)results.append(hint);
   for(const r of matches.slice(0,count)){
    const row=document.createElement('button'),title=document.createElement('span'),sub=document.createElement('small'),rating=document.createElement('b');
    title.textContent=r.name;
    sub.textContent=[r.area,r.grade,r.status].filter(Boolean).join(' · ');
    rating.textContent=mark(r);title.append(sub);row.append(title,rating);
    row.onclick=()=>pick(r);
    results.append(row);
   }
   if(matches.length>count){
    const more=document.createElement('button');more.className='more-runs';more.textContent='Ver mais pistas';
    more.onclick=()=>{count+=15;options()};results.append(more);
   }
  }
  function pick(row){
   if(!row)return;
   input.blur();manual();term='';focus=highlight=row.key;
   paint();planView?.choose(row);
  }
  input.value=term;input.oninput=()=>{term=input.value;count=6;options()};options();
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();results.querySelector('button')?.click()}};
  el.querySelectorAll('.gd-modes button').forEach(b=>b.onclick=()=>{mode=b.textContent;term=focus=highlight='';paint()});
  map?.closePopup();
  if(!map){el.querySelector('.gd-info').append(' Mapa indisponível.');return}
  planView?.data(p.rows,detail,pick);
  if(firstSelection&&active){firstSelection=false;planView?.choose(active)}
  planView?.suggest(mode==='Seleção'?p.picks:list);
  const drawn=mode==='Seleção'?[...p.rows]:list;
  for(const r of drawn.sort((a,b)=>Number(a===active)-Number(b===active))){
   const paths=features?geometry(features,r):[];
   const color=r.score==null?'#667480':r.score>=8?(winter?'#234b8c':'#096451'):r.score>=5?'#a35009':'#942948';
   if(!paths.length&&!list.includes(r))continue;
   const opts={pane:'guide',color:'#152754',weight:r===active?11:8,opacity:r===active?.47:.19,dashArray:'2 7'};
   const drawnPath=paths.length>0;
   if(drawnPath&&list.includes(r)&&(mode!=='Todas'||r===active))L.polyline(paths,{...opts,interactive:false}).addTo(layer);
   const path=drawnPath?L.polyline(paths,{pane:'guide',weight:18,opacity:0}).addTo(layer):null;
   const target=path||
     L.circleMarker(r.start.slice(0,2),{pane:'guide',radius:r===active?10:6,color:'#fff',weight:2,fillColor:color,fillOpacity:1}).addTo(layer);
   const badge=()=>{
    if(!path)return r.start.slice(0,2);
    const longest=paths.reduce((a,b)=>a.length>b.length?a:b);
    return longest[Math.floor(longest.length/2)];
   };
   if((mode==='Seleção'&&p.picks.includes(r))||r===active){
    L.tooltip({permanent:true,direction:'top',className:'gd-badge',offset:[0,-6]}).setLatLng(badge()).setContent(r.name+' · '+mark(r)).addTo(layer);
   }
   target.on('click',e=>{
    manual();focus=r.key;term=input.value='';options();
    el.querySelector('.gd-info').innerHTML=detail(r);
    L.popup({maxWidth:Math.min(245,map.getSize().x-65),maxHeight:Math.max(80,map.getSize().y-280),autoPanPaddingTopLeft:[15,80],autoPanPaddingBottomRight:[15,140]}).setLatLng(e.latlng).setContent(detail(r)).openOn(map);
   });
   if(highlight===r.key){
    highlight='';manual();
    if(path)map.fitBounds(path.getBounds(),{paddingTopLeft:[40,95],paddingBottomRight:[40,150],maxZoom:16,animate:false});
    else map.setView(r.start.slice(0,2),15,{animate:false});
    requestAnimationFrame(()=>{if(el.isConnected)el.closest('#v-montanha')?.querySelector('.snow-map')?.scrollIntoView({block:'center'})});
   }
  }
 }
 function detail(r){
  return `<strong>${r.name} · ${mark(r)}</strong><br>${r.area} · ${r.state}<br>${r.why}<br>${r.reason?r.reason+'. ':''}${r.note|| (r.flat?'Pouco declive médio no troço principal.':'')}<br><span class="gd-meta">${r.stats}<br>${r.weather}</span>`;
 }
 return subscribe(el,data=>{p=data;paint()});
}
