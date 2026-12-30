import {kit} from './daykit.js?v=ski14';
const winter=typeof document!=='undefined'&&document.documentElement.dataset.edition==='winter';
import {homeGuide} from './guide.js?v=ski14';
let stopGuide;
import {busText,homebound,schedule} from "./alpine.js?v=return1";
import {mountain} from "./mountain.js?v=ski14";
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";
import { SUPABASE_URL, SUPABASE_KEY, LOGINS } from "./config.js";
import { CATS, parseQuick, balances, settle, defaultStatus, NEXT_STATUS } from "./logic.js";
import { buildHero, setHeroSub, loginMedia, buildStory, preloader, cursor, progress } from "./hero.js";

const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "meribel-auth" } });

/* ================= helpers ================= */
const $ = s => document.querySelector(s);
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "style") el.setAttribute("style", v);
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) { if (c == null || c === false) continue; el.append(c instanceof Node ? c : document.createTextNode(String(c))); }
  return el;
}
const svg = (d, cls) => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); if (cls) s.setAttribute("class", cls); s.innerHTML = d; return s; };
const pad = n => String(n).padStart(2, "0");
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = s => { const [y, m, d] = s.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const resortDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'});
const TODAY=()=>parseYmd(resortDay.format(new Date()));
const eur = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });
const eurC = c => eur.format(c / 100);
const F = {
  wd: new Intl.DateTimeFormat("pt-PT", { weekday: "long" }),
  day: new Intl.DateTimeFormat("pt-PT", { weekday: "short", day: "numeric", month: "short" }),
  short: new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "short" }),
  dt: new Intl.DateTimeFormat("pt-PT", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
  time: new Intl.DateTimeFormat("pt-PT", { hour: "2-digit", minute: "2-digit" }),
};
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
let toastT;
function toast(msg) {
  const err=$('#dlg[open] .form-note');
  if(err){err.textContent=msg;err.scrollIntoView({block:'nearest'})}
  const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600); }
async function run(p, okMsg) { const { error } = await p; if (error) { toast("Não foi possível guardar: " + error.message); return false; } if (okMsg) toast(okMsg); return true; }

const ICON = {
  montanha:'<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1"/>',
  bus:'<rect x="4" y="3" width="16" height="16" rx="4"/><path d="M4 12h16M8 16h1m6 0h1M7 19v2m10-2v2"/>',
  mais:'<path d="M3 7h18M3 12h18M3 17h18"/>',
  resumo: '<path d="m2.5 19 6.5-11 3.5 5.5 2.5-3.5 6.5 9z"/>',
  tratar: '<rect x="4" y="4" width="16" height="16" rx="5"/><path d="m8.5 12 2.4 2.4 4.6-4.8"/>',
  despesas: '<rect x="3" y="6" width="18" height="13" rx="4"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.3"/>',
  viagem: '<path d="M10.5 13.5 3 11l1.5-1.5 7 1 4-4.5a2 2 0 0 1 3 3l-4.5 4 1 7L14 21.5 11.5 14z"/>',
  plano: '<rect x="3.5" y="5" width="17" height="15.5" rx="4"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  mala: '<rect x="4" y="7.5" width="16" height="12.5" rx="3.5"/><path d="M9 7.5V5.5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5.5v2M9 11v5M15 11v5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/>',
};
const VIEWS = [["resumo", "Hoje"], ["montanha","Mapa"], ["bus","Autocarros"], ["mais","Viagem"], ["tratar", "Tratar"], ["despesas", "Despesas"], ["viagem", "Viagem"], ["plano", "Plano"], ["mala", "Mala"], ["info", "Info"]];
const STATUS = {
  decidir: { t: "Por decidir", s: "?" },
  falta: { t: "Por tratar", s: "•" },
  tratado: { t: "Tratado", s: "✓" },
  nao: { t: "Não precisa", s: "–" },
};
const KINDS = { voo: "Voo", carro: "Carro", transfer: "Transfer", comboio: "Comboio", outro: "Outro" };
const SLOTS = { manha: "Manhã", dia: "Dia", tarde: "Tarde", noite: "Noite" };
const PACK_CATS = ["Documentos", "Roupa de neve", "Equipamento", "Roupa", "Higiene", "Outros"];

/* ================= state ================= */
const S = {
  me: null, view: "resumo", quick: [], malaFor: null, expFilter: "todas",
  families: [], people: [], settings: {}, expenses: [], transfers: [], items: [], status: [], todos: [], packing: [], packDone: [], travel: [], plan: [],
};
const TABLES = {
  families: ["trip_families", q => q.order("sort")], people: ["trip_people", q => q.order("sort")], settings: ["trip_settings"],
  expenses: ["trip_expenses", q => q.order("date", { ascending: false }).order("created_at", { ascending: false })],
  transfers: ["trip_transfers", q => q.order("created_at", { ascending: false })], items: ["trip_items", q => q.order("sort").order("created_at")],
  status: ["trip_item_status"], todos: ["trip_todos", q => q.order("created_at")], packing: ["trip_packing", q => q.order("sort").order("created_at")],
  packDone: ["trip_packing_done"], travel: ["trip_travel", q => q.order("depart_at", { nullsFirst: false })], plan: ["trip_plan", q => q.order("created_at")],
};
async function load(key) {
  const [table, mod] = TABLES[key];
  let q = sb.from(table).select("*");
  if (mod) q = mod(q);
  const { data, error } = await q;
  if (error) { console.warn(table, error.message); return; }
  if (key === "settings") S.settings = Object.fromEntries(data.map(r => [r.key, r.value]));
  else S[key] = data;
}
let rT;
const rerender = () => { clearTimeout(rT); rT = setTimeout(render, 60); };
function subscribe() {
  const ch = sb.channel("trip");
  for (const [key, [table]] of Object.entries(TABLES)) ch.on("postgres_changes", { event: "*", schema: "public", table }, () => load(key).then(rerender));
  ch.subscribe();
}

const person = id => S.people.find(p => p.id === id);
const family = id => S.families.find(f => f.id === id);
const pname = id => person(id)?.name.split(" ")[0] || "?";
const famMembers = fid => S.people.filter(p => p.family_id === fid);
const famLabel = fid => { const m = famMembers(fid); return m.length > 1 ? `${family(fid)?.name} (${m.length})` : family(fid)?.name; };
const trip = () => S.settings.trip || { start: "2027-01-06", end: "2027-01-11" };
const tripShort = () => { const t = trip(); return `${t.start.slice(8)}—${t.end.slice(8)}.${t.end.slice(5, 7)}`; };
const stay = () => S.settings.stay || {};
const statusOf = (item, pid) => S.status.find(s => s.item_id === item.id && s.person_id === pid)?.status || defaultStatus(item);

/* ================= auth ================= */
let picked = null;
// Who can log in comes from the database (so new people appear without a deploy); config.js is the fallback.
let logins = LOGINS;
async function loadLogins() {
  try { const { data, error } = await sb.rpc("trip_logins"); if (!error && data?.length) logins = data; } catch {}
}
async function showLogin() {
  extras.clear();S.me=null;stopGuide?.(); ski.leave();
  await loadLogins();
  $("#app").hidden = true; $("#denied").hidden = true; $("#login").hidden = false;
  const sel = $("#login-who");
  sel.replaceChildren(h("option", { value: "", disabled: true }, "Escolhe o teu nome"), ...logins.map(l => h("option", { value: l.id }, l.name)));
  let last = null; try { last = localStorage.getItem("meribel_who"); } catch {}
  sel.value = logins.some(l => l.id === last) ? last : "";
  sel.onchange = () => { picked = logins.find(l => l.id === sel.value); $("#login-pass").focus(); };
  picked = logins.find(l => l.id === sel.value) || null;
  if(!winter)loginMedia($(".login-media"));
  requestAnimationFrame(() => document.body.classList.add("ready"));
  if(!winter)snow();
}
$("#login-form").addEventListener("submit", async e => {
  e.preventDefault();
  if (!picked) { $("#login-msg").textContent = "Escolhe primeiro o teu nome."; return; }
  const msg = $("#login-msg"); msg.textContent = "A entrar…";
  const { error } = await sb.auth.signInWithPassword({ email: picked.email, password: $("#login-pass").value });
  if (error) { msg.textContent = "Password errada. Tenta outra vez."; return; }
  try { localStorage.setItem("meribel_who", picked.id); } catch {}
  $("#login-pass").value = "";
  start();
});
$("#logout").addEventListener("click", async () => { await sb.auth.signOut(); location.hash = ""; showLogin(); });
$("#denied-out").addEventListener("click", async () => { await sb.auth.signOut(); showLogin(); });

async function start() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return showLogin();
  await Promise.all(Object.keys(TABLES).map(load));
  const email = session.user.email.toLowerCase();
  S.me = S.people.find(p => p.email === email);
  if (!S.me) { $("#login").hidden = true; $("#app").hidden = true; $("#denied").hidden = false; $("#denied-email").textContent = email; return; }
  S.malaFor = S.me.id;
  $("#login").hidden = true; $("#denied").hidden = true; $("#app").hidden = false;
  $("#me-name").textContent = S.me.name.split(" ")[0];
  buildNav(); subscribe(); route();extras.monitor();
}

