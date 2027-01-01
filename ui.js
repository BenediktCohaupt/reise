/* Bausteine aus der Womo-App: Meldungen, Halten-Knopf, Federn, Ziehen, Ebenen und Blätter. */
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* ---------- Toast ---------- */
let tt;function toast(m){toastAct(m)}
function toastAct(m,b,fn){const t=$('#toast');t.innerHTML=`<span>${esc(m)}</span>${b?`<button>${esc(b)}</button>`:''}`;if(b)$('button',t).onclick=()=>{t.classList.remove('on');fn()};const zu=()=>{t.classList.remove('on');document.body.classList.remove('tst')};t.classList.add('on');document.body.classList.add('tst');t.onclick=zu;clearTimeout(tt);tt=setTimeout(zu,b?7000:3200)}
/* nimmt nur die eigene Änderung zurück: Was inzwischen von einem anderen Gerät kam, bleibt */
function undo(m,fn){const v=Sync.flach(S);fn();S=cleanS(S);const n=Sync.flach(S);save();draw();toastAct(m,'Rückgängig',()=>{const f=Sync.flach(S);for(const k of Object.keys({...v,...n}))if(v[k]!==n[k])v[k]===undefined?delete f[k]:f[k]=v[k];S=cleanS(Sync.tief(f));save();draw()})}
function hold(b,fn){let t;const up=()=>{clearTimeout(t);b.classList.remove('down')};
 b.addEventListener('pointerdown',()=>{b.classList.add('down');t=setTimeout(()=>{up();fn()},1000)});
 ['pointerup','pointerleave','pointercancel'].forEach(e=>b.addEventListener(e,up));
 b.addEventListener('click',e=>{if(e.detail===0)fn();else toast('Eine Sekunde gedrückt halten')})}

/* ---------- Bewegung: Feder ohne Nachschwingen, jederzeit greifbar ----------
   Die Kurve wird vorab berechnet und läuft im Browser selbst, damit sie auch beim Laden der Modelle nicht ruckelt. */
const ruhig=matchMedia('(prefers-reduced-motion:reduce)');
const setP=(el,a,p)=>{el.style.transform=p?`translate${a}(${p.toFixed(1)}px)`:''};
function halt(el){const f=el.fd;if(!f)return null;el.fd=null;const t=(f.a.currentTime||0)/1000,p=f.f(t),v=(f.f(t+.001)-p)*1000;f.a.cancel();setP(el,f.x,p);return{p,v}}
function feder(el,x,von,nach,v,fertig){halt(el);setP(el,x,nach);
 if(ruhig.matches){const a=el.animate(nach?[{opacity:1},{opacity:0}]:[{opacity:von?0:1},{opacity:1}],{duration:160});a.onfinish=()=>fertig&&fertig();if(nach)setP(el,x,von);return}
 const w=17,d=von-nach,f=t=>nach+(d+(v+w*d)*t)*Math.exp(-w*t),T=.46,k=[];for(let i=0;i<=30;i++)k.push({transform:`translate${x}(${(i<30?f(T*i/30):nach).toFixed(1)}px)`});
 const a=el.animate(k,{duration:T*1000});el.fd={a,f,x};a.onfinish=()=>{el.fd=null;fertig&&fertig()}}
