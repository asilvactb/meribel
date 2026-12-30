import {avatar} from './map-sheet.js?v=ski13';
import {villages,valleyAt,houseSvg} from './orientation.js?v=ski10';
import {stations} from './pistes.js?v=ski10';

const lngLat=([y,x])=>[x,y];
const collection=features=>({type:'FeatureCollection',features});
const feature=(type,coordinates,properties)=>({type:'Feature',geometry:{type,coordinates},properties});
const inRange=([y,x])=>y>=45.19&&y<=45.46&&x>=6.43&&x<=6.74;
const dem={type:'raster-dem',tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],tileSize:256,maxzoom:13,encoding:'terrarium'};
const style={version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',sources:{mountain:dem,shading:{...dem}},
 terrain:{source:'mountain',exaggeration:1.15},
 sky:{'sky-color':'#86b4df','horizon-color':'#f3f9ff','fog-color':'#d7eaff','fog-ground-blend':.18,'horizon-fog-blend':.45,'sky-horizon-blend':.65},
 layers:[{id:'snow',type:'background',paint:{'background-color':'#f4f8fc'}},
 {id:'relief',type:'hillshade',source:'shading',paint:{'hillshade-illumination-anchor':'viewport','hillshade-illumination-direction':315,'hillshade-exaggeration':.78,'hillshade-shadow-color':'#466686','hillshade-highlight-color':'#fffaf0','hillshade-accent-color':'#829bb7'}}]};
