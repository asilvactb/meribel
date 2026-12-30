// The map remains mounted. Only the sheet's content changes between tabs.
export function mountSheet(root,map){
 const q=s=>root.querySelector(s);
 const privacy=root.lastElementChild,canvas=q('.snow-map');
 const route=document.createElement('div');route.className='route-panel';
 const go=document.createElement('button');go.className='route-go';go.textContent='Para onde?';
 const house=document.createElement('div');house.className='house-panel';
 const pages=[
  [q('.gd'),q('.run-key'),q('#tilemsg'),q('#riders + a'),q('#tilemsg ~ details')],
  [q('#riders'),q('.snow-status'),q('#snow-controls'),privacy],
  [q('.snow-daily'),q('.snow-board')],[route],[house]
 ];
 const area=q('#area'),mine=q('#mypos'),group=q('#allgps');
 const sheet=document.createElement('section');
 sheet.className='map-sheet';
 sheet.innerHTML=`<div class="sheet-head"><button type="button" class="grip" aria-controls="map-content"><i></i></button>
 <nav aria-label="Controlos do mapa" class="winter-tabs"><button>Pistas</button><button>Grupo e GPS</button><button>O meu dia</button></nav></div>
 <div id="map-content" hidden></div>`;
 const tools=document.createElement('div');
 tools.className='map-tools';
 tools.innerHTML='<a href="#resumo" aria-label="Voltar ao início"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></a>';
 tools.append(group);
 group.disabled=true;mine.disabled=true;
 mine.setAttribute('aria-label','A minha posição');
 mine.innerHTML='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/></svg>';
 const shortcuts=document.createElement('div');
 shortcuts.className='map-shortcuts';shortcuts.append(area,mine);
 const actions=document.createElement('div');actions.className='ski-actions';
 actions.append(go);
 const head=sheet.firstElementChild,handle=head.firstElementChild,tabs=[...head.lastElementChild.children],body=sheet.lastElementChild;
 const sectionTitle=document.createElement('div');
 sectionTitle.className='drawer-title';
 sectionTitle.innerHTML='<strong></strong><button type="button" aria-label="Voltar ao mapa"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
 const close=sectionTitle.lastElementChild;
 head.lastElementChild.before(actions,sectionTitle);
 body.setAttribute('role','region');
 const icons=['M2 19l7-13 5 8 3-6 5 11H2Zm5-9 2 2 2-2','M12 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0M2 21a6 5 0 0 1 12 0M15 7a4 4 0 0 1 0 8m2 2q5 0 5 4','M3 19V9m6 10V4m6 15v-7m6 7V7'];
 tabs.forEach((b,i)=>b.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'));
 const panels=pages.map(nodes=>{
  const section=document.createElement('section');
  section.append(...nodes);body.append(section);return section;
 });
 q('#expandMap').remove();
 // Do not detach the Leaflet container while moving the controls.
 for(const node of [...root.children])if(node!==canvas)node.remove();
 root.append(tools,shortcuts,sheet);
 let level=0,tab=0,drag=null,suppress=false;
 const stops=()=>{
  const min=head.offsetHeight+parseFloat(getComputedStyle(sheet).paddingBottom);
  const max=Math.max(min,root.clientHeight-tools.offsetTop-tools.offsetHeight-10);
  const peek=level===0?min:Number(sheet.dataset.peek)||min;
  if(!level)sheet.dataset.peek=String(min);
  return [peek,Math.min(max,tab===4?min+380:Math.max(min+145,root.clientHeight*.57)),max];
 };
 function size(height){
  sheet.style.height=height+'px';
  root.style.setProperty('--peek',stops()[0]+'px');
 }
 function snap(n){
  level=n;sheet.classList.remove('dragging');
  sheet.dataset.level=n;sheet.dataset.panel=tab;
  const title=['Pistas','Grupo e GPS','O meu dia','Percurso','Casa'][tab];
  sectionTitle.firstElementChild.textContent=tab===4?'Morel':tab===3?'Navegação':'Montanha';
  body.setAttribute('aria-label',title);
  if(!n&&body.contains(document.activeElement))document.activeElement.blur();
  body.hidden=n===0;
  root.classList.toggle('sheet-open',n>0);
  handle.setAttribute('aria-expanded',String(n>0));
  handle.setAttribute('aria-label',n?'Recolher painel':'Abrir painel');
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(n>0&&i===tab)));
  size(stops()[n]);
 }
 function select(i,level){
  tab=i;panels.forEach((section,k)=>section.hidden=k!==i);
  body.scrollTop=0;snap(level);
 }
 tabs.forEach((b,i)=>b.onclick=()=>select(i,level&&i===tab?0:2));
 handle.onclick=()=>snap(level?0:1);
 close.onclick=()=>{snap(0);handle.focus({preventScroll:true})};
 head.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||e.target.closest('.ski-actions,.drawer-title button'))return;
  (e.target.closest('button')||head).setPointerCapture(e.pointerId);suppress=false;drag={id:e.pointerId,y:e.clientY,h:sheet.offsetHeight};
 });
 head.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const delta=drag.y-e.clientY;
  if(!suppress&&Math.abs(delta)<5)return;
  if(!suppress){sheet.classList.add('dragging');body.hidden=false;suppress=true}
  const [min,,max]=stops();
  size(Math.max(min,Math.min(max,drag.h+delta)));
 });
 function finish(e){
  if(!drag||drag.id!==e.pointerId)return;
  const delta=drag.y-e.clientY;drag=null;
  if(!suppress)return;
  const heights=stops(),h=sheet.offsetHeight;
  let dest=heights.reduce((best,v,i)=>Math.abs(v-h)<Math.abs(heights[best]-h)?i:best,level);
  if(dest===level&&Math.abs(delta)>35)dest=Math.max(0,Math.min(2,level+Math.sign(delta)));
  snap(e.type==='pointercancel'?level:dest);
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])head.addEventListener(type,finish);
 head.addEventListener('click',e=>{if(suppress&&e.detail){e.stopPropagation();suppress=false}},true);
 handle.onkeydown=e=>{
  if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();snap(Math.min(2,Math.max(0,level+(e.key==='ArrowUp'?1:-1))))}
 };
 const key=e=>{if(e.key==='Escape'&&level){snap(0);handle.focus()}};
 document.addEventListener('keydown',key);
 const collapse=()=>{
  if(body.contains(document.activeElement))document.activeElement.blur();
  if(level)snap(0);
 };
 const observer=new ResizeObserver(()=>{size(stops()[level]);map?.invalidateSize({animate:false})});
 observer.observe(root);observer.observe(head);
 const viewport=window.visualViewport;
 function keyboard(){
   const inset=viewport&&body.contains(document.activeElement)?Math.max(0,innerHeight-viewport.height-viewport.offsetTop):0;
   sheet.style.bottom=inset+'px';
   sheet.style.maxHeight=inset?'calc('+viewport.height+'px - 8px)':'';
 }
 viewport?.addEventListener('resize',keyboard);viewport?.addEventListener('scroll',keyboard);
 body.addEventListener('focusin',keyboard);
 body.addEventListener('focusout',()=>requestAnimationFrame(keyboard));
 map?.on('dragstart click popupopen',collapse);
 q('#riders').addEventListener('click',e=>{if(e.target.closest('button'))collapse()});
 q('#seeTrack').addEventListener('click',collapse);
 q('.gd').addEventListener('change',e=>{if(e.target.matches('select')&&e.target.value)collapse()},true);
 q('.gd').addEventListener('focusin',e=>{if(e.target.matches('input'))snap(2)});
 select(0,map?0:1);
 return {collapse,house:()=>select(4,1),route:()=>select(3,2),group:()=>select(1,1),destroy(){
   root.classList.remove('sheet-open');observer.disconnect();viewport?.removeEventListener('resize',keyboard);viewport?.removeEventListener('scroll',keyboard);document.removeEventListener('keydown',key);
   root.style.removeProperty('--peek');
 }};
}

