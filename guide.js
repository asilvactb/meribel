// Fixed resort coordinates only. Personal locations never enter the guide.
const api='https://api.itinemap.com/app/44/48/get-';
const forecast='https://api.open-meteo.com/v1/forecast?latitude=45.4,45.34,45.39,45.29,45.34&longitude=6.58,6.6,6.64,6.6,6.55&elevation=1700,2600,2100,2600,2200&timezone=Europe%2FParis&hourly=temperature_2m,wind_gusts_10m,visibility,weather_code,snowfall&forecast_days=2';
const areas=['Méribel','Mont Vallon','Courchevel','Val Thorens','Les Menuires'];
const heights=[1700,2600,2100,2600,2200];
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
const aliases={'Les Ours':'Ours','Combe de la Saulire':'Combe Saulire','Écureuil':'Ecureuil',Flocon:'Le Flocon'};
const paris=d=>d.toLocaleString('sv-SE',{timeZone:'Europe/Paris'});
export function plan([tracks,lifts,weather],date=new Date()){
 const local=paris(date),h=+local.slice(11,13),tomorrow=h>=17,early=h<9||tomorrow;
 const hour=early?10:h,day=tomorrow?paris(new Date(+date+12*3600000)).slice(0,10):local.slice(0,10);
 const when=(tomorrow?'Amanhã': 'Hoje')+' · '+hour+'h';
 const zones=areas.map((_,z)=>{
  const w=weather?.[z]?.hourly,i=w?.time?.indexOf(day+'T'+String(hour).padStart(2,'0')+':00');
  const [t,g,v,c,s]=['temperature_2m','wind_gusts_10m','visibility','weather_code','snowfall'].map(k=>w?.[k]?.[i]);
  if(![t,g,v,c,s].every(Number.isFinite))return null;
  return {wind:g>=55,fog:v<1000||c===45||c===48,snow:s>0,rain:(c>=51&&c<=67)||(c>=80&&c<=82),storm:c>=95,t,
   label:Math.round(t)+' °C · rajadas '+Math.round(g)+' km/h · visibilidade '+(v<1000?Math.round(v)+' m':(Math.round(v/100)/10).toLocaleString('pt-PT')+' km')+(s>0?' · neve':'')};
 });
 const wind=zones.some(w=>w?.wind),poor=zones[0]?.fog||zones[0]?.snow||zones[1]?.fog||zones[1]?.snow;
 const rows=runs.map(r=>{
  const w=zones[r.z],parts=r.ids.map(id=>tracks?.find(x=>x?.id===id&&x.name===(r.key==='Mauduit'?'Mauduit '+(r.ids.indexOf(id)+1):aliases[r.name]||r.name)));
  const lift=lifts?.find(x=>x?.name===r.lift);
  const known=parts.every(x=>typeof x?.opened==='boolean'),open=known&&parts.every(x=>x.opened);
  const prepared=known&&parts.every(x=>x.groomed===true);
  const status=!known?'Por confirmar':open?'Aberta':parts.every(x=>x.opened||x.openedScheduled)?'Abertura prevista':parts.some(x=>x.opened)?'Abertura parcial':'Fechada';
  const state=status+(prepared?' · preparada':'')+(lift?' · '+r.lift+(lift.opened?' em serviço':lift.openedScheduled?' previsto':' parado'):r.lift?' · remonte por confirmar':'');
  let reason='';
  if(w?.storm||w?.rain)reason='Previsão desfavorável';
  else if(wind&&r.type!=='bosque')reason='Rajadas fortes na região';
  else if((w?.fog||w?.snow||poor)&&r.type!=='bosque')reason='Possível perda de visibilidade';
  else if(r.z===0&&w?.t>4)reason='Possível neve mole em baixo';
  else if(hour>=12&&r.type==='manhã')reason='Preferível de manhã';
  else if(!early&&hour>=15&&r.z>=2)reason='Confirma as ligações de regresso';
  const candidate=!!lifts&&['bosque','alto','manhã'].includes(r.type)&&!reason&&w&&!wind&&
   known&&prepared&&parts.every(x=>x.opened||(early&&x.openedScheduled))&&
   (!r.lift||lift?.opened||(early&&lift?.openedScheduled));
  return {...r,area:areas[r.z],state,reason,candidate,open,prepared,
   weather:w?heights[r.z]+' m · '+w.label:'Sem previsão local',
   score:(poor&&r.type==='bosque'?10:0)+(w?.t>1&&[1,3].includes(r.z)?3:0)};
 });
 const picks=rows.filter(r=>r.candidate).sort((a,b)=>b.score-a.score).slice(0,3);
 const title=!tracks||!lifts?'Sem dados de abertura':wind?'Vento forte nos vales':picks.length?picks[0].area:zones.every(w=>!w)?'Sem previsão':'Sem seleção confirmada';
 const advice=wind?'Evita travessias entre vales.':!picks.length?'Consulta o boletim da estância.':poor&&picks[0].type==='bosque'?'Com neve ou nevoeiro, privilegia a floresta.':picks[0].note;
 return {rows,picks,when,title,advice,early};
}