/* ================= nav ================= */
const ski=mountain(sb,SUPABASE_URL,pname);
const shortcuts=[["tratar","Preparativos e tarefas"],["viagem","Viagem e alojamento"],["plano","Plano diário"],["mala","A minha mala"],["info","Guia da estadia"]];
function buildNav() {
  const mk = cls => ["resumo","bus","montanha","despesas","mais"].map(key=>VIEWS.find(([k])=>k===key)).map(([k, t]) => h("a", { href: "#" + k, "data-v": k, class: cls }, svg(ICON[k]), h("span", null, t)));
  $("#nav").replaceChildren(h("i", { class: "ind" }), ...mk());
  $("#tabbar").replaceChildren(...mk());
  for(const a of document.querySelectorAll('[data-v="montanha"]')){
   a.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    if(S.view==='montanha'){e.preventDefault();ski.locate();return}
    ski.requestGroup();
   };
  }
}
function moveInd() {
  const a = $("#nav a.on"), ind = $("#nav .ind");
  if (!a || !ind) return;
  ind.style.width = a.offsetWidth + "px"; ind.style.height = a.offsetHeight + "px";
  ind.style.transform = `translate(${a.offsetLeft}px, ${a.offsetTop}px)`;
}
let previousView=null;
function route(event) {
  extras.close();
  const entry=history.state?.tripEntry;
  previousView=entry?entry.parent:event?.oldURL&&S.me?S.view:null;
  if(!entry&&S.me)history.replaceState({...history.state,tripEntry:{parent:previousView}},'');
  if(S.view==='resumo'&&previousView)pages.lastHome=scrollY;
  if($('#dlg')?.open)$('#dlg').close();
  document.querySelectorAll('.gold-menu[open]').forEach(d=>d.close());

  const v = location.hash.slice(1);
  S.view = VIEWS.some(([k]) => k === v) ? v : "resumo";
  VIEWS.forEach(([k]) => { $("#v-" + k).hidden = k !== S.view; });
  $("#hero").hidden = true;
  $("#story").hidden = true;
  $("#v-montanha").hidden = !["montanha","bus"].includes(S.view);
  document.body.classList.toggle("view-resumo", S.view === "resumo");
  document.querySelectorAll("#nav a, #tabbar a").forEach(a => a.classList.toggle("on", a.dataset.v === (shortcuts.some(([k])=>k===S.view)?"mais":S.view)));
  render(); moveInd();
  const backHome=S.view==='resumo'&&event?.oldURL&&pages.returnHome;
  window.scrollTo({top:backHome?pages.lastHome||0:0,behavior:'instant'});pages.returnHome=false;
  heroState();
  document.querySelectorAll('#tabbar a,#nav a').forEach(a=>a.classList.contains('on')?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
}
window.addEventListener("hashchange", route);
window.addEventListener("resize", moveInd);
let lastY = 0;
const heroState = () => document.body.classList.toggle("on-hero", S.view === "resumo" && !!S.me && scrollY < 48);
window.addEventListener("scroll", () => { heroState(); const y = scrollY, top = $("#top"); top.classList.toggle("scrolled", y > 8); top.classList.toggle("hide", y > lastY && y > 140); lastY = y; }, { passive: true });

function render() {
  if (!S.me) return;
  stopGuide?.();
  if(["montanha","bus"].includes(S.view)){
   ski.show(S.view,S.me.id,S.settings.guest_guide);
   const actions=$('#v-montanha .map-shortcuts');
   if(S.view==='montanha'&&actions&&!actions.querySelector('.kit-sos')){
    actions.lastElementChild.before(h('button',{class:'kit-sos','aria-label':'Emergência',onclick:extras.sos},'SOS'));
    const group=$('#map-content #riders');
    if(group)group.after(h('button',{class:'kit-link',onclick:()=>extras.meet()},'Combinar encontro'));
    const runs=$('#map-content .gd');
    if(runs)runs.before(h('button',{class:'kit-link',onclick:extras.tools},'Restaurantes e regresso'));
   }
   if(winter&&S.view==='bus'){
     const root=$('#v-montanha');pageCover('bus',root);
     const live=root.querySelector('.bus-live'),links=root.querySelector('.snow-links');
     if(live&&links&&!root.querySelector('.live-trigger')){
       links.lastElementChild.textContent='Mapa externo';
       const trigger=h('button',{class:'live-trigger',onclick:()=>{live.open=true;live.scrollIntoView({block:'start'})}},svg(ICON.bus),'Ver autocarros no mapa',h('span',null,'↓'));
       links.before(trigger);
       const choice=root.querySelector('.snow-choice'),depart=root.querySelector('.departure');
       const line=h('div',{class:'stop-line'});
       const showLine=()=>line.replaceChildren(h('small',null,'Méribus  ·  Linha C'),h('strong',null,...[...choice.querySelectorAll('select')].map(e=>e.selectedOptions[0]?.textContent||'—').flatMap((t,i)=>i?[' → ',t]:[t])));
       const custom=h('details',{class:'other-stops'},h('summary',null,'Alterar paragens'));
       choice.before(line);depart.after(custom);custom.append(choice);
       root.querySelector('.winter-tabs').addEventListener('click',()=>{custom.open=false;showLine()});
       choice.addEventListener('change',showLine);showLine();
     }
   }
   return;
  }
  ski.leave();
  if(S.view==="mais"){
    const pending=S.items.filter(i=>!['tratado','nao'].includes(statusOf(i,S.me.id))).length;
    const bag=S.packing.filter(i=>i.owner?i.owner===S.me.id:!i.kids_only||!S.me.adult);
    const packed=bag.filter(i=>S.packDone.some(d=>d.person_id===S.me.id&&d.item_id===i.id)).length;
    const preview={plano:'6 a 11 de janeiro',viagem:stay().name||'Alojamento e transportes',info:'Casa, forfait e estância',
      tratar:pending?pending+' por tratar':'Tudo tratado',mala:packed+' de '+bag.length+' artigos'};
    const section=(name,links)=>h('section',{class:'travel-set'},h('h3',null,name),h('div',{class:'snow-menu'},links.map(([key,title])=>
     h('a',{href:'#'+key},svg(ICON[key]),h('span',null,title,h('small',{class:'travel-preview'},preview[key])),h('span',null,'›')))));
    $('#v-mais').replaceChildren(h('a',{href:'#resumo',class:'winter-back'},'‹  Início'),h('div',{class:'snow-title'},h('div',null,h('small',null,'6 — 11 janeiro 2027'),h('h2',null,'A viagem'))),
     section('Em Méribel',[shortcuts[2],shortcuts[1],shortcuts[4]]),section('Organização',[shortcuts[0],shortcuts[3]]));
    if(winter){
      pageCover('mais',$('#v-mais'));
      $('#v-mais .travel-set').after(h('section',{class:'travel-set'},h('h3',null,'Na montanha'),extras.shortcuts()));
    }
    return;
  }
  ({ resumo: renderResumo, tratar: renderTratar, despesas: renderDespesas, viagem: renderViagem, plano: renderPlano, mala: renderMala, info: renderInfo })[S.view]();
  if(winter){
   organize(S.view);
   if(S.view!=='resumo')pageCover(S.view,$('#v-'+S.view));
  }
}

function pageCover(key,v){
 const target=v.querySelector(':scope > .view-head,:scope > .snow-title');
 if(!target||target.querySelector('.journey-head'))return;
 const stayName=stay().name||'Morel';
 const copy={
  bus:['Autocarros','Méribus · Linha C'],
  mais:['A viagem','6 — 11 janeiro   /   '+S.people.length+' pessoas'],
  viagem:['Estadia',stayName+' · Morel'],
  tratar:['Preparativos','Tarefas e organização'],
  despesas:['Despesas','Contas do grupo'],
  plano:['Plano diário','6 — 11 janeiro de 2027'],
  mala:['A minha mala','Preparar a viagem'],
  info:['Guia local','Méribel · Les 3 Vallées']
 }[key];
 const parent=previousView||(shortcuts.some(([id])=>id===key)?'mais':'resumo');
 const back=h('a',{href:'#'+parent,'aria-label':'Voltar a '+VIEWS.find(([id])=>id===parent)[1],onclick:e=>{if(previousView&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();pages.returnHome=parent==='resumo';history.back()}}},svg('<path d="M20 12H4m7-7-7 7 7 7"/>'));
 const menu=h('dialog',{class:'gold-menu','aria-label':'Conta'});
 const close=()=>menu.close();
 menu.append(h('div',{class:'menu-heading'},S.me.name,h('button',{'aria-label':'Fechar',onclick:close},svg('<path d="M6 6l12 12M6 18 18 6"/>'))),
  h('a',{href:'#mais',onclick:close},'A viagem'),h('button',{onclick:()=>{close();$('#logout').click()}},'Sair da conta'));
 menu.addEventListener('click',e=>{if(e.target===menu)close()});
 const account=h('button',{class:'journey-user','aria-label':'Conta de '+S.me.name,onclick:()=>menu.showModal()},S.me.name.slice(0,1).toUpperCase());
 const banner=h('header',{class:'journey-head'+(['mais','viagem'].includes(key)?'':' compact')},h('div',null,back,h('a',{href:'#resumo',class:'trip-brand'},'Méribel'),account),
  h('small',null,copy[1]),h('h2',null,copy[0]),menu);
 target.append(banner);
 if(key==='mais')v.querySelector(':scope>.winter-back')?.classList.add('desktop-back');
 if(key==='tratar')v.querySelector('.individual')?.setAttribute('aria-live','polite');
 if(key==='mala'){
  const count=v.querySelector('.block-head span');
  if(count){const [n,total]=count.textContent.split('/').map(Number);if(total)count.textContent=n+' de '+total}
  v.querySelectorAll('.tick').forEach(t=>t.setAttribute('aria-pressed',String(t.classList.contains('on'))));
 }
 if(key==='plano'){
  for(const d of v.querySelectorAll('.day')){
   const form=d.querySelector('form'),label=form.previousElementSibling;
   const editor=h('details',{class:'plan-add'},h('summary',null,svg('<path d="M5 12h14M12 5v14"/>'),'Adicionar ao dia'),form);
   label.replaceWith(editor);
   if(!d.querySelector('.plan'))editor.open=true;
  }
 }
 if(key==='info'){
  const first=v.querySelector('section.block');
  if(first)first.classList.add('guide-house');
 }
}
const pages={};
const extras=kit({h,S,sb,load,run,render,stay,pages,toast});
function organize(view){
 const v=$("#v-"+view),find=s=>v.querySelector(s),all=s=>[...v.querySelectorAll(s)];
 if(view==='resumo')return;
 if(view!=='despesas')v.querySelector('.view-head')?.prepend(h('a',{href:'#mais',class:'winter-back'},'‹  Viagem'));
 const switcher=(names,groups,anchor,initial=0)=>{
  const nav=h('nav',{class:'winter-tabs','aria-label':'Secções'});
  function pick(i){
   pages[view]=i;
   groups.forEach((els,j)=>els.forEach(el=>{if(el)el.hidden=i!==j}));
   [...nav.children].forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)));
  }
  names.forEach((name,i)=>nav.append(h('button',{type:'button',onclick:()=>pick(i)},name)));
  anchor.before(nav);pick(pages[view]??initial);
 };
 const band=(label,title,sub)=>h('div',{class:'trip-band'},h('small',null,label),h('strong',null,title),h('span',null,sub));
 if(view==='despesas'){
  const {bal,paid}=balances(S.expenses,S.transfers,S.people,S.families),n=bal[S.me.family_id]||0;
  const summary=band(n>0?'A receber · família':n<0?'A pagar · família':'Contas em dia',eurC(Math.abs(n)),'Total do grupo   '+eurC(Object.values(paid).reduce((a,b)=>a+b,0)));
  const action=h('button',{class:'new-money',onclick:()=>editExpense()},'＋ Despesa');
  summary.append(action);find('.view-head').after(summary);

  const grid=find('.grid-2'),quick=find('.quick');
  const fast=h('details',{class:'rapid',open:!!S.quick.length},h('summary',null,'Entrada rápida · «45 jantar»'),quick);
  const add=h('div',{class:'expense-entry'},fast);
  grid.before(add);
  switcher(['Movimentos','Saldos e acertos'],[[add,grid.lastElementChild],[grid.firstElementChild]],add);
 }else if(view==='plano'){
  const days=all('.day');
  switcher(days.map(el=>el.querySelector('.dn').textContent),days.map(el=>[el]),find('.days'),Math.max(0,days.findIndex(el=>el.classList.contains('today'))));
  all('.winter-tabs button').forEach((btn,i)=>{
   const wd=days[i].querySelector('.day-top b').textContent;
   btn.prepend(h('small',null,wd.slice(0,3)));btn.setAttribute('aria-label',wd+', '+days[i].querySelector('.dn').textContent+' de janeiro');
  });
  for(const d of days){
   const f=d.querySelector('form');
   f.querySelector('input').placeholder='O que vamos fazer?';
   f.querySelector('input').setAttribute('aria-label','Novo plano');
   f.before(h('h4',null,'Adicionar ao dia'));
  }
 }else if(view==='viagem'){
  find('.stay').append(h('div',{class:'trip-grid'},h('a',{href:'#info'},svg(ICON.info),'Guia da casa'),h('a',{href:'#bus'},svg(ICON.bus),'Autocarros')));

  const grid=find('.grid-2');
  switcher(['Alojamento','Deslocações'],[[grid.firstElementChild],[grid.lastElementChild]],grid);
 }else if(view==='tratar'){
  const [header,legend,matrix,todos]=v.children;
  const personPicker=h('select',{'aria-label':'Ver preparativos de'},S.people.map(p=>h('option',{value:p.id},p.name)),h('option',{value:'all'},'Tabela do grupo'));
  personPicker.value=String(pages.who??S.me.id);
  const individual=h('div',{class:'individual'});
  const grid=matrix.querySelector('.matrix-wrap');
  const paint=()=>{
   const all=personPicker.value==='all';
   pages.who=personPicker.value;grid.hidden=!all;individual.hidden=all;
   if(all){individual.replaceChildren();return}
   const pid=S.people.find(p=>String(p.id)===personPicker.value)?.id;
   if(pid==null)return;
   const left=S.items.filter(i=>!['tratado','nao'].includes(statusOf(i,pid))).length;
   individual.replaceChildren(h('h3',null,left?left+' por tratar':'Tudo tratado',
    h('progress',{value:S.items.length-left,max:Math.max(1,S.items.length),'aria-label':'Preparativos concluídos'})),...S.items.map(item=>{
    const current=statusOf(item,pid);
    const status=h('select',{'aria-label':item.title,onchange:e=>setStatus(item,pid,e.target.value)},Object.entries(STATUS).map(([k,s])=>h('option',{value:k},s.t)));
    status.value=current;
    return h('div',{class:'row','data-state':current},h('button',{class:'t',onclick:()=>editItem(item)},item.title),status);
   }));
  };
  personPicker.onchange=paint;legend.replaceChildren(h('label',null,'Preparativos de ',personPicker));matrix.prepend(individual);paint();
  switcher(['Preparativos','Tarefas'],[[legend,matrix],[todos]],legend);
 }else if(view==='info'){
  const filter=h('input',{class:'guide-filter',type:'search',placeholder:'Pesquisar no guia','aria-label':'Pesquisar no guia'});
  const none=h('p',{hidden:true},'Sem resultados. Experimenta outra palavra.');
  find('.view-head').after(filter,none);
  const local=find('.grid-2');
  const label=h('h3',{class:'place-label'},'Na estância');
  const note=local.previousElementSibling;
  note.before(label);local.after(note);
  filter.oninput=()=>{
   const clean=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
   const term=clean(filter.value),parts=all('details.done-list,details.winter-fold');
   for(const d of parts){d.hidden=!clean(d.textContent).includes(term);d.open=!!term&&!d.hidden}
   none.hidden=!term||parts.some(d=>!d.hidden);
   label.hidden=note.hidden=!!term&&!local.querySelector('details:not([hidden])');
   const house=find('section.block');if(house)house.hidden=!!term&&!house.querySelector('details:not([hidden])');
  };
  all('.grid-2 .block').forEach(el=>{
   const title=el.querySelector('h3');if(!title)return;
   const d=h('details',{class:'winter-fold'},h('summary',null,title.textContent));
   title.remove();el.before(d);d.append(el);
  });
 }else if(view==='mala'){
  const who=h('select',{'aria-label':'Mala de',onchange:e=>{S.malaFor=S.people[e.target.selectedIndex].id;render()}},S.people.map(p=>h('option',{value:p.id},p.name)));
  who.value=String(S.malaFor);
  find('.chips').replaceWith(h('label',{class:'case-owner'},'Mala de',who));
  const plus=h('button',{class:'add-pack',onclick:()=>{const el=find('.add-row input');el.scrollIntoView({block:'center'});el.focus()}},'＋ Artigo');
  const pending=h('button',{class:'pack-filter',type:'button'},'Só o que falta');
  const doneMsg=h('p',{class:'packed',hidden:true},'Tudo na mala.');
  find('.bar').after(h('div',{class:'pack-tools'},pending,plus),doneMsg);
  pending.onclick=()=>{
   pages.missing=!pages.missing;filterPack();
  };
  function filterPack(){
   pending.setAttribute('aria-pressed',String(!!pages.missing));
   pending.textContent=pages.missing?'Mostrar tudo':'Só o que falta';
   for(const d of all('.winter-fold')){
    for(const row of d.querySelectorAll('.todo'))row.hidden=!!pages.missing&&!!row.querySelector('.tick.on');
    d.hidden=!!pages.missing&&!d.querySelector('.todo:not([hidden])');
    if(pages.missing&&!d.hidden)d.open=true;
   }
   doneMsg.hidden=!pages.missing||!!find('.winter-fold:not([hidden])');
  }
  const items=all('.pack-group');
  for(const group of items){
   const heading=group.querySelector('.day-h');
   const d=h('details',{class:'winter-fold'},h('summary',null,heading.textContent+' · '+group.querySelectorAll('.tick.on').length+'/'+group.querySelectorAll('.tick').length));
   const key='pack-'+heading.textContent;
   d.open=pages[key]??!!group.querySelector('.tick:not(.on)');
   d.ontoggle=()=>{pages[key]=d.open};heading.remove();group.before(d);d.append(group);
  }
  filterPack();
 }
}

