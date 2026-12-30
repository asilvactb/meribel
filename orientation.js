// The resort panorama looks south. Reverse both Mercator axes, never the UI.
export function southCRS(L){
 const base=L.CRS.EPSG3857,k=.5/(Math.PI*base.projection.R);
 return {...base,wrapLng:undefined,transformation:new L.Transformation(-k,.5,k,.5),south:true};
}
export function tileIndex(x,y,z,south){
 const last=2**z-1;
 return south?[last-x,last-y]:[x,y];
}
export function housePoint(guide){
 for(const section of Array.isArray(guide)?guide:[]){
  for(const entry of Array.isArray(section?.links)?section.links:[]){
   try{
    const url=new URL(entry[1]);
    if(url.origin!=='https://www.google.com'||url.searchParams.get('travelmode')!=='walking')continue;
    const [y,x]=url.searchParams.get('origin').split(',').map(Number);
    if(y>45.39&&y<45.41&&x>6.56&&x<6.58)return [y,x];
   }catch{}
  }
 }
 return null;
}
export function orient(map){
 const south=southCRS(L),north=L.CRS.EPSG3857;
 const compass=L.control({position:'topright'});
 const b=document.createElement('button');b.type='button';b.className='ski-compass';
 b.innerHTML='<i aria-hidden="true"></i><span></span>';
 L.DomEvent.disableClickPropagation(b);
 compass.onAdd=()=>b;compass.addTo(map);
 function sync(){
  const down=!!map.options.crs.south;
  b.classList.toggle('south',down);
  b.lastChild.textContent=down?'Sul ↑':'Norte ↑';
  b.title=down?'Alinhar a norte':'Alinhar com a Carta';
  b.setAttribute('aria-label',(down?'Sul':'Norte')+' em cima. '+b.title);
 }
 function change(crs){
  if(map.options.crs===crs)return;
  map.stop();const center=map.getCenter(),zoom=map.getZoom();
  map.closePopup();
  map.fire('rotatebase');
  map.options.crs=crs;
  map.setView(center,zoom,{reset:true,animate:false});
  map.fire('basechanged');sync();
 }
 b.onclick=()=>change(map.options.crs.south?north:south);
 sync();
 return ()=>change(south);
}
export const houseSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 11 12 3l10 8M5 9v12h5v-7h4v7h5V9"/></svg>';
export function homeMarker(map,point,click,approx=false){
 const el=document.createElement('span');el.className='home-dot';el.innerHTML=houseSvg;
 const title=approx?'Casa · zona aproximada de Morel':'Casa · ponto da agência';
 const icon=L.divIcon({className:'lodge-pin',html:el,iconSize:[40,44],iconAnchor:[20,43]});
 const pin=L.marker(point,{icon,title,zIndexOffset:900,bubblingMouseEvents:false}).addTo(map);
 pin.getElement().setAttribute('aria-label',title);
 pin.on('click',click);return pin;
}
export function mountHome(root,map,point,plan,sheet,nav,move){
 const open=()=>sheet.house();
 map.lodge=point;
 const marker=homeMarker(map,point,open);
 let riders=[];
 function shift(){
  const p=map.latLngToContainerPoint(point);
  const close=riders.some(ll=>{const t=map.latLngToContainerPoint(ll);return Math.abs(t.x-p.x)<58&&Math.abs(t.y-p.y-10)<62});
  const el=marker.getElement();
  el.classList.toggle('offset-house',close);
  el.style.setProperty('--shift',p.x>map.getSize().x/2?'-62px':'62px');
 }
 map.on('riderschange',e=>{riders=e.points;shift()});map.on('moveend resize',shift);
 plan.house(open);
 const go=document.createElement('button');go.className='fast-home';go.type='button';go.innerHTML=houseSvg+'Casa';go.onclick=open;
 root.querySelector('.ski-actions').append(go);
 const panel=root.querySelector('.house-panel');
 panel.innerHTML='<header><h3>Regresso a casa</h3><button type="button">Ver pin</button></header><a class="walk" target="_blank" rel="noopener noreferrer">A pé até casa <span>Google Maps ↗</span></a><button type="button" class="ski-back">Pelas pistas <span>Até à base de Morel ›</span></button><a href="#bus">Autocarro C <span>Chaudanne → Altitude 1600 ›</span></a><p>Da base de Morel ou da paragem, segue a pé até ao pin da agência.</p>';
 const paths=['M13 5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3M5 12l2-4 5-1 3 5 4 1M12 7l-2 7 4 3 1 5m-6-7-2 4-4 2','M2 19 10 5l5 8 2-4 5 10H2Zm5-9 3 2 2-2','M5 18V6q0-3 7-3t7 3v12H5Zm0-7h14M8 15h1m6 0h1M7 18v3m10-3v3'];
 panel.querySelectorAll(':scope>a,:scope>button').forEach((a,i)=>{
  const label=document.createElement('b');label.append(...a.childNodes);a.append(label);
  a.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[i]+'"/></svg>');
 });
 panel.querySelector('header h3').insertAdjacentHTML('afterbegin','<small>Morel · Méribel</small>');
 panel.querySelector('.walk').href='https://www.google.com/maps/dir/?api=1&travelmode=walking&destination='+point.join(',');
 panel.querySelector('header button').onclick=()=>move(point,17);
 panel.querySelector('.ski-back').onclick=()=>nav.home();
}

