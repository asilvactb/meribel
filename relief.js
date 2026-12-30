import {tileIndex} from './orientation.js?v=ski10';
// Terrarium elevation, in metres. Only load tiles within Les 3 Vallées.
export function terrain(map){
 const south=!!map.options.crs.south;
 const Relief=L.GridLayer.extend({
  createTile({x,y,z},done){
   const tile=document.createElement('canvas'),img=new Image();
   tile.width=tile.height=256;
   img.crossOrigin='anonymous';img.referrerPolicy='no-referrer';
   img.onload=()=>{
    try{
     const ctx=tile.getContext('2d');ctx.drawImage(img,0,0);
     const data=ctx.getImageData(0,0,256,256),a=data.data,h=new Float32Array(65536);
     for(let i=0;i<h.length;i++)h[i]=a[4*i]*256+a[4*i+1]+a[4*i+2]/256-32768;
     const m=40075017*.702/(256*2**z);
     for(let i=0;i<h.length;i++){
      const u=i%256,v=i>>8;
      const dx=(h[i+(u<255?1:0)]-h[i-(u>0?1:0)])/(m*(u===0||u===255?1:2));
      const dy=(h[i+(v<255?256:0)]-h[i-(v>0?256:0)])/(m*(v===0||v===255?1:2));
      const shade=((south?-.56:.56)*(dx+dy)+.61)/Math.hypot(dx,dy,1);
      const interval=h[i]%100;
      const contour=interval<Math.min(15,Math.hypot(dx,dy)*m*.7)?17:0;
      const c=Math.min(255,Math.max(88,158+124*shade))-contour;
      a[4*i]=c-11;a[4*i+1]=c;a[4*i+2]=c+12;a[4*i+3]=255;
     }
     if(south){
      const out=ctx.createImageData(256,256);
      const target=new Uint32Array(out.data.buffer),source=new Uint32Array(a.buffer);
      for(let j=0;j<65536;j++)target[j]=source[65535-j];
      ctx.putImageData(out,0,0);
     }else ctx.putImageData(data,0,0);
     done(null,tile);
    }catch{ctxClear()}
   };
   function ctxClear(){tile.width=256;done(null,tile)}
   img.onerror=ctxClear;
   [x,y]=tileIndex(x,y,z,south);
   img.src='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+z+'/'+x+'/'+y+'.png';
   return tile;
  }
 });
 return new Relief({noWrap:true,bounds:[[45.19,6.42],[45.47,6.78]],minZoom:10,maxZoom:18,maxNativeZoom:13,opacity:south?1:.6,keepBuffer:0,updateWhenIdle:true,zIndex:4,attribution:'<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Mapzen · EU-DEM</a>'}).addTo(map);
}
export function flag(name,alt,high){
 const box=document.createElement('span');box.className='summit '+(high?'high':'low');
 const sub=document.createElement('small');sub.textContent=name;
 box.append(sub,(high?'▲ Topo ':'● Base ')+Math.round(alt)+' m');return box;
}
