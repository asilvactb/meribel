const name='meribel-pocket-v1',assets=['pocket.html','carte.txt','alpine.js?v=return1'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(name);
 await cache.addAll(assets);
 const html=await cache.match('pocket.html');
 if(html.redirected)await cache.put('pocket.html',new Response(await html.blob(),{headers:{'Content-Type':'text/html;charset=utf-8'}}));await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(u.origin!==location.origin||req.method!=='GET')return;
 if(assets.some(a=>new URL(a,location.href).href===req.url)){
  event.respondWith(caches.open(name).then(async c=>(await c.match(req))||fetch(req)));
 }else if(req.mode==='navigate'&&['/','/index.html'].includes(u.pathname)){
  event.respondWith(fetch(req).catch(async()=>await caches.match('pocket.html')||Response.error()));
 }
});
