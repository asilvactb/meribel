const restaurants=[
 ['Le Plan des Mains','Méribel',22,'Na base da telecabina Mont Vallon. Há também snack-bar.','Prato do dia','https://sites.google.com/view/plandesmains/accueil'],
 ['Le Bel Air','Courchevel',34,'À saída da telecabina Ariondaz, em Moriond.','Tártaro com batatas','https://www.belair-courchevel.com/restaurant.php'],
 ['Le Chalet de la Marine','Val Thorens',51,'Pistas azuis Dalles ou Tête Ronde, pelo remonte Cascades.','Tornedó de vaca','https://www.chaletmarine.com/restaurant-tradition/restaurant-tradition/']
];
const numbers=[['Emergência','112'],['Méribel Centre','+33479086532'],['Mottaret','+33479008860'],['Les Menuires · Saint-Martin','+33479006447'],['Val Thorens','+33479000180']];
const lifts=[[442,'Val Thorens','3 Vallées'],[460,'Val Thorens','3 Vallées'],[339,'Les Menuires','Mont de la Chambre'],[342,'Les Menuires','Granges'],[413,'Courchevel','Vizelle'],[430,'Courchevel','Saulire']];
const key='meribel.pack.14',alarm='meribel.return.14';
const local=(d=new Date())=>d.toLocaleString('sv-SE',{timeZone:'Europe/Paris'});
const today=()=>local().slice(0,10);
const stamp=d=>local(d).slice(11,16);
const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
const strip=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
export function kit({h,S,sb,load,run,render,stay,pages,toast}){
 const button=(t,fn,c='')=>h('button',{type:'button',class:c,onclick:fn},t);
 const link=(text,url)=>h('a',{href:url,target:'_blank',rel:'noreferrer'},text+' ↗');
 const note=t=>h('p',null,t);
 const dlg=h('dialog',{id:'kit','aria-labelledby':'kit-title'}),body=h('div',{class:'kit-body'});
 const title=h('h2',{id:'kit-title'}),close=button('×',()=>dlg.close(),'kit-close');
 close.setAttribute('aria-label','Fechar');
 dlg.append(h('header',null,title,close),body);document.body.append(dlg);
 dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
 const show=(t,...els)=>{title.textContent=t;body.replaceChildren(...els);if(!dlg.open)dlg.showModal();body.scrollTop=0};
 const bar=h('button',{class:'kit-warning',hidden:true,onclick:()=>returns()});document.body.append(bar);
 const option=(t,v)=>h('option',{value:v},t);
 const select=(name,rows)=>h('select',{'aria-label':name},rows.map(([t,v])=>option(t,v)));
 const route=name=>{
  dlg.close();
  const go=()=>document.querySelector('#v-montanha').dispatchEvent(new CustomEvent('route-run',{detail:{name,restaurant:true}}));
  if(S.view==='montanha')go();else{window.addEventListener('hashchange',go,{once:true});location.hash='montanha'}
 };
 function sos(){
  const coords=note('Só procuramos a tua posição quando pedires. Não é partilhada com o grupo.');
  coords.setAttribute('role','status');
  const locate=button('Mostrar as minhas coordenadas',()=>{
   coords.textContent='A obter posição…';
   if(!navigator.geolocation){coords.textContent='GPS indisponível.';return}
   navigator.geolocation.getCurrentPosition(p=>{
    const {latitude,longitude,accuracy}=p.coords;
    coords.textContent='Latitude '+latitude.toFixed(5)+' · Longitude '+longitude.toFixed(5)+' · ±'+Math.ceil(accuracy)+' m · '+stamp(new Date(p.timestamp))+' (França)';
   },()=>coords.textContent='Sem posição. Indica o nome da pista e o número da baliza mais próxima.',{enableHighAccuracy:true,maximumAge:0,timeout:12000});
  },'main');
  show('Emergência',h('a',{class:'sos-call',href:'tel:112'},'Ligar 112'),locate,coords,h('h3',null,'Socorro nas pistas'),numbers.slice(1).map(([label,n])=>h('a',{href:'tel:'+n},label,h('b',null,n))),link('Contactos de Méribel','https://www.meribel.net/informations-pratiques/contact/'),link('Les 3 Vallées','https://www.les3vallees.com/en/guide/contacts-ski-lifts-companies'));
 }
 function food(){
  const area=select('Vale',[['Todos os vales',''],...restaurants.map(r=>[r[1],r[1]])]);
  const budget=select('Preço do prato',[['Todos os preços',999],['Até 25 €',25],['Até 40 €',40]]);
  const list=h('div',{class:'kit-list'});
  function paint(){
   const rows=restaurants.filter(r=>(!area.value||area.value===r[1])&&r[2]<=Number(budget.value));
   list.replaceChildren(...rows.map(([name,zone,price,access,meal,url])=>h('article',null,h('small',null,zone),h('h3',null,name),note(access),h('b',null,meal+' · '+price+' €'),h('div',{class:'kit-row'},button('Percurso',()=>route(name),'main'),button('Combinar',()=>meet(name))),link('Consultar restaurante',url))));
   if(!rows.length)list.append(note('Sem opções nesta seleção. Experimenta outro preço ou vale.'));
  }
  area.onchange=budget.onchange=paint;paint();
  show('Onde almoçar',h('div',{class:'kit-row'},area,budget),note('Preços indicativos de um prato, sem bebidas. Confirma a carta e a abertura.'),list);
 }
 function meet(place='',date=''){
  const d=h('input',{type:'date',min:'2027-01-06',max:'2027-01-11',value:date||[...['2027-01-06',today(),'2027-01-11']].sort()[1]});
  const time=h('input',{type:'time',value:'12:30'});
  const name=h('input',{placeholder:'Ex. Base de Tougnète 1',value:place,maxlength:88,list:'meet-places'});
  const spots=h('datalist',{id:'meet-places'},[...restaurants.map(r=>r[0]),'Chaudanne · base de Tougnète 1','Mottaret · base de Plattières','Fleur des Alpes · Morel'].map(t=>option(t,t)));
  const status=h('p',{role:'status'});
  const save=button('Partilhar no plano do grupo',async()=>{
   if(!name.value.trim()||!time.value||!d.value||!d.checkValidity()){status.textContent='Escolhe um local, uma hora e um dia da viagem.';return}
   const hour=Number(time.value.slice(0,2));
   const row={date:d.value,slot:hour<12?'manha':hour<15?'dia':hour<19?'tarde':'noite',title:time.value+' · '+name.value.trim(),note:'Encontro · '+S.me.name.split(' ')[0]};
   if(S.plan.some(x=>x.date===row.date&&x.title===row.title)){status.textContent='Este encontro já está no plano.';return}
   save.disabled=true;
   try{
    if(!await run(sb.from('trip_plan').insert(row))){status.textContent='Não foi possível guardar. Confirma a ligação.';return}
    await load('plan');pages.plano=Number(d.value.slice(-2))-6;dlg.close();
    if(S.view==='plano')render();else location.hash='plano';
    toast('Encontro adicionado ao plano do grupo');
   }finally{save.disabled=false}
  },'main');
  show('Ponto de encontro',h('label',null,'Local',name),spots,h('div',{class:'kit-row'},h('label',null,'Dia',d),h('label',null,'Hora local',time)),note('Visível para todo o grupo. Para alterar ou apagar, toca no encontro no plano diário.'),status,save);
 }
 function pack(){
  const saved=localStorage.getItem(key);
  const state=h('p',{role:'status'},saved?'Cópia guardada em '+JSON.parse(saved).stamp+'. Atualiza se as reservas mudarem.':'Ainda sem cópia neste dispositivo.');
  const view=h('a',{href:'pocket.html',hidden:!saved},'Abrir guia sem rede →');
  const remove=button('Apagar cópia pessoal',()=>{localStorage.removeItem(key);pack()});remove.hidden=!saved;
  const save=button(saved?'Atualizar cópia':'Guardar neste dispositivo',async()=>{
   save.disabled=true;state.textContent='A preparar a carta e os horários…';
   try{
    if(!navigator.serviceWorker||!window.DecompressionStream)throw Error();
    await navigator.serviceWorker.register('./trip-sw.js');
    await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(reject,20000))]);
    const cache=await caches.open('meribel-pocket-v1');
    if(!(await cache.match('carte.txt'))||!(await cache.match('pocket.html')))throw Error();
    if(!S.me||!dlg.open)return;
    const a=stay();
    localStorage.setItem(key,JSON.stringify({stamp:local().slice(0,16),stay:[a.name,a.address,a.checkin,a.checkout].filter(Boolean),trips:S.travel.map(t=>[t.title,t.depart_at,t.arrive_at,t.details]),plan:S.plan.map(p=>[p.date,p.title]),numbers}));
    pack();
   }catch{state.textContent='Não consegui atualizar. Confirma a ligação e o espaço disponível.';save.disabled=false}
  },'main');
  show('Sem rede',note('Guarda a carta das pistas, morada, horários, detalhes de viagem, plano e contactos neste aparelho. A cópia fica acessível sem login até saíres da conta ou a apagares. Usa só num aparelho pessoal.'),state,save,view,remove,note('Sem posições do grupo nem dados em direto. Abre o guia em modo de avião antes de sair para testar.'));
 }
 let readings=[],observed=0,last='',loading;
 const chosen=()=>JSON.parse(localStorage.getItem(alarm)||'null');
 const getLift=id=>readings.find(r=>r.id===id);
 const report=(row)=>{
  if(!row||Date.now()-observed>360000||!/^\d\d:\d\d/.test(row.closingHour||''))return 'Horário por confirmar';
  return (row.opened===true?'Aberto':row.openedScheduled?'Abertura prevista':'Sem abertura confirmada')+' · fecho '+row.closingHour.slice(0,5);
 };
 function tick(){
  const watch=chosen();bar.hidden=true;
  if(!S.me||!watch||watch.day!==today()||document.hidden)return;
  const r=getLift(watch.id),valid=r&&Date.now()-observed<=360000&&/^\d\d:\d\d/.test(r.closingHour||'');
  const left=valid?minutes(r.closingHour)-minutes(stamp(new Date())):null;
  if(valid&&left>watch.margin&&r.opened===true)return;
  const label=!valid?'Verifica o fecho':r.opened!==true?'Abertura por confirmar':left<=0?'Hora de fecho atingida':'Fecho em '+left+' min';
  bar.textContent=watch.name+' · '+label;bar.hidden=false;
  const code=watch.id+'-'+(valid&&r.opened===true?'closing':'check');
  if(last!==code){last=code;navigator.vibrate?.([200,90,200])}
 }
 async function refresh(){
  if(loading)return loading;
  loading=(async()=>{
   try{
    const r=await fetch('https://api.itinemap.com/app/44/48/get-lifts?day='+today(),{cache:'no-store',signal:AbortSignal.timeout(9000)});
    if(!r.ok||Number(r.headers.get('Age'))>300)throw Error();
    const data=await r.json();if(!Array.isArray(data))throw Error();readings=data;observed=Date.now();
   }catch{readings=[];observed=0}
   tick();
  })().finally(()=>loading=null);return loading;
 }
 async function returns(){
  const list=h('div',{class:'kit-list'},note('A consultar os remontes…'));
  const current=chosen(),margin=select('Antecedência',[['90 min antes',90],['60 min antes',60],['45 min antes',45],['30 min antes',30]]);
  if(current)margin.value=String(current.margin);
  show('Regresso a Méribel',note('Escolhe o remonte que vais usar. O alerta vale hoje, com a página visível. O fecho do remonte não garante o regresso. Confirma as ligações e as pistas nos painéis da estância.'),margin,list,link('Estado oficial das ligações','https://m.itinemap.com/fr/les-3-vallees'));
  if(current?.day===today())list.before(button('Desativar aviso · '+current.name,()=>{localStorage.removeItem(alarm);tick();returns()}));
  await refresh();
  list.replaceChildren();
  for(const [id,zone,name] of lifts){
   const r=getLift(id);
   if(!r||strip(r.name)!==strip(name))continue;
   const height=Math.round(r.end?.coordinates?.[2]);
   const action=button(current?.day===today()&&current.id===id?'Atualizar aviso':'Ativar aviso',()=>{
    localStorage.setItem(alarm,JSON.stringify({id,day:today(),name,margin:+margin.value}));last='';dlg.close();tick();toast('Aviso ativo · '+name+' · '+margin.value);
   });
   action.disabled=!/^\d\d:\d\d/.test(r.closingHour||'')||minutes(r.closingHour)<=minutes(stamp(new Date()));
   list.append(h('article',null,h('small',null,zone),h('h3',null,name+(height?' · '+height+' m':'')),note(report(r)),action));
  }
  if(!list.children.length)list.append(note('Sem horários confirmados. Consulta os painéis locais.'));
 }
 function monitor(){if(S.me&&!document.hidden&&chosen()?.day===today())refresh();else tick()}
 setInterval(monitor,180000);setInterval(tick,20000);document.addEventListener('visibilitychange',monitor);
 const items=[['Encontro',()=>meet()],['Restaurantes',food],['Aviso de regresso',returns],['Sem rede',pack],['Emergência',sos]];
 const shortcuts=()=>h('div',{class:'kit-grid'},items.map(([t,fn])=>button(t,fn)));
 const tools=()=>show('Na montanha',shortcuts());
 return {isRestaurant:name=>restaurants.some(r=>r[0]===name),tools,shortcuts,monitor,meet,sos,route,close:()=>dlg.close(),clear(){dlg.close();bar.hidden=true;localStorage.removeItem(key);localStorage.removeItem(alarm)}};
}