/* ================= dialog ================= */
function openForm(title, fields, onSave, opts = {}) {
  const dlg = $("#dlg"), body = $("#dlg-body");
  const inputs = {};
  const rows = fields.map(f => {
    let el;
    if (f.type === "select") { el = h("select", null, f.options.map(([v, t]) => h("option", { value: v }, t))); el.value = f.value ?? ""; }
    else if (f.type === "textarea") { el = h("textarea", { rows: 3 }); el.value = f.value ?? ""; }
    else if (f.type === "check") { el = h("input", { type: "checkbox" }); el.checked = !!f.value; }
    else if (f.type === "people") {
      const sel = new Set(f.value || []);
      const count=h('span',{class:'selection-size','aria-live':'polite'});
      const toggle=h('button',{type:'button',class:'select-all',onclick:()=>{
        if(sel.size===S.people.length)sel.clear();else S.people.forEach(p=>sel.add(p.id));
        repaint();
      }});
      el=h('div',{class:'chips',role:'group','aria-label':f.label},S.people.map(p=>h('button',{type:'button',class:'chip',onclick:()=>{
        if(sel.has(p.id))sel.delete(p.id);else sel.add(p.id);repaint();
      }},p.name.split(' ')[0])));
      function repaint(){
        count.textContent=sel.size+' de '+S.people.length;
        toggle.textContent=sel.size===S.people.length?'Limpar':'Todos';
        S.people.forEach((p,i)=>{
          const on=sel.has(p.id),b=el.children[i];
          b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
        });
      }
      repaint();el.value=()=>[...sel];inputs[f.k]=el;
      return h('div',{class:'frow people-field'},h('div',{class:'flabel'},f.label,count,toggle),el);
    }
    else { el = h("input", { type: f.type || "text", inputmode: f.inputmode, step: f.step, placeholder: f.placeholder || "" }); el.value = f.value ?? ""; }
    inputs[f.k] = el;
    return h("label", { "data-field":f.k,class: "frow" + (f.type === "check" ? " fcheck" : "") }, h("span", { class: "flabel" }, f.label), el);
  });
  const get = () => Object.fromEntries(Object.entries(inputs).map(([k, el]) => [k, typeof el.value === "function" ? el.value() : el.type === "checkbox" ? el.checked : el.value.trim()]));
  const initial=JSON.stringify(get());
  const setCovered=on=>{for(const child of body.children)if(!child.classList.contains('discard'))child.inert=on};
  let pendingDiscard=false;
  let busy=false;
  const dismiss=()=>{
    if(busy)return;
    if(initial===JSON.stringify(get()))return dlg.close();
    if(pendingDiscard){body.querySelector('.discard button').click();return;}
    pendingDiscard=true;
    const prompt=h('div',{class:'discard',role:'alert'},h('strong',null,'Descartar alterações?'),
      h('button',{type:'button',onclick:()=>{prompt.remove();setCovered(false);pendingDiscard=false;close.focus({preventScroll:true})}},'Continuar a editar'),
      h('button',{type:'button',onclick:()=>dlg.close()},'Descartar'));
    body.append(prompt);setCovered(true);prompt.querySelector('button').focus({preventScroll:true});
  };
  dlg.oncancel=e=>{e.preventDefault();dismiss()};
  dlg.onclick=e=>{if(e.target===dlg)dismiss()};
  const close=h('button',{type:'button',class:'form-close','aria-label':'Fechar',onclick:dismiss},svg('<path d="M6 6l12 12M18 6 6 18"/>'));
  const save=h('button',{type:'submit',class:'form-save'},opts.saveText||'Guardar');
  const msg=h('p',{class:'form-note',role:'status'});
  const header=h('header',null,h('h3',{id:'editor-title',tabindex:'-1'},title),close);
  const stack=h('div',{class:'form-fields'},rows);
  const remove=opts.onDelete?h('button',{type:'button',class:'form-delete',onclick:()=>{
    if(confirm('Apagar este registo?'))execute(opts.onDelete);
  }},'Apagar'):null;
  const cancel=h('button',{type:'button',class:'form-cancel',onclick:dismiss},'Cancelar');
  body.replaceChildren(header,stack,msg,h('div',{class:'dlg-actions'},remove||cancel,save));
  dlg.setAttribute('aria-labelledby','editor-title');
  if(inputs.amount){
    inputs.amount.placeholder='0,00';inputs.descr.placeholder='Ex. Almoço em Morel';
    inputs.amount.parentElement.append(h('span',{class:'currency'},'€'));
    inputs.amount.previousElementSibling.textContent='Valor';
    inputs.descr.previousElementSibling.textContent='Descrição';
  }
  if(!fields.length)cancel.hidden=true;
  async function execute(fn){
    if(busy||pendingDiscard)return;
    busy=true;save.disabled=close.disabled=true;
    if(remove)remove.disabled=true;
    msg.textContent='';
    try{if(await fn())dlg.close()}
    catch{msg.textContent='Não foi possível confirmar. Verifica a ligação e o registo antes de repetir.'}
    finally{busy=false;save.disabled=close.disabled=false;if(remove)remove.disabled=false}
  }
  body.onsubmit=e=>{e.preventDefault();execute(()=>onSave(get()))};
  const viewport=window.visualViewport;
  const resize=()=>{
    dlg.style.setProperty('--visible-h',(viewport?.height||innerHeight)+'px');
    dlg.style.setProperty('--visible-bottom',Math.max(0,innerHeight-(viewport?.height||innerHeight)-(viewport?.offsetTop||0))+'px');
    if(stack.contains(document.activeElement))document.activeElement.scrollIntoView({block:'nearest'});
  };
  viewport?.addEventListener('resize',resize);
  viewport?.addEventListener('scroll',resize);
  dlg.addEventListener('close',()=>{viewport?.removeEventListener('resize',resize);viewport?.removeEventListener('scroll',resize)},{once:true});
  resize();dlg.showModal();
  header.firstChild.focus({preventScroll:true});stack.scrollTop=0;
}
const peopleOpts = (blank) => [...(blank ? [["", blank]] : []), ...S.people.map(p => [p.id, p.name])];
const adultOpts = () => S.people.filter(p => p.adult).map(p => [p.id, p.name]);
const toLocalInput = iso => { if (!iso) return ""; const d = new Date(iso); return `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };

/* ================= shared bits ================= */
const head = (title, sub, ...right) => {
  const i = VIEWS.findIndex(([k]) => k === S.view);
  return h("div", { class: "view-head" },
    h("div", { class: "vh-top" }, h("span", { class: "lbl" }, `${pad(i + 1)} / ${pad(VIEWS.length)}`), h("span", { class: "lbl" }, `Méribel 2027 · ${tripShort()}`)),
    h("div", { class: "vh-row" }, h("h2", { class: "display-s" }, h("span", { class: "ln" }, h("span", null, title))), h("div", { class: "head-r" }, sub ? h("p", null, sub) : null, ...right)));
};
const empty = t => h("p", { class: "empty" }, t);
function splitLabel(e) {
  const n = e.split.length, all = S.people.length;
  const fams = [...new Set(S.people.filter(p => e.split.includes(p.id)).map(p => p.family_id))];
  const whole = fams.every(f => famMembers(f).every(p => e.split.includes(p.id)));
  let who = n === all ? "Todos" : whole ? fams.map(f => family(f).name.split(" ")[0]).join(", ") : S.people.filter(p => e.split.includes(p.id)).map(p => p.name.split(" ")[0]).join(", ");
  if (n !== all && S.people.length - n <= 2 && n > 3) who = "Todos menos " + S.people.filter(p => !e.split.includes(p.id)).map(p => p.name.split(" ")[0]).join(" e ");
  return e.mode === "familias" ? `${who} · por família` : `${who} · ${n} ${n === 1 ? "pessoa" : "pessoas"}`;
}

/* quick entry bar, shared by Resumo and Despesas */
function quickBar() {
  const inp = h("input", { type: "text", enterkeyhint: "go", autocomplete: "off", placeholder: "Ex. 45 jantar" });
  const prev = h("div", { class: "qprev-wrap" });
  const form = h("form", { class: "quick-row", autocomplete: "off", onsubmit: e => { e.preventDefault(); S.quick = parseQuick(inp.value, S.people, S.me.id); if (!S.quick.length) toast("Começa por um valor, ex.: 40 supermercado"); drawQuick(prev, inp); } },
    inp, h("button", { class: "pill sm", type: "submit" }, "Rever"));
  drawQuick(prev, inp);
  return h("div", { class: "quick" },
    h("div", { class: "quick-label" }, h("span", null, "Nova despesa"), h("button", { type: "button", class: "link small", onclick: quickHelp }, "Como escrever")),
    form, prev);
}
function quickHelp() {
  openForm("Como escrever despesas", [], async () => true, { saveText: "Percebi", noFocus: true });
  $("#dlg-body .form-fields").append(h("div", { class: "help" },
    h("p", null, "Escreve o valor e o que foi. Várias de uma vez, separadas por vírgulas."),
    h("ul", null,
      h("li", null, h("code", null, "120 sherpa"), " — pagaste tu, dividido por todos"),
      h("li", null, h("code", null, "45 jantar pago pelo miguel"), " — quem pagou"),
      h("li", null, h("code", null, "300 aulas só miguel e daniel"), " — só essas famílias"),
      h("li", null, h("code", null, "80 gasolina sem josé"), " — todos menos ele"),
      h("li", null, h("code", null, "60 portagens por família"), " — partes iguais por família"),
      h("li", null, h("code", null, "90 copos só adultos"), " · ", h("code", null, "25 lanches crianças"))),
    h("p", { class: "muted small" }, "Dizer o nome do Miguel ou do Daniel inclui a família toda. Antes de registar podes sempre corrigir quem pagou e quem divide.")));
}
function drawQuick(box, inp) {
  box.replaceChildren();
  if (!S.quick.length) return;
  box.append(h("div", { class: "qprev" },
    S.quick.map((q, i) => {
      const payer = h("select", { "aria-label": "Quem pagou" }, adultOpts().map(([v, t]) => h("option", { value: v }, "pagou " + t.split(" ")[0]))); payer.value = q.paid_by; payer.onchange = () => q.paid_by = payer.value;
      const cat = h("select", { "aria-label": "Categoria" }, CATS.map(c => h("option", null, c))); cat.value = q.cat; cat.onchange = () => q.cat = cat.value;
      const mode = h("button", { type: "button", class: "chip sm" + (q.mode === "familias" ? " on" : ""), onclick: () => { q.mode = q.mode === "familias" ? "pessoas" : "familias"; drawQuick(box, inp); } }, "por família");
      const ppl = h("div", { class: "chips sm" }, S.people.map(p => h("button", { type: "button", class: "chip sm" + (q.split.includes(p.id) ? " on" : ""), onclick: () => { q.split = q.split.includes(p.id) ? q.split.filter(x => x !== p.id) : [...q.split, p.id]; drawQuick(box, inp); } }, p.name.split(" ")[0])));
      const share = q.split.length ? (q.mode === "familias" ? eur.format(q.amount / new Set(S.people.filter(p => q.split.includes(p.id)).map(p => p.family_id)).size) + "/família" : eur.format(q.amount / q.split.length) + "/pessoa") : "ninguém selecionado";
      return h("div", { class: "qcard" },
        h("div", { class: "qtop" }, h("b", { class: "num" }, eur.format(q.amount)), h("input", { class: "qdesc", value: q.descr, oninput: e => q.descr = e.target.value }), h("button", { class: "x", type: "button", "aria-label": "Tirar", onclick: () => { S.quick.splice(i, 1); drawQuick(box, inp); } }, "×")),
        h("div", { class: "qmeta" }, payer, cat, mode, h("span", { class: "muted small num" }, share)), ppl);
    }),
    h("div", { class: "qactions" },
      h("button", { class: "pill", type: "button", onclick: () => saveQuick(box, inp) }, S.quick.length === 1 ? "Registar despesa" : `Registar ${S.quick.length} despesas`),
      h("button", { class: "link", type: "button", onclick: () => { S.quick = []; drawQuick(box, inp); } }, "Cancelar"))));
}
async function saveQuick(box, inp) {
  if (S.quick.some(q => !q.split.length)) return toast("Há uma despesa sem ninguém a dividir");
  const rows = S.quick.map(q => ({ amount: q.amount, descr: q.descr || q.cat, cat: q.cat, paid_by: q.paid_by, split: q.split, mode: q.mode, date: ymd(TODAY()), created_by: S.me.id }));
  if (await run(sb.from("trip_expenses").insert(rows), rows.length === 1 ? "Despesa registada" : `${rows.length} despesas registadas`)) { S.quick = []; inp.value = ""; drawQuick(box, inp); await load("expenses"); render(); }
}

/* ================= RESUMO ================= */
function nextBus(){
  const el=document.getElementById("next-bus");
  if(el&&!document.hidden&&S.view==="resumo"){
    const now=new Date(),d=schedule(homebound,now).list[0];
    el.textContent=d?d.time:'—';
    const departure=$('#cover-departure');
    if(departure)departure.textContent=d?(d.tomorrow?'Amanhã ':'')+d.time:'Horários';
    document.querySelector('#bus-sign').textContent=d?'Linha C · '+d.sign:'Horário indisponível';
    const wait=document.querySelector('#bus-wait');
    if(wait)wait.textContent=!d?'Horários':d.tomorrow?'Amanhã':d.wait===0?'Agora':d.wait>90?'Hora local':'Daqui a '+d.wait+' min';
  }
}
setInterval(nextBus,10000);
document.addEventListener("visibilitychange",nextBus);
function goldenCover(){
  const sun=svg('<path d="M1 51h98M22 58h56M31 51a19 19 0 0 1 38 0"/>'+
    Array.from({length:17},(_,i)=>'<path transform="rotate('+(i*10-80)+' 50 51)" d="M50 27V'+(i%2?12:3)+'"/>').join(''),'gold-sun');
  sun.setAttribute('viewBox','0 0 100 60');
  const menu=h('dialog',{class:'gold-menu launch','aria-label':'Menu da viagem'});
  const close=()=>menu.close();
  menu.addEventListener('click',e=>{
    if(e.target!==menu)return;
    const box=menu.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)close();
  });
  menu.append(h('div',{class:'menu-heading'},'Menu',
    h('button',{type:'button','aria-label':'Fechar menu',onclick:close},svg('<path d="M6 6l12 12M6 18 18 6"/>'))),
    ...[['montanha','Mapa e grupo'],['bus','Autocarros'],['plano','Plano diário'],['viagem','Alojamento e transfer'],['info','Guia da estadia'],['tratar','Preparativos e tarefas'],['mala','A minha mala'],['despesas','Despesas'],['mais','Toda a viagem']].map(([key,label])=>
    h('a',{href:'#'+key,onclick:()=>{close();if(key==='montanha')ski.requestGroup();if(key==='plano')delete pages.plano;if(key==='viagem')pages.viagem=0}},svg(ICON[key]),label,h('span',null,'›'))));
  menu.querySelector('.menu-heading').after(h('button',{class:'kit-link',onclick:()=>{close();extras.tools()}},'Na montanha · SOS e guia offline'));
  const before=ymd(TODAY())<trip().start;
  const after=ymd(TODAY())>trip().end;
  return h('section',{class:'gold-cover','aria-label':'Méribel, Les 3 Vallées'},
    h('div',{class:'gold-head'},h('small',null,'Les 3 Vallées'),
      h('button',{type:'button','aria-label':'Abrir menu',onclick:()=>menu.showModal()},svg('<path d="M1 9h22M7 15h16"/>'))),
    h('div',{class:'gold-title'},sun,h('h1',null,'Méribel'),h('small',null,'6 — 11 janeiro 2027')),
    h('div',{class:'gold-actions'},
      h('a',{href:'#bus',class:'gold-bus','aria-label':'Autocarros de regresso, ver horários'},svg(ICON.bus),'Chaudanne',svg('<path d="M2 12h20m-7-7 7 7-7 7"/>','gold-arrow'),'Altitude 1600',h('b',{id:'cover-departure'},'Horários')),
      h('a',{href:'#montanha',class:'gold-map',onclick:()=>ski.requestGroup()},svg('<path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17"/>'),'Mapa e grupo'),
      h('button',{type:'button',class:'gold-down',onclick:()=>window.scrollTo({top:$('.snow-front').getBoundingClientRect().top+scrollY-4,behavior:'instant'})},before?'Preparar a viagem':after?'Resumo da viagem':'Ver o dia de hoje',svg('<path d="m5 9 7 7 7-7"/>'))),
    menu);
}
function renderResumo() {
  const v = $("#v-resumo"), t = trip(), st = stay();
  const days = Math.round((parseYmd(t.start) - TODAY()) / 864e5);
  const { bal, paid } = balances(S.expenses, S.transfers, S.people, S.families);
  const total = Object.values(paid).reduce((a, b) => a + b, 0);
  const myBal = bal[S.me.family_id] || 0;
  const pending = S.items.reduce((a, it) => a + S.people.filter(p => ["falta", "decidir"].includes(statusOf(it, p.id))).length, 0);
  const cells = S.items.length * S.people.length || 1;
  const done = S.items.reduce((a, it) => a + S.people.filter(p => ["tratado", "nao"].includes(statusOf(it, p.id))).length, 0);

  const cover = h("div",{class:"snow-front"},
    h("div",{class:"snow-title"},h("div",null,h("small",null,"Les 3 Vallées   /   6 – 11 jan 2027"),h("h2",null,"Méribel")),h("span",null,days===1?"Falta 1 dia":days>0?"Faltam "+days+" dias":days>=-5?"Dia "+(1-days):"Regresso")),
    h("a",{class:"snow-panorama",href:"#montanha"},h("small",null,"Morel     /     Savoie"),h("strong",null,"Mapa das pistas ›"),h("span",null,"Localização do grupo e GPS")),
    h("a",{class:"snow-bus",href:"#bus"},h("b",null,"C"),h("div",null,h("p",null,"Chaudanne → Altitude 1600"),h("strong",{id:"next-bus"},busText(homebound)),h("p",null,"Horário previsto · Ver autocarros ›")),h("span",null,"›")),
    h("section",{class:"gd"},"A consultar pistas e meteorologia…"),
    h("div",{class:"snow-links"},h("a",{href:"#plano"},"Plano diário"),h("a",{href:"#viagem"},"Alojamento"),h("a",{href:"#info"},"Guia"),h("a",{href:"#mala"},"Mala")));
  if(!winter){
  const kpis = h("div", { class: "kpis" },
    kpi("Gasto pelo grupo", eurC(total), `${eurC(Math.round(total / S.people.length))} por pessoa`, "#despesas"),
    kpi(S.me.family_id === S.me.id && famMembers(S.me.family_id).length > 1 ? "Saldo da tua família" : "O teu saldo", (myBal > 0 ? "+" : "") + eurC(myBal), myBal > 0 ? "o grupo deve-te" : myBal < 0 ? "deves ao grupo" : "tudo certo", "#despesas", myBal > 0 ? "good" : myBal < 0 ? "bad" : ""),
    kpi("Coisas a tratar", String(pending), `${Math.round(done / cells * 100)}% resolvido`, "#tratar", pending ? "warn" : "good"),
    kpi("Tarefas abertas", String(S.todos.filter(x => !x.done).length), "do grupo", "#tratar"));

  // what my family still needs
  const mine = famMembers(S.me.family_id);
  const myRows = S.items.map(it => ({ it, open: mine.filter(p => ["falta", "decidir"].includes(statusOf(it, p.id))) })).filter(r => r.open.length);
  const mineBlock = h("div", { class: "block" },
    h("div", { class: "block-head" }, h("h3", null, mine.length > 1 ? "O que falta à tua família" : "O que te falta"), h("a", { href: "#tratar", class: "link small" }, "Ver tudo")),
    myRows.length ? h("div", { class: "list" }, myRows.map(({ it, open }) => h("div", { class: "row" },
      h("span", { class: "t" }, it.title, it.owner ? h("span", { class: "muted small" }, ` · trata ${pname(it.owner)}`) : null),
      h("span", { class: "tags" }, open.map(p => h("span", { class: "tag " + statusOf(it, p.id) }, mine.length > 1 ? p.name.split(" ")[0] : STATUS[statusOf(it, p.id)].t)))))) : empty("Está tudo tratado."));

  const todos = S.todos.filter(x => !x.done).slice(0, 6);
  const todoBlock = h("div", { class: "block" },
    h("div", { class: "block-head" }, h("h3", null, "Próximas tarefas"), h("a", { href: "#tratar", class: "link small" }, "Gerir")),
    todos.length ? h("div", { class: "list" }, todos.map(todoRow)) : empty("Sem tarefas abertas."));

  const recent = S.expenses.slice(0, 5);
  const expBlock = h("div", { class: "block" },
    h("div", { class: "block-head" }, h("h3", null, "Últimas despesas"), h("a", { href: "#despesas", class: "link small" }, "Ver saldos")),
    recent.length ? h("div", { class: "list" }, recent.map(expRow)) : empty("Ainda não há despesas."));

  v.replaceChildren(cover,h("div", { class: "sec-title" }, h("h2", null, "Ponto de situação"), h("span", { class: "lbl" }, cap(F.day.format(TODAY())))), quickBar(), kpis, h("div", { class: "grid-2" }, mineBlock, h("div", { class: "stack" }, todoBlock, expBlock)));
  }else{
    v.replaceChildren(cover);
    const hero=cover.querySelector('.snow-panorama'),bus=cover.querySelector('.snow-bus');
    const title=cover.querySelector('.snow-title');
    hero.remove();
    v.prepend(goldenCover());
    const before=days>0,after=ymd(TODAY())>t.end;
    const date=before?t.start:after?t.end:ymd(TODAY());
    const order=Object.keys(SLOTS),plans=S.plan.filter(x=>x.date===date).sort((a,b)=>order.indexOf(a.slot)-order.indexOf(b.slot));
    const pack=S.packing.filter(i=>i.owner?i.owner===S.me.id:!i.kids_only||!S.me.adult);
    const packed=new Set(S.packDone.filter(d=>d.person_id===S.me.id).map(d=>d.item_id));
    const left=pack.filter(x=>!packed.has(x.id)).length;
    const pendingMe=S.items.filter(i=>!['tratado','nao'].includes(statusOf(i,S.me.id)));
    const taskCount=S.todos.filter(x=>!x.done).length;
    const jump=(key,label,value,fn)=>h('a',{href:'#'+key,onclick:fn},svg(key==='viagem'&&label!=='Deslocações'?'<path d="M3 11l9-8 9 8v10H3zM9 21v-7h6v7"/>':ICON[key]),h('span',null,label,h('small',null,value)),h('b',null,'›'));
    const planLink=jump('plano',before?'Dia da chegada':'Plano de hoje',plans.map(x=>x.title).join(' · ')||'Ver plano e adicionar atividades',()=>{delete pages.plano});
    const moneyLink=jump('despesas','Saldo da família',myBal?eurC(Math.abs(myBal))+(myBal>0?' a receber':' a pagar'):'Contas em dia',()=>{pages.despesas=1});
    const prepLink=jump('tratar','Os meus preparativos',pendingMe.length?pendingMe.length+' por tratar':'Tudo tratado',()=>{pages.who=S.me.id;pages.tratar=0});
    const packLink=jump('mala','A minha mala',!pack.length?'Adicionar artigos':left?left+' em falta':'Mala pronta',()=>{S.malaFor=S.me.id;pages.missing=!!left});
    const travelLink=jump('viagem','Deslocações','Ver voos e transfer',()=>{pages.viagem=1});
    const taskLink=jump('tratar','Tarefas do grupo',taskCount?taskCount+' em aberto':'Tudo feito',()=>{pages.tratar=1});
    const daily=h('section',{class:'brief'},h('small',null,before?'6 — 11 janeiro':after?'Méribel':cap(F.day.format(TODAY()))),
      h('h2',null,before?(days===1?'Partimos amanhã':'Faltam '+days+' dias'):after?'Fim da viagem':'Hoje em Méribel'),
      ...(before?[prepLink,packLink,travelLink,planLink]:after?[travelLink]:[planLink,jump('montanha','Planear percurso','Amigos, pistas e restaurantes',()=>ski.requestRoute())]));
    cover.prepend(daily);
    title.remove();
    bus.replaceChildren(
     h('div',{class:'return-route'},h('small',null,svg(ICON.bus),'Regresso a casa'),h('p',null,'Chaudanne → Altitude 1600'),h('span',{id:'bus-sign'})),
     h('div',{class:'return-clock'},h('strong',{id:'next-bus'}),h('small',{id:'bus-wait'}))
    );
    nextBus();
    const quick=cover.querySelector('.snow-links');

    const account=h('button',{class:'edition-logout',type:'button',onclick:()=>$('#logout').click()},pname(S.me.id)+' · Sair');
    const essentials=h('section',{class:'brief secondary'},h('h3',null,'A estadia'),
      jump('viagem',st.name||'Alojamento','Morada e informações da casa',()=>{pages.viagem=0}),
      jump('info','Guia local','Forfait, estância e contactos'),
      ...(!before&&!after?[travelLink,packLink]:[]));
    const group=h('section',{class:'brief secondary'},h('h3',null,'O grupo'),moneyLink,taskLink,
      h('button',{type:'button',class:'add-money',onclick:()=>editExpense()},'Adicionar despesa'));
    daily.after(h('section',{class:'brief secondary'},h('h3',null,'Na montanha'),extras.shortcuts()));
    if(!before&&!after)cover.querySelector('.gd').after(daily.nextElementSibling);
    quick.remove();cover.append(essentials);if(!after)cover.append(group);else daily.append(moneyLink,taskLink,group.lastElementChild);
    if(before||after)cover.append(bus,cover.querySelector('.gd'));
    v.append(account);
  }
  stopGuide=homeGuide(cover.querySelector(".gd"));
}
function kpi(label, value, sub, href, tone) {
  return h("a", { class: "kpi " + (tone || ""), href }, h("span", { class: "kl" }, label), h("b", { class: "kv num" }, value), h("span", { class: "ks" }, sub));
}

/* ================= TRATAR ================= */
function renderTratar() {
  const v = $("#v-tratar");
  const legend = h("div", { class: "legend" }, Object.entries(STATUS).map(([k, s]) => h("span", { class: "lg" }, h("i", { class: "cell " + k }, s.s), s.t)));
  const fams = S.families;
  const table = h("table", { class: "matrix" },
    h("thead", null,
      h("tr", { class: "fam-row" }, h("th", { rowspan: 2, class: "it-h" }, "O quê"), fams.map(f => { const m = famMembers(f.id); return m.length > 1 ? h("th", { colspan: m.length, class: "fam" }, f.name.split(" ")[0]) : h("th", { rowspan: 2, class: "fam solo" }, m[0].name.split(" ")[0]); })),
      h("tr", null, fams.flatMap(f => famMembers(f.id).length > 1 ? famMembers(f.id).map((p, i) => h("th", { class: "p" + (i === 0 ? " first" : "") + (p.adult ? "" : " kid") }, p.name.split(" ")[0])) : []))),
    h("tbody", null, S.items.map(it => {
      const st = S.people.map(p => statusOf(it, p.id));
      const need = st.filter(s => s === "falta" || s === "tratado").length, ok = st.filter(s => s === "tratado").length;
      return h("tr", null,
        h("th", { class: "it" }, h("div", { class: "it-in" },
          h("button", { class: "it-title", type: "button", onclick: () => editItem(it) }, it.title, it.optional ? h("span", { class: "opt" }, "opcional") : null),
          h("span", { class: "it-meta" }, it.owner ? `Trata: ${pname(it.owner)}` : "Ninguém a tratar", " · ", need ? `${ok}/${need}` : "—",
            st.includes("falta") ? h("button", { class: "link small", type: "button", onclick: () => allDone(it) }, "Marcar tratado") : null),
          need ? h("i", { class: "bar" }, h("i", { style: `width:${ok / need * 100}%` })) : null)),
        fams.flatMap(f => famMembers(f.id).map((p, i) => {
          const s = statusOf(it, p.id);
          return h("td", { class: i === 0 ? "first" : "" }, h("button", { type: "button", class: "cell " + s, title: `${p.name}: ${STATUS[s].t}`, "aria-label": `${it.title}, ${p.name}: ${STATUS[s].t}`, onclick: () => setStatus(it, p.id, NEXT_STATUS[s]) }, STATUS[s].s));
        })));
    })));
  const addIn = h("input", { placeholder: "Novo preparativo" });
  const addForm = h("form", { class: "add-row", onsubmit: async e => { e.preventDefault(); const t = addIn.value.trim(); if (!t) return; if (await run(sb.from("trip_items").insert({ title: t, sort: S.items.length + 1, optional: true }))) { addIn.value = ""; await load("items"); render(); } } }, addIn, h("button", { class: "pill sm", type: "submit" }, "Adicionar"));

  const todoIn = h("input", { placeholder: "Nova tarefa" });
  const todoOwner = h("select", { "aria-label": "Responsável" }, peopleOpts("Ninguém").filter(([id]) => !id || person(id).adult).map(([v, t]) => h("option", { value: v }, t.split(" ")[0])));
  const todoForm = h("form", { class: "add-row", onsubmit: async e => { e.preventDefault(); const t = todoIn.value.trim(); if (!t) return; if (await run(sb.from("trip_todos").insert({ title: t, owner: todoOwner.value || null }))) { todoIn.value = ""; await load("todos"); render(); } } }, todoIn, todoOwner, h("button", { class: "pill sm", type: "submit" }, "Adicionar"));
  const open = S.todos.filter(x => !x.done), closed = S.todos.filter(x => x.done);

  v.replaceChildren(
    head("A tratar", "Organiza o que falta antes da partida."),
    legend,
    h("div", { class: "block flush" }, h("div", { class: "matrix-wrap" }, table), addForm),
    h("div", { class: "block" }, h("div", { class: "block-head" }, h("h3", null, "Tarefas do grupo"), h("span", { class: "muted small" }, `${open.length} abertas`)),
      todoForm, open.length ? h("div", { class: "list" }, open.map(todoRow)) : empty("Sem tarefas abertas."),
      closed.length ? h("details", { class: "done-list" }, h("summary", null, `${closed.length} feitas`), h("div", { class: "list" }, closed.map(todoRow))) : null));
}
async function setStatus(it, pid, status) {
  const row = { item_id: it.id, person_id: pid, status, updated_by: S.me.id, updated_at: new Date().toISOString() };
  const i = S.status.findIndex(s => s.item_id === it.id && s.person_id === pid);
  const old=S.status[i];
  if (i >= 0) S.status[i] = row; else S.status.push(row);
  render();
  if(!await run(sb.from("trip_item_status").upsert(row))){const index=S.status.indexOf(row);if(index>=0){if(old)S.status[index]=old;else S.status.splice(index,1);render()}}
}
async function allDone(it) {
  const rows = S.people.filter(p => statusOf(it, p.id) === "falta").map(p => ({ item_id: it.id, person_id: p.id, status: "tratado", updated_by: S.me.id, updated_at: new Date().toISOString() }));
  if (await run(sb.from("trip_item_status").upsert(rows), `${it.title}: tratado para ${rows.length}`)) { await load("status"); render(); }
}
function editItem(it) {
  openForm(it.title, [
    { k: "title", label: "Nome", value: it.title },
    { k: "owner", label: "Quem trata", type: "select", options: peopleOpts("Ninguém").filter(([id]) => !id || person(id).adult), value: it.owner || "" },
    { k: "optional", label: "Opcional (nem todos precisam)", type: "check", value: it.optional },
    { k: "note", label: "Notas", type: "textarea", value: it.note || "" },
  ], async d => {
    if (!d.title) return toast("Falta o nome"), false;
    const ok = await run(sb.from("trip_items").update({ title: d.title, owner: d.owner || null, optional: d.optional, note: d.note || null }).eq("id", it.id));
    if (ok) { await load("items"); render(); }
    return ok;
  }, { onDelete: async () => { const ok = await run(sb.from("trip_items").delete().eq("id", it.id), "Apagado"); if (ok) { await load("items"); render(); } return ok; } });
}
function todoRow(x) {
  return h("div", { class: "row todo" + (x.done ? " done" : "") },
    h("button", { type: "button", class: "tick" + (x.done ? " on" : ""), "aria-label": x.done ? "Reabrir" : "Feito", onclick: async () => { const old=x.done;x.done=!old;render();if(!await run(sb.from("trip_todos").update({ done: x.done, done_at: x.done ? new Date().toISOString() : null }).eq("id", x.id))){x.done=old;render()} } }, svg('<path d="m6 12.5 4 4 8-9"/>')),
    h("button", { type: "button", class: "t plain", onclick: () => editTodo(x) }, x.title),
    h("span", { class: "muted small" }, [x.owner ? pname(x.owner) : null, x.due ? F.short.format(parseYmd(x.due)) : null].filter(Boolean).join(" · ")));
}
function editTodo(x) {
  openForm("Tarefa", [
    { k: "title", label: "O quê", value: x.title },
    { k: "owner", label: "Quem", type: "select", options: peopleOpts("Ninguém").filter(([id]) => !id || person(id).adult), value: x.owner || "" },
    { k: "due", label: "Até quando", type: "date", value: x.due || "" },
  ], async d => {
    const ok = await run(sb.from("trip_todos").update({ title: d.title || x.title, owner: d.owner || null, due: d.due || null }).eq("id", x.id));
    if (ok) { await load("todos"); render(); } return ok;
  }, { onDelete: async () => { const ok = await run(sb.from("trip_todos").delete().eq("id", x.id)); if (ok) { await load("todos"); render(); } return ok; } });
}

/* ================= DESPESAS ================= */
function renderDespesas() {
  const v = $("#v-despesas");
  const { bal, paid, cost } = balances(S.expenses, S.transfers, S.people, S.families);
  const total = Object.values(paid).reduce((a, b) => a + b, 0);
  const mineFirst=p=>p.from===S.me.family_id||p.to===S.me.family_id;
  const plan=settle(bal).sort((a,b)=>Number(mineFirst(b))-Number(mineFirst(a)));

  const balBlock = h("div", { class: "block" },
    h("div", { class: "block-head" }, h("h3", null, "Saldos por família"), h("span", { class: "muted small num" }, `Total ${eurC(total)}`)),
    h("div", { class: "bal-list" }, S.families.map(f => {
      const b = bal[f.id] || 0, max = Math.max(1, ...Object.values(bal).map(Math.abs));
      return h("div", { class: "bal" + (f.id === S.me.family_id ? " me" : "") },
        h("div", { class: "bal-n" }, h("b", null, famLabel(f.id)), h("span", { class: "muted small num" }, `pagou ${eurC(paid[f.id] || 0)} · gastou ${eurC(cost[f.id] || 0)}`)),
        h("div", { class: "bal-bar" }, h("i", { class: b >= 0 ? "pos" : "neg", style: `width:${Math.abs(b) / max * 50}%` })),
        h("b", { class: "num bal-v " + (b > 0 ? "good" : b < 0 ? "bad" : "") }, (b > 0 ? "+" : "") + eurC(b)));
    })));

  const settleBlock = h("div", { class: "block dark" },
    h("div", { class: "block-head" }, h("h3", null, "Para acertar"), h("span", { class: "small dim" }, plan.length ? `${plan.length} ${plan.length === 1 ? "transferência" : "transferências"}` : "")),
    plan.length ? h("div", { class: "list" }, plan.map(p => h("div", { class: mineFirst(p)?"row personal-payment":"row" },
      h("span", { class: "t inline" }, h("b", null, family(p.from).name.split(" ")[0]), " paga a ", h("b", null, family(p.to).name.split(" ")[0])),
      h("b", { class: "num" }, eurC(p.cents)),
      h("button", { class: "pill sm light", type: "button", onclick: () => markPaid(p) }, "Já pagou")))) : h("p", { class: "dim" }, S.expenses.length ? "Está tudo acertado." : "Quando houver despesas, aparece aqui quem paga a quem, com o mínimo de transferências."));

  // weights
  const weights = h("details", { class: "block weights" }, h("summary", null, h("h3", null, "Como se divide"), h("span", { class: "muted small" }, "Peso de cada pessoa nas despesas “por pessoa”")),
    h("p", { class: "muted small" }, "1 = paga uma parte inteira. Põe 0,5 se as crianças pagarem meia parte, ou 0 se não entrarem. Despesas “por família” dividem-se em partes iguais por família."),
    h("div", { class: "w-grid" }, S.people.map(p => {
      const sel = h("select", { "aria-label": `Peso de ${p.name}` }, ["1", "0.75", "0.5", "0.25", "0"].map(w => h("option", { value: w }, w.replace(".", ",")))); sel.value = String(+p.weight);
      sel.onchange = async () => { if (await run(sb.from("trip_people").update({ weight: +sel.value }).eq("id", p.id), `${p.name}: peso ${sel.value.replace(".", ",")}`)) { await load("people"); render(); } };
      return h("label", { class: "w" }, h("span", null, p.name.split(" ")[0], p.adult ? "" : h("span", { class: "muted small" }, " criança")), sel);
    })));

  // categories
  const byCat = {};
  S.expenses.forEach(e => byCat[e.cat] = (byCat[e.cat] || 0) + Math.round(e.amount * 100));
  const catMax = Math.max(1, ...Object.values(byCat));
  const catBlock = Object.keys(byCat).length ? h("div", { class: "block" }, h("h3", null, "Por categoria"),
    h("div", { class: "cats" }, Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([c, v]) => h("div", { class: "catrow" }, h("span", null, c), h("i", { class: "cbar" }, h("i", { style: `width:${v / catMax * 100}%` })), h("b", { class: "num" }, eurC(v)))))) : null;

  // list
  const filters = ["todas", "minhas", ...CATS.filter(c => S.expenses.some(e => e.cat === c))];
  if(!filters.includes(S.expFilter))S.expFilter="todas";
  const list = S.expenses.filter(e => S.expFilter === "todas" ? true : S.expFilter === "minhas" ? person(e.paid_by)?.family_id === S.me.family_id || e.split.some(id => person(id)?.family_id === S.me.family_id) : e.cat === S.expFilter);
  const byDate = {};
  list.forEach(e => (byDate[e.date] ||= []).push(e));
  const filter=h('select',{class:'expense-filter','aria-label':'Filtrar movimentos',onchange:e=>{S.expFilter=e.target.value;render()}},
    filters.map(f=>h('option',{value:f},f==='todas'?'Todos':f==='minhas'?'Da minha família':f)));
  filter.value=S.expFilter;
  const listBlock = h("div", { class: "block" },
    h("div", { class: "block-head" }, h("h3", null, "Movimentos"),filter),
    list.length ? Object.entries(byDate).map(([d, es]) => h("div", { class: "day-group" }, h("p", { class: "day-h" }, cap(F.day.format(parseYmd(d)))), h("div", { class: "list" }, es.map(expRow)))) : empty(S.expenses.length?"Sem movimentos neste filtro.":"Toca em + Despesa para registar a primeira."),
    S.transfers.length ? h("details", { class: "done-list" }, h("summary", null, `${S.transfers.length} ${S.transfers.length === 1 ? "acerto registado" : "acertos registados"}`),
      h("div", { class: "list" }, S.transfers.map(t => h("div", { class: "row" }, h("span", { class: "t" }, `${family(t.from_family).name.split(" ")[0]} → ${family(t.to_family).name.split(" ")[0]}`, h("span", { class: "muted small" }, " · " + F.short.format(parseYmd(t.date)))),
        h("b", { class: "num" }, eur.format(t.amount)),
        h("button", { class: "link small danger", type: "button", onclick: async () => { if (await run(sb.from("trip_transfers").delete().eq("id", t.id), "Acerto apagado")) { await load("transfers"); render(); } } }, "Anular"))))) : null);

  v.replaceChildren(head("Despesas", ""), quickBar(),
    h("div", { class: "grid-2" }, h("div", { class: "stack" }, settleBlock, balBlock, catBlock, weights), listBlock));
}
function expRow(e) {
  return h("button", { type: "button", class: "row exp", onclick: () => editExpense(e) },
    h("span", { class: "cat-dot", "data-c": e.cat }, e.cat.slice(0, 1)),
    h("span", { class: "t" }, h("b", null, e.descr), h("span", { class: "muted small" }, `${pname(e.paid_by)} pagou · ${splitLabel(e)}`)),
    h("b", { class: "num" }, eur.format(e.amount)));
}
function editExpense(e) {
  const creating=!e;
  if(creating)e={amount:'',descr:'',cat:'Outros',paid_by:S.me.id,date:ymd(TODAY()),split:S.people.map(p=>p.id)};
  openForm(creating?'Nova despesa':'Editar despesa', [
    { k: "amount", label: "Valor (€)", type: "text", inputmode: "decimal", value: String(e.amount).replace(".", ",") },
    { k: "descr", label: "O quê", value: e.descr },
    { k: "cat", label: "Categoria", type: "select", options: CATS.map(c => [c, c]), value: e.cat },
    { k: "paid_by", label: "Quem pagou", type: "select", options: adultOpts(), value: e.paid_by },
    { k: "date", label: "Data", type: "date", value: e.date },
    { k: "familias", label: "Dividir em partes iguais por família", type: "check", value: e.mode === "familias" },
    { k: "split", label: "Quem divide", type: "people", value: e.split },
  ], async d => {
    const raw=d.amount.trim();
    const amount=/^\d+(?:[.,]\d{1,2})?$/.test(raw)?Number(raw.replace(',','.')):0;
    if (!(amount > 0)) return toast("Indica um valor positivo, por exemplo 12,50."), false;
    if (!d.split.length) return toast("Escolhe quem divide"), false;
    const row={amount,descr:d.descr||e.descr||d.cat,cat:d.cat,paid_by:d.paid_by,date:d.date||e.date,mode:d.familias?'familias':'pessoas',split:d.split};
    const table=sb.from("trip_expenses");
    const ok=await run(creating?table.insert({...row,created_by:S.me.id}):table.update(row).eq("id",e.id),creating?'Despesa registada':'Guardado');
    if (ok) { await load("expenses"); render(); } return ok;
  }, creating?{saveText:"Registar"}:{ noFocus: true, onDelete: async () => { const ok = await run(sb.from("trip_expenses").delete().eq("id", e.id), "Despesa apagada"); if (ok) { await load("expenses"); render(); } return ok; } });
}
async function markPaid(p) {
  if(!confirm('Confirmas que '+family(p.from).name+' já pagou '+eurC(p.cents)+' a '+family(p.to).name+'?'))return;
  if (await run(sb.from("trip_transfers").insert({ from_family: p.from, to_family: p.to, amount: p.cents / 100, created_by: S.me.id }), "Acerto registado")) { await load("transfers"); render(); }
}

/* ================= VIAGEM ================= */
function renderViagem() {
  const v = $("#v-viagem"), st = stay();
  const pin = S.settings.guest_guide?.[0]?.links?.[0]?.[1];
  const maps = typeof pin === "string" && (pin.startsWith("https://maps.app.goo.gl/")||pin.startsWith("https://www.google.com/maps/")) ? pin : st.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(st.address)}` : null;
  const stayBlock = h("div", { class: "block stay" },
    h("div", { class: "block-head" }, h("h3", null, "Alojamento"), h("button", { class: "link small", type: "button", onclick: editStay }, st.name ? "Editar" : "Adicionar")),
    st.name ? h("div", { class: "stay-in" },
      h("p", { class: "display-xs" }, st.name),
      h("dl", { class: "facts" },
        st.address ? [h("dt", null, "Morada"), h("dd", null, st.address, " ", h("a", { class: "stay-map", href: maps, target: "_blank", rel: "noopener" }, "Como chegar ↗"))] : null,
        st.checkin ? [h("dt", null, "Check-in"), h("dd", null, st.checkin)] : null,
        st.checkout ? [h("dt", null, "Check-out"), h("dd", null, st.checkout)] : null,
        st.price ? [h("dt", null, "Preço"), h("dd", { class: "num" }, st.price)] : null,
        st.rooms ? [h("dt", null, "Quartos"), h("dd", { style: "white-space:pre-line" }, st.rooms)] : null,
        st.link ? [h("dt", null, "Reserva"), h("dd", null, h("a", { class: "link", href: st.link, target: "_blank", rel: "noopener" }, "Abrir"))] : null,
        st.notes ? [h("dt", null, "Notas"), h("dd", { style: "white-space:pre-line;overflow-wrap:anywhere" }, st.notes)] : null)) : empty("Ainda por fechar. Quando estiver reservado, mete aqui a morada, horários e a distribuição dos quartos."));

  const items = S.travel;
  const travelBlock = h("div", { class: "block" },
    h("div", { class: "block-head" }, h("h3", null, "Voos, carros e transfers"), h("button", { class: "pill sm", type: "button", onclick: () => editTravel() }, "Adicionar")),
    items.length ? h("div", { class: "list" }, items.map(t => h("button", { type: "button", class: "row travel", onclick: () => editTravel(t) },
      h("span", { class: "kind" }, KINDS[t.kind]),
      h("span", { class: "t" }, h("b", null, t.title), h("span", { class: "muted small" }, [t.depart_at ? fmtAt(F_DT, t.depart_at, legTz(t.title, "from")) : null, t.arrive_at ? "chega " + fmtAt(F_TIME, t.arrive_at, legTz(t.title, "to")) : null].filter(Boolean).join(" → ") || "sem horário"),
        t.details ? h("span", { class: "small", style: "white-space:pre-line" }, t.details) : null),
      h("span", { class: "tags" }, (t.who.length === S.people.length ? ["Todos"] : t.who.map(pname)).map(n => h("span", { class: "tag" }, n)))))) : empty("Sem viagens registadas."));

  // who is not covered by any travel entry yet
  const covered = new Set(S.travel.flatMap(t => t.who));
  const missing = S.people.filter(p => !covered.has(p.id));
  v.replaceChildren(head("Estadia", "Morel · Méribel"),
    h("div", { class: "grid-2" }, h("div", { class: "stack" }, stayBlock, guestGuide()), h("div", { class: "stack" }, travelBlock,
      S.travel.length && missing.length ? h("p", { class: "muted small pad" }, "Ainda sem viagem: " + missing.map(p => p.name.split(" ")[0]).join(", ")) : null)));
}
function editStay() {
  const st = stay();
  openForm("Alojamento", [
    { k: "name", label: "Nome", value: st.name || "", placeholder: "Chalet …" },
    { k: "address", label: "Morada", value: st.address || "" },
    { k: "checkin", label: "Check-in", value: st.checkin || "", placeholder: "Qua 6 jan · 17h" },
    { k: "checkout", label: "Check-out", value: st.checkout || "", placeholder: "Seg 11 jan · 10h" },
    { k: "price", label: "Preço total", value: st.price || "" },
    { k: "rooms", label: "Quartos", type: "textarea", value: st.rooms || "" },
    { k: "link", label: "Link da reserva", type: "url", value: st.link || "" },
    { k: "notes", label: "Notas", type: "textarea", value: st.notes || "" },
  ], async d => {
    const value = Object.fromEntries(Object.entries(d).map(([k, x]) => [k, x || null]));
    const ok = await run(sb.from("trip_settings").upsert({ key: "stay", value, updated_at: new Date().toISOString() }), "Guardado");
    if (ok) { await load("settings"); render(); } return ok;
  });
}
function editTravel(t) {
  t ||= { kind: "voo", title: "", who: [], depart_at: null, arrive_at: null, details: "" };
  openForm(t.id ? t.title : "Nova viagem", [
    { k: "kind", label: "Tipo", type: "select", options: Object.entries(KINDS), value: t.kind },
    { k: "title", label: "Descrição", value: t.title, placeholder: "Porto → Genebra · TP 1234" },
    { k: "depart_at", label: "Partida", type: "datetime-local", value: toLocalInput(t.depart_at) },
    { k: "arrive_at", label: "Chegada", type: "datetime-local", value: toLocalInput(t.arrive_at) },
    { k: "who", label: "Quem", type: "people", value: t.who },
    { k: "details", label: "Detalhes", type: "textarea", value: t.details || "", placeholder: "Reserva, bagagem, quem conduz…" },
  ], async d => {
    if (!d.title) return toast("Falta a descrição"), false;
    const row = { kind: d.kind, title: d.title, who: d.who, details: d.details || null, depart_at: d.depart_at ? new Date(d.depart_at).toISOString() : null, arrive_at: d.arrive_at ? new Date(d.arrive_at).toISOString() : null };
    const ok = await run(t.id ? sb.from("trip_travel").update(row).eq("id", t.id) : sb.from("trip_travel").insert(row), "Guardado");
    if (ok) { await load("travel"); render(); } return ok;
  }, t.id ? { onDelete: async () => { const ok = await run(sb.from("trip_travel").delete().eq("id", t.id)); if (ok) { await load("travel"); render(); } return ok; } } : {});
}

