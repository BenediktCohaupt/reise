/* Planer: rechnet ohne Oberfläche und ohne Netz, damit er sich einzeln testen lässt (test/plan.test.js).
   Wege sind Schätzungen aus Luftlinie × 1,3. Es werden nie Öffnungszeiten erfunden: unbekannt bleibt unbekannt. */
'use strict';
const Plan=(()=>{
 const DAUER={strand:150,natur:120,aussicht:45,kultur:75,aktiv:150,essen:75,cafe:45,shop:90,nacht:120,well:120};
 /* beste Tageszeit je Kategorie, in Minuten seit Mitternacht */
 const ZEIT={strand:[570,1020],natur:[540,960],aussicht:[960,1140],kultur:[540,960],aktiv:[540,960],essen:[690,870],cafe:[840,1020],shop:[840,1170],nacht:[1200,1440],well:[780,1140]};
 const MAX={1:3,2:4,3:5},START=540,ENDE=1260;
 const rad=Math.PI/180;
 function km(a,b){const x=Math.sin((b.lat-a.lat)*rad/2),y=Math.sin((b.lon-a.lon)*rad/2);return 12742*Math.asin(Math.min(1,Math.sqrt(x*x+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*y*y)))}
 function weg(a,b){const l=km(a,b)*1.3;if(!a.ins!==!b.ins||a.ins&&b.ins&&l>3)return{min:Math.ceil((l/25*60+40)/10)*10,km:l,fuss:false,boot:true};if(l<1.3)return{min:Math.max(5,Math.ceil(l/4.5*60/5)*5),km:l,fuss:true};
  const m=6+Math.min(l,10)/25*60+Math.max(0,l-10)/50*60;return{min:Math.ceil(m/5)*5,km:l,fuss:false}}
 const auf=(t,r=5)=>Math.ceil(t/r)*r;
 const hm=t=>{t=Math.round(t)%1440;return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
 const min=s=>{const m=/^(\d\d?):(\d\d)$/.exec(s||'');return m&&+m[1]<25&&+m[2]<60?+m[1]*60+ +m[2]:null};

 /* Öffnungszeiten aus OpenStreetMap, nur die einfachen Formen. Liefert null (unbekannt), [] (zu) oder [[von,bis],…]. wt: 0 = Sonntag */
 const TAG=['Su','Mo','Tu','We','Th','Fr','Sa'];
 function offen(oh,wt){
  oh=String(oh||'').trim();if(!oh)return null;if(/^24\/7$/.test(oh))return[[0,1440]];
  if(/sun(rise|set)|dawn|dusk|week|easter|\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b|\|\||\[|"/i.test(oh))return null;
  let erg=null,irgend=false;
  for(let r of oh.split(';')){
   r=r.trim();if(!r)continue;
   const m=/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)(?:\s*-\s*(?:Mo|Tu|We|Th|Fr|Sa|Su))?\s*,?\s*)*)(.*)$/.exec(r);if(!m)return null;
   const tage=new Set(),t=m[1].replace(/\s/g,'').replace(/,$/,'');let nurPH=false;
   if(!t)for(let i=0;i<7;i++)tage.add(i);else for(const x of t.split(',')){if(x==='PH'||x==='SH'){nurPH=true;continue}const[a,b]=x.split('-').map(y=>TAG.indexOf(y));if(a<0)return null;if(b===undefined)tage.add(a);else{if(b<0)return null;for(let i=a;;i=(i+1)%7){tage.add(i);if(i===b)break}}}
   if(!tage.size&&nurPH)continue;
   const z=m[2].trim().replace(/\bopen\b/,'').trim();let s;
   if(/^(off|closed)$/.test(z))s=[];else{s=[];for(const q of z.split(',')){const k=/^(\d\d?:\d\d)\s*-\s*(\d\d?:\d\d)\+?$/.exec(q.trim());if(!k)return null;let a=min(k[1]),b=min(k[2]);if(a===null||b===null)return null;if(b<=a)b+=1440;s.push([a,b])}}
   irgend=true;if(tage.has(wt))erg=s;
  }
  return irgend?(erg||[]):null}

 const wtag=d=>new Date(d+'T12:00').getDay();
 /* Zeitplan eines Tages. halte: [{o:Ort,d:Dauer,f:'HH:MM'|''}] → Zeilen mit Weg, Pause, Lücke, Halt */
 function zeiten(halte,{basis=null,datum='',roh=false}={}){
  const z=[];let t=START,vor=null,gegessen=halte.some(h=>h.o.k==='essen'),kmS=0,wegS=0,fehler=0,abw=0;
  halte.forEach((h,i)=>{
   if(vor){const w=weg(vor,h.o);t+=w.min;kmS+=w.km;wegS+=w.min;roh||z.push({typ:'weg',...w})}
   else if(basis){const w=weg(basis,h.o);kmS+=w.km;wegS+=w.min;if(!roh&&w.km>.3)z.push({typ:'weg',start:true,...w})}
   const fix=min(h.f);
   if(fix===null){
    if(!gegessen&&vor&&t>=720&&t<=900){roh||z.push({typ:'pause',von:auf(t),bis:auf(t)+60,bei:vor});t=auf(t)+60;gegessen=true}
    let frueh=0;const k=h.o.k;
    if(k==='nacht')frueh=1200;else if(k==='essen')frueh=t<690?690:t>870&&t<1080?1080:0;
    const of=offen(h.o.oh,wtag(datum||'2027-01-04'));
    if(of&&of.length){const p=of.find(x=>x[1]-Math.min(h.d,45)>=t);if(p&&p[0]>t&&p[0]-t<=180)frueh=Math.max(frueh,p[0])}
    if(frueh>t){if(!roh&&vor&&frueh-t>=30)z.push({typ:'frei',von:auf(t),bis:frueh});t=frueh}
   }else{if(fix>t&&vor&&fix-t>=30&&!roh)z.push({typ:'frei',von:auf(t),bis:fix});}
   const ank=t,knapp=fix!==null&&vor&&fix<ank-4;t=fix!==null?fix:auf(t);
   const of=datum?offen(h.o.oh,wtag(datum)):null;let zu='';
   if(of&&!of.length)zu='geschlossen';else if(of&&!of.some(x=>t>=x[0]&&t+Math.min(h.d,45)<=x[1]))zu='zeit';
   const[a,b]=ZEIT[h.o.k]||[540,1200];
   if(h.o.k==='essen'&&t>=1050&&t<=1200);else abw+=Math.max(0,a-t,t-b)*.5;
   if(zu)fehler+=zu==='geschlossen'?240:120;
   roh||z.push({typ:'halt',i,von:t,bis:t+h.d,knapp,zu,offen:of});
   t+=h.d;vor=h.o});
  if(basis&&vor){const w=weg(vor,basis);kmS+=w.km;wegS+=w.min}
  const spaet=Math.max(0,t-(halte.some(h=>h.o.k==='nacht')?1440:ENDE));
  return{zeilen:z,km:kmS,weg:wegS,ende:t,kosten:wegS*1.5+abw+fehler+spaet*2}}

 /* beste Reihenfolge: bis 7 Halte alle Möglichkeiten, sonst schrittweise tauschen */
 function ordne(halte,opt){
  const k=a=>zeiten(a,{...opt,roh:true}).kosten;if(halte.length<2)return halte.slice();
  let best=halte.slice(),bk=k(best);
  if(halte.length<=7){const a=halte.slice(),c=Array(a.length).fill(0);let i=0;
   while(i<a.length){if(c[i]<i){const j=i%2?c[i]:0;[a[j],a[i]]=[a[i],a[j]];const v=k(a);if(v<bk-1e-9){bk=v;best=a.slice()}c[i]++;i=0}else c[i++]=0}
   return best}
  for(let r=0,b=true;b&&r<30;r++){b=false;for(let i=0;i<best.length;i++)for(let j=0;j<best.length;j++){if(i===j)continue;const a=best.slice(),[x]=a.splice(i,1);a.splice(j,0,x);const v=k(a);if(v<bk-1e-9){bk=v;best=a;b=true}}}
  return best}

 const istEss=o=>o.k==='essen'||o.k==='nacht'||o.k==='cafe';
 const grenze={essen:2,strand:2,nacht:1,cafe:1,well:1,aktiv:2};
 const halt=(o,tempo)=>({o,d:o.ins?300:Math.round((DAUER[o.k]||90)*(tempo===1?1.2:tempo===3?.85:1)/15)*15,f:''});
 /* eine Insel füllt den Tag, danach passt nur noch Abendprogramm */
 const abend=o=>o.k==='nacht';
 function passt(tag,o,max){if(tag.length>=max)return false;if(!abend(o)&&tag.some(x=>x.ins)||o.ins&&tag.some(x=>!abend(x)))return false;const g=grenze[o.k];if(g&&tag.filter(x=>x.k===o.k).length>=g)return false;return true}
 const last=(tag,basis,tempo)=>{const h=ordne(tag.map(o=>halt(o,tempo)),{basis});return zeiten(h,{basis,roh:true})};
 const voll=(tag,basis,tempo)=>last(tag,basis,tempo).ende>(tag.some(o=>o.k==='nacht'||o.k==='essen')?1380:1230);

 /* orte: nach Wichtigkeit sortiert. tage: ['2027-…']. fest: bestehender Plan {datum:[halte]}, der erhalten bleibt.
    Liefert {tage:{datum:[{o,d,f}]},rest:[orte]} */
 function erstelle(orte,tage,{basis=null,tempo=2,fest=null}={}){
  const max=MAX[tempo]||4,platz=i=>tage.length>2&&(i===0||i===tage.length-1)?Math.min(2,max):max;
  const aus=Object.fromEntries(tage.map(d=>[d,[]])),rest=[];
  if(fest){ /* nur einsortieren: erst kürzester Umweg in einen passenden Tag, sonst ein freier Tag */
   for(const d of tage)aus[d]=(fest[d]||[]).slice();
   for(const o of orte){let b=null;
    tage.forEach((d,i)=>{const t=aus[d].map(h=>h.o);if(!passt(t,o,platz(i)))return;if(o.ins&&platz(i)<max)return;const nah=t.length?Math.min(...t.map(x=>km(x,o))):(basis?km(basis,o)*.5:0)+6;if(b&&nah>=b.n)return;if(t.length&&(voll([...t,o],basis,tempo)||nah>(istEss(o)?7:15)))return;b={n:nah,d}});
    if(!b){rest.push(o);continue}
    const neu=halt(o,tempo),alt=aus[b.d];let bp=null; /* Reihenfolge der alten Halte bleibt */
    for(let p=0;p<=alt.length;p++){const a=alt.slice();a.splice(p,0,neu);const k=zeiten(a,{basis,datum:b.d,roh:true}).kosten;if(!bp||k<bp.k)bp={k,a}}
    aus[b.d]=bp.a}
   return{tage:aus,rest}}
  /* 1. Auswahl: nur so viele, wie in die Reise passen */
  const kap=tage.reduce((s,_,i)=>s+platz(i),0),sicht=[],ess=[];
  for(const o of orte)(istEss(o)?ess:sicht).push(o);
  const proTag=Math.max(1,max-(ess.length?1:0)),n=sicht.slice(0,kap);rest.push(...sicht.slice(kap));
  /* 2. Nachbarschaften: Startpunkte weit auseinander, dann nach Nähe füllen und nachbessern */
  let K=Math.min(tage.length,Math.max(1,Math.ceil(n.length/proTag)));let gr=[];
  for(;;){gr=gruppen(n,K,proTag,basis,tempo);const off=gr.offen;if(!off.length||K>=tage.length)break;K++}
  let uebrig=gr.offen;gr=gr.g.filter(g=>g.length);
  while(gr.length<tage.length&&uebrig.length){const o=uebrig.shift(),g=[o];for(let i=0;i<uebrig.length;)if(km(o,uebrig[i])<8&&passt(g,uebrig[i],proTag)&&!voll([...g,uebrig[i]],basis,tempo))g.push(uebrig.splice(i,1)[0]);else i++;gr.push(g)}
  rest.push(...uebrig);
  /* 3. Essen, Cafés, Nachtleben an den nächstgelegenen Tag hängen */
  for(const o of ess){let b=null;gr.forEach((g,i)=>{if(!passt(g,o,max))return;const a=Math.min(...g.map(x=>km(x,o)));if(a>7||b&&a>=b.a)return;if(voll([...g,o],basis,tempo))return;b={a,i}});if(b)gr[b.i].push(o);else if(gr.length<tage.length)gr.push([o]);else rest.push(o)}
  /* 4. Gruppen auf Tage legen: volle Tage nicht auf An- und Abreise, freie Tage gleichmäßig dazwischen */
  const wert=new Map(orte.map((o,i)=>[o,orte.length-i])),prio=g=>Math.max(...g.map(o=>wert.get(o)||0));
  gr.sort((a,b)=>prio(b)-prio(a));
  const innen=tage.length>2?tage.slice(1,-1):tage.slice(),rand=tage.length>2?[tage[0],tage.at(-1)]:[],klein=[];
  while(gr.length>innen.length){const i=gr.reduce((m,g,j)=>g.length<gr[m].length?j:m,0);klein.push(gr.splice(i,1)[0])}
  const belegt=gr.map((g,i)=>[innen[gr.length<2?0:Math.round(i*(innen.length-1)/(gr.length-1))],g]);
  for(const[d,g]of belegt)aus[d]=g.map(o=>halt(o,tempo));
  klein.forEach((g,i)=>{const d=rand[i];if(!d){rest.push(...g);return}aus[d]=g.slice(0,2).map(o=>halt(o,tempo));rest.push(...g.slice(2))});
  for(const d of tage)aus[d]=ordne(aus[d],{basis,datum:d});
  /* 5. Übrige noch in Lücken stecken */
  if(rest.length){const r=rest.splice(0).sort((a,b)=>(wert.get(b)||0)-(wert.get(a)||0)),e=erstelle(r,tage,{basis,tempo,fest:aus});return e}
  return{tage:aus,rest}}
 function gruppen(n,K,max,basis,tempo){
  if(!n.length)return{g:[],offen:[]};
  const s=[n[0]];while(s.length<K){let b=null;for(const o of n){if(s.includes(o))continue;const a=Math.min(...s.map(x=>km(x,o)));if(!b||a>b.a)b={a,o}}if(!b)break;s.push(b.o)}
  let m=s.map(o=>({lat:o.lat,lon:o.lon})),g,offen;
  for(let r=0;r<6;r++){g=m.map(()=>[]);offen=[];
   /* zuerst, wer am meisten zu verlieren hat, wenn seine nächste Gruppe voll ist */
   const q=n.map(o=>{const a=m.map(x=>km(x,o)).sort((x,y)=>x-y);return[o,(a[1]??a[0])-a[0]]}).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
   for(const o of q){const r2=m.map((x,i)=>[km(x,o),i]).sort((a,b)=>a[0]-b[0]),f=r2.find(([,i])=>passt(g[i],o,max)&&(!g[i].length||!voll([...g[i],o],basis,tempo)));f?g[f[1]].push(o):offen.push(o)}
   m=m.map((x,i)=>g[i].length?{lat:g[i].reduce((a,o)=>a+o.lat,0)/g[i].length,lon:g[i].reduce((a,o)=>a+o.lon,0)/g[i].length}:x)}
  return{g,offen}}
 return{km,weg,zeiten,ordne,erstelle,offen,hm,min,halt,DAUER,wtag}
})();
if(typeof module!=='undefined')module.exports=Plan;
