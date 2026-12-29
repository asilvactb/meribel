// All GPS reads require a signed-in trip member. The pairing secret stays in memory.
export function mountain(sb, base, person) {
 const bus='https://livemap.hubup.cloud/MERIBEL?embedded=true';
 const target=base+'/functions/v1/meribel-track';
 const home=[45.401376,6.569704];
 let session=0, timer, map, layer, line, lock=false, current=null;
 const root=document.querySelector('#v-montanha');
 const q=s=>root.querySelector(s);
 const clock=t=>new Date(t).toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'});
 function leave(){
   ++session;clearInterval(timer);document.onvisibilitychange=null;map?.remove();map=layer=line=current=null;lock=false;
   root.replaceChildren();
 }
 function show(view,me){
   if(root.dataset.page===view && root.childElementCount)return;
   leave();root.dataset.page=view;
   if(view==='bus'){
     root.innerHTML=`<div class="snow-title"><div><small>Méribus gratuito · Linha C</small><h2>Autocarros</h2></div><a href="#montanha">GPS ↗</a></div>
     <p>Morel e Altitude 1600 · Consulta <b>C</b> em Routes e abre Map para ver os autocarros entre Chaudanne, Méribel Centre e Altiport.</p>
     <div class="snow-links"><a href="https://www.google.com/maps/dir/?api=1&destination=45.4008457,6.5700296&travelmode=walking" target="_blank" rel="noreferrer">Ir à paragem ↗</a><a href="https://www.meribel.net/informations-pratiques/navettes-meribus/" target="_blank" rel="noreferrer">Horários ↗</a><a href="${bus}" target="_blank" rel="noreferrer">Ecrã inteiro ↗</a></div>
     <iframe title="Localização dos autocarros Méribus em direto" src="${bus}" referrerpolicy="no-referrer"></iframe>
     <p class="snow-note">Dados do operador Hubup. Sem posição disponível, consulta os horários oficiais.</p>`;
     return;
   }
   const id=session;
   root.innerHTML=`<div class="snow-title"><div><small>Les 3 Vallées · GPS</small><h2>Montanha</h2></div><a href="#bus">Méribus ↗</a></div>
   <div class="snow-status" role="status">A verificar a ligação…</div>
   <div id="snow-controls" hidden>
   <button id="pair" class="snow-cta">Ligar Traccar · 12 h</button>
   <div id="tracking" hidden><div class="snow-links"><button id="share"></button><button id="stop">Terminar sessão</button></div></div>
   <div id="setup" hidden>
   <p><b>1.</b> Instala o Traccar Client e deixa o serviço desligado até confirmares o servidor.</p>
   <div class="snow-links"><a href="https://apps.apple.com/pt/app/traccar-client/id843156974" target="_blank" rel="noreferrer">iPhone ↗</a><a href="https://play.google.com/store/apps/details?id=org.traccar.client" target="_blank" rel="noreferrer">Android ↗</a></div>
   <p><b>2.</b> Aceita a configuração na app. Confirma que o servidor termina em <b>/meribel-track</b>.</p>
   <a class="snow-cta" id="deep">Configurar no Traccar ↗</a>
   <details><summary>Configuração manual</summary><label>Server URL<input readonly id="url"></label><button data-copy="url">Copiar endereço</button><label>Device identifier · privado<input readonly id="code"></label><button data-copy="code">Copiar identificador</button><p>Precisão máxima · 10 s · distância 0 m · guardar sem rede.</p></details>
   <p><b>3.</b> Permite localização precisa e em segundo plano. Liga o serviço, caminha um pouco e volta aqui.</p></div>
   <p class="snow-note" id="privacy"></p></div>
   <div class="snow-links"><button id="area">Méribel</button><button id="mypos">A minha posição</button><button id="allgps">Grupo</button></div>
   <div class="snow-map"><div id="peaks"></div></div>
   <p class="snow-note" id="tilemsg">Pistas e remontes · O círculo indica a precisão do GPS. O ponto mostra a última leitura, sem o deslocar para a pista mais próxima.</p>
   <div id="riders"></div><a href="https://www.meribel.net/informations-pratiques/ouverture-plan-pistes-3-vallees/" target="_blank" rel="noreferrer">Consultar abertura das pistas ↗</a>
   <section class="snow-daily"><h3>O meu dia</h3><p class="snow-note">Hora de Méribel · percurso privado</p><button id="trail" class="snow-cta">Ver resumo e percurso</button><div id="totals"></div></section>
   <details><summary>Privacidade e dados</summary><p>Apenas tu vês o teu percurso. Se partilhares, os adultos do grupo veem a última posição recebida depois da ativação, até 5 minutos. Os pontos são apagados ao fim de 24 a 25 horas. As cartas são carregadas do OpenStreetMap e OpenSnowMap.</p><div class="snow-links"><button id="renew">Gerar novo código</button><button id="erase">Apagar os meus pontos</button></div></details>`;
   let auto=true;
   const move=(pos,z=16)=>{auto=false;map?.setView(pos,z)};
   function initMap(){
    if(!window.L){q('#tilemsg').textContent='Não foi possível carregar o mapa. Atualiza a página com rede.';return}
    const L=window.L;
    map=L.map(q('#peaks'),{maxZoom:18,minZoom:5,scrollWheelZoom:false,attributionControl:true}).setView(home,14);
    map.attributionControl.setPrefix(false);
    const tiles=(url,label,credit,limit,cls)=>{
     let failed=false;
     L.tileLayer(url,{attribution:credit,maxNativeZoom:limit,maxZoom:18,className:cls,referrerPolicy:'origin',keepBuffer:1}).on('tileerror',()=>{if(id===session&&!failed){failed=true;q('#tilemsg').textContent='Falha parcial no mapa de '+label+'. Confirma a cobertura na carta oficial.'}}).addTo(map);
    };
    tiles('https://tile.openstreetmap.org/{z}/{x}/{y}.png','base','© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',18,'snow-base');
    tiles('https://tiles.opensnowmap.org/pistes/{z}/{x}/{y}.png','pistas','© <a href="https://www.opensnowmap.org/">OpenSnowMap</a> CC BY-SA',16,'snow-pistes');
    map.on('dragstart zoomstart',()=>{auto=false});
    layer=L.layerGroup().addTo(map);
   }
   initMap();
   const pos=p=>[p.lat,p.lon];
   function clearMap(){layer?.clearLayers();line?.remove();line=null;q('#riders').replaceChildren();q('#totals').replaceChildren()}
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
    q('#mypos').disabled=!mine;q('#allgps').disabled=!data.people.length;
    layer?.clearLayers();q('#riders').replaceChildren();
    for(const p of data.people){
     const label=p.id===me?'Eu':person(p.id),age=Math.max(0,Math.floor((Date.now()-Date.parse(p.time))/1000)),stale=age>60;
     const color=stale?'#655e56':p.id===me?'#203f65':'#973641';
     const desc=label+' · '+(age<60?age+' s':Math.floor(age/60)+' min')+(p.acc!=null?' · ±'+Math.round(p.acc)+' m':' · precisão desconhecida')+(stale?' · desatualizada':'');
     if(map){
      if(p.acc>0)L.circle(pos(p),{radius:p.acc,color,weight:1,fillOpacity:.11}).addTo(layer);
      const tag=document.createElement('span');tag.textContent=label;
      const marker=L.circleMarker(pos(p),{radius:8,color:'white',weight:2,fillColor:color,fillOpacity:1}).addTo(layer);
      marker.bindTooltip(tag,{permanent:true,direction:'top',offset:[0,-8]});
      marker.on('click',()=>move(pos(p),17));
     }
     const b=document.createElement('button');b.textContent=desc+' ↗';b.onclick=()=>move(pos(p),17);q('#riders').append(b);
    }
    if(!data.people.length)q('#riders').textContent='Sem posições recentes do grupo.';
    if(mine&&auto)move(pos(mine));
   }
   async function run(action='read'){
    if(session!==id)return;if(lock){if(action!=='read')setTimeout(()=>run(action),400);return;}
    lock=true;
    try{
     const {data,error}=await sb.rpc('meribel_gps',{action});
     if(session!==id)return;
     if(error||!data)throw Error();
     if(action==='erase'||action==='pair')clearMap();
     paint(data);
     if(action==='trail')draw(data.trail);
    }catch{
     if(id===session){clearMap();current=null;q('.snow-status').textContent='Sem confirmação do servidor. Verifica a ligação e tenta novamente.'}
    }finally{if(session===id)lock=false}
   }
   function draw(points){
    line?.remove();line=null;
    const tracks=[];let prev=null,km=0;
    for(const pt of points){
      if(pt[3]==null||pt[3]>50){prev=null;continue}
      const [t,y,x]=pt;
      let d=prev?Math.hypot((y-prev[1])*111195,(x-prev[2])*111195*Math.cos(y*Math.PI/180)):0;
      if(!prev||t-prev[0]>90||t<=prev[0]||d/(t-prev[0])>45)tracks.push([]);
      else if(d>Math.max(5,pt[3]*.5))km+=d/1000;
      tracks.at(-1).push([y,x]);prev=pt;
    }
    const clean=tracks.flat(),out=q('#totals');
    out.textContent=clean.length<2?'Ainda não há pontos precisos suficientes.':km.toFixed(1).replace('.',',')+' km estimados · '+clean.length+' pontos · inclui remontes e deslocações.';
    if(map&&clean.length){line=L.polyline(tracks,{color:'#51299b',weight:4,dashArray:'6 5'}).addTo(map);map.fitBounds(line.getBounds(),{maxZoom:16,padding:[28,28]});q('#peaks').scrollIntoView({block:'center'})}
   }
   q('#pair').onclick=()=>run('pair');
   q('#renew').onclick=()=>{if(confirm('Invalidar o código anterior e criar uma sessão privada de 12 horas?'))run('pair')};
   q('#share').onclick=()=>{if(current&&(current.sharing||confirm('Partilhar as próximas posições com os adultos da viagem até terminares a sessão ou desativares a partilha?')))run(current.sharing?'hide':'share')};
   q('#stop').onclick=()=>run('stop');
   q('#erase').onclick=()=>{if(confirm('Apagar o teu percurso e terminar a sessão?'))run('erase')};
   q('#area').onclick=()=>move(home,14);
   q('#mypos').onclick=()=>{const p=current?.people.find(p=>p.id===me);if(p)move(pos(p),17)};
   q('#allgps').onclick=()=>{if(current?.people.length)map?.fitBounds(current.people.map(pos),{maxZoom:16,padding:[30,30]})};
   q('#trail').onclick=()=>run('trail');
   root.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{const field=q('#'+b.dataset.copy);try{await navigator.clipboard.writeText(field.value);b.textContent='Copiado ✓'}catch{field.select()}});
   run();timer=setInterval(()=>{if(!document.hidden)run()},12000);
   document.onvisibilitychange=()=>{if(session!==id)return;if(document.hidden){clearMap();current=null}else run()};
 }
 return {show,leave};
}