/* Flight times are shown in the airport's local time: anything in France or Geneva uses Paris time. */
const ALPS = /lyon|lys|genebra|gen[eè]ve|gva|chamb[eé]ry|grenoble|m[eé]ribel|mo[uû]tiers/i;
function legTz(title, side) {
  const [a, b] = String(title).split(/→|->/);
  const part = side === "from" ? a : b;
  return part && ALPS.test(part) ? "Europe/Paris" : "Europe/Lisbon";
}
const F_DT = { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" };
const F_TIME = { hour: "2-digit", minute: "2-digit" };
const fmtAt = (opts, iso, timeZone) => new Intl.DateTimeFormat("pt-PT", { ...opts, timeZone }).format(new Date(iso));

/* ================= PLANO ================= */
function renderPlano() {
  const v = $("#v-plano"), t = trip();
  const days = [];
  for (let d = parseYmd(t.start); d <= parseYmd(t.end); d.setDate(d.getDate() + 1)) days.push(new Date(d));
  const order = Object.keys(SLOTS);
  const cards = days.map((d, i) => {
    const k = ymd(d), items = S.plan.filter(p => p.date === k).sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot));
    const inp = h("input", { placeholder: "Adicionar…" });
    const slot = h("select", { "aria-label": "Quando" }, Object.entries(SLOTS).map(([v, t]) => h("option", { value: v }, t))); slot.value = "dia";
    return h("div", { class: "block day" + (k === ymd(TODAY()) ? " today" : "") },
      h("div", { class: "day-top" }, h("span", { class: "dn num" }, d.getDate()), h("span", null, h("b", null, cap(F.wd.format(d))), h("span", { class: "muted small" }, i === 0 ? "Chegada" : i === days.length - 1 ? "Regresso" : `Dia ${i} de ski`))),
      items.length ? h("div", { class: "list" }, items.map(p => h("button", { type: "button", class: "row plan", onclick: () => editPlan(p) }, h("span", { class: "slot" }, SLOTS[p.slot]), h("span", { class: "t" }, p.title, p.note ? h("span", { class: "muted small" }, p.note) : null)))) : null,
      h("form", { class: "add-row sm", onsubmit: async e => { e.preventDefault(); const x = inp.value.trim(); if (!x) return; if (await run(sb.from("trip_plan").insert({ date: k, slot: slot.value, title: x }))) { inp.value = ""; await load("plan"); render(); } } }, inp, slot, h("button", { class: "icon-btn", type: "submit", "aria-label": "Adicionar" }, "+")));
  });
  cards.forEach((card,i)=>{
   const date=ymd(days[i]);
   const form=card.querySelector('form');
   const add=h('button',{class:'kit-meet',onclick:()=>extras.meet('',date)},'Combinar encontro');
   form.before(add);
   for(const flight of S.travel.filter(f=>f.kind==='voo'&&f.depart_at?.startsWith(date))){
    const time=(iso,side)=>fmtAt(F_TIME,iso,legTz(flight.title,side));
    const hours=time(flight.depart_at,'from')+(flight.arrive_at?' → '+time(flight.arrive_at,'to'):'');
    add.before(h('a',{class:'kit-flight',href:'#viagem',onclick:()=>pages.viagem=1},flight.title,h('b',null,hours+' · horas locais')));
   }
   if(i===0||i===days.length-1){
    const st=stay(),check=i===0?st.checkin:st.checkout;
    if(check)add.before(h('p',{class:'snow-note'},(i===0?'Check-in · ':'Check-out · ')+check));
    if(i===days.length-1)add.before(h('p',{class:'snow-note'},'Confirmar onde deixar as malas depois do check-out.'));
   }
   const tag=h('select',{'aria-label':'Tipo de plano'},['Atividade','Almoço','Après-ski','Jantar'].map(x=>h('option',{value:x},x)));
   tag.onchange=()=>{
    const slot=form.querySelector('select:last-of-type');
    slot.value=['dia','dia','tarde','noite'][tag.selectedIndex];
    const inp=form.querySelector('input');inp.placeholder=tag.selectedIndex?'Local ou descrição':'O que vamos fazer?';
   };
   const value=form.querySelector('input');
   form.addEventListener('submit',()=>{if(tag.selectedIndex&&value.value.trim()&&!value.value.startsWith(tag.value+' · '))value.value=tag.value+' · '+value.value},{capture:true});
   form.prepend(tag);
   for(const [j,row] of [...card.querySelectorAll('.row.plan')].entries()){
    const name=row.querySelector('.t')?.firstChild?.textContent?.split(' · ').at(-1);
    if(extras.isRestaurant(name))row.after(h('button',{class:'kit-link',onclick:()=>extras.route(name)},'Percurso até '+name));
   }
  });
  v.replaceChildren(head("Plano diário", "6 a 11 de janeiro de 2027"), h("div", { class: "days" }, cards));
}
function editPlan(p) {
  openForm("Plano", [
    { k: "title", label: "O quê", value: p.title },
    { k: "slot", label: "Quando", type: "select", options: Object.entries(SLOTS), value: p.slot },
    { k: "note", label: "Notas", type: "textarea", value: p.note || "" },
  ], async d => {
    const ok = await run(sb.from("trip_plan").update({ title: d.title || p.title, slot: d.slot, note: d.note || null }).eq("id", p.id));
    if (ok) { await load("plan"); render(); } return ok;
  }, { onDelete: async () => { const ok = await run(sb.from("trip_plan").delete().eq("id", p.id)); if (ok) { await load("plan"); render(); } return ok; } });
}

