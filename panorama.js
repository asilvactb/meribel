import {mountainView} from './alpine3d.js?v=ski13';
import {stations} from './pistes.js?v=ski10';
import {homeMarker,villages} from './orientation.js?v=ski10';
import {flag} from './relief.js?v=ski10';
// Label centres taken from the illustrated 3 Vallées plan in PDF points.
const relief=[
 ['Saulire',653,401,2740],['Méribel Centre',743,780,1450],['Mottaret',780,656,1750],['Col de la Loze',554,572,2304],['Roc de Fer',1057,718,2294],['Cherferie',1081,674,2251],['Méribel Village',692,835,1400],['Les Allues',754,890,1100],['Courchevel',185,623,1850],['La Tania',475,849,1400],['Le Praz',328,843,1300],['Moriond',94,676,1650],['Creux Noirs',618,344,2705],['Roc Merlet',337,291,2734],['Signal',140,397,2250],['Col de la Chambre',1001,334,2850],['3 Marches',1049,420,2704],['Mont de la Challe',1041,506,2573],['Roc de Tougne',1015,569,2437],['Les Menuires',1417,605,1850],['Saint-Martin',1368,777,1450],['Val Thorens',1303,487,2300],['Col de Thorens',1480,254,3002],['Col de Rosaël',1603,291,3000],['Pointe de la Masse',1783,386,2804],['Cime Caron',1833,293,3200],['Plan Bouchet',1694,212,2350]
];
import {avatar} from './map-sheet.js?v=ski10';
// Plan labels are in PDF points. They do not represent projected GPS fixes.
const key=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function panorama(root,map,sheet){
 const host=document.createElement('div'),tools=root.querySelector('.map-tools');
 host.className='piste-plan';host.hidden=true;
 root.querySelector('.snow-map').append(host);
 const toggle=document.createElement('div');
 toggle.className='map-switch';
 toggle.innerHTML='<button aria-label="Pistas e GPS na carta ilustrada">Carta</button><button aria-label="Mapa geográfico">2D</button>';
 tools.firstChild.after(toggle);
 const [art,gps]=toggle.children;
 const three=document.createElement('button');three.textContent='3D';three.setAttribute('aria-label','Mapa GPS em 3D');three.hidden=true;
 toggle.prepend(three);
 let view=null,network,dead=false,changed=false,failedArt=false;
 const live=()=>view?.visible();
 function geoMode(){
  changed=true;sheet.collapse();host.hidden=true;prefer=false;
  picker.hidden=false;area.hidden=true;loading.remove();
  root.querySelector('#peaks').style.visibility='hidden';
  three.setAttribute('aria-pressed','true');gps.setAttribute('aria-pressed','false');art.setAttribute('aria-pressed','false');
  view.show(true);
 }
 three.onclick=geoMode;
 map.on('network',e=>{network=e.decoded;view?.network(network)});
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
  changed=true;
  if(live()){view.town(villages.find(t=>t[0]===name));return}
  if(!host.hidden&&name==='Méribel'){reset();return}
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
 // Calibration in PDF points. Only interpolate on a matched cable. In a
 // station area show a zone, never infer a precise fix from the illustration.
 const cables=[
  ['Morel',717,752,675,715],['Golf',717,804,666,727],
  ['Saulire 1',791,744,683,618],['Saulire 2',683,618,569,434],
  ['Pas du Lac 1',824,640,689,542],['Pas du Lac 2',689,542,594,432],
  ['Plattières',829,635,952,482],['Tougnète 1',797,740,933,664],
  ['Tougnète 2',933,664,1041,584],['Mont Vallon',853,488,866,286],
  ['Legends',797,743,976,677],['Loze',628,688,564,573],['Adret',729,727,656,594]
 ].map(([name,x,y,u,v])=>({name,x,y,u,v,ends:stations.find(r=>r[0]===name)})).filter(c=>c.ends);
 const dist=([a,b],[c,d])=>Math.hypot((a-c)*111200,(b-d)*78100);
 function anchor(person){
  if(person.stale||!(person.acc>0&&person.acc<=30))return;
  const {pos,feature}=person;
  let zone,best=95;
  for(const {name,x,y,u,v,ends:[,a,b]} of cables){
   for(const [pt,i,j,part] of [[a,x,y,'base'],[b,u,v,'topo']]){
    const distance=dist(pt,pos);
    if(distance<best){best=distance;zone=[name+' · '+part,i,j]}
   }
   if(person.lift&&feature&&key(feature)===key(name)){
    const len=dist(a,b),t=Math.max(0,Math.min(1,(dist(pos,a)**2+len**2-dist(pos,b)**2)/(2*len**2)));
    if(dist(pos,[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])<45)return [name,x+t*(u-x),y+t*(v-y)];
   }
  }
  if(zone)return zone;
  if(feature){
   const label=match(feature,labels);
   if(label&&pos[0]>45.2&&pos[0]<45.46&&pos[1]>6.45&&pos[1]<6.72)return label;
  }
  for(const [name,y,x] of villages){
   if(dist([y,x],pos)>280)continue;
   const point=relief.find(r=>r[0]===(name==='Méribel'?'Méribel Centre':name));
   if(point)return point;
  }
 }
 let requested=false,stage=null;
 function frame(id){
  if(live())return view.frame(id);
  changed=true;
  if(!prefer)return false;
  if(!ready){requested=id||true;return true}
  const group=id?people.filter(p=>p.id===id):people;
  const pts=group.map(anchor).filter(Boolean).map(position);
  if(!pts.length)return false;
  sheet.collapse();illustrated.closePopup();
  illustrated.fitBounds(pts,{maxZoom:2.05,paddingTopLeft:[66,150],paddingBottomRight:[66,216],animate:false});
  redraw();return true;
 }
 function routeStep(step){
  if(!step){stage=null;redraw();return false}
  if(!ready||!prefer)return false;
  const label=match(step.name,labels);
  if(!label){stage=null;redraw();return false}
  stage=label;illustrated.closePopup();sheet.collapse();
  illustrated.setView(position(stage),1.85,{animate:false});redraw();return true;
 }
 function redraw(){
  if(!ready||host.hidden)return;
  tags.clearLayers();
  const used=[],size=illustrated.getSize(),groups=new Map();
  for(const person of people){
   const label=anchor(person);if(!label)continue;
   const pt=illustrated.latLngToContainerPoint(position(label));
   const nearby=[...groups.keys()].find(l=>illustrated.latLngToContainerPoint(position(l)).distanceTo(pt)<57);
   const group=nearby||label;
   if(!groups.has(group))groups.set(group,[]);
   groups.get(group).push(person);
  }
  if(houseClick){
   const pt=illustrated.latLngToContainerPoint([-754,721]);
   used.push({x:pt.x,y:pt.y-21,width:44});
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
   const first=members[0],badge=document.createElement('span');
   const ll=position(label),pin=illustrated.latLngToContainerPoint(ll);
   const w=members.length===1?68:94;
   const offset=[[0,-40],[-56,-70],[56,-70],[0,-96],[0,42],[-92,-30],[92,-30],[-69,46],[69,46]].find(([x,y])=>
    pin.x+x>w/2&&pin.x+x<size.x-w/2&&pin.y+y>98&&pin.y+y<size.y-196&&
    !used.some(t=>Math.abs(pin.x+x-t.x)<(w+t.width)/2&&Math.abs(pin.y+y-t.y)<58));
   if(!offset)continue;
   const pt=pin.add(L.point(...offset)),target=illustrated.containerPointToLatLng(pt);
   used.push({x:pt.x,y:pt.y,width:w});
   badge.className='plan-friend';
   for(const rider of members.slice(0,3))badge.append(avatar(rider.name,rider.photo));
   const text=document.createElement('small');text.textContent=members.length===1?first.label:members.length+' pessoas';badge.append(text);
   L.polyline([ll,target],{interactive:false,color:'#112c46',weight:2}).addTo(tags);
   L.circleMarker(ll,{interactive:false,radius:5,color:'white',weight:2,fillColor:'#152d44',fillOpacity:1}).addTo(tags);
   const icon=L.divIcon({html:badge,className:'plan-group',iconSize:[w,54]});
   const marker=L.marker(target,{icon,zIndexOffset:1100,title:text.textContent+' · '+label[0]+' (aprox.)'}).addTo(tags);
   marker.on('click',()=>{
    if(members.length>1){sheet.group();return}
    const box=document.createElement('div'),action=document.createElement('button');
    box.textContent=first.label+' · Zona de '+label[0];
    action.textContent='Ver posição em 2D';action.onclick=first.locate;box.append(action);
    L.popup(popupOptions()).setLatLng(ll).setContent(box).openOn(illustrated);
   });
  }
  if(stage){
   const tag=document.createElement('span');tag.className='feature-score';tag.textContent=stage[0];
   place(stage,tag,136,()=>sheet.route(),stage[0]);
  }
  if(illustrated.getZoom()<1)for(const point of relief){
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
  const mapped=[...groups.values()].flat().length;
  caption.textContent=people.length?mapped+' de '+people.length+' com zona estimada · GPS em 2D':'Toca numa pista para ver os detalhes';
 }
 const popupOptions=()=>({maxWidth:Math.min(246,root.clientWidth-64),maxHeight:Math.max(90,root.clientHeight-310),autoPanPaddingTopLeft:[16,88],autoPanPaddingBottomRight:[16,160]});
 function switchTo(plan){
  if(view){view.show(false);three.setAttribute("aria-pressed","false")}
  prefer=plan;
  loading.remove();
  if(plan&&!ready)return;
  host.hidden=!plan;picker.hidden=false;area.hidden=true;
  root.querySelector('#peaks').style.visibility=plan?'hidden':'';
  art.setAttribute('aria-pressed',String(plan));gps.setAttribute('aria-pressed',String(!plan));
  if(plan){illustrated.invalidateSize({animate:false});redraw()}
  else{map.invalidateSize({animate:false});map.fire('showgps')}
 }
 function useGPS(){changed=true;switchTo(false)}
 function position(label){return [-label[2],label[1]]}
 function match(name,list){
  const found=list.filter(r=>key(Array.isArray(r)?r[0]:r.name)===key(name));
  return found.length===1?found[0]:null;
 }
 function info(label,row){
  const box=document.createElement('div');
  if(row){
   box.innerHTML=detail(row);
   const button=document.createElement('button');button.textContent='Ver no terreno';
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
  if(!row)return;
  if(live()&&view.focus({line:[row.start,row.end]},false))return;
  if(!prefer)return;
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
  illustrated?.setView([-588,728],.16,{animate:false});
 }
 gps.onclick=()=>{sheet.collapse();useGPS()};
 art.onclick=()=>{changed=true;sheet.collapse();switchTo(true)};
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
   if(live()){host.hidden=true;return}
   switchTo(prefer);if(pending)select(pending);else if(requested&&people.length){frame(requested===true?null:requested);requested=false}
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
  failedArt=true;art.hidden=true;if(!live())switchTo(false);toggle.hidden=!view;
  root.querySelector('#tilemsg').textContent='Carta ilustrada indisponível. A usar o mapa GPS.';
 }
 load().catch(failed);
 function fail3D(){
  const was=live();view?.destroy();view=null;three.hidden=true;toggle.hidden=failedArt;
  if(was)switchTo(!failedArt&&ready);
 }
 function enter(){
  if(dead)return;
  view=mountainView(root,map,sheet,fail3D,(name,lift,pt,gl)=>{
   const row=lift?null:match(name,rows);
   const div=document.createElement('div');div.textContent=(lift?'Remonte · ':'')+name;
   if(row)div.innerHTML=detail(row);
   const btn=document.createElement('button');btn.textContent='Percurso até aqui';
   btn.onclick=()=>{popup.remove();root.dispatchEvent(new CustomEvent('route-run',{detail:{name,lift}}))};div.append(btn);
   const popup=new window.maplibregl.Popup({maxWidth:'235px'}).setLngLat(pt).setDOMContent(div).addTo(gl);
  });
  if(!view)return;
  toggle.hidden=false;three.hidden=false;
  if(changed||pending||root.classList.contains('sheet-open'))view.show(false);else geoMode();
  view.riders(people);if(network)view.network(network);if(houseClick)view.house(houseClick);
 }
 if(window.maplibregl)enter();
 else{
  const script=document.createElement('script');
  script.src='https://unpkg.com/maplibre-gl@5.6.1/dist/maplibre-gl.js';
  script.integrity='sha384-/L1njH4bbgNt9Uk3HwJ272N9fxJzRBQCxhtwGkZiqgl+Nxpq2ETUNZhNMNV1RgyW';script.crossOrigin='anonymous';script.onload=enter;document.head.append(script);
 }
 return {frame,routeStep,day(tracks){return live()&&view.day(tracks)},clearDay(){view?.clearDay()},house(fn){houseClick=fn;view?.house(fn)},live,track(steps,index){view?.route(steps,index)},geoFocus(row,active){return live()&&view.focus(row,active)},follow(pt){view?.follow(pt)},useGPS,jump,reset,active:()=>ready&&!host.hidden,
  data(list,describe,choose){rows=list;detail=describe;chooseGPS=choose},
  riders(data){view?.riders(data);people=data;redraw();if(requested&&ready&&data.length){frame(requested===true?null:requested);requested=false}},
  suggest(data){picks=data;redraw()},
  choose(row){pending=row;if(ready)select(row)},
  hasLabel(name){return ready&&!!match(name,labels)},
  destroy(){
   dead=true;view?.destroy();abort.abort();illustrated?.remove();if(url)URL.revokeObjectURL(url);
   root.classList.remove('plan-ready')
  }};
}
