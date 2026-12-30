import {instruments,progressOnLine} from './cockpit.js?v=ski10';
import {voice,cue,profile,pocket,deviation} from './guidance.js?v=ski6';
const api='https://api.itinemap.com/app/44/',grades={70:'Verde',71:'Azul',72:'Vermelha',73:'Preta'};
const xy=p=>[p[1],p[0]],dist=(a,b)=>Math.hypot((a[0]-b[0])*111200,(a[1]-b[1])*78100);
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const meters=n=>n>=1000?(n/1000).toFixed(1).replace('.',',')+' km':Math.round(n)+' m';
const clock=()=>new Date().toLocaleTimeString('en-GB',{timeZone:'Europe/Paris',hour12:false});
export function usable(p){
 const age=Date.now()-Date.parse(p?.time);
 return age>=-10000&&age<60000&&p.acc>0&&p.acc<=30&&Number.isFinite(p.lat)&&Number.isFinite(p.lon);
}
export function distanceToLine(pt,line){
 let best=Infinity;
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],x=(pt[1]-a[1])*78100,y=(pt[0]-a[0])*111200,u=(b[1]-a[1])*78100,v=(b[0]-a[0])*111200;
  const t=Math.max(0,Math.min(1,(x*u+y*v)/(u*u+v*v||1)));
  best=Math.min(best,Math.hypot(x-u*t,y-v*t));
 }
 return best;
}
export function stepsOf(details,tracks,lifts){
 if(!details?.steps?.length||!(details.distanceFrom<=85&&details.distanceTo<=85))throw Error('Sem ligação próxima aos dois pontos. Escolhe outra estação.');
 const rows=[];
 for(const s of details.steps){
  if(s.length===0)continue;
  const lift=s.liftId!=null,link=s.isLink,source=(lift?lifts:tracks).find(r=>r.id===(lift?s.liftId:s.trackId));
  const line=s.coordinates?.coordinates?.map(xy);
  if(!line||line.length<2||(!link&&!source)||line.some(p=>!p.every(Number.isFinite)))throw Error('Traçado incompleto. Escolhe outro percurso.');
  const kind=link?'Ligação':lift?'Remonte':grades[source.level]||'Pista';
  const name=link?'Seguir a sinalização':source.name.trim();
  const heights=s.coordinates.coordinates.map(c=>c[2]);
  const prev=rows.at(-1);
  if(prev&&prev.source===source&&prev.kind===kind&&dist(prev.line.at(-1),line[0])<5){
   prev.length+=s.length;prev.line.push(...line);prev.heights.push(...heights);
  }else rows.push({heights,kind,name,line,length:s.length,source,link,lift});
 }
 if(!rows.length)throw Error('Não há etapas entre estes pontos.');
 return rows;
}
export function routes(root,map,sheet,plan,people,me,person){
 const $=s=>root.querySelector(s),box=$('.route-panel'),launch=$('.route-go');
 const layer=L.layerGroup().addTo(map);
 const sound=voice();
 let refreshing=false,rerouting=false,check=deviation(),lost=false;
 const announce=text=>{hud.hide();caption.textContent=text;sound.say(text)};

 let catalog=[],tracks=[],lifts=[],read=0,from=null,to=null,steps=[],active=false,index=0,job=0,expires=0,friend=null;
 const el=(tag,text='',cls='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e};
 const button=(text,fn,cls='')=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b};
 const own=()=>people().find(p=>p.id===me);
 const gps=p=>[p.lat,p.lon];
 const caption=el('button','','turn-card');caption.hidden=true;root.append(caption);
 const open=()=>{
  sheet.route();
  if(active)requestAnimationFrame(()=>{
   const row=box.querySelector('[aria-current=step]');
   if(row&&index>1)$('#map-content').scrollTop+=row.getBoundingClientRect().top-$('#map-content').getBoundingClientRect().top-90;
  });
 };
 const hud=instruments(root,open,()=>{focus(steps[index]);update()},sound.control);
 caption.onclick=open;
 const get=async(url,params={})=>{
  const r=await fetch(api+url,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000),...params});
  if(!r.ok||Number(r.headers.get('Age'))>300)throw Error('Sem resposta atual da estância. Tenta novamente.');
  return r.json();
 };
 async function load(){
  if(Date.now()-read<120000)return;
  const [a,b,c]=await Promise.all(['tracks','lifts','pois'].map(k=>get('48/get-'+k)));
  tracks=a;lifts=b;catalog=[];
  function add(r,kind,p,where){
   if(!p?.coordinates||!r.name)return;
   if(kind==='Remontes'&&p.coordinates[2]>0)where=(where==='Partida'?'Base':'Topo')+' · '+Math.round(p.coordinates[2])+' m';
   catalog.push({name:r.name.trim(),kind,where,pt:xy(p.coordinates),id:kind+r.id+where});
  }
  for(const [town,lift] of [['Val Thorens','Lac Blanc'],['Méribel','Tougnète 1'],['Mottaret','Plattières']]){
   const station=b.find(r=>norm(r.name)===norm(lift));
   if(station?.start?.coordinates)add({...station,name:town},'Estâncias',station.start,'Base de '+lift);
  }
  for(const r of b){add(r,'Remontes',r.start,'Partida');add(r,'Remontes',r.end,'Chegada')}
  for(const r of c)if(r.marker===570)add(r,'Restaurantes',r.coords,'Restaurante');
  for(const r of a)if(r.searchable)add(r,'Pistas',r.start,'Início · '+(grades[r.level]||'Pista'));
  read=Date.now();
 }
 const hint=t=>el('p',t,'route-note');
 const stop=()=>{hud.hide();plan.track([],0);plan.routeStep(null);map.routeHeights=[];map.fire('routechange');job++;check=deviation();lost=rerouting=false;sound.stop();root.classList.remove('in-route');caption.onclick=open;caption.hidden=true;layer.clearLayers();steps=[];active=false;index=0;launch.textContent='Para onde?'};
 function form(message=''){
  $('#map-content').scrollTop=0;
  stop();box.replaceChildren(el('h3',to?'Confirmar destino':'Para onde vamos?'));
  const start=from?from.name+' · '+from.where:'A minha localização';
  box.append(button(start,()=>search(true),'route-place start'),button(to?to.name+' · '+to.where:'Escolher destino',()=>search(false),'route-place end'));
  if(!to){
   const entry=el('input','','destination-search');
   entry.type='search';entry.placeholder='Amigos, pistas, restaurantes…';entry.setAttribute('aria-label','Procurar destino');
   entry.oninput=()=>search(false,'',entry);
   box.querySelector('.route-place.end').replaceWith(entry);
  }
  if(message)box.append(hint(message));
  if(friend!=null&&to)box.append(hint('Encontro perto de '+person(friend)+'. Combina este ponto antes de sair. O destino fica fixo.'));
  if(to){
   box.append(hint('O Itinemap recebe '+(from?'os dois pontos públicos.':'a tua posição e o destino público.')+' Consulta a sinalização e as aberturas locais.'),button('Calcular percurso',()=>calculate(false),'route-primary'),button('Só pré-visualizar · ignorar aberturas',()=>calculate(true)));
  }else{
   const types=el('div','','destinations');
   const paths=['M2 20a7 7 0 0 1 14 0M9 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8M16 5q6 4 0 8m1 1q5 1 5 6','M4 3v6q3 4 6 0V3M7 3v18m12 0V3q-5 3-5 11h5','M2 19 10 5l5 8 2-4 5 10H2ZM7 10l3 2 2-2','M2 7 22 2M11 5v4M8 9h7l4 4v6l-2 2H7l-2-2v-6l3-4ZM5 16h14M12 9v7'];
   ['Grupo','Restaurantes','Pistas','Remontes'].forEach((kind,i)=>{
    const b=button(kind,()=>search(false,kind),'route-kind');
    b.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[i]+'"/></svg>');
    types.append(b);
   });
   box.append(types,el('h4','Estâncias'));
   for(const town of catalog.filter(r=>r.kind==='Estâncias')){
    const b=button(town.name,()=>{friend=null;to=town;form()},'route-town');
    b.append(hint(town.where));box.append(b);
   }
  }
 }
 function meet(id){
  const p=people().find(p=>p.id===id);
  if(!usable(p))return form('Sem posição recente e precisa. Escolhe um ponto de encontro.');
  const point=catalog.filter(t=>t.kind!=='Pistas'&&t.kind!=='Estâncias').sort((a,b)=>dist(gps(p),a.pt)-dist(gps(p),b.pt))[0];
  if(!point||dist(gps(p),point.pt)>150)return form('Sem estação ou restaurante a menos de 150 m. Escolhe um destino em conjunto.');
  friend=id;to=point;form(dist(gps(p),point.pt)<15?person(id)+' está perto deste ponto.':'A '+meters(dist(gps(p),point.pt))+' em linha reta de '+person(id)+'. O acesso pode ser diferente.');
 }
 function search(origin,kind='',existing=null){
  const input=existing||el('input'),list=el('div','','route-list');
  input.type='search';input.placeholder='Pesquisar pelo nome';input.setAttribute('aria-label',input.placeholder);
  const title=origin?'Partida':kind||'Destino';
  if(existing){
   for(const node of [...box.children])if(node!==input)node.remove();
   input.before(button('‹  Voltar',()=>form()),el('h3',title));input.after(list);
  }else box.replaceChildren(button('‹  Voltar',()=>form()),el('h3',title),input,list);
  if(origin)input.before(button('Usar a minha localização',()=>{from=null;form()}));
  let limit=15;
  function paint(){
   list.replaceChildren();const term=norm(input.value);
   if(!origin&&(!kind||kind==='Grupo')){
    for(const p of people())if(p.id!==me&&norm(person(p.id)).includes(term)){
     const b=button(person(p.id),()=>meet(p.id));b.append(hint(usable(p)?'Encontrar perto desta pessoa':'GPS sem precisão ou desatualizado'));b.disabled=!usable(p);list.append(b);
    }
   }
   const matches=catalog.filter(t=>(!kind||t.kind===kind)&&norm(t.name).includes(term)).sort((a,b)=>Number(norm(b.name).startsWith(term))-Number(norm(a.name).startsWith(term))||a.name.localeCompare(b.name));
   for(const t of matches.slice(0,limit)){
    const b=button(t.name,()=>{if(origin)from=t;else{to=t;friend=null}form()});
    const alt=({Remontes:'Remonte',Restaurantes:'Restaurante',Pistas:'Pista',Estâncias:'Estância'})[t.kind]+' · ';
    b.append(hint(alt+t.where));list.append(b);
   }
   if(matches.length>limit)list.append(button('Ver mais',()=>{limit+=30;paint()}));
   if(!list.childElementCount)list.append(hint(kind==='Grupo'?'Sem amigos a partilhar a localização.':'Sem resultados.'));
  }

  input.oninput=()=>{limit=15;paint()};paint();$('#map-content').scrollTop=0;
  if(!existing&&!kind&&!origin)input.focus({preventScroll:true});
 }
 function focus(row){
  if(plan.geoFocus(row,active))return;
  if(row&&plan.routeStep(row))return;
  plan.useGPS();sheet.collapse();map.closePopup();
  map.fitBounds(row?row.line:steps.flatMap(s=>s.line),{paddingTopLeft:[32,170],paddingBottomRight:[32,205],maxZoom:17,animate:false});
 }
 function draw(){
  plan.track(steps,index);
  map.routeHeights=steps.filter(s=>s.lift&&!s.link&&s.heights[0]>0&&s.heights.at(-1)>0).map(s=>[s.name,[...s.line[0],s.heights[0]],[...s.line.at(-1),s.heights.at(-1)]]);
  map.fire('routechange');
  layer.clearLayers();
  steps.forEach((s,i)=>{
   const color=s.link?'#4a5360':s.lift?'#172939':'#006aa9';
   for(const [weight,ink] of [[10,'white'],[6,color]])L.polyline(s.line,{color:ink,weight,opacity:active&&i<index?.35:.96,dashArray:s.link?'3 7':null,interactive:false,pane:'routePath'}).addTo(layer);
  });
  for(const [label,p,h] of [['A',steps[0].line[0],steps[0].heights[0]],['B',steps.at(-1).line.at(-1),steps.at(-1).heights.at(-1)]]){
   const icon=L.divIcon({className:'route-pin',html:label,iconSize:[24,24]});
   L.marker(p,{icon,interactive:false,keyboard:false}).addTo(layer);
  }
 }
 const safe=s=>s.link||s.source.opened===true&&(!s.source.openingHour||clock()>=s.source.openingHour)&&(!s.source.closingHour||clock()<s.source.closingHour);
 function show(preview){
  const available=!preview&&steps.every(safe)&&Date.now()<expires;
  if(!available&&!active){
   root.classList.add('in-route');caption.hidden=false;
   caption.textContent=preview?'Simulação · ignora fechos':'Abertura por confirmar';
  }
  box.replaceChildren(button('‹  Alterar percurso',()=>form()),el('h3',to.name),hint((preview?'Simulação · ignora fechos':'Itinemap · '+(available?'aberturas consultadas':'abertura por confirmar'))+' · '+meters(steps.reduce((n,r)=>n+r.length,0))));
  box.append(hint((from?from.name+' · '+from.where:'Posição GPS')+' → '+to.name+' · '+to.where));
  const black=[...new Set(steps.filter(s=>s.kind==='Preta').map(s=>s.name))];
  if(black.length)box.append(el('p','Inclui pista preta · '+black.join(', '),'route-alert'));
  const chart=profile(steps);if(chart)box.append(chart);
  if(active||available){
   box.append(sound.control,button(active?'Repetir indicação':'Testar voz',()=>{if(sound.control.getAttribute('aria-pressed')==='false')sound.control.click();sound.say(active&&usable(own())&&!lost&&!rerouting&&distanceToLine(gps(own()),steps[index].line)<=60?cue(steps[index]):active?'Verifica o percurso e a posição.':'Teste de voz. Segue a sinalização da estância.',true)}));
   if(!active)box.append(hint('O recálculo automático envia a tua posição ao Itinemap em caso de desvio. Mantém a página visível para ouvir os avisos.'));
  }
  if(active)box.append(button('Retomar no mapa',()=>focus(steps[index]),'route-primary'),button('Terminar navegação',()=>form()));
  else if(available)box.append(button('Começar navegação',()=>{
   const p=own();
   if(!usable(p)||dist(gps(p),steps[0].line[0])>70)return form('Para começar, liga o Traccar e aproxima-te da partida. Precisas de uma posição recente com precisão até 30 m.');
   if(Date.now()>=expires||!steps.every(safe))return form('Volta a verificar as aberturas.');
   active=true;root.classList.add('in-route');show(false);draw();focus(steps[0]);update();
  },'route-primary'));
  else box.append(hint('Navegação indisponível. Confirma os horários e as ligações antes de sair.'));
  if(available||active)box.append(pocket(steps,()=>!lost&&!rerouting&&Date.now()<expires&&steps.every(safe)));
  box.append(button('Ver traçado no GPS',()=>focus()),hint('Segue sempre a sinalização da estância. As ligações e os extremos do traçado são aproximados.'));
  const timeline=el('div','','route-timeline');
  if(active){
   const resume=box.querySelector('.route-primary');
   box.querySelector('h3').after(resume,timeline);
   resume.onclick=()=>{focus(steps[index]);update()};
  }else box.append(timeline);
  steps.forEach((s,i)=>{
   const b=button(s.name,()=>focus(s),'route-step');
   b.dataset.number=i+1;b.style.setProperty('--tone',({Verde:'#167e56',Azul:'#1767d7',Preta:'#121926',Vermelha:'#b42738',Remonte:'#9a581d'})[s.kind]||'#586e83');
   if(active&&index===i)b.setAttribute('aria-current','step');
   if(!s.link&&s.heights[0]>0&&s.heights.at(-1)>0)b.append(hint((s.lift?'Base ':'Topo ')+Math.round(s.heights[0])+' m → '+(s.lift?'topo ':'base ')+Math.round(s.heights.at(-1))+' m'));
   b.append(hint(s.kind+' · '+meters(s.length)+(active&&i===index?' · Agora':'')));timeline.append(b);
  });
  $('#map-content').scrollTop=0;
 }
 async function calculate(preview){
  const id=++job;box.replaceChildren(hint('A procurar ligações…'));
  try{
   await load();if(id!==job)return;
   if(friend!=null){const p=people().find(p=>p.id===friend);if(!usable(p)||dist(gps(p),to.pt)>150){to=friend=null;return form('Posição alterada ou indisponível. Volta a escolher o amigo.')}}
   if(!from&&!usable(own()))return form('Escolhe uma partida ou liga o Traccar com uma posição recente e precisa.');
   const data=await itinerary(from?.pt||gps(own()),preview);
   if(id!==job)return;
   const details=data.itineraries?.[0]?.details;
   if(!details)return form('Sem percurso disponível nestas condições. Tenta outro destino ou consulta a pré-visualização.');
   steps=stepsOf(details,tracks,lifts);expires=read+300000;draw();launch.textContent='Etapas';show(preview);
  }catch(e){if(id===job)form(e.message?.startsWith('Sem ligação')?e.message:'Não foi possível confirmar o percurso. Verifica a rede ou muda de destino.')}
 }
 async function itinerary(origin,preview){
   const point=([lat,lng])=>({lat,lng});
   const data=await get('itineraries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({from:point(origin),to:point(to.pt),config:{favorizeTracks:false,coordinates:true,duration:true,altitude:true,statistics:true,realtime:!preview,openedScheduled:false,authorizeReverseLift:false}})});
   return data;
 }
 async function reroute(p){
  const token=job;rerouting=true;lost=true;
  announce('Fora do percurso. A recalcular.');
  try{
   const data=await itinerary(gps(p),false);
   if(token!==job||!active)return;
   const route=stepsOf(data.itineraries?.[0]?.details,tracks,lifts);
   const live=own();
   if(!usable(live)||document.hidden||Date.now()>=expires||!route.every(safe)||distanceToLine(gps(live),route[0].line)>55)throw Error();
   from=null;steps=route;index=0;lost=false;draw();show(false);focus(steps[0]);
   sound.say('Percurso atualizado. '+cue(steps[0]));
   caption.textContent='Novo percurso · '+steps[0].name;
  }catch{
   if(token===job&&active)announce('Sem alternativa confirmada. Para em segurança e verifica o mapa.');
  }finally{if(token===job)rerouting=false}
 }
 function update(){
  if(!active||document.hidden||rerouting)return;
  if(Date.now()-read>=120000&&!refreshing){
   const token=job;refreshing=true;
   load().then(()=>{
    if(token!==job||!active)return;
    for(const s of steps)if(!s.link)s.source=(s.lift?lifts:tracks).find(r=>r.id===s.source.id)||{opened:false};
    expires=read+300000;
   }).catch(()=>{}).finally(()=>{refreshing=false});
  }
  const p=own();
  if(Date.now()>=expires||!steps.slice(index).every(safe)){form('Confirma novamente as aberturas para continuar.');sound.say('Navegação interrompida. Confirma as aberturas.');open();return}
  caption.hidden=false;
  if(!usable(p)){announce('Em pausa. Verifica o GPS.');return}
  const pos=gps(p);plan.follow(pos);
  if(index>=steps.length-2&&dist(pos,steps.at(-1).line.at(-1))<25){hud.hide();active=false;sound.say('Estás perto do destino.');caption.textContent='Perto do destino · Terminar';caption.onclick=()=>{form();caption.onclick=open};box.replaceChildren(el('h3','Perto do destino'),button('Terminar',()=>form(),'route-primary'));return}
  let next=index;
  for(let i=index;i<Math.min(index+3,steps.length);i++){
   const d=distanceToLine(pos,steps[i].line);
   if(d<25&&d+7<distanceToLine(pos,steps[next].line))next=i;
  }
  if(next!==index){index=next;draw();show(false);focus(steps[index])}
  const s=steps[index];
  const distance=distanceToLine(pos,s.line);
  caption.onclick=open;
  if(check(Date.parse(p.time),distance,Date.now())){reroute(p);return}
  if(distance>60||lost&&distance>40){
   if(!lost)announce('Possível desvio. A confirmar posição.');
   else if(!caption.textContent.startsWith('Sem alternativa'))announce('Fora do percurso. Aguarda em segurança.');
   return;
  }
  lost=false;
  const following=steps.slice(index+1).find(r=>!r.link);
  const soon=following&&dist(pos,s.line.at(-1))<100;
  const text=cue(s)+(soon?' A seguir, '+cue(following):'');
  caption.textContent=(index+1)+' / '+steps.length+' · '+s.kind+' · '+s.name+(soon?' → '+following.name:'');
  if(plan.live())hud.paint(steps,index,progressOnLine(s.line,pos),to.name);else hud.hide();
  sound.say(text);
 }
 async function start(id){
  open();if(steps.length&&id==null)return;
  stop();const token=job;box.replaceChildren(hint('A abrir destinos…'));
  try{await load();if(token===job){if(id!=null){to=friend=null;meet(id)}else form()}}
  catch{if(token===job)form('Sem acesso ao catálogo. Tenta novamente quando tiveres rede.')}
 }
 map.createPane('routePath').style.zIndex='450';launch.onclick=()=>start();
 root.addEventListener('route-run',onRun);
 async function onRun(e){
  const name=e.detail?.name||e.detail,category=e.detail?.restaurant?'Restaurantes':e.detail?.lift?'Remontes':'Pistas';
  open();stop();const token=job;to=friend=null;
  try{
   await load();if(token!==job)return;
   const options=catalog.filter(t=>t.kind===category&&norm(t.name)===norm(name));
   if(options.length===1){to=options[0];form()}
   else {search(false,category);const input=box.querySelector('input');input.value=name;input.oninput()}
  }catch{if(token===job)form('Sem acesso ao catálogo.')}
 }
 async function home(){
  open();stop();const token=job;from=to=friend=null;
  box.replaceChildren(hint('A localizar a base de Morel…'));
  try{
   await load();if(token!==job)return;
   const lift=lifts.find(r=>norm(r.name)==='morel'&&r.start?.coordinates);
   if(!lift)return form('Base de Morel indisponível. Consulta o autocarro C.');
   to={name:'Morel',where:'Base · depois a pé até casa',pt:xy(lift.start.coordinates)};
   if(!usable(own()))return form('Escolhe a partida ou liga o Traccar. O percurso de esqui termina em Morel.');
   form('O percurso de esqui termina na base de Morel. Daí, abre Casa → A pé até casa.');
  }catch{if(token===job)form('Sem ligação à estância. Consulta os horários da linha C.')}
 }
 const timer=setInterval(update,5000);
 return {start,home,update,clear(){stop();friend=to=from=null;box.replaceChildren(hint('Volta a abrir Percurso para atualizar o GPS.'))},destroy(){hud.destroy();sound.destroy();root.removeEventListener('route-run',onRun);root.classList.remove('in-route');job++;clearInterval(timer);layer.remove()}};
}