// Keep precise coordinate dots underneath the labels, even for co-located riders.
export function riderLabels(map,layer,people,zoom,openGroup){
 const L=window.L,groups=[];
 layer.clearLayers();
 for(const rider of people){
  const pt=map.latLngToContainerPoint(rider.pos);
  const cluster=groups.find(g=>Math.abs(g.pt.x-pt.x)<78&&Math.abs(g.pt.y-pt.y)<67);
  if(cluster)cluster.members.push(rider);
  else groups.push({pt,members:[rider]});
 }
 for(const {members} of groups){
  const first=members[0],many=members.length>1;
  const el=document.createElement('span');
  el.className='pin-name';el.style.setProperty('--pin',first.color);
  const stack=document.createElement('span');stack.className='photo-stack';
  members.slice(0,2).forEach(r=>stack.append(avatar(r.name,r.photo)));
  const text=document.createElement('span');
  text.textContent=many?members.length+' no mapa':first.label+(first.stale?' · antiga':'');
  el.append(stack,text);
  const label=members.map(r=>r.desc).join(', ');
  const icon=L.divIcon({html:el,className:'group-pin',iconSize:[52,62],iconAnchor:[26,68]});
  const marker=L.marker(first.pos,{icon,pane:'riderPins',title:label,riseOnHover:true}).addTo(layer);
  marker.getElement().setAttribute('aria-label',label);
  marker.on('click',()=>many?openGroup():zoom(first.pos,17));
 }
}