let pending,expires=0;
async function load(){
 if(Date.now()>=expires){
  expires=Date.now()+300000;
  pending=Promise.all([api+'tracks',api+'lifts',forecast].map(async url=>{
   try{
    const res=await fetch(url,{signal:AbortSignal.timeout(8500),credentials:'omit'});
    if(res.ok&&Number(res.headers.get('Age'))<=600){
     const data=await res.json();
     if(Array.isArray(data))return data;
    }
   }catch{}
   return null;
  }));
 }
 return plan(await pending);
}
const links='<a href="https://m.itinemap.com/fr/les-3-vallees" target="_blank" rel="noreferrer">Estado oficial ↗</a> · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo ↗</a> · <a href="https://www.youtube.com/watch?v=A8hl0mqYaBw" target="_blank" rel="noreferrer">Guia ↗</a>';
const heading=p=>`<small>Onde esquiar · ${p.when}</small><h3>${p.title}</h3><p>${p.advice}</p>
 <p class="gd-meta">${p.early?'Plano provisório. Confirma a abertura de manhã.':'Seleção por previsão, abertura e preparação indicadas.'} Estados consultados às ${paris(new Date()).slice(11,16)} de França.</p>`;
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
 return subscribe(el,p=>{
  const back=p.rows.find(r=>r.key==='Hulotte');
  el.innerHTML=heading(p)+`<div class="gd-list">${[...p.picks,p.rows.find(r=>r.key==='Forêt'),back].map(r=>`
  <a href="#montanha" data-run="${r.key}"><span>${r.name}<em>${r===back?'Regresso a Morel':r.type==='plano'?'Evitar de prancha · 1 km plano':r.weather}</em></span><span>${r.state.split(' · ')[0]} ↗</span></a>`).join('')}</div>
  <div class="gd-meta"><a href="#bus">Linha C para Morel ↗</a> · ${links}</div>`;
  el.querySelectorAll('[data-run]').forEach(a=>a.onclick=()=>{selected=a.dataset.run});
 });
}

export function geometry(features,r){
 return features.filter(([n,g])=>n===r.key&&g!=='lift'&&(n!=='Chamois'||g==='intermediate')&&(n!=='Tétras'||g==='advanced')).map(([,,a])=>{
  let lat=0,lon=0;
  const path=[];
  for(let i=0;i<a.length;i+=2){
   lat+=a[i];lon+=a[i+1];
   if(r.key!=='Chamois'||lon<=658850)path.push([lat/1e5,lon/1e5]);
  }
  return path;
 }).filter(p=>p.length>1);
}
export function mapGuide(el,map,features,manual){
 let focus=selected,mode='Seleção',p,highlight=focus;
 selected='';
 if(focus)manual();
 const layer=map&&L.layerGroup().addTo(map);
 const colors=['#146654','#ae551b','#704686'];
 const category=r=>r.type==='plano'?1:p.picks.includes(r)?0:2;
 function paint(){
  layer?.clearLayers();
  const list=p.rows.filter(r=>mode==='Todas'||(mode==='Seleção'?p.picks.includes(r):mode==='Planos'?r.type==='plano':mode==='Cuidados'?category(r)===2:false));
  const active=p.rows.find(r=>r.key===focus);
  if(active&&!list.includes(active))list.push(active);
  el.innerHTML=heading(p)+`<div class="gd-modes">${['Seleção','Planos','Cuidados','Todas','Ocultar'].map(m=>`<button aria-pressed="${mode===m}">${m}</button>`).join('')}</div>
  <select aria-label="Localizar pista"><option value="">Localizar uma das ${p.rows.length} pistas…</option>${p.rows.map(r=>`<option value="${r.key}">${r.name} · ${r.area} · ${r.state.split(' · ')[0]}</option>`).join('')}</select>
  <div class="gd-info">${active?detail(active):list.length?list.length+' pistas destacadas. Toca num traçado para ver o conselho.':mode==='Ocultar'?'Destaques ocultos.':'Sem sugestões neste momento. Escolhe uma pista para consultar.'}</div>
  <div class="gd-meta">${links}</div>`;
  const select=el.querySelector('select');
  select.value=focus;
  select.onchange=()=>{focus=highlight=select.value;paint()};
  el.querySelectorAll('button').forEach(b=>b.onclick=()=>{mode=b.textContent;focus=highlight='';paint()});
  map?.closePopup();
  if(!map||!features){
   el.querySelector('.gd-info').append(' Traçados indisponíveis.');
   return;
  }
  for(const r of list.sort((a,b)=>Number(a===active)-Number(b===active))){
   const paths=geometry(features,r);
   if(!paths.length)continue;
   const opts={color:colors[category(r)],weight:r===active?7:4,opacity:.86,dashArray:category(r)===1?'7 6':null};
   const path=L.polyline(paths,opts).addTo(layer);
   const target=L.polyline(paths,{weight:17,opacity:0}).addTo(layer);
   target.on('click',e=>{
    manual();focus=r.key;select.value=focus;
    el.querySelector('.gd-info').innerHTML=detail(r);
    L.popup({maxWidth:235}).setLatLng(e.latlng).setContent(detail(r)).openOn(map);
   });
   if(highlight===r.key){
    highlight='';manual();
    map.fitBounds(path.getBounds(),{padding:[35,40],maxZoom:16,animate:false});
    requestAnimationFrame(()=>{if(el.isConnected)el.querySelector('.gd-info')?.scrollIntoView({block:'start'})});
   }
  }
 }
 function detail(r){
  return `<strong>${r.name} · ${r.area}</strong><br>${r.state}<br>${r.reason?r.reason+'. ':''}${r.note}<br><span class="gd-meta">${r.weather}</span>`;
 }
 return subscribe(el,data=>{p=data;paint()});
}
