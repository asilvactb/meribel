// Local OpenSkiData geometry. Draw independently of raster tile availability.
const colors={novice:'#168052',easy:'#075ecc',intermediate:'#d32739',advanced:'#191b27',expert:'#191b27'};
export function drawSlopes(map,data){
 const L=window.L;
 const pane=map.createPane('resort');
 pane.style.zIndex=350;
 const renderer=L.canvas({pane:'resort',padding:.35}).addTo(map);
 const labels=L.layerGroup().addTo(map);
 const decoded=[];
 for(const [name,grade,points] of data){
  if(grade!=='lift'&&!colors[grade])continue;
  const path=[];
  let x=0,y=0;
  for(let i=0;i<points.length;i+=2){
   y+=points[i];x+=points[i+1];path.push([y/1e5,x/1e5]);
  }
  decoded.push({name,grade,path,bounds:L.latLngBounds(path),lift:grade==='lift'});
 }
 const strokes=[];
 function line(d,color,width,dashArray){
  const stroke=L.polyline(d.path,{renderer,pane:'resort',interactive:false,weight:width,color,opacity:1,dashArray,smoothFactor:.6}).addTo(map);
  strokes.push([stroke,width]);
 }
 for(const d of decoded)if(!d.lift)line(d,'#fff',6);
 for(const d of decoded)if(!d.lift)line(d,colors[d.grade],3.4);
 for(const d of decoded)if(d.lift)line(d,'#535866',1.45,'5 5');
 let previous=0,people=[];
 function refresh(){
  labels.clearLayers();
  const z=map.getZoom(),size=map.getSize();
  if(previous!==z){
   previous=z;
   const factor=z<12?.36:z===12?.55:z===13?.78:z>15?1.5:1;
   for(const [stroke,width] of strokes)stroke.setStyle({weight:width*factor});
  }
  if(z<12||!size.x)return;
  const used=people.map(ll=>{
   const pt=map.latLngToContainerPoint(ll);return {x:pt.x,y:pt.y-30,width:106,rider:true};
  }),seen=new Set(),bounds=map.getBounds();
  const limit=Math.ceil(size.x*size.y/(z<14?38000:20500));
  const visible=decoded.filter(d=>d.name&&bounds.intersects(d.bounds));
  visible.sort((a,b)=>a.lift-b.lift||b.path.length-a.path.length);
  for(const d of visible){
   if(seen.size>=limit)break;
   if(seen.has(d.name)||d.lift&&z<15)continue;
   const width=d.name.length*6.5+14;
   const pts=d.path.map(pt=>map.latLngToContainerPoint(pt)).filter(pt=>pt.x>width/2+6&&pt.x<size.x-width/2-6&&pt.y>85&&pt.y<size.y-158&&!(pt.x<width/2+68&&pt.y<183));
   if(!pts.length)continue;
   for(const fraction of [.5,.2,.8]){
    const pt=pts[Math.floor(pts.length*fraction)];
    if(used.some(p=>Math.abs(p.y-pt.y)<(p.rider?54:z<14?60:42)&&Math.abs(p.x-pt.x)<(width+p.width)/2+12))continue;
    const tag=document.createElement('span');
    tag.textContent=d.name;tag.style.color=({novice:'#006235',easy:'#064995',intermediate:'#a41529'})[d.grade]||'#222c39';
    const icon=L.divIcon({html:tag,className:'run-name',iconSize:[width,20],iconAnchor:[width/2,10]});
    L.marker(map.containerPointToLatLng(pt),{icon,interactive:false,keyboard:false,pane:'resort'}).addTo(labels);
    used.push({x:pt.x,y:pt.y,width});seen.add(d.name);break;
   }
  }
 }
 map.on('riderschange',e=>{
  if(JSON.stringify(people)===JSON.stringify(e.points))return;
  people=e.points;refresh();
 });
 map.on('moveend resize',refresh);refresh();
 map.attributionControl.addAttribution('<a href="https://openskimap.org/">OpenSkiData</a>');
}