/* ================= MALA ================= */
function renderMala() {
  const v = $("#v-mala");
  const who = person(S.malaFor) || S.me;
  const mine = famMembers(S.me.family_id), others = S.people.filter(p => p.family_id !== S.me.family_id);
  const pickBtn = p => h("button", { type: "button", class: "chip" + (p.id === who.id ? " on" : ""), onclick: () => { S.malaFor = p.id; render(); } }, p.name.split(" ")[0]);
  // shared items (no owner) for everyone, plus this person's own items
  const items = S.packing.filter(i => i.owner ? i.owner === who.id : (!i.kids_only || !who.adult));
  const done = new Set(S.packDone.filter(d => d.person_id === who.id).map(d => d.item_id));
  const n = items.filter(i => done.has(i.id)).length;
  const groups = PACK_CATS.concat([...new Set(items.map(i => i.cat))].filter(c => !PACK_CATS.includes(c))).map(c => [c, items.filter(i => i.cat === c)]).filter(([, xs]) => xs.length);
  const toWho = who.id === S.me.id ? "à tua mala" : `à mala de ${who.name.split(" ")[0]}`;
  const inp = h("input", { placeholder: `Adicionar ${toWho}` });
  const cat = h("select", { "aria-label": "Categoria" }, PACK_CATS.map(c => h("option", null, c))); cat.value = "Outros";
  const scope = h("select", { "aria-label": "Para quem" }, h("option", { value: "me" }, who.id === S.me.id ? "Só para mim" : `Só para ${who.name.split(" ")[0]}`), h("option", { value: "all" }, "Para todos"));
  scope.onchange = () => { inp.placeholder = scope.value === "all" ? "Adicionar à lista de todos" : `Adicionar ${toWho}`; };
  v.replaceChildren(
    head("Bagagem", ""),
    h("div", { class: "chips" }, mine.map(pickBtn), h("span", { class: "sep" }), others.map(pickBtn)),
    h("div", { class: "block" },
      h("div", { class: "block-head" }, h("h3", null, who.id === S.me.id ? "A tua mala" : `Mala de ${who.name.split(" ")[0]}`), h("span", { class: "muted small num" }, `${n}/${items.length}`)),
      h("i", { class: "bar big" }, h("i", { style: `width:${items.length ? n / items.length * 100 : 0}%` })),
      groups.map(([c, xs]) => h("div", { class: "pack-group" }, h("p", { class: "day-h" }, c), h("div", { class: "list" }, xs.map(i => h("div", { class: "row todo" + (done.has(i.id) ? " done" : "") },
        h("button", { type: "button", class: "tick" + (done.has(i.id) ? " on" : ""), "aria-label": i.title, onclick: () => togglePack(i, who) }, svg('<path d="m6 12.5 4 4 8-9"/>')),
        h("button", {type:"button",class:"t",onclick:()=>togglePack(i,who),"aria-pressed":String(done.has(i.id))}, i.title),
        i.owner ? h("span", { class: "tag" }, "só " + (i.owner === S.me.id ? "teu" : pname(i.owner))) : null,
        h("button", { type: "button", class: "x", "aria-label": i.owner ? "Tirar" : "Tirar da lista de todos", title: i.owner ? "Tirar" : "Tirar da lista de todos", onclick: e => removePack(i, e) }, "×")))))),
      h("form", { class: "add-row", onsubmit: async e => {
        e.preventDefault(); const t = inp.value.trim(); if (!t) return;
        const row = { title: t, cat: cat.value, sort: 100, owner: scope.value === "all" ? null : who.id };
        if (await run(sb.from("trip_packing").insert(row), scope.value === "all" ? "Adicionado à lista de todos" : `Adicionado ${toWho}`)) { inp.value = ""; await load("packing"); render(); }
      } }, inp, cat, scope, h("button", { class: "pill sm", type: "submit" }, "Adicionar"))));
}
async function togglePack(i, who) {
  const has = S.packDone.some(d => d.item_id === i.id && d.person_id === who.id);
  if (has) S.packDone = S.packDone.filter(d => !(d.item_id === i.id && d.person_id === who.id)); else S.packDone.push({ item_id: i.id, person_id: who.id });
  render();
  const saved=await run(has ? sb.from("trip_packing_done").delete().eq("item_id", i.id).eq("person_id", who.id) : sb.from("trip_packing_done").insert({ item_id: i.id, person_id: who.id }));
  if(!saved){if(has)S.packDone.push({item_id:i.id,person_id:who.id});else S.packDone=S.packDone.filter(d=>d.item_id!==i.id||d.person_id!==who.id);render()}
}
async function removePack(i, e) {
  const b = e.currentTarget;
  if (!b.classList.contains("armed")) { b.classList.add("armed"); b.textContent = "Tirar?"; setTimeout(() => { b.classList.remove("armed"); b.textContent = "×"; }, 2500); return; }
  if (await run(sb.from("trip_packing").delete().eq("id", i.id), "Tirado da lista")) { await load("packing"); render(); }
}

