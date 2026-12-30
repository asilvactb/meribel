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
  const prev=rows.at(-1);
  if(prev&&prev.source===source&&prev.kind===kind&&dist(prev.line.at(-1),line[0])<5){
   prev.length+=s.length;prev.line.push(...line);
  }else rows.push({kind,name,line,length:s.length,source,link,lift});
 }
 if(!rows.length)throw Error('Não há etapas entre estes pontos.');
 return rows;
}
export function routes(root,map,sheet,plan,people,me,person){
 const $=s=>root.querySelector(s),box=$('.route-panel'),launch=$('.route-go');
 const layer=L.layerGroup().addTo(map);
 let refreshing=false;
 let catalog=[],tracks=[],lifts=[],read=0,from=null,to=null,steps=[],active=false,index=0,job=0,expires=0,friend=null;
 const el=(tag,text='',cls='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e};
 const button=(text,fn,cls='')=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b};
 const own=()=>people().find(p=>p.id===me);
 const gps=p=>[p.lat,p.lon];
 const caption=el('button','','turn-card');caption.hidden=true;root.append(caption);
 const open=()=>sheet.route();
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
   catalog.push({name:r.name.trim(),kind,where,pt:xy(p.coordinates),id:kind+r.id+where});
  }
  for(const r of b){add(r,'Remontes',r.start,'Partida');add(r,'Remontes',r.end,'Chegada')}
  for(const r of c)if(r.marker===570)add(r,'Restaurantes',r.coords,'Restaurante');
  for(const r of a)if(r.searchable)add(r,'Pistas',r.start,'Início · '+(grades[r.level]||'Pista'));
  read=Date.now();
 }
 const hint=t=>el('p',t,'route-note');
 const stop=()=>{job++;root.classList.remove('in-route');caption.onclick=open;caption.hidden=true;layer.clearLayers();steps=[];active=false;index=0;launch.textContent='Percurso'};
 function form(message=''){
  $('#map-content').scrollTop=0;
  stop();box.replaceChildren(el('h3','Para onde vamos?'));
  const start=from?from.name+' · '+from.where:'A minha localização';
  box.append(button(start,()=>search(true),'route-place start'),button(to?to.name+' · '+to.where:'Escolher destino',()=>search(false),'route-place end'));
  if(message)box.append(hint(message));
  if(friend!=null&&to)box.append(hint('Encontro perto de '+person(friend)+'. Combina este ponto antes de sair. O destino fica fixo.'));
  if(to){
   box.append(hint('O Itinemap recebe '+(from?'os dois pontos públicos.':'a tua posição e o destino público.')+' Consulta a sinalização e as aberturas locais.'),button('Calcular percurso',()=>calculate(false),'route-primary'),button('Só pré-visualizar · ignorar aberturas',()=>calculate(true)));
  }else{
   box.append(el('h4','Destinos'));
   for(const kind of ['Grupo','Restaurantes','Pistas','Remontes'])box.append(button(kind+'  ›',()=>search(false,kind),'route-kind'));
  }
 }
 function meet(id){
  const p=people().find(p=>p.id===id);
  if(!usable(p))return form('Sem posição recente e precisa. Escolhe um ponto de encontro.');
  const point=catalog.filter(t=>t.kind!=='Pistas').sort((a,b)=>dist(gps(p),a.pt)-dist(gps(p),b.pt))[0];
  if(!point||dist(gps(p),point.pt)>150)return form('Sem estação ou restaurante a menos de 150 m. Escolhe um destino em conjunto.');
  friend=id;to=point;form(dist(gps(p),point.pt)<15?person(id)+' está perto deste ponto.':'A '+meters(dist(gps(p),point.pt))+' em linha reta de '+person(id)+'. O acesso pode ser diferente.');
 }
 function search(origin,kind=''){
  const input=el('input'),list=el('div','','route-list');
  input.type='search';input.placeholder='Pesquisar pelo nome';input.setAttribute('aria-label',input.placeholder);
  const title=origin?'Partida':kind||'Destino';
  box.replaceChildren(button('‹  Voltar',()=>form()),el('h3',title),input,list);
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
    const alt=t.kind==='Remontes'?'Remonte · ':'';
    b.append(hint(alt+t.where));list.append(b);
   }
   if(matches.length>limit)list.append(button('Ver mais',()=>{limit+=30;paint()}));
   if(!list.childElementCount)list.append(hint(kind==='Grupo'?'Sem amigos a partilhar a localização.':'Sem resultados.'));
  }
  input.oninput=()=>{limit=15;paint()};paint();$('#map-content').scrollTop=0;
 }
 function focus(row){
  plan.useGPS();sheet.collapse();map.closePopup();
  map.fitBounds(row?row.line:steps.flatMap(s=>s.line),{paddingTopLeft:[32,170],paddingBottomRight:[32,205],maxZoom:17,animate:false});
 }
 function draw(){
  layer.clearLayers();
  steps.forEach((s,i)=>{
   const color=s.link?'#4a5360':s.lift?'#172939':'#006aa9';
   for(const [weight,ink] of [[10,'white'],[6,color]])L.polyline(s.line,{color:ink,weight,opacity:active&&i<index?.35:.96,dashArray:s.link?'3 7':null,interactive:false,pane:'routePath'}).addTo(layer);
  });
  for(const [label,p] of [['A',steps[0].line[0]],['B',steps.at(-1).line.at(-1)]])L.marker(p,{icon:L.divIcon({className:'route-pin',html:label,iconSize:[28,28]})}).addTo(layer);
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
  if(active)box.append(button('Retomar no mapa',()=>focus(steps[index]),'route-primary'),button('Terminar navegação',()=>form()));
  else if(available)box.append(button('Começar navegação',()=>{
   const p=own();
   if(!usable(p)||dist(gps(p),steps[0].line[0])>70)return form('Para começar, liga o Traccar e aproxima-te da partida. Precisas de uma posição recente com precisão até 30 m.');
   if(Date.now()>=expires||!steps.every(safe))return form('Volta a verificar as aberturas.');
   active=true;root.classList.add('in-route');show(false);focus(steps[0]);update();
  },'route-primary'));
  else box.append(hint('Navegação indisponível. Confirma os horários e as ligações antes de sair.'));
  box.append(button('Ver traçado no GPS',()=>focus()),hint('Segue sempre a sinalização da estância. As ligações e os extremos do traçado são aproximados.'));
  steps.forEach((s,i)=>{
   const b=button((i+1)+'   '+s.name,()=>focus(s),'route-step');
   b.append(hint(s.kind+' · '+meters(s.length)+(active&&i===index?' · Agora':'')));box.append(b);
  });
  $('#map-content').scrollTop=0;
 }
 async function calculate(preview){
  const id=++job;box.replaceChildren(hint('A procurar ligações…'));
  try{
   await load();if(id!==job)return;
   if(friend!=null){const p=people().find(p=>p.id===friend);if(!usable(p)||dist(gps(p),to.pt)>150){to=friend=null;return form('Posição alterada ou indisponível. Volta a escolher o amigo.')}}
   if(!from&&!usable(own()))return form('Escolhe uma partida ou liga o Traccar com uma posição recente e precisa.');
   const point=([lat,lng])=>({lat,lng});
   const data=await get('itineraries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({from:point(from?.pt||gps(own())),to:point(to.pt),config:{favorizeTracks:false,coordinates:true,duration:true,altitude:true,statistics:true,realtime:!preview,openedScheduled:false,authorizeReverseLift:false}})});
   if(id!==job)return;
   const details=data.itineraries?.[0]?.details;
   if(!details)return form('Sem percurso disponível nestas condições. Tenta outro destino ou consulta a pré-visualização.');
   steps=stepsOf(details,tracks,lifts);expires=read+300000;draw();launch.textContent='Etapas';show(preview);
  }catch(e){if(id===job)form(e.message?.startsWith('Sem ligação')?e.message:'Não foi possível confirmar o percurso. Verifica a rede ou muda de destino.')}
 }
 function update(){
  if(!active||document.hidden)return;
  if(Date.now()-read>=120000&&!refreshing){
   const token=job;refreshing=true;
   load().then(()=>{
    if(token!==job||!active)return;
    for(const s of steps)if(!s.link)s.source=(s.lift?lifts:tracks).find(r=>r.id===s.source.id)||{opened:false};
    expires=read+300000;
   }).catch(()=>{}).finally(()=>{refreshing=false});
  }
  const p=own();
  if(Date.now()>=expires||!steps.slice(index).every(safe)){form('Confirma novamente as aberturas para continuar.');open();return}
  caption.hidden=false;
  if(!usable(p)){caption.textContent='Em pausa · Verifica o GPS';return}
  const pos=gps(p);
  if(index>=steps.length-2&&dist(pos,steps.at(-1).line.at(-1))<25){active=false;caption.textContent='Perto do destino · Terminar';caption.onclick=()=>{form();caption.onclick=open};box.replaceChildren(el('h3','Perto do destino'),button('Terminar',()=>form(),'route-primary'));return}
  let next=index;
  for(let i=index;i<Math.min(index+3,steps.length);i++){
   const d=distanceToLine(pos,steps[i].line);
   if(d<25&&d+7<distanceToLine(pos,steps[next].line))next=i;
  }
  if(next!==index){index=next;draw();show(false);focus(steps[index])}
  const s=steps[index];
  const off=distanceToLine(pos,s.line)>55;
  caption.onclick=()=>{if(off){from=null;form('Fora do traçado. Para em segurança antes de recalcular.')}open()};
  caption.textContent=off?'Fora do traçado · Rever percurso':(index+1)+' / '+steps.length+'   '+s.kind+' · '+s.name;
 }
 async function start(id){
  open();if(steps.length&&id==null)return;
  stop();const token=job;box.replaceChildren(hint('A abrir destinos…'));
  try{await load();if(token===job){if(id!=null){to=friend=null;meet(id)}else form()}}
  catch{if(token===job)form('Sem acesso ao catálogo. Volta a abrir Percurso com rede.')}
 }
 map.createPane('routePath').style.zIndex='450';launch.onclick=()=>start();
 root.addEventListener('route-run',onRun);
 async function onRun(e){
  const name=e.detail;
  open();stop();const token=job;to=friend=null;
  try{
   await load();if(token!==job)return;
   const options=catalog.filter(t=>t.kind==='Pistas'&&norm(t.name)===norm(name));
   if(options.length===1){to=options[0];form()}
   else {search(false,'Pistas');const input=box.querySelector('input');input.value=name;input.oninput()}
  }catch{if(token===job)form('Sem acesso ao catálogo.')}
 }
 const timer=setInterval(update,5000);
 return {start,update,clear(){stop();friend=to=from=null;box.replaceChildren(hint('Volta a abrir Percurso para atualizar o GPS.'))},destroy(){root.removeEventListener('route-run',onRun);root.classList.remove('in-route');job++;clearInterval(timer);layer.remove()}};
}
