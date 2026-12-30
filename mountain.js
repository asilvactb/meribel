import {southCRS,orient,valleyGuide,housePoint,mountHome} from './orientation.js?v=ski10';
import {terrain} from './relief.js?v=ski10';
import {routes} from './route.js?v=ski14';
import {panorama} from './panorama.js?v=ski13';
import {mountSheet,riderLabels,profileControls,avatar} from './map-sheet.js?v=ski13';
import {drawSlopes} from './pistes.js?v=ski10';
const winter=typeof document!=='undefined'&&document.documentElement.dataset.edition==='winter';
import {busPanel,buildGrid,nearby,describe,analyse,summary,leaderboard} from './alpine.js?v=return1';
import {mapGuide} from './guide.js?v=ski14';
let geoReady, features, stopMapGuide;
async function ensureGeo(){
 if(!geoReady)geoReady=fetch('./trois-vallees.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{buildGrid(data);features=data}).then(()=>true).catch(()=>{geoReady=null;return false});
 return geoReady;
}
// All GPS reads require a signed-in trip member. The pairing secret stays in memory.
export function mountain(sb, base, person) {
 const bus='https://livemap.hubup.cloud/MERIBEL?embedded=true';
 const target=base+'/functions/v1/meribel-track';
 const home=[45.38,6.58];
 let session=0, timer, map, layer, line, lock=false, current=null;
 const root=document.querySelector('#v-montanha');
 const q=s=>root.querySelector(s);
 const clock=t=>new Date(t).toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'});
 let routeRequested=false,groupRequested=false,openMap,sheet,profiles,plan,nav;
 function fit(points){
   if(!map||!points.length)return;
   const tall=map.getSize().y>480;
   map.fitBounds(points,{maxZoom:16,paddingTopLeft:[56,tall?155:85],paddingBottomRight:[56,tall?155:129],animate:false});
 }
 function requestGroup(){groupRequested=true}
 function locate(){
   openMap?.();if(plan?.frame()){groupRequested=false;return}
   plan?.useGPS();
   if(current?.people.length){
    groupRequested=false;
    fit(current.people.map(p=>[p.lat,p.lon]));
   }else groupRequested=!current;
   window.scrollTo({top:0});
 }
 function leave(){
   nav?.destroy();nav=null;plan?.destroy();plan=null;sheet?.destroy();profiles?.destroy();sheet=profiles=openMap=null;
   stopMapGuide?.();++session;clearInterval(timer);document.onvisibilitychange=null;map?.remove();map=layer=line=current=null;delete root.dataset.page;lock=false;
   root.replaceChildren();
 }
 function show(view,me,guide){
   if(root.dataset.page===view && root.childElementCount)return;
   leave();root.dataset.page=view;
   if(view==='bus'){groupRequested=false;
     root.innerHTML=`<div class="snow-title"><div><small>Méribus gratuito · Linha C</small><h2>Autocarros</h2></div><a href="#montanha">Pistas ›</a></div>
     <section class="bus-panel"></section>
     <div class="snow-links"><a href="https://www.google.com/maps/dir/?api=1&destination=45.4008457,6.5700296&travelmode=walking" target="_blank" rel="noreferrer">Ir à paragem ›</a><a href="https://www.meribel.net/informations-pratiques/navettes-meribus/" target="_blank" rel="noreferrer">Horários ›</a><a href="${bus}" target="_blank" rel="noreferrer">Ecrã inteiro ›</a></div>
     <h3>Autocarros em direto</h3><p class="snow-note">Escolhe a linha C em Routes e abre Map para ver os veículos disponíveis.</p><iframe title="Localização dos autocarros Méribus em direto" src="${bus}" referrerpolicy="no-referrer"></iframe>
     <p class="snow-note">Dados do operador Hubup. Sem posição disponível, consulta os horários oficiais.</p>`;
     if(winter){
      const live=q('iframe'),caption=q('h3'),hint=caption.nextElementSibling;
      const shell=document.createElement('details');shell.className='bus-live';
      shell.innerHTML='<summary>Localização dos autocarros</summary>';
      live.loading='lazy';shell.append(hint,live,root.lastElementChild);caption.remove();root.append(shell);
     }
     const tick=busPanel(q(".bus-panel"));
     const ways=document.createElement('nav');ways.className='winter-tabs';ways.setAttribute('aria-label','Sentidos habituais');
     const sync=()=>[...ways.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(q('#from').value===(i?'ALTITUDE 1600':'CHAUDANNE')&&q('#to').value===(i?'CHAUDANNE':'ALTITUDE 1600'))));
     for(const [i,t] of ['Voltar a casa','Ir para as pistas'].entries()){
      const b=document.createElement('button');b.textContent=t;
      b.onclick=()=>{q('#from').value=i?'ALTITUDE 1600':'CHAUDANNE';q('#from').onchange();q('#to').value=i?'CHAUDANNE':'ALTITUDE 1600';tick();sync()};
      ways.append(b);
     }
     q('.bus-panel').before(ways);q('.bus-panel').addEventListener('change',sync);sync();
     timer=setInterval(tick,10000);document.onvisibilitychange=()=>{if(!document.hidden)tick()};return;
   }
   const id=session;
   root.innerHTML=`<div class="snow-title"><div><small>Les 3 Vallées · GPS</small><h2>Montanha</h2></div><a href="#bus">Méribus ›</a></div>
   <div class="snow-status" role="status">A verificar a ligação…</div>
   <div id="snow-controls" hidden>
   <button id="pair" class="snow-cta">Ligar Traccar · 12 h</button>
   <div id="tracking" hidden><div class="snow-links"><button id="share"></button><button id="stop">Terminar sessão</button></div></div>
   <div id="setup" hidden>
   <p><b>1.</b> Instala o Traccar Client e deixa o serviço desligado até confirmares o servidor.</p>
   <div class="snow-links"><a href="https://apps.apple.com/pt/app/traccar-client/id843156974" target="_blank" rel="noreferrer">iPhone ›</a><a href="https://play.google.com/store/apps/details?id=org.traccar.client" target="_blank" rel="noreferrer">Android ›</a></div>
   <p><b>2.</b> Aceita a configuração na app. Confirma que o servidor termina em <b>/meribel-track</b>.</p>
   <a class="snow-cta" id="deep">Configurar no Traccar ›</a>
   <details><summary>Configuração manual</summary><label>Server URL<input readonly id="url"></label><button data-copy="url">Copiar endereço</button><label>Device identifier · privado<input readonly id="code"></label><button data-copy="code">Copiar identificador</button><p>Precisão máxima · 10 s · distância 0 m · guardar sem rede.</p></details>
   <p><b>3.</b> Permite localização precisa e em segundo plano. Liga o serviço, caminha um pouco e volta aqui.</p></div>
   <p class="snow-note" id="privacy"></p></div>
   <div class="snow-links"><button id="area">Méribel</button><button id="mypos">A minha posição</button><button id="allgps">Grupo</button></div>
   <section class="gd">A consultar pistas e meteorologia…</section>
   <div class="snow-map"><div id="peaks"></div><button id="expandMap">Ampliar</button></div>
   <div class="run-key"><span>Verde</span><span>Azul</span><span>Vermelha</span><span>Preta</span><span>Remonte</span></div>
   <p class="snow-note" id="tilemsg">Pistas e remontes · O círculo indica a precisão do GPS. O ponto mostra a última leitura, sem o deslocar para a pista mais próxima.</p>
   <div id="riders"></div><a href="https://www.meribel.net/informations-pratiques/ouverture-plan-pistes-3-vallees/" target="_blank" rel="noreferrer">Consultar abertura das pistas ›</a>
   <details><summary>Dados das pistas e precisão</summary><p id="geo-state">A carregar a rede de pistas…</p><p class="snow-note">Correspondência aproximada. A carta não indica se a pista está aberta. <a href="./trois-vallees.json" target="_blank">Extrato local</a> · Data from OpenSkiData / OpenSkiMap.org, © OpenStreetMap contributors (<a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL</a>), Skimap.org, Who's On First, © Mapterhorn.</p></details><section class="snow-daily"><h3>O meu dia</h3><p class="snow-note">Hora de Méribel · percurso privado</p><button id="trail" class="snow-cta">Ver resumo e percurso</button><div id="totals"></div><button id="seeTrack" hidden>Ver no mapa ↑</button></section>
   <section class="snow-board"></section><details><summary>Privacidade e dados</summary><p>Apenas tu vês o teu percurso. Se partilhares, os adultos do grupo veem a última posição recebida depois da ativação, até 5 minutos. Os pontos são apagados ao fim de 24 a 25 horas. As cartas são carregadas do OpenStreetMap e OpenSkiData.</p><div class="snow-links"><button id="renew">Gerar novo código</button><button id="erase">Apagar os meus pontos</button></div></details>`;
   const scores=leaderboard(q('.snow-board'),sb,person,me);
   let align,auto=true,geo=false,labels,riders=[];
   function renderLabels(){
    if(!map||!labels)return;
    for(const rider of riders)rider.photo=profiles?.photos.get(rider.id);
    plan?.riders(riders);
    riderLabels(map,labels,riders,move,()=>sheet?.group());
    map.fire('riderschange',{points:riders.map(r=>r.pos)});
   }
   function refreshPhotos(){
    renderLabels();
    q('#riders').querySelectorAll('button:not(.plan-jump)').forEach((button,i)=>{
     const r=riders[i];if(r)button.firstElementChild.replaceWith(avatar(r.name,r.photo));
    });
   }
   ensureGeo().then(ok=>{
     if(session!==id)return;
     geo=ok;
     if(ok&&map){
      drawSlopes(map,features);
      map.fire('riderschange',{points:riders.map(r=>r.pos)});
     }
     stopMapGuide=mapGuide(q('.gd'),map,features,()=>{auto=false;sheet?.collapse()},plan);
     q('#geo-state').textContent=ok?'O vale é uma estimativa pelas zonas mais próximas. As setas indicam a subida dos remontes e a descida das pistas com desnível conhecido ou estimado pelo relevo. Não indicam abertura. Leituras com erro superior a 30 m não recebem uma identificação.':'Sem dados locais. Atualiza a página com rede.';
     if(current)paint({...current,code:null});
   });
   const move=(pos,z=16)=>{if(plan?.geoFocus({line:[pos]},false))return;plan?.useGPS();sheet?.collapse();auto=false;map?.setView(pos,z,{animate:false})};
   function initMap(){
    if(!window.L){q('#tilemsg').textContent='Não foi possível carregar o mapa. Atualiza a página com rede.';return}
    const L=window.L;
    map=L.map(q('#peaks'),{crs:southCRS(L),zoomAnimation:false,fadeAnimation:false,maxZoom:18,minZoom:5,scrollWheelZoom:true,attributionControl:true}).setView(home,13);
    map.attributionControl.setPrefix(false);
    align=orient(map);valleyGuide(map);
    let base,shade,shown=false;
    function basemap(){
     if(!shown)return;
     if(!map.options.crs.south){
      base=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',maxZoom:18,className:'snow-base',referrerPolicy:'origin',keepBuffer:1}).addTo(map);
     }
     shade=terrain(map);
    }
    map.on('rotatebase',()=>{base?.remove();shade?.remove();base=shade=null});
    map.on('basechanged',basemap);
    map.once('showgps',()=>{shown=true;basemap()});
    // Preserve a street map for users checking their GPS outside the resort.
    map.on('moveend',()=>{
     const c=map.getCenter();
     if(map.options.crs.south&&(c.lat<45.19||c.lat>45.47||c.lng<6.42||c.lng>6.78||map.getZoom()<10))
      map.getContainer().querySelector('.ski-compass')?.click();
    });
    if(!winter)map.fire('showgps');
    map.on('dragstart zoomstart',()=>{auto=false});
    layer=L.layerGroup().addTo(map);
    labels=L.layerGroup().addTo(map);
    map.on('zoomend',renderLabels);
    map.createPane('riderPins').style.zIndex='670';
   }
   initMap();
   const pos=p=>[p.lat,p.lon];
   function clearMap(disconnected=false){
    if(!document.hidden){if(disconnected)nav?.update();else nav?.clear()}
    plan?.clearDay();map?.fire("ownfix",{fix:null});riders=[];plan?.riders([]);labels?.clearLayers();layer?.clearLayers();
    q('#allgps').textContent='0';q('#allgps').setAttribute('aria-label','Grupo');q('#mypos').disabled=true;line?.remove();line=null;q('#riders').replaceChildren();q('#totals').replaceChildren();q('#seeTrack').hidden=true}
   function paint(data){
    current=data;
    const mine=data.people.find(p=>p.id===me);
    q('#snow-controls').hidden=false;
    q('#tracking').hidden=!data.active;q('#pair').hidden=data.active;
    if(mine&&!data.code)q('#setup').hidden=true;
    if(!data.active){q('#setup').hidden=true;q('#code').value='';q('#deep').removeAttribute('href')}
    if(data.code){
     q('#setup').hidden=false;q('#url').value=target;q('#code').value=data.code;
     q('#deep').href='org.traccar.client://config?'+new URLSearchParams({url:target,id:data.code,accuracy:'highest',distance:'0',interval:'10',angle:'0',heartbeat:'120',buffer:'true',stop_detection:'true'});
    }
    q('#privacy').textContent=data.active?'Válido até às '+clock(data.expires)+' (hora local). Ao terminar, desliga também o serviço no Traccar.':'O teste começa privado. Cada sessão precisa de uma nova configuração. Os pontos são guardados por 24 a 25 horas.';
    q('#share').textContent=data.sharing?'Ocultar do grupo':'Partilhar com o grupo';
    q('.snow-status').textContent=!data.active?'GPS desligado · Só tu podes iniciar a sessão':(data.sharing?'A partilhar':'Privado')+' · '+(mine?'Última posição às '+clock(mine.time):'À espera da primeira posição');
    map?.fire('ownfix',{fix:mine&&mine.acc>0&&mine.acc<=30&&Math.abs(Date.now()-Date.parse(mine.time))<60000?mine:null});
    q('#mypos').disabled=!mine;q('#allgps').disabled=false;
    q('#allgps').textContent=String(data.people.length);q('#allgps').setAttribute('aria-label','Ver grupo no mapa · '+data.people.length);
    const wantGroup=groupRequested;
    if(data.people.length&&(auto||groupRequested)){
     groupRequested=false;auto=false;fit(data.people.map(pos));
    }
    riders=[];
    layer?.clearLayers();q('#riders').replaceChildren();
    for(const p of data.people){
     const label=p.id===me?'Eu':person(p.id),age=Math.max(0,Math.floor((Date.now()-new Date(p.time).getTime())/1000)),stale=age>60;
     const hit=geo?nearby(p.lat,p.lon,p.acc):null;
     const piste=geo?describe(hit):'Identificação de pista indisponível';
     const color=stale?'#655e56':p.id===me?'#203f65':'#973641';
     const desc=label+' · '+(age<60?age+' s':Math.floor(age/60)+' min')+(p.acc!=null?' · ±'+Math.round(p.acc)+' m':' · precisão desconhecida')+(stale?' · desatualizada':'');
     if(map){
      if(p.acc>0){
       const ring=L.circleMarker(pos(p),{color,weight:1,fillOpacity:.11,interactive:false});
       const resize=()=>ring.setRadius(p.acc*map.options.crs.scale(map.getZoom())/(40075017*Math.cos(p.lat*Math.PI/180)));
       resize();ring.on('add',()=>map.on('zoomend',resize)).on('remove',()=>map?.off('zoomend',resize)).addTo(layer);
      }
      
      const marker=L.circleMarker(pos(p),{radius:8,color:'white',weight:2,fillColor:color,fillOpacity:1}).addTo(layer);

      marker.on('click',()=>move(pos(p),17));
     }
     const name=person(p.id),photo=profiles?.photos.get(p.id);
     riders.push({id:p.id,acc:p.acc,lift:hit?.type==='lift',pos:pos(p),desc,label,name,photo,color,stale,
      feature:hit&&!hit.uncertain&&!stale?hit.name:null,locate:()=>move(pos(p),17)});
     const b=document.createElement('button');b.append(avatar(name,photo),desc+' ›');const extra=document.createElement('span');extra.textContent=piste;extra.className='snow-note';b.append(extra);b.onclick=()=>{if(!plan?.frame(p.id))move(pos(p),17)};q('#riders').append(b);
     if(nav&&p.id!==me){
      const meet=document.createElement('button');meet.className='plan-jump';meet.textContent='Ir ter com '+label;
      meet.onclick=e=>{e.stopPropagation();nav.start(p.id)};q('#riders').append(meet);
     }
     if(hit?.name&&!hit.uncertain&&plan?.hasLabel(hit.name)){
      const jump=document.createElement('button');jump.className='plan-jump';jump.textContent='Ver '+hit.name+' na carta';
      jump.onclick=()=>plan.jump(hit.name);q('#riders').append(jump);
     }
    }
    if(!data.people.length)q('#riders').textContent='Sem posições recentes do grupo.';
    if(riders.length){
     const n=riders.filter(r=>!r.stale&&r.acc>0&&r.acc<=50).length;
     const test=document.createElement('p');test.className='snow-note';
     test.textContent='GPS do grupo · '+n+(n===1?' posição recente':' posições recentes')+' (até 60 s e ±50 m).'+(n<2?' Para testar em conjunto, confirma a partilha em dois telemóveis.':'');
     q('#riders').prepend(test);
    }
    renderLabels();if(wantGroup&&riders.length)plan?.frame();nav?.update();
   }
   async function run(action='read'){
    if(session!==id)return;if(lock){if(action!=='read')setTimeout(()=>run(action),400);return;}
    lock=true;
    try{
     const {data,error}=await sb.rpc('meribel_gps',{action});
     if(session!==id||document.hidden)return;
     if(error||!data)throw Error();
     if(action==='erase'||action==='pair')clearMap();
     paint(data);
     if(action==='trail'){geo=await ensureGeo();if(session===id)draw(data.trail);}
    }catch{
     if(id===session){current=null;clearMap(true);q('#allgps').disabled=false;q('.snow-status').textContent='Sem confirmação do servidor. Verifica a ligação e tenta novamente.'}
    }finally{if(session===id)lock=false}
   }
   function draw(points){
    line?.remove();line=null;
    const out=q('#totals');
    if(!geo){out.textContent='Sem cartografia. Volta a tentar com rede.';return}
    const report=analyse(points),tracks=report.tracks,clean=tracks.flat();
    if(clean.length<2){out.textContent='Ainda não há pontos precisos suficientes.';return}
    summary(out,report,scores);q('#seeTrack').hidden=!map;q('#seeTrack').onclick=()=>requestAnimationFrame(()=>{sheet?.collapse();if(plan?.day(tracks))return;map?.invalidateSize();plan?.useGPS();if(line)fit([line.getBounds().getSouthWest(),line.getBounds().getNorthEast()])});
    if(map&&clean.length){line=L.polyline(tracks,{color:'#51299b',weight:4,dashArray:'6 5'}).addTo(map);fit(clean);q('#totals').scrollIntoView({block:'nearest'})}
   }
   q('#pair').onclick=()=>run('pair');
   q('#renew').onclick=()=>{if(confirm('Invalidar o código anterior e criar uma sessão privada de 12 horas?'))run('pair')};
   q('#share').onclick=()=>{if(current&&(current.sharing||confirm('Partilhar as próximas posições com os adultos da viagem até terminares a sessão ou desativares a partilha?')))run(current.sharing?'hide':'share')};
   q('#stop').onclick=()=>run('stop');
   q('#erase').onclick=()=>{if(confirm('Apagar o teu percurso e terminar a sessão? Para retirar resumos publicados usa a opção na classificação.'))run('erase')};
   q('#area').onclick=()=>{if(plan?.active())plan.reset();else{move(home,13);align?.()}};
   q('#mypos').onclick=()=>{const p=current?.people.find(p=>p.id===me);if(p&&!plan?.frame(p.id))move(pos(p),17)};
   q('#allgps').onclick=()=>{if(current?.people.length)locate();else sheet?.group()};
   q('#trail').onclick=()=>run('trail');
   root.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{const field=q('#'+b.dataset.copy);try{await navigator.clipboard.writeText(field.value);b.textContent='Copiado ✓'}catch{field.select()}});
   if(winter){
    sheet=mountSheet(root,map);
    openMap=sheet.collapse;
    if(map){plan=panorama(root,map,sheet);nav=routes(root,map,sheet,plan,()=>current?.people||[],me,person)}
    const house=housePoint(guide);
    if(map&&house)mountHome(root,map,house,plan,sheet,nav,move);
    profiles=profileControls(root,sb,me,person(me),refreshPhotos);
    if(routeRequested){routeRequested=false;nav?.start()}
    if(map)map.invalidateSize({animate:false});
   }
   run();timer=setInterval(()=>{if(!document.hidden)run()},12000);
   document.onvisibilitychange=()=>{if(session!==id)return;if(document.hidden){clearMap();current=null}else run()};
 }
 return {show,leave,locate,requestGroup,requestRoute(){routeRequested=true}};
}