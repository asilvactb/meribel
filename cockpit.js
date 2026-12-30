const distance=(a,b)=>Math.hypot((b[0]-a[0])*111200,(b[1]-a[1])*78100);
const format=m=>m>=1000?(m/1000).toFixed(1).replace('.',',')+' km':Math.round(m)+' m';
const grade={Verde:'#157b57',Azul:'#1767d7',Vermelha:'#cd3441',Preta:'#18212d'};
const icons={
 lift:'M2 7 22 2M11 5v4M8 9h7l4 4v6l-2 2H7l-2-2v-6l3-4ZM5 16h14M12 9v7',
 run:'M3 5l18 15M5 18l7-1 1-7M15 5h6v6',
 list:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
 locate:'M12 3 21 21l-9-4-9 4 9-18Z',
 walk:'M9 6l3-3 3 3M12 3v18',
 end:'M5 22V3h14l-3 5 3 5H5',
 sound:'M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6M19 5q6 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6'
};
const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
export function progressOnLine(line,pt){
 let length=0,along=0,best=Infinity;
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],len=distance(a,b);
  if(!len)continue;
  const x=(pt[1]-a[1])*78100,y=(pt[0]-a[0])*111200,u=(b[1]-a[1])*78100,v=(b[0]-a[0])*111200;
  const f=Math.max(0,Math.min(1,(x*u+y*v)/(len*len)));
  const d=Math.hypot(x-u*f,y-v*f);
  if(d<best){best=d;along=length+f*len}
  length+=len;
 }
 return length?along/length:0;
}
export function instruments(root,open,center,sound){
 const panel=document.createElement('section');panel.className='ski-hud';panel.hidden=true;
 panel.innerHTML='<button class="hud-now"><i></i><span><small></small><strong></strong></span></button><button class="hud-next"><small>A seguir</small><i></i><span></span></button><div class="hud-tools"><button aria-label="Voz"></button><button aria-label="Seguir a minha posição">'+svg('locate')+'</button></div><div class="hud-foot"><button><span><small></small><strong></strong></span><i>'+svg('list')+'Etapas</i></button><svg class="hud-elevation" viewBox="0 0 330 38" preserveAspectRatio="none" aria-hidden="true"><path fill="#e1e7eb"/><path fill="#ffb479"/><path fill="none" stroke="#698197" stroke-width="1.5"/><circle r="5" fill="#ec561a" stroke="white" stroke-width="2"/></svg></div>';
 root.append(panel);
 const q=s=>panel.querySelector(s),now=q('.hud-now'),next=q('.hud-next'),foot=q('.hud-foot'),voice=q('.hud-tools button');
 now.onclick=next.onclick=q('.hud-foot button').onclick=open;
 q('.hud-tools button:last-child').onclick=center;
 const audio=()=>{
  const on=sound.getAttribute('aria-pressed')==='true';
  voice.innerHTML=svg(on?'sound':'mute');voice.disabled=sound.disabled;
  voice.setAttribute('aria-label',sound.textContent||'Voz');
 };
 voice.onclick=()=>sound.click();
 const observer=new MutationObserver(audio);observer.observe(sound,{attributes:true,childList:true});audio();
 let last,heights,total;
 function hide(){panel.hidden=true;root.classList.remove('navigating')}
 function paint(steps,index,f,destination){
  root.classList.add('navigating');panel.hidden=false;
  if(last!==steps){
   last=steps;total=steps.reduce((n,s)=>n+s.length,0);
   heights=[];let d=0;
   for(const s of steps){
    let m=0;const len=s.line.map((pt,i)=>i?m+=distance(s.line[i-1],pt):0);
    s.heights.forEach((h,i)=>{if(h>0)heights.push([(d+s.length*len[i]/(m||1))*330/total,h])});
    d+=s.length;
   }
   const lo=Math.min(...heights.map(p=>p[1])),hi=Math.max(...heights.map(p=>p[1]));
   heights=heights.map(([x,h])=>[x,31-(h-lo)*25/(hi-lo||1)]);
   const line='M'+heights.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join('L');
   if(heights.length>1){
    q('.hud-elevation path').setAttribute('d',line+'L330 38H0Z');
    q('.hud-elevation path:nth-child(2)').setAttribute('d',line+'L330 38H0Z');
    q('.hud-elevation path:nth-child(3)').setAttribute('d',line);
   }
   q('.hud-elevation').style.display=heights.length>1?'':'none';
  }
  const s=steps[index],remaining=steps.slice(index+1).reduce((n,r)=>n+r.length,0)+s.length*(1-f);
  let j=index+1,left=s.length*(1-f);
  while(j<steps.length&&steps[j].name===s.name&&steps[j].kind===s.kind)left+=steps[j++].length;
  const n=steps.slice(j).find(r=>!r.link);
  const title=s.lift?'Subida':s.link?'Ligação':'Pista '+s.kind.toLowerCase();
  now.style.setProperty('--grade',grade[s.kind]||'#eeb67e');
  q('.hud-now i').innerHTML=svg(s.lift?'lift':s.link?'walk':'run');
  q('.hud-now small').textContent=title+'  ·  '+format(left);
  q('.hud-now strong').textContent=s.name;
  q('.hud-next i').style.background=grade[n?.kind]||'#c48a51';
  q('.hud-next small').textContent=n?.kind==='Preta'?'A seguir · preta':'A seguir';
  q('.hud-next span').textContent=n?(n.lift?'Subida · ':'')+n.name:'Chegada';
  foot.querySelector('small').textContent='Faltam '+format(remaining);
  foot.querySelector('strong').textContent=destination;
  if(heights.length>1){
   const x=(1-remaining/total)*330,i=heights.findIndex(p=>p[0]>=x);
   const [ax,ay]=heights[Math.max(0,i-1)], [bx,by]=heights[i<0?heights.length-1:i];
   q('.hud-elevation circle').setAttribute('cx',x);
   q('.hud-elevation circle').setAttribute('cy',ay+(by-ay)*(x-ax)/(bx-ax||1));
   q('.hud-elevation path:nth-child(2)').style.clipPath='inset(0 '+(remaining/total*100)+'% 0 0)';
  }
 }
 return {paint,hide,destroy(){hide();observer.disconnect();panel.remove()}};
}