/* ================= INFO ================= */
function guestGuide() {
  const sections = S.settings.guest_guide;
  if (!Array.isArray(sections) || !sections.length) return null;
  return h("section", { class: "block", style: "margin-bottom:24px" },
    h("h3", null, "Guia da estadia"),
    sections.filter(s => s && typeof s.title === "string").map(s =>
      h("details", { class: "done-list" },
        h("summary", { style: "cursor:pointer;padding:15px 0" }, s.title),
        h("p", { class: "small muted" }, s.body),
        h("div", { style: "display:flex;flex-wrap:wrap;gap:4px 20px" },
          (Array.isArray(s.links) ? s.links : [])
            .filter(pair => Array.isArray(pair) && typeof pair[1] === "string" && /^(https:\/\/|tel:|mailto:)/i.test(pair[1]))
            .map(([label, href]) => h("a", { class: "link small", style: "display:inline-flex;align-items:center;min-height:44px", href, target: "_blank", rel: "noopener noreferrer" }, label))))));
}

function renderInfo() {
  const v = $("#v-info");
  const card = (title, ...kids) => h("div", { class: "block" }, h("h3", null, title), ...kids);
  const facts = rows => h("dl", { class: "facts" }, rows.map(([k, val]) => [h("dt", null, k), h("dd", null, val)]));
  const a = (href, t) => h("a", { class: "link", href, target: "_blank", rel: "noopener" }, t);
  v.replaceChildren(
    head("Guia", "Estadia e informações da estância."),
    guestGuide() || document.createDocumentFragment(),
    h("p", { class: "muted small" }, "Valores indicativos da época 2026/27, recolhidos em outubro de 2026. Confirmar antes de comprar."),
    h("div", { class: "grid-2" },
      card("Forfait",
        facts([
          ["Época", "5 dez 2026 — 18 abr 2027. 6–11 jan é época alta."],
          ["3 Vallées, 6 dias", "Adulto (18–74) ≈ 421 € · Criança (5–17) ≈ 345 €"],
          ["Méribel Vallée, 6 dias", "≈ 356 € adulto. Mais barato, mas só o vale de Méribel."],
          ["Family Flex", "2 adultos + 1 a 6 crianças pagam todos o preço de criança. Mesma duração, uma só compra."],
          ["Grátis", "Menos de 5 anos e mais de 75, com comprovativo."],
          ["Carré Neige", "Seguro de ski ≈ 21 € por pessoa para 6 dias."],
        ]),
        h("p", { class: "small muted" }, "Chegamos a 6 à noite e o voo de volta é a 11 às 18:35 em Lyon: são 4 dias completos de ski (7 a 10). Vale a pena decidir em grupo e comprar tudo de uma vez."),
        h("p", { class: "small" }, a("https://www.skipassmeribelmottaret.com/en/skipass-prices-3-vallees", "Preços 3 Vallées"), " · ", a("https://www.skipassmeribelmottaret.com/en/meribel-skipass-prices", "Preços Méribel"))),
      card("Como chegar",
        facts([
          ["Lyon (LYS)", "É onde chegamos: qua 6 jan às 17:45, volta seg 11 jan às 18:35. ≈ 2h–2h30 de estrada até Méribel. Transfer de ida e volta reservado."],
          ["Genebra (GVA)", "≈ 2h15–3h de estrada. Transfer partilhado ≈ 60–85 € p.p.; privado ≈ 300–500 € por carrinha."],
          ["Chambéry", "O mais perto (≈ 1h15), mas com poucos voos."],
          ["Comboio", "Estação de Moûtiers, a 18 km. Depois autocarro (≈ 45 min) ou táxi."],
        ]),
        h("p", { class: "small muted" }, "Consultar a hora de recolha na confirmação do transfer."),
        h("p", { class: "small" }, a("https://seemeribel.com/transfers/guide", "Guia de transfers"))),
      card("Na neve",
        facts([
          ["Emergência", h("a", { class: "link", href: "tel:112" }, "112"), ],
          ["Pistas", "Os pisteiros-socorristas tratam dos acidentes em pista. Guardar o número que vem no mapa das pistas."],
          ["Seguro", "Levar o Cartão Europeu de Seguro de Doença. O resgate em pista paga-se à parte, daí o Carré Neige."],
          ["Supermercado", "Há supermercados em Méribel e em Mottaret. Fazer as compras grandes no caminho sai mais barato."],
        ])),
      card("Logins",
        h("p", { class: "small muted" }, "Cada adulto tem o seu login. As crianças não precisam: os pais tratam das coisas delas."),
        h("div", { class: "tags" }, S.people.filter(p => p.email).map(p => h("span", { class: "tag" }, p.name))))));
}

/* ================= login snow ================= */
function snow() { snowIn(document.querySelector(".snow"), 60); }
function snowIn(box, count) {
  if (!box || box.childElementCount || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < count; i++) {
    const s = h("i"), size = 2 + Math.random() * 4;
    s.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;animation-duration:${8 + Math.random() * 10}s;animation-delay:${-Math.random() * 18}s;opacity:${.35 + Math.random() * .5}`;
    box.append(s);
  }
}

/* ================= boot ================= */
document.body.classList.add("ready");
sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_OUT") { extras.clear(); S.me = null; stopGuide?.(); ski.leave(); $("#app").hidden=true; } });
start();
