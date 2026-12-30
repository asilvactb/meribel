const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function cue(step){
 if(step.link)return 'Ligação. Segue a sinalização.';
 return step.lift?'Apanha o remonte '+step.name+'.':'Segue a pista '+step.name+(step.kind==='Pista'?'':', '+step.kind.toLowerCase())+'.';
}
export function gpx(rows){
 const point=(tag,[lat,lon],height,label)=>'<'+tag+' lat="'+lat+'" lon="'+lon+'">'+(Number.isFinite(height)?'<ele>'+height+'</ele>':'')+(label?'<name>'+escape(label)+'</name>':'')+'</'+tag+'>';
 const last=rows.at(-1);
 return '<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Méribel" xmlns="http://www.topografix.com/GPX/1/1">'+
 rows.filter(s=>!s.link).map(s=>point('wpt',s.line[0],s.heights[0],cue(s))).join('')+
 point('wpt',last.line.at(-1),last.heights.at(-1),'Fim do percurso')+
 '<trk><name>Méribel · Itinemap</name><trkseg>'+rows.map(s=>s.line.map((p,i)=>point('trkpt',p,s.heights[i])).join('')).join('')+'</trkseg></trk></gpx>';
}
export function pocket(rows,valid){
 const section=document.createElement('details');section.className='pocket';
 section.innerHTML='<summary>Ecrã bloqueado · OsmAnd</summary><p>Guarda o GPX e abre-o no OsmAnd. Escolhe Seguir percurso, mantém o traçado original e ativa os avisos de voz dos pontos de passagem. Desativa o ajuste automático às estradas e o recálculo por estrada. Testa o som com o ecrã bloqueado antes de sair.</p><p>Traçado fixo, sem atualização de fechos. O ficheiro inclui a partida e o destino. Para mudar de percurso, volta aqui e exporta de novo.</p><button type="button">Guardar percurso GPX</button>';
 section.querySelector('button').onclick=()=>{
  if(!valid()){section.querySelector('p').textContent='Confirma novamente o percurso e as aberturas antes de guardar.';return}
  const a=document.createElement('a');a.download='meribel.gpx';
  const url=URL.createObjectURL(new Blob([gpx(rows)],{type:'application/gpx+xml'}));
  a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 };
 return section;
}
export function voice(){
 const engine=window.speechSynthesis;
 let enabled=!!engine,previous='',serial=0;
 const stop=()=>{serial++;previous='';engine?.cancel()};
 function say(text,force=false){
  if(!enabled||document.hidden||!force&&text===previous)return;
  stop();previous=text;
  const u=new SpeechSynthesisUtterance(text),token=serial;
  u.lang='pt-PT';u.rate=.97;
  const voice=engine.getVoices().find(v=>v.lang.replace('_','-').toLowerCase()==='pt-pt'&&v.localService);
  if(voice)u.voice=voice;
  u.onerror=()=>{if(token===serial){enabled=false;render('Sem som · Tentar de novo')}};
  engine.speak(u);
 }
 const control=document.createElement('button');control.type='button';control.className='sound-toggle';
 const render=message=>{control.textContent=message||(enabled?'Voz ligada · Silenciar':'Ativar voz');control.setAttribute('aria-pressed',String(enabled))};
 control.disabled=!engine;render(!engine?'Voz indisponível':null);
 control.onclick=()=>{enabled=!enabled;stop();render();if(enabled)say('Indicações de voz ativas.')};
 document.addEventListener('visibilitychange',stop);
 return {control,stop,say,destroy(){stop();document.removeEventListener('visibilitychange',stop)}};
}
// Count distinct fixes, not timer ticks. Ignore oscillation around the edge.
export function deviation(){
 let count=0,time=0,last=-Infinity;
 return (sample,distance,now)=>{
  if(distance<40)count=0;
  if(!Number.isFinite(sample)||sample<=time)return false;
  if(sample-time>45000)count=0;
  time=sample;
  if(distance<=60||++count<2||now-last<45000)return false;
  count=0;last=now;return true;
 };
}
export function profile(rows){
 const heights=rows.flatMap(s=>s.heights);
 if(!heights.length||!heights.every(h=>Number.isFinite(h)&&h>0))return null;
 const min=Math.round(Math.min(...heights)),max=Math.round(Math.max(...heights));
 const section=document.createElement('div');section.className='alt-profile';
 const samples=[];let d=0;
 for(const row of rows){
  const ds=[0];
  row.line.slice(1).forEach(([y,x],i)=>ds.push(ds[i]+Math.hypot((y-row.line[i][0])*111200,(x-row.line[i][1])*78100)));
  const points=row.heights.map((h,i)=>[d+ds[i],h]);d+=ds.at(-1);
  samples.push([row,points]);
 }
 const paths=samples.map(([s,points])=>'<polyline stroke="'+(s.link?'#a1aebb':s.lift?'#a85422':'#1267a7')+'" points="'+points.map(([x,y])=>[+(x*298/(d||1)+1).toFixed(1),+(66-60*(y-min)/Math.max(1,max-min)).toFixed(1)].join(',')).join(' ')+'"/>').join('');
 section.innerHTML='<div><b>Perfil do percurso</b><span>'+min+' – '+max+' m</span></div><svg aria-hidden="true" viewBox="0 0 300 72" fill="none" stroke-width="3" stroke-linejoin="round">'+paths+'</svg><div><span>↑ Remonte</span><span>↓ Pista</span></div>';
 return section;
}