const gummi=(p,m)=>p*m*.55/(m+.55*p),ziel=(p,v)=>p+v/1000*.998/.002;
/* Ziehen mit einem Finger. o: darf(e) → Daten oder null, richtung(dx,dy) → true/false/undefined, zieh(d), ende(d,v), vorab(dx,dy) sperrt das Scrollen sofort */
function zug(el,o){let g=null;
 const zieh=e=>{if(!g)return;const t=e.touches[0],dx=t.clientX-g.x,dy=t.clientY-g.y,weg=Math.hypot(dx,dy);
  if(!g.an){if(weg>=4&&o.vorab&&o.vorab(dx,dy,g.dat)&&e.cancelable)e.preventDefault();if(weg<10)return;if(!e.cancelable||!o.richtung(dx,dy,g.dat)){g=null;return}g.an=1;g.x=t.clientX;g.y=t.clientY;o.los&&o.los(g.dat)}
  if(e.cancelable)e.preventDefault();g.d=o.quer?t.clientX-g.x:t.clientY-g.y;g.l.push([e.timeStamp,g.d]);while(g.l.length>2&&e.timeStamp-g.l[0][0]>90)g.l.shift();o.zieh(g.d,g.dat)};
 const aus=e=>{if(!g)return;const q=g;g=null;if(!q.an)return;const ab=e.type!=='touchend',a=q.l[0],b=q.l.at(-1),v=!ab&&a&&b[0]>a[0]&&e.timeStamp-b[0]<80?(b[1]-a[1])/(b[0]-a[0])*1000:0;o.ende(q.d,v,q.dat,ab)};
 /* Wird mitten im Ziehen neu gezeichnet, ist das berührte Element abgelöst und meldet nur noch selbst */
 const lose=fn=>e=>{if(!e.currentTarget.isConnected)fn(e)};
 el.addEventListener('touchstart',e=>{if(g){const q=g;g=null;q.an&&o.ende(q.d,0,q.dat,true)}if(e.touches.length>1)return;const t=e.touches[0],dat=o.darf(e,t);if(!dat)return;g={x:t.clientX,y:t.clientY,an:dat.greift,d:0,l:[],dat};
  const z=e.target,m=lose(zieh),a=lose(aus),w=()=>{z.removeEventListener('touchmove',m);for(const k of['touchend','touchcancel']){z.removeEventListener(k,a);z.removeEventListener(k,w)}};z.addEventListener('touchmove',m,{passive:false});for(const k of['touchend','touchcancel']){z.addEventListener(k,a);z.addEventListener(k,w)}},{passive:true});
 el.addEventListener('touchmove',zieh,{passive:false});el.addEventListener('touchend',aus);el.addEventListener('touchcancel',aus)}

/* ---------- Ebenen und Blätter ---------- */
const stage=$('#stage'),layers=[];let sheet=null;
/* Was unter einer Ebene liegt, nimmt keine Tipps an: sonst öffnet ein Doppeltipp alles zweimal */
function decken(){for(const k in V)V[k].inert=layers.length>0;layers.forEach((L,i)=>L.el.inert=i<layers.length-1)}
/* Ebenen kommen von rechts und gehen nach rechts; v = Tempo des Fingers */
function raus(el,v=0){el.inert=true;el.dataset.zu=1;const h=halt(el),p=h?h.p:el.zugP||0;feder(el,'X',p,stage.clientWidth+30,v||(h?h.v:0),()=>el.remove())}
function openLayer(title,sub,render){
 const el=document.createElement('section');el.className='layer';stage.append(el);
 const L={el,close:(an,v)=>an?raus(el,v):el.remove(),draw(){const y=el.scrollTop;el.innerHTML=`<div class="lh"><button class="ib sq" data-back aria-label="Zurück">${ic('b')}</button><h2>${esc(title)}${sub?`<small>${esc(sub)}</small>`:''}</h2></div><div class="in" style="max-width:760px;margin:0 auto"></div>`;render($('.in',el),L);el.scrollTop=y}};
 layers.push(L);decken();L.draw();feder(el,'X',stage.clientWidth,0,0);return L}