export function avatar(name,jpeg){
 const face=document.createElement('span');
 face.className='trip-face';
 face.textContent=name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase();
 if(jpeg){
  const img=new Image();
  img.alt='';img.onerror=()=>img.remove();
  img.src='data:image/jpeg;base64,'+jpeg;
  face.append(img);
 }
 return face;
}

async function thumbnail(file){
 const image=await createImageBitmap(file);
 try{
  const side=Math.min(image.width,image.height);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=160;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,0,0,160,160);
  return canvas.toDataURL('image/jpeg',.78).split(',')[1];
 }finally{image.close()}
}

export function profileControls(root,sb,me,name,refresh){
 const card=document.createElement('section');
 card.className='my-photo';
 card.innerHTML=`<div class="my-face"></div><div><strong>Foto de perfil</strong>
 <p>Visível para o grupo da viagem.</p></div>
 <input type="file" accept="image/*" hidden aria-label="Fotografia">
 <div class="photo-actions"><button type="button" class="choose">Adicionar foto</button>
 <button type="button" class="save" hidden>Guardar</button>
 <button type="button" class="remove" hidden>Remover</button></div><p role="status"></p>`;
 root.querySelector('#riders').after(card);
 const q=s=>card.querySelector(s),file=q('input'),status=q('[role=status]');
 const photos=new Map();
 let pending,revision=0,busy=false;
 function render(){
  const mine=photos.get(me);
  q('.my-face').replaceChildren(avatar(name,pending||mine));
  q('.choose').textContent=pending?'Cancelar':mine?'Alterar foto':'Adicionar foto';
  q('.save').hidden=!pending;
  q('.remove').hidden=!mine||!!pending;
  card.querySelectorAll('button').forEach(b=>b.disabled=busy);
 }
 async function load(){
  const ticket=revision;
  try{
   const {data,error}=await sb.from('trip_avatars').select('person_id,jpeg');
   if(error||!card.isConnected||ticket!==revision)return;
   photos.clear();
   for(const p of data)photos.set(p.person_id,p.jpeg);
   render();refresh();
  }catch{ /* Keep the map usable while offline. */ }
 }
 q('.choose').onclick=()=>{
  status.textContent='';
  if(pending){pending=null;render()}else file.click();
 };
 file.onchange=async()=>{
  const selected=file.files[0];file.value='';
  if(!selected)return;
  busy=true;render();
  try{pending=await thumbnail(selected)}
  catch{status.textContent='Não foi possível abrir a foto. Tenta uma imagem JPEG ou PNG.'}
  finally{busy=false;render()}
 };
 async function save(jpeg){
  busy=true;revision++;render();status.textContent='A guardar…';
  try{
   const table=sb.from('trip_avatars');
   const change=jpeg?table.upsert({person_id:me,jpeg}):table.delete().eq('person_id',me);
   const {error,data}=await change.select('person_id');
   if(error||!data?.length)throw Error();
   if(jpeg)photos.set(me,jpeg);else photos.delete(me);
   pending=null;status.textContent=jpeg?'Foto guardada.':'Foto removida.';
   if(card.isConnected)refresh();
  }catch{status.textContent='Não foi possível guardar. Tenta novamente.'}
  finally{busy=false;revision++;render()}
 }
 q('.save').onclick=()=>save(pending);
 q('.remove').onclick=()=>{if(confirm('Remover a tua foto do grupo?'))save(null)};
 render();load();
 const timer=setInterval(()=>{if(!document.hidden&&!busy)load()},60000);
 return {photos,destroy:()=>clearInterval(timer)};
}
