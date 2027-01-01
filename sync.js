/* Abgleich über ein privates GitHub-Repository: Zweig "sync", Datei state.json.
   Zusammengeführt wird je Eintrag: "basis" ist der zuletzt abgeglichene Stand, alles, was lokal davon
   abweicht, gilt als eigene Änderung und gewinnt; der Rest kommt vom Server. */
'use strict';
const Sync=(()=>{
 const BR='sync',MAPS=['reisen','o','w','plan','hak','eig','aus','kos'],TEILE1=['per'];
 const okUser=u=>/^[a-z0-9](?:[a-z0-9-]{0,38})$/i.test(u||''),okRepo=r=>/^[\w.-]{1,100}$/.test(r||''),okTok=t=>/^(github_pat_|ghp_)[A-Za-z0-9_]{20,250}$/.test(t||'');
 let C={},basis=null,sha=null,zust={cls:'',txt:'Nur auf diesem Gerät'},timer=0,spaet=false,kette=Promise.resolve();
 const an=()=>okUser(C.user)&&okRepo(C.repo)&&okTok(C.tok);
 const ui=(cls,txt)=>{zust={cls,txt};const e=$('#oSync');if(e){e.className='sync '+cls;e.lastElementChild.textContent=txt}};

 /* Zustand <-> flache Einträge */
 const ord=x=>Array.isArray(x)?x.map(ord):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,ord(x[k])])):x;
 function flach(s){const f={};for(const m of MAPS)for(const k in s[m])f[m+'/'+k]=JSON.stringify(ord(s[m][k]));for(const k of TEILE1)f[k]=JSON.stringify(ord(s[k]));return f}
 function tief(f){const s={v:1};for(const[p,v]of Object.entries(f)){const i=p.indexOf('/');if(i<0){s[p]=JSON.parse(v);continue}const m=p.slice(0,i),k=p.slice(i+1);(s[m]||(s[m]={}))[k]=JSON.parse(v)}return s}
 const S0={per:f=>!!f.per&&/"[ab]":"[^"]/.test(f.per)};
 const leer=()=>flach(cleanS({}));
 const offen=()=>{const a=flach(S);return Object.keys({...a,...basis}).filter(k=>a[k]!==basis[k])};
 /* erst = zum ersten Mal mit diesem Repository verbunden: Bei Widersprüchen gilt der Server, auch bei den Namen */
 let erst=false;
 function misch(remote){const r=flach(cleanS(remote)),a=flach(S),eigen=new Set(offen()),n={...r};for(const k of eigen)if(a[k]===undefined)delete n[k];else if(!(erst&&r[k]!==undefined&&(k!=='per'||S0.per(r))))n[k]=a[k];
  if(erst&&S0.per(r)){const tr=Object.keys(S.reisen).filter(k=>!r['reisen/'+k]);LS.set('tausch',{ich,r:tr});ich='';LS.set('ich','')}
  erst=false;LS.set('erst',false);
  /* Ein Ort, den eine Stimme oder ein Plan noch braucht, darf nicht verschwinden, weil ihn das andere Gerät vergessen hat */
  const brauch=(t,p)=>{const k='o/'+t+'/'+p;if(!n[k]&&n['reisen/'+t]){const v=r[k]||a[k]||(basis&&basis[k]);if(v)n[k]=v}};
  for(const k in n)if(k.startsWith('w/')&&n[k]==='1'){const x=k.split('/');brauch(x[1],x[3])}
  /* Jeder Ort steht je Reise nur an einem Tag: Der hier geänderte Tag gewinnt */
  const da=new Set(),pl=Object.keys(n).filter(k=>k.startsWith('plan/')).sort((x,y)=>eigen.has(y)-eigen.has(x)||(x<y?-1:1));
  for(const k of pl){const t=k.split('/')[1],l=JSON.parse(n[k]).filter(h=>{const q=t+'/'+h.p;if(da.has(q))return false;da.add(q);brauch(t,h.p);return true});l.length?n[k]=JSON.stringify(ord(l)):delete n[k]}
  const neu=cleanS(tief(n)),b=flach(neu),gleich=Object.keys({...a,...b}).every(k=>a[k]===b[k]);setzBasis(r);if(gleich)return;S=neu;LS.set('state',S);
  /* offene Eingaben nicht unter den Fingern neu zeichnen */
  const e=document.activeElement;if(!sheet&&!zieht&&!(e&&/INPUT|TEXTAREA|SELECT/.test(e.tagName)))draw();else{head();spaet=true}}
 const setzBasis=b=>{basis=b;LS.set('basis',b)};

 /* Anfragen: höchstens 5 je Sekunde, bei Überlast höchstens 3 Wiederholungen */
 const q=[];
 async function warte(){const r=RL['api.github.com'];for(;;){const n=Date.now();while(q.length&&n-q[0]>=r.per)q.shift();if(q.length<r.max){q.push(n);return}await new Promise(z=>setTimeout(z,r.per-(n-q[0])+5))}}
 const text=s=>s===401?'Schlüssel ungültig oder abgelaufen':s===403?'Keine Berechtigung (Contents: Read and write?)':s===404?'Repository nicht gefunden oder nicht freigegeben':'GitHub-Fehler '+s;
 const fehler=s=>Object.assign(new Error(text(s)),{status:s});
 async function gh(p,o={}){for(let a=0;;a++){await warte();const ab=new AbortController(),t=setTimeout(()=>ab.abort(),45000);let r;
   try{r=await fetch(`https://api.github.com/repos/${C.user}/${C.repo}${p}`,{cache:'no-store',signal:ab.signal,...o,headers:{Authorization:'Bearer '+C.tok,Accept:'application/vnd.github+json'}})}catch(e){throw new Error('keine Verbindung zu GitHub')}finally{clearTimeout(t)}
   if((r.status===429||r.status===503)&&a<3){const w=(+r.headers.get('retry-after')||0)*1000||800*2**a;if(w<=20000){await new Promise(z=>setTimeout(z,w));continue}}
   let j=null;try{j=await r.json()}catch(e){}return{ok:r.ok,status:r.status,j}}}
 const b64e=s=>{let o='';for(const b of new TextEncoder().encode(s))o+=String.fromCharCode(b);return btoa(o)},b64d=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
 async function lies(){const r=await gh(`/contents/state.json?ref=${BR}`);if(r.status===404)return null;if(!r.ok)throw fehler(r.status);sha=r.j.sha;let c=r.j.content;if(!c){/* über 1 MB liefert GitHub den Inhalt nur als Blob */const b=await gh('/git/blobs/'+sha);if(!b.ok)throw fehler(b.status);c=b.j.content}let d;try{d=JSON.parse(b64d(c))}catch(e){}
  if(!d||d.v!==1)throw new Error('state.json im Daten-Repository ist beschädigt');return d}
 async function zweig(){const b=await gh('/branches/'+BR);if(b.ok)return;if(b.status!==404)throw fehler(b.status);
  const r=await gh('');if(!r.ok)throw fehler(r.status);let h=await gh('/git/ref/heads/'+encodeURIComponent(r.j.default_branch));
  if(!h.ok){ /* ganz leeres Repository: erste Datei anlegen */const f=await gh('/contents/README.md',{method:'PUT',body:JSON.stringify({message:'Daten der Reise-App',content:b64e('# reise-daten\n\nPrivate Einträge der Reise-App (Zweig `sync`, `state.json`).\n')})});if(!f.ok)throw fehler(f.status);h=await gh('/git/ref/heads/'+encodeURIComponent(r.j.default_branch));if(!h.ok)throw fehler(h.status)}
  const n=await gh('/git/refs',{method:'POST',body:JSON.stringify({ref:'refs/heads/'+BR,sha:h.j.object.sha})});if(!n.ok&&n.status!==422)throw fehler(n.status)}
 async function schreib(){for(let t=0;t<4;t++){if(!offen().length&&sha)return;const f=flach(S);
   const r=await gh('/contents/state.json',{method:'PUT',body:JSON.stringify({message:'Reise-Daten aktualisiert',branch:BR,content:b64e(JSON.stringify({...tief(f),at:new Date().toISOString()})),...(sha?{sha}:{})})});
   if(r.ok){sha=r.j.content.sha;setzBasis(f);if(erst){erst=false;LS.set('erst',false)}if(offen().length)continue;return}
   if(r.status!==409&&r.status!==422)throw fehler(r.status);
   sha=null;const d=await lies();if(d)misch(d)}
  if(offen().length)throw new Error('zu viele gleichzeitige Änderungen')}
 const nach=fn=>kette=kette.then(async()=>{if(!an())return;try{await fn();ui('ok','Abgeglichen')}catch(e){ui('err','Nicht abgeglichen: '+e.message)}});
 return{
  an,flach,tief,wartet:()=>an()&&(zust.cls==='busy'||offen().length>0),stand:()=>zust,cfg:()=>({user:C.user,repo:C.repo}),
  melde(){if(!an()||!offen().length)return;ui('busy','Wird gleich abgeglichen');clearTimeout(timer);timer=setTimeout(()=>nach(()=>sha?schreib():lies().then(d=>{if(d)misch(d);return schreib()})),1500)},
  hole(neu){if(!an())return;ui('busy','Wird abgeglichen');return nach(async()=>{if(neu)await zweig();sha=null;const d=await lies();if(d)misch(d);await schreib()})},
  verbinde(user,repo,tok){tok=tok||C.tok;if(!okUser(user))return'Prüfe den Benutzernamen.';if(!okRepo(repo))return'Prüfe den Namen des Repositorys.';if(!okTok(tok))return'Der Schlüssel beginnt mit github_pat_.';
   if(LS.get('ziel','')!==user+'/'+repo){setzBasis(leer());erst=true;LS.set('erst',true);LS.set('ziel',user+'/'+repo)}C={user,repo,tok};LS.set('cfg',C);sha=null;this.hole(true);return''},
  trenne(){C={};clearTimeout(timer);LS.set('cfg',{});sha=null;ui('','Nur auf diesem Gerät')},
  start(){const c=LS.get('cfg',{})||{};C={user:c.user,repo:c.repo,tok:c.tok};const b=LS.get('basis',null);basis=b&&typeof b==='object'?b:leer();erst=LS.get('erst',false)===true;if(an())this.hole();
   document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')this.hole()});addEventListener('focusout',()=>setTimeout(()=>{const e=document.activeElement;if(spaet&&!sheet&&!zieht&&!(e&&/INPUT|TEXTAREA|SELECT/.test(e.tagName))){spaet=false;draw()}},150));addEventListener('online',()=>this.hole())}}
})();