const ink='#142d46',font=['Noto Sans Regular'];
const duration=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?0:450;
export function mountainView(root,leaf,sheet,onFail,pick){
 const gl=window.maplibregl;
 if(!gl)return null;
 const host=document.createElement('div');host.className='alpine3d';
 root.querySelector('.snow-map').append(host);
 let map;
 try{
  map=new gl.Map({container:host,style,center:[6.572,45.395],bearing:180,pitch:72,zoom:12.7,maxPitch:75,minZoom:9,maxZoom:17,
   renderWorldCopies:false,attributionControl:false,pixelRatio:Math.min(devicePixelRatio,2),maxTileCacheSize:85});
 }catch{host.remove();return null}
 
 const compass=document.createElement('button');compass.type='button';compass.className='alpine-compass';
 compass.innerHTML='<i></i><span>Sul</span>';compass.title='Voltar à orientação da carta';
 const area=document.createElement('div');area.className='alpine-area';
 const credit=document.createElement('div');credit.className='alpine-credit';
 credit.innerHTML='<a href="https://openskimap.org/">OpenSkiData</a> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> · <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Mapzen / EU-DEM</a>';
 host.append(compass,area,credit);
 let ready=false,dead=false,network,markers=[],people=[],trip=[],index=0,following=false,homeClick,terrainLoaded=false;
 const update=()=>{
  const {lat,lng}=map.getCenter(),v=valleyAt(lat,lng);
  area.textContent=map.getZoom()<10.5?'Les 3 Vallées':v&&v!=='Entre vales'?'Vale · '+v:v||'Les 3 Vallées';
  const bearing=map.getBearing();
  compass.firstChild.style.transform='rotate('+(-bearing)+'deg)';
  compass.lastChild.textContent=['Norte','NE','Este','SE','Sul','SO','Oeste','NO'][Math.round((bearing+360)/45)%8];
 };
 compass.onclick=()=>map.easeTo({bearing:180,pitch:72,duration:duration()});
 map.on('move',update);update();
 map.on('dragstart',()=>{following=false;sheet.collapse()});
 map.on('pitchstart',e=>{if(e.originalEvent)sheet.collapse()});
 map.on('click',e=>{
  sheet.collapse();if(!map.getLayer('tracks'))return;
  const {x,y}=e.point;
  const hit=map.queryRenderedFeatures([[x-8,y-8],[x+8,y+8]],{layers:['tracks','cables']}).find(f=>f.properties.name);
  if(hit)pick(hit.properties.name,hit.properties.lift,e.lngLat,map);
 });
 const failure=()=>{if(dead)return;onFail()};
 map.getCanvas().addEventListener('webglcontextlost',failure);
 map.on('sourcedata',e=>{if(e.sourceId==='mountain'&&e.tile?.state==='loaded')terrainLoaded=true});
 const timeout=setTimeout(()=>{if(!dead&&!terrainLoaded&&!map.queryTerrainElevation(map.getCenter()))failure()},22000);
 const resize=new ResizeObserver(()=>{if(!dead&&!host.hidden)map.resize()});resize.observe(host);
 function labels(id,source,layout,paint,minzoom=9){
  map.addLayer({id,source,type:'symbol',minzoom,layout:{'text-font':font,'text-field':['get','name'],'text-size':13,'text-padding':8,...layout},
   paint:{'text-color':ink,'text-halo-color':'white','text-halo-width':2,...paint}});
 }
 function build(){
  if(!ready||!network||map.getSource('ski'))return;
  const features=network.map(d=>{
   const coords=d.path.map(lngLat);if(d.direction<0)coords.reverse();
   return feature('LineString',coords,{name:d.name,lift:d.lift,color:d.ink,directed:!!d.direction});
  });
  const add=(id,features)=>map.addSource(id,{type:'geojson',data:collection(features)});
  add('ski',features);
  const width=['interpolate',['linear'],['zoom'],10,1,12,2.7,15,5];
  const stroke=(id,lift,paint)=>map.addLayer({id,type:'line',source:'ski',filter:['==',['get','lift'],lift],layout:{'line-cap':'round','line-join':'round'},paint});
  stroke('edge',false,{'line-width':['interpolate',['linear'],['zoom'],10,2,12,4.7,15,8],'line-color':'#fff'});
  stroke('tracks',false,{'line-width':width,'line-color':['get','color']});
  stroke('cables',true,{'line-width':2.1,'line-color':ink,'line-dasharray':[2,2]});
  add('history',[]);
  map.addLayer({id:'day',type:'line',source:'history',paint:{'line-color':'#523099','line-width':4,'line-dasharray':[2,2]}});
  add('trip',[]);
  for(const [id,w,color] of [['outline',10,'#fff'],['journey',6,'#f05a20']]){
   map.addLayer({id,type:'line',source:'trip',layout:{'line-join':'round','line-cap':'round'},paint:{'line-width':w,'line-color':color,'line-opacity':['case',['get','done'],.35,1]}});
  }
  add('names',villages.filter(t=>!['Méribel','Mottaret'].includes(t[0])).map(([name,y,x,h])=>feature('Point',[x,y],{name:name.toUpperCase()+'\n'+h+' m'})));
  add('high',stations.filter(([,a,b])=>b[2]-a[2]>350&&b[2]>=2200).map(([name,,b])=>feature('Point',lngLat(b),{name:name+'\n'+b[2]+' m'})));
  labels('names','names',{'text-size':15,'text-letter-spacing':.045,'text-padding':14,'text-allow-overlap':true},{'text-halo-width':2.5},11);
  labels('tops','high',{'text-size':12},{'text-color':'#623b1a'},11.5);
  labels('runs','ski',{'symbol-placement':'line','symbol-spacing':320,'text-size':12,'text-rotation-alignment':'map','text-pitch-alignment':'viewport'},{'text-color':['get','color']},12.4);
  for(const [id,color] of [['up',ink],['down','#fff'],['way','#f05a20']]){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=40;
   const c=canvas.getContext('2d');c.fillStyle=color;c.strokeStyle=id==='down'?ink:'#fff';c.lineWidth=3;c.lineJoin='round';
   c.beginPath();c.moveTo(6,5);c.lineTo(35,20);c.lineTo(6,35);c.lineTo(13,20);c.closePath();c.fill();c.stroke();
   map.addImage(id,c.getImageData(0,0,40,40),{pixelRatio:2});
   const route=id==='way';
   map.addLayer({id,type:'symbol',source:route?'trip':'ski',minzoom:route?9:12.5,
    ...(route?{}:{filter:['all',['get','directed'],['==',['get','lift'],id==='up']]}),
    layout:{'icon-image':id,'symbol-placement':'line','symbol-spacing':route?75:360,'icon-size':route?1:.72,'icon-rotation-alignment':'map','icon-pitch-alignment':'viewport','icon-keep-upright':false,'icon-padding':route?2:16,'icon-allow-overlap':route}});
  }
  drawTrip();
 }
 function drawTrip(){
  if(map.getLayer('tracks')){
   for(const layer of ['tracks','cables','edge'])map.setPaintProperty(layer,'line-opacity',trip.length?.44:1);
   for(const layer of ['up','down'])map.setLayoutProperty(layer,'visibility',trip.length?'none':'visible');
  }
  map.getSource('trip')?.setData(collection(trip.map((r,i)=>feature('LineString',r.line.map(lngLat),{done:i<index}))));
 }
 const landmarks=[];
 for(const [name,y,x,h] of villages.filter(t=>['Méribel','Mottaret'].includes(t[0]))){
  const el=document.createElement('div');el.className='alpine-town';el.textContent=name;
  const small=document.createElement('small');small.textContent=h+' m';el.append(small);
  landmarks.push(new gl.Marker({element:el,anchor:'bottom',offset:[0,-6]}).setLngLat([x,y]).addTo(map));
 }
 function position(){
  if(dead||host.hidden)return;
  const rect=host.getBoundingClientRect();
  const screen=m=>{
   const r=m.getElement().getBoundingClientRect();
   return {x:r.left+r.width/2-rect.left,y:r.bottom-rect.top};
  };
  const riders=markers.filter(m=>m.getElement().classList.contains('alpine-person'))
    .sort((a,b)=>Number(b.getElement().classList.contains('self'))-Number(a.getElement().classList.contains('self')));
  const clusters=[];
  for(const marker of riders){
   const el=marker.getElement(),point=screen(marker);
   const nearby=clusters.find(c=>Math.abs(c.point.x-point.x)<48&&Math.abs(c.point.y-point.y)<56);
   el.classList.toggle('stacked',!!nearby);
   if(nearby)nearby.names.push(el.dataset.label);
   else clusters.push({el,point,names:[el.dataset.label]});
  }
  for(const {el,names} of clusters){
   const text=names[0]+(names.length>1?' +'+(names.length-1):'');
   if(el.lastChild.textContent!==text)el.lastChild.textContent=text;
   el.setAttribute('aria-label','Grupo · '+names.join(', '));
  }
  const pins=clusters.map(c=>c.point);
  if(leaf.lodge&&homeClick&&markers[0]){
   const pt=screen(markers[0]);
   const el=markers[0].getElement();
   el.classList.toggle('separate',pins.some(p=>Math.abs(p.x-pt.x)<46&&Math.abs(p.y-pt.y)<60));
  }
  for(const marker of landmarks){
   const pt=map.project(marker.getLngLat());
   marker.getElement().hidden=pt.y<160||pt.y>host.clientHeight-185||map.getZoom()<11||pins.some(p=>Math.abs(p.x-pt.x)<65&&Math.abs(p.y-pt.y)<59);
  }
 }
 map.on('moveend',position);map.on('resize',position);map.on('idle',position);
 function render(){
  markers.forEach(m=>m.remove());markers=[];
  if(host.hidden)return;
  function marker(pt,el){markers.push(new gl.Marker({element:el,anchor:'bottom'}).setLngLat(lngLat(pt)).addTo(map))}
  if(leaf.lodge&&homeClick){
   const el=document.createElement('button');el.className='alpine-home';el.innerHTML='<span>'+houseSvg+'</span>';el.title='Casa';el.onclick=e=>{e.stopPropagation();homeClick()};marker(leaf.lodge,el);
  }
  for(const p of people){
   if(!inRange(p.pos))continue;
   const el=document.createElement('button');el.className='alpine-person'+(p.label==='Eu'?' self':'');el.append(avatar(p.name,p.photo));
   const span=document.createElement('span');span.textContent=p.label+(p.stale?' · antiga':'');el.dataset.label=span.textContent;el.append(span);
   el.onclick=e=>{e.stopPropagation();sheet.group()};marker(p.pos,el);
  }
  requestAnimationFrame(position);
 }
 map.once('load',()=>{if(dead)return;ready=true;build();render()});
 function fit(points,maxZoom=14){
  if(!points.length||!points.every(inRange))return false;
  sheet.collapse();following=false;
  const bounds=new gl.LngLatBounds();points.forEach(p=>bounds.extend(lngLat(p)));
  const cam=map.cameraForBounds(bounds,{maxZoom,bearing:map.getBearing(),padding:Math.min(70,host.clientWidth/5)});
  if(cam)map.easeTo({center:bounds.getCenter(),zoom:Math.min(maxZoom,cam.zoom-.25),pitch:57,duration:duration()});
  return !!cam;
 }
 return {
  visible:()=>!host.hidden,
  show(on){host.hidden=!on;if(on){map.resize();render();update()}else following=false},
  network(data){network=data;build()},
  house(fn){homeClick=fn;render()},
  riders(data){people=data;render();
   const self=people.find(p=>p.label==='Eu'&&!p.stale&&p.acc>0&&p.acc<=30);
   if(following&&!trip.length&&self&&inRange(self.pos))map.easeTo({center:lngLat(self.pos),duration:duration()});
  },
  frame(id){const list=people.filter(p=>id==null||p.id===id);if(!fit(list.map(p=>p.pos),id==null?14:15))return false;following=id!=null&&list[0]?.label==='Eu';return true},
  town(t){following=false;map.easeTo({center:t?[t[2],t[1]]:[6.58,45.35],zoom:t?12.4:10,bearing:180,pitch:t?67:43,duration:duration()})},
  day(tracks){
   const lines=tracks.filter(t=>t.length>=2);
   if(!map.getSource('history')||!fit(lines.flat()))return false;
   map.getSource('history').setData(collection(lines.map(t=>feature('LineString',t.map(lngLat),{}))));
   return true;
  },
  clearDay(){map.getSource('history')?.setData(collection([]))},
  route(rows,i){if(rows.length)this.clearDay();trip=rows;index=i;if(!rows.length)following=false;drawTrip()},
  focus(row,active){
   if(!fit(row?row.line:trip.flatMap(s=>s.line),15))return false;
   following=!!(active&&row);return true;
  },
  follow(pt){if(following&&!host.hidden&&inRange(pt))map.easeTo({center:lngLat(pt),zoom:Math.min(14.5,Math.max(map.getZoom(),13.6)),pitch:Math.min(65,map.getPitch()),duration:duration()})},
  destroy(){dead=true;clearTimeout(timeout);resize.disconnect();map.remove();host.remove()}
 };
}
