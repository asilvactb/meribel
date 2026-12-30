import {homeMarker,villages} from './orientation.js?v=ski7';
import {flag} from './relief.js?v=ski7';
// Label centres taken from the illustrated 3 Vallées plan in PDF points.
const relief=[
 ['Saulire',653,401,2740],['Méribel Centre',743,780,1450],['Mottaret',780,656,1750],['Col de la Loze',554,572,2304],['Roc de Fer',1057,718,2294],['Cherferie',1081,674,2251],['Méribel Village',692,835,1400],['Les Allues',754,890,1100],['Courchevel',185,623,1850],['La Tania',475,849,1400],['Le Praz',328,843,1300],['Moriond',94,676,1650],['Creux Noirs',618,344,2705],['Roc Merlet',337,291,2734],['Signal',140,397,2250],['Col de la Chambre',1001,334,2850],['3 Marches',1049,420,2704],['Mont de la Challe',1041,506,2573],['Roc de Tougne',1015,569,2437],['Les Menuires',1417,605,1850],['Saint-Martin',1368,777,1450],['Val Thorens',1303,487,2300],['Col de Thorens',1480,254,3002],['Col de Rosaël',1603,291,3000],['Pointe de la Masse',1783,386,2804],['Cime Caron',1833,293,3200],['Plan Bouchet',1694,212,2350]
];
import {avatar} from './map-sheet.js?v=ski7';
// Plan labels are in PDF points. They do not represent projected GPS fixes.
const key=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function panorama(root,map,sheet){
 const host=document.createElement('div'),tools=root.querySelector('.map-tools');
 host.className='piste-plan';host.hidden=true;
 root.querySelector('.snow-map').append(host);
 const toggle=document.createElement('div');
 toggle.className='map-switch';
 toggle.innerHTML='<button aria-label="Carta ilustrada">Carta</button><button aria-label="Mapa GPS">GPS</button>';
 tools.firstChild.after(toggle);
 const [art,gps]=toggle.children;
 const caption=document.createElement('div');
 caption.className='plan-caption';
 caption.textContent='Carta ilustrada · Toca no nome de uma pista';
 host.append(caption);
 const L=window.L;
 const zones=[['Méribel',776,677],['Mottaret',810,593],['Courchevel',243,575],['La Tania',480,760],['Les Menuires',1380,558],['Saint-Martin',1300,716],['Val Thorens',1304,433],['Orelle',1692,151],['Les 3 Vallées',957,502]];
 const picker=document.createElement('select');
 picker.className='map-zones';picker.hidden=true;picker.setAttribute('aria-label','Ir para uma estância');
 picker.add(new Option('Estâncias',''));
 for(const [name] of zones)picker.add(new Option(name,name));
 const area=root.querySelector('#area');
 area.after(picker);
 picker.onchange=()=>{
  if(!picker.value)return;
  const [name,x,y]=zones[picker.selectedIndex-1];picker.selectedIndex=0;
  if(host.hidden){
   const town=villages.find(t=>t[0]===name);
   sheet.collapse();
   map.setView(town?[town[1],town[2]]:[45.35,6.58],town?13:11,{animate:false});
   return;
  }
  const size=illustrated.getSize();
  illustrated.closePopup();
  illustrated.setView([-y,x],name==='Les 3 Vallées'?Math.log2(Math.min(size.x/1914,size.y/1004)):1.2,{animate:false});
 };

 let illustrated,labels=[],rows=[],detail,url,ready=false,prefer=true,pending;
 let houseClick,people=[],picks=[],tags,chooseGPS;
 // These badges identify a named feature, never a projected GPS coordinate.
 function redraw(){
  if(!ready||host.hidden)return;
  tags.clearLayers();
  const used=[],size=illustrated.getSize(),groups=new Map();
  for(const person of people){
   if(!person.feature)continue;
   const label=match(person.feature,labels);
   if(!label)continue;
   if(!groups.has(label))groups.set(label,[]);
   groups.get(label).push(person);
  }
  function place(label,element,width,action,alt){
   const ll=position(label),pt=illustrated.latLngToContainerPoint(ll);
   const below=element.classList.contains('under');if(below)pt.y+=68;
   if(pt.x<width/2+5||pt.x>size.x-width/2-5||pt.y<125||pt.y>size.y-177||pt.x<width/2+65&&pt.y<230)return;
   if(used.some(t=>Math.abs(pt.x-t.x)<(width+t.width)/2+12&&Math.abs(pt.y-t.y)<64))return;
   used.push({x:pt.x,y:pt.y,width});
   const icon=L.divIcon({html:element,className:'plan-tag',iconSize:[width,48],iconAnchor:[width/2,below?-10:58]});
   const marker=L.marker(ll,{icon,title:alt}).addTo(tags);
   marker.getElement().setAttribute('aria-label',alt);
   marker.on('click',()=>{sheet.collapse();action()});
  }
  for(const [label,members] of groups){
   const person=members[0],badge=document.createElement('span'),text=document.createElement('span');
   badge.className='feature-person';
   text.textContent=members.length===1?person.label:members.length+' pessoas';
   const sub=document.createElement('small');sub.textContent=label[0];text.append(sub);
   badge.append(avatar(person.name,person.photo),text);
   place(label,badge,136,members.length===1?person.locate:sheet.group,text.firstChild.textContent+' · '+label[0]+' · Ver localização GPS');
  }
  for(const point of relief){
   const [name,,,height]=point,high=height>2000&&name!=='Val Thorens'&&name!=='Plan Bouchet';
   const loc=illustrated.latLngToContainerPoint(position(point)),house=illustrated.latLngToContainerPoint([-754,721]);
   const close=houseClick&&Math.abs(loc.x-house.x)<83&&Math.abs(loc.y-house.y)<56;
   const badge=flag(name,height,high);
   if(close)badge.classList.add('under');
   place(point,badge,116,()=>illustrated.setView(position(point),Math.min(2.6,illustrated.getZoom()+.7)),name+' · '+height+' m');
  }
  const before=used.length;
  if(illustrated.getZoom()>=.45){
   for(const row of picks){
    if(used.length>=before+4)break;
    const label=match(row.name,labels);
    if(!label||row.score==null||!match(row.name,rows))continue;
    const badge=document.createElement('span');
    badge.className='feature-score';badge.textContent=row.score+'/10';
    place(label,badge,58,()=>info(label,row),row.name+' · '+badge.textContent);
   }
  }
  caption.textContent=groups.size?'Fotos por pista ou remonte · Ver posição em GPS':'Toca no nome de uma pista para ver os detalhes';
 }
 const popupOptions=()=>({maxWidth:Math.min(246,root.clientWidth-64),maxHeight:Math.max(90,root.clientHeight-310),autoPanPaddingTopLeft:[16,88],autoPanPaddingBottomRight:[16,160]});
 function switchTo(plan){
  prefer=plan;
  loading.remove();
  if(plan&&!ready)return;
  host.hidden=!plan;picker.hidden=false;area.hidden=true;
  root.querySelector('#peaks').style.visibility=plan?'hidden':'';
  art.setAttribute('aria-pressed',String(plan));gps.setAttribute('aria-pressed',String(!plan));
  if(plan){illustrated.invalidateSize({animate:false});redraw()}
  else{map.invalidateSize({animate:false});map.fire('showgps')}
 }
 function useGPS(){switchTo(false)}
 function focusGPS(){useGPS()}
 function position(label){return [-label[2],label[1]]}
 function match(name,list){
  const found=list.filter(r=>key(Array.isArray(r)?r[0]:r.name)===key(name));
  return found.length===1?found[0]:null;
 }
 function info(label,row){
  const box=document.createElement('div');
  if(row){
   box.innerHTML=detail(row);
   const button=document.createElement('button');button.textContent='Ver no mapa GPS';
   button.onclick=()=>{
    useGPS();
    chooseGPS?.(row);
   };
   const route=document.createElement('button');route.textContent='Percurso até à pista';
   route.onclick=()=>{illustrated.closePopup();root.dispatchEvent(new CustomEvent('route-run',{detail:row.name}))};
   box.append(button,route);
  }else box.textContent=label[0]+' · Sem classificação associada.';
  L.popup(popupOptions()).setLatLng(position(label)).setContent(box).openOn(illustrated);
 }
 function select(row){
  if(!row||!prefer)return;
  const label=match(row.name,labels);
  if(!label){useGPS();return}
  switchTo(true);
  illustrated.setView(position(label),2.3,{animate:false});
  info(label,row);
 }
 function jump(name){
  const label=match(name,labels);
  if(!ready||!label)return false;
  sheet.collapse();switchTo(true);
  illustrated.setView(position(label),2.2,{animate:false});
  info(label,match(name,rows));return true;
 }
 function reset(){
  illustrated?.closePopup();
  illustrated?.setView([-603,707],.24,{animate:false});
 }
 gps.onclick=()=>{sheet.collapse();useGPS()};
 art.onclick=()=>{sheet.collapse();switchTo(true)};
 // GPS updates must never change the selected view.
 art.setAttribute('aria-pressed','true');
 gps.setAttribute('aria-pressed','false');
 const loading=document.createElement('div');
 loading.textContent='A abrir a carta…';
 loading.style.cssText='position:absolute;inset:0;display:grid;place-items:center;background:#e8edf2;color:#19334e';
 host.after(loading);
 art.disabled=true;
 const abort=new AbortController();
 const signal=abort.signal;
 async function load(){
  const [raw,points]=await Promise.all(['carte.txt','plan-labels.json'].map(async file=>{
   const res=await fetch('./'+file,{signal});if(!res.ok)throw Error();return res.text()
  }));
  labels=JSON.parse(points);
  const zipped=Uint8Array.from(atob(raw),c=>c.charCodeAt(0));
  const stream=new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'));
  const blob=new Blob([await new Response(stream).arrayBuffer()],{type:'image/svg+xml'});
  if(signal.aborted)return;
  url=URL.createObjectURL(blob);
  const bounds=[[-1003.46,0],[0,1913.39]];
  host.hidden=false;host.style.visibility='hidden';
  illustrated=L.map(host,{crs:L.CRS.Simple,zoomSnap:.05,zoomDelta:.5,minZoom:-3,maxZoom:2.9,maxBounds:bounds,maxBoundsViscosity:1,attributionControl:false,zoomAnimation:false,fadeAnimation:false});
  tags=L.layerGroup().addTo(illustrated);

  illustrated.on('moveend resize',redraw);
  reset();
  if(houseClick)homeMarker(illustrated,[-754,721],houseClick,true);
  const picture=L.imageOverlay(url,bounds,{alt:'Plan des pistes · Les 3 Vallées'});
  picture.once('load',()=>{
   if(signal.aborted)return;
   host.style.visibility='';ready=true;art.disabled=false;
   root.classList.add('plan-ready');
   switchTo(prefer);if(pending)select(pending);
  });
  picture.once('error',failed);picture.addTo(illustrated);
  illustrated.on('dragstart',sheet.collapse);
  illustrated.on('click',e=>{
   sheet.collapse();
   const nearest=labels.map(l=>[l,illustrated.latLngToContainerPoint(position(l)).distanceTo(e.containerPoint)]).sort((a,b)=>a[1]-b[1])[0];
   if(nearest&&nearest[1]<40)info(nearest[0],match(nearest[0][0],rows));
  });
 }
 function failed(){
  if(signal.aborted)return;
  useGPS();toggle.hidden=true;
  root.querySelector('#tilemsg').textContent='Carta ilustrada indisponível. A usar o mapa GPS.';
 }
 load().catch(failed);
 return {house(fn){houseClick=fn},useGPS,focusGPS,jump,reset,active:()=>ready&&!host.hidden,
  data(list,describe,choose){rows=list;detail=describe;chooseGPS=choose},
  riders(data){people=data;redraw()},
  suggest(data){picks=data;redraw()},
  choose(row){pending=row;if(ready)select(row)},
  hasLabel(name){return ready&&!!match(name,labels)},
  destroy(){
   abort.abort();illustrated?.remove();if(url)URL.revokeObjectURL(url);
   root.classList.remove('plan-ready')
  }};
}