// Named resort anchors, not cadastral boundaries. Distances are local to 45° N.
export const villages=[
 ['Méribel',45.3915,6.56781,1450,'Méribel'],
 ['Courchevel',45.41425,6.63234,1850,'Courchevel'],
 ['Les Menuires',45.32426,6.53868,1850,'Belleville'],
 ['Val Thorens',45.29875,6.58264,2300,'Belleville'],
 ['Mottaret',45.371,6.58,1750,'Méribel'],
 ['Saint-Martin',45.37704,6.50627,1450,'Belleville'],
 ['La Tania',45.43143,6.59764,1400,'Courchevel'],
 ['Orelle',45.20783,6.54628,888,'Maurienne'],
 ['Le Praz',45.43147,6.61962,1300,'Courchevel'],
 ['Les Allues',45.42871,6.55515,1100,'Méribel']
];
const sectors= villages.map(([name,y,x,,valley])=>[y,x,valley]).concat([
 [45.341,6.5905,'Méribel'],[45.32874,6.60935,'Méribel'],[45.38,6.597,'Méribel'],
 [45.4025,6.587,'Méribel'],[45.3766,6.563,'Méribel'],[45.352,6.572,'Méribel'],
 [45.3964,6.6195,'Courchevel'],[45.372,6.624,'Courchevel'],[45.367,6.646,'Courchevel'],
 [45.337,6.556,'Belleville'],[45.356,6.539,'Belleville'],[45.28,6.563,'Belleville'],
 [45.246,6.57,'Maurienne']
]);
export function valleyAt(y,x){
 let valley='',near=3600,next=Infinity;
 for(const [a,b,v] of sectors){
  const d=Math.hypot((a-y)*111200,(b-x)*78100);
  if(d<near){if(v!==valley)next=valley?near:next;near=d;valley=v}
  else if(v!==valley)next=Math.min(next,d);
 }
 return valley&&next-near<350?'Entre vales':valley;
}
export function valleyGuide(map){
 const box=L.DomUtil.create('div','valley-guide',map.getContainer());
 box.innerHTML='<strong></strong><small></small>';
 const legend=L.DomUtil.create('div','valley-key',map.getContainer());
 legend.innerHTML='<i></i>Descida <i></i>Subida';
 let mine,expiry;
 function update(){
  const {lat,lng}=map.getCenter(),v=valleyAt(lat,lng);
  const own=mine&&valleyAt(mine.lat,mine.lon);
  box.hidden=map.getZoom()<10||lat<45.19||lat>45.47||lng<6.42||lng>6.78;
  legend.hidden=box.hidden||map.getZoom()<12;
  box.firstChild.textContent=map.getZoom()<12?'Les 3 Vallées':v&&v!=='Entre vales'?'Vale · '+v:v||'Les 3 Vallées';
  box.lastChild.textContent=own?'Eu · '+own+' (aprox.)':mine?'Vale por confirmar':'Centro do mapa';
  box.lastChild.title='Vale aproximado · posição recente';
 }
 map.on('ownfix',e=>{
  clearTimeout(expiry);mine=e.fix;update();
  if(mine)expiry=setTimeout(()=>{mine=null;update()},Math.max(0,Date.parse(mine.time)+60000-Date.now()));
 });
 map.on('unload',()=>clearTimeout(expiry));
 map.on('moveend showgps',update);update();
}
export function lineDirection(path,ends,tolerance=110){
 const near=(a,b)=>Math.hypot((a[0]-b[0])*111200,(a[1]-b[1])*78100)<tolerance;
 const first=path[0],last=path.at(-1);
 let sign=0;
 for(const [a,b] of ends){
  const forward=near(first,a)&&near(last,b),reverse=near(last,a)&&near(first,b);
  if(forward===reverse)continue;
  const dir=forward?1:-1;
  if(sign&&sign!==dir)return 0;
  sign=dir;
 }
 return sign;
}