function openSheet(title,html,init){
 const vor=document.activeElement;closeSheet(true);$('#toast').classList.remove('on');document.body.classList.remove('tst');$$('.sh').forEach(x=>x.remove());const el=document.createElement('div');el.className='sh';el.vor=vor;
 el.innerHTML=`<div class="pn" tabindex="-1" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="hd"><h2>${esc(title)}</h2><button class="ib sq xb" data-x aria-label="Schließen">${ic('x')}</button></div>${html}</div>`;
 el.addEventListener('click',e=>{if(e.target.closest('[data-x]'))closeSheet();else if(e.target===el&&performance.now()-auf>300&&!offenes())closeSheet()});
 /* Blätter mit Speichern-Knopf: Getipptes geht nur über × verloren, nie durch eine Geste */
 const auf=performance.now(),roh=e=>{if($('[data-save]',el)&&(e.type==='input'||e.target.closest('[data-wahl]')))el.roh=1};el.addEventListener('input',roh);el.addEventListener('click',roh);
 document.body.append(el);sheet=el;const pn=$('.pn',el),w0=innerHeight-pn.getBoundingClientRect().top+8;el.weit=w0;feder(pn,'Y',w0,0,0);el.classList.add('on');GRUND.forEach(x=>x.inert=true);pn.focus({preventScroll:true});
 /* nach unten ziehen schließt; auch mitten in der Bewegung greifbar */
 const zeig=y=>{if(sheet!==el)return;el.zugP=y<0?-gummi(-y,300):y;setP(pn,'Y',el.zugP);el.classList.add('zieht');el.style.setProperty('--o',Math.max(0,1-Math.max(0,y)/pn.offsetHeight*.8))};
 zug(pn,{darf:e=>{if(e.target.closest('textarea'))return null;const kopf=!!e.target.closest('.hd'),lauf=!e.target.closest('button')&&halt(pn);el.zugP=lauf?lauf.p:0;return{kopf,greift:lauf?1:0,p0:lauf?lauf.p:0,oben:kopf||pn.scrollTop<=0}},
  vorab:(dx,dy,d)=>d.kopf||d.oben&&dy>0,richtung:(dx,dy,d)=>Math.abs(dy)>Math.abs(dx)&&(d.kopf||d.oben&&dy>0),zieh:(y,d)=>zeig(d.p0+y),
  ende:(y,v,d,ab)=>{if(sheet!==el)return;const p=el.zugP||0;if(!ab&&y>0&&ziel(p,v)>Math.min(240,pn.offsetHeight/2)&&v>-50&&!offenes()){closeSheet(false,v)}else{el.classList.remove('zieht');el.style.removeProperty('--o');el.zugP=0;feder(pn,'Y',p,0,v)}}});
 init&&init(el);return el}
const offenes=()=>{if(!sheet||!sheet.roh)return false;toast('Noch nicht gespeichert. Speichern oder mit × verwerfen.');return true};
const GRUND=[$('header.top'),stage,$('#nav')];
function closeSheet(now,v=0){const e=sheet;if(!e)return;sheet=null;e.inert=true;e.addEventListener('click',x=>x.stopImmediatePropagation(),true);GRUND.forEach(x=>x.inert=false);if(e.vor&&e.vor.isConnected)e.vor.focus({preventScroll:true});if(now){e.remove();return}
 const pn=$('.pn',e),h=halt(pn);e.classList.remove('zieht');e.offsetWidth;e.style.removeProperty('--o');e.classList.remove('on');feder(pn,'Y',h?h.p:e.zugP||0,e.weit,v||(h?h.v:0),()=>e.remove())}
function goBack(v){if(sheet){offenes()||closeSheet();return true}const N=layers.at(-1);if(N&&N.nah&&N.nah())return true;const L=layers.pop();if(L){decken();layers.length?layers.at(-1).draw&&layers.at(-1).draw():draw();L.close(1,v);return true}return false}
function closeAll(){closeSheet(true);while(layers.length)layers.pop().close();decken()}
document.addEventListener('click',e=>{if(e.target.closest('[data-back]'))goBack()});
addEventListener('keydown',e=>{if(e.key==='Escape')goBack()});
/* Vom linken Rand wischen: Die Ebene folgt dem Finger und gibt den Blick auf das Darunter frei */
const RAND=22;
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.clientX<RAND&&layers.length&&e.target.tagName==='CANVAS')e.stopPropagation()},true);
zug(document,{quer:1,darf:(e,t)=>{if(t.clientX>=RAND||!sheet&&!layers.length)return null;const L=layers.at(-1);if(sheet)return{};const h=halt(L.el);L.el.zugP=h?h.p:0;return{L,greift:h?1:0,p0:h?h.p:0,nah:L.istNah&&L.istNah()}},
 richtung:(dx,dy)=>dx>0&&dx>Math.abs(dy),
 zieh:(x,d)=>{if(!d.L||layers.at(-1)!==d.L)return;const p=d.p0+x;d.L.el.zugP=p<0?0:d.nah?gummi(p,120):p;setP(d.L.el,'X',d.L.el.zugP)},
 ende:(x,v,d,ab)=>{const W=stage.clientWidth,ja=!ab&&x>0&&v>-50&&ziel((d.p0||0)+x,v)>W/2;if(!d.L){if(ja)goBack();return}if(layers.at(-1)!==d.L)return;const el=d.L.el,p=el.zugP||0;if(ja){if(d.nah){goBack();feder(el,'X',p,0,0);el.zugP=0}else goBack(v)}else{el.zugP=0;feder(el,'X',p,0,v)}}});

