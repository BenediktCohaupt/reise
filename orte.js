/* Orte finden: Wikipedia und Wikivoyage (Fotos, Texte, Bekanntheit), OpenStreetMap (Strände, Aussicht, Essen, Öffnungszeiten).
   Jede Quelle darf ausfallen, ohne die anderen aufzuhalten. Alles von außen läuft durch cleanOrt (app.js). */
'use strict';
const KAT={strand:{n:'Strände',e:'Strand',c:'#2f6f86'},natur:{n:'Natur',e:'Natur',c:'#3b6b45'},aussicht:{n:'Aussicht',e:'Aussicht',c:'#7a5a3a'},kultur:{n:'Kultur',e:'Kultur',c:'#77504f'},aktiv:{n:'Erlebnis',e:'Erlebnis',c:'#5a5390'},essen:{n:'Essen',e:'Restaurant',c:'#80503a'},cafe:{n:'Cafés',e:'Café',c:'#69543f'},shop:{n:'Shopping',e:'Shopping',c:'#74507c'},nacht:{n:'Nachtleben',e:'Nachtleben',c:'#3f4a86'},well:{n:'Wellness',e:'Wellness',c:'#3a6f6a'}};
/* Anfragen je Dienst: höchstens max je per ms. Neuer Dienst: hier, in der CSP (index.html) und in SECURITY.md eintragen. */
const RL={'api.github.com':{max:5,per:1000},'en.wikipedia.org':{max:4,per:1000},'de.wikipedia.org':{max:4,per:1000},'en.wikivoyage.org':{max:3,per:1000},'de.wikivoyage.org':{max:3,per:1000},'commons.wikimedia.org':{max:3,per:1000},'overpass-api.de':{max:1,per:10000},'nominatim.openstreetmap.org':{max:1,per:1200},'geocoding-api.open-meteo.com':{max:4,per:1000},'tiles.openfreemap.org':{max:12,per:1000},'places.googleapis.com':{max:2,per:1000}};
const Netz=(()=>{const q={};
 async function warte(h){const r=RL[h];if(!r)throw new Error('Dienst nicht erlaubt: '+h);const l=q[h]||(q[h]=[]);for(;;){const n=Date.now();while(l.length&&n-l[0]>=r.per)l.shift();if(l.length<r.max){l.push(n);return}await new Promise(z=>setTimeout(z,r.per-(n-l[0])+5))}}
 /* bei Überlast höchstens 2 Wiederholungen mit wachsender Pause */
 async function json(url,o={}){const h=new URL(url).hostname;for(let a=0;;a++){await warte(h);const ab=new AbortController(),t=setTimeout(()=>ab.abort(),o.zeit||20000);let r;
   try{r=await fetch(url,{...o,signal:ab.signal,credentials:'omit'});if(r.ok)return await r.json()}catch(e){throw new Error(ab.signal.aborted?'Zeitüberschreitung':'keine Verbindung')}finally{clearTimeout(t)}
   if((r.status===429||r.status===503||r.status===504)&&a<2&&!o.einmal){const w=Math.min(20000,(+r.headers.get('retry-after')||0)*1000||1500*3**a);await new Promise(z=>setTimeout(z,w));continue}
   throw Object.assign(new Error('Fehler '+r.status),{status:r.status})}}
 return{json,warte}})();

const Orte=(()=>{
 const api=(host,p)=>Netz.json(`https://${host}/w/api.php?`+new URLSearchParams({action:'query',format:'json',formatversion:'2',origin:'*',...p}));
 /* ---------- Einordnen über kurze Beschreibungen (englisch und deutsch) ---------- */
 const NEIN=/\b(school|university|college|hospital|clinic|airport|airfield|airline|crash|flight|accident|submarine|ship|shipwreck|steamship|district|province|county|region|subdistrict|tambon|amphoe|municipality|city|town|village|suburb|neighbou?rhood|commune|quarter|capital|settlement|human settlement|railway|station|metro|highway|road|street|motorway|company|business|football|cricket|stadium|arena|tournament|championship|embassy|consulate|prison|battle|siege|earthquake|attack|murder|bombing|massacre|fire|power (plant|station)|constituency|diocese|language|people|ethnic|organi[sz]ation|agency|ministry|office|headquarters|broadcast|television|radio|newspaper|hotel|hostel|resort|residential|condominium|weekend house|housing|event|festival|olympic|apartment|factory|refinery|military|naval|barracks|research|institute|court|parliament|bank|internment|concentration camp|cemetery)\b|schule|gymnasium$|universität|hochschule|krankenhaus|klinik|flughafen|flugunfall|stadtteil|ortsteil|ortschaft|gemeinde|^stadt\b|landkreis|bezirk|provinz|dorf\b|siedlung|bahnhof|haltestelle|bahnstrecke|straße$|autobahn|unternehmen|stadion|botschaft|gefängnis|schlacht|anschlag|kraftwerk|wahlkreis|bistum|behörde|ministerium|hotel|wohnhaus|friedhof|gericht|kaserne|verein|sender|zeitung/i;
 const TROTZ=/historic(al)? (area|district|cent|quarter|site|street)|old town|altstadt|walking street|pedestrian|shopping (street|district|cent)|entertainment district|nightlife|night market|museum|temple|palace|castle|fortress|ruin|archaeolog|square|beach|strand|waterfall|national park|chinatown|floating|flaniermeile|platz\b|fußgängerzone|einkaufsstraße/i;
 const REG=[['strand',/\b(beach|beaches|cove|lagoon|playa|spiaggia|praia|plage|calanque|hat (?=[A-Z])|ao (?=[A-Z]))\b|strand\b|strände|badebucht/i],
  ['aktiv',/\b(theme park|amusement|water ?park|zoo|aquarium|safari|golf|diving|dive (site|shop|cent)|snorkel|surf|climbing|zip ?line|go-?kart|mini golf|boxing|cooking (class|school)|elephant (sanctuary|camp|park)|sanctuary|cabaret|show|circus|tour|boat trip|kayak|trekking|cable car|funicular|ski)\b|freizeitpark|erlebnis|tierpark|klettergarten|tauch|seilbahn|sommerrodel/i],
  ['nacht',/\b(night ?club|nightlife|entertainment district|bar|pub|cocktail|beer garden|disco|casino|live music)\b|diskothek|nachtleben|kneipe|biergarten/i],
  ['well',/\b(spa|massage|hot springs?|thermal|onsen|hammam|sauna|wellness|yoga)\b|therme|thermalbad|heilbad|heiße quelle/i],
  ['cafe',/\b(cafe|café|coffee|bakery|tea ?house|tea room|ice cream|patisserie|roastery)\b|kaffee|konditorei|bäckerei|eisdiele/i],
  ['essen',/\b(restaurant|eatery|food court|bistro|diner|trattoria|taverna?|street food|izakaya|steakhouse|seafood)\b|gasthaus|gaststätte|wirtshaus|imbiss/i],
  ['shop',/\b(market|markets|bazaar|souk|mall|shopping|department store|boutiques?)\b|einkaufs|markthalle|wochenmarkt|kaufhaus|flohmarkt/i],
  ['aussicht',/\b(viewpoint|view point|view|lookout|observation|skyscraper|tower|windmill|lighthouse|cape|headland|promontory|hill|mountain|peak|summit|cliff|skywalk|ferris wheel)\b|aussicht|turm\b|leuchtturm|\bberg\b|gipfel|\bkap\b|klippe|riesenrad|hügel/i],
  ['natur',/\b(park|garden|gardens|waterfall|falls|lake|river|island|islands|isle|islet|forest|jungle|mangrove|cave|caves|reserve|canyon|gorge|valley|volcano|crater|glacier|wetland|botanical|nature|bay|coast|archipelago|spring|rock formation|desert|dune|fjord|ko (?=[A-Z])|koh (?=[A-Z]))\b|garten\b|gärten|wasserfall|\bsee\b|insel\b|wald\b|höhle|schutzgebiet|schlucht|vulkan|\btal\b|bucht|klamm|naturpark/i],
  ['kultur',/\b(temple|wat|church|cathedral|basilica|chapel|mosque|synagogue|shrine|pagoda|stupa|monastery|abbey|convent|museum|gallery|palace|castle|fort|fortress|ruins?|monument|memorial|statue|historic(al)?|old town|heritage|theat(er|re)|opera|archaeological|amphitheat(er|re)|bridge|square|plaza|piazza|fountain|library|building|mansion|villa|house|gate|city walls?|aqueduct|tomb|mausoleum|landmark|tourist attraction|arch|obelisk|sculpture|cultural|walking street|chinatown)\b|tempel|kirche|dom\b|basilika|kapelle|moschee|schloss|burg\b|festung|ruine|denkmal|altstadt|theater|brücke|platz\b|brunnen|kloster|palast|bauwerk|gebäude|stadttor|stadtmauer|sehenswürdigkeit|galerie|mahnmal/i]];
 function kat(text,name=''){const t=String(text||''),a=t||name;if(t&&NEIN.test(t)&&!TROTZ.test(t))return null;if(!t&&NEIN.test(name)&&!TROTZ.test(name))return null;for(const[k,r]of REG)if(r.test(a))return k;if(t&&name&&!NEIN.test(name))for(const[k,r]of REG)if(r.test(name))return k;return null}

 const bild=u=>{if(!u||/\.svg|\/Tambon_|_map\b|[_-](locator|location)|Flag_of|Coat_of|Seal_of|Logo/i.test(u))return'';return u.split('?')[0]};
 const klein=u=>/\/thumb\//.test(u)?u.replace(/\/\d+px-([^/]+)$/,'/330px-$1'):u;

 /* ---------- Wikipedia: alle Artikel im Umkreis, nach Verweisen sortiert ---------- */
 async function wiki(l,m,r,seiten){const out=[];let off=0;
  for(let s=0;s<seiten;s++){const j=await api(l+'.wikipedia.org',{generator:'search',gsrsearch:`nearcoord:${Math.max(1,Math.round(r))}km,${m.lat.toFixed(4)},${m.lon.toFixed(4)}`,gsrsort:'incoming_links_desc',gsrlimit:'50',...(off?{gsroffset:off}:{}),prop:'coordinates|description|pageimages|pageprops'+(l==='en'?'|langlinks':''),piprop:'thumbnail|name',pithumbsize:'960',pilimit:'50',colimit:'50',ppprop:'wikibase_item',...(l==='en'?{lllang:'de',lllimit:'50'}:{})});
   for(const p of j.query?.pages||[]){const c=p.coordinates?.[0];if(!c)continue;const k=kat(p.description,p.title);if(!k)continue;const q=p.pageprops?.wikibase_item,de=p.langlinks?.[0]?.title;
    const titel=(de&&!/\(/.test(de)?de:p.title).replace(/ \([^)]*\)$/,'').replace(/^(.+), [^,]+$/,'$1');
    out.push({id:q?'q'+q.slice(1):'p'+l+p.pageid,n:titel,alt:p.title,k,lat:c.lat,lon:c.lon,x:p.description||'',b:bild(p.thumbnail?.source),bn:bild(p.thumbnail?.source)?p.pageimage||'':'',u:de?`https://de.wikipedia.org/wiki/${encodeURIComponent(de.replace(/ /g,'_'))}`:`https://${l}.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g,'_'))}`,s:'w',rang:(off||0)+p.index})}
   if(!j.continue?.gsroffset)break;off=j.continue.gsroffset}
  return out}

 /* ---------- Wikivoyage: Empfehlungen aus den Reiseführern ---------- */
 const saub=t=>String(t||'').replace(/<!--[\s\S]*?-->/g,'').replace(/<ref[\s\S]*?(<\/ref>|\/>)/g,'').replace(/\{\{(?:[^{}]|\{\{[^{}]*\}\})*\}\}/g,'').replace(/\[\[(?:File|Image|Datei|Bild):[^\]]*\]\]/gi,'').replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g,'$1').replace(/\[\[([^\]]*)\]\]/g,'$1').replace(/\[https?:\S+\s?([^\]]*)\]/g,'$1').replace(/<[^>]+>/g,'').replace(/'{2,}/g,'').replace(/&nbsp;/g,' ').replace(/&mdash;|&ndash;/g,'–').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
 function vorlagen(t){const out=[],re=/\{\{\s*(see|do|buy|eat|drink|listing|vcard)\s*(?=[|\n])/gi;let m;while((m=re.exec(t))){let i=m.index+2,e=1,l=0;const teile=[];let a=i;for(;i<t.length&&e>0;i++){const z=t[i]+(t[i+1]||'');if(z==='{{'){e++;i++}else if(z==='}}'){e--;if(!e)break;i++}else if(z==='[[')l++,i++;else if(z===']]')l--,i++;else if(t[i]==='|'&&e===1&&l<=0){teile.push(t.slice(a,i));a=i+1}}
   teile.push(t.slice(a,i));const f={};for(const x of teile.slice(1)){const g=x.indexOf('=');if(g>0)f[x.slice(0,g).trim().toLowerCase()]=x.slice(g+1).trim()}out.push([m[1].toLowerCase(),f])}return out}
 const DE_TYP=[['essen',/restaurant|fast|bistro|diner|snack|tavern/],['cafe',/cafe|café|bakery|ice/],['nacht',/\bbar\b|pub|club|nightlife|casino|disco|beer/],['shop',/market|mall|shop|store|souvenir|bazaar/],['strand',/beach/],['well',/spa|massage|thermal|sauna/],['aussicht',/view|tower|mountain|lighthouse|hill/],['natur',/park|garden|waterfall|lake|island|cave|nature|forest|valley|river/],['aktiv',/zoo|aquarium|amusement|theme|diving|sport|golf|tour|activity|water ?park|swimming/],['kultur',/museum|temple|church|castle|palace|monument|ruin|mosque|square|theat|sight|building|archaeolog|gallery|monastery|bridge|synagogue|statue|attraction|fort/]];
 async function voyage(l,m,r){const j=await api(l+'.wikivoyage.org',{generator:'search',gsrsearch:`nearcoord:${Math.max(3,Math.round(r))}km,${m.lat.toFixed(4)},${m.lon.toFixed(4)}`,gsrsort:'incoming_links_desc',gsrlimit:'12',prop:'revisions',rvprop:'content',rvslots:'main'});
  const out=[];for(const p of j.query?.pages||[])for(const[art,f]of vorlagen(p.revisions?.[0]?.slots?.main?.content||'')){
   const n=saub(f.name).slice(0,120),lat=parseFloat(f.lat),lon=parseFloat(f.long||f.lon);if(!n||!Number.isFinite(lat)||!Number.isFinite(lon))continue;
   const t=saub(f.content||f.description||f.comment),ty=(f.type||'').toLowerCase();if(/hotel|hostel|guest|resort|camp|sleep|airport|station|bus|ferry|taxi|hospital|police|consulate|embassy|bank|pharmacy|tourist info|rental|port|city|town|village/.test(ty)||art==='listing'&&!/^(see|do|eat|drink|buy)$/.test(ty))continue;
   const a=art==='listing'?ty:art;let k;
   if(a==='eat')k=/\b(caf[eé]|coffee|bakery|ice cream)\b/i.test(n)?'cafe':'essen';else if(a==='drink')k=/caf[eé]|coffee|tea/i.test(n+' '+t.slice(0,80))?'cafe':'nacht';else if(a==='buy')k='shop';else if(a==='vcard'){k=(DE_TYP.find(x=>x[1].test(ty))||[])[0]||kat('',n);if(!k)continue}else k=kat('',n)||kat(t.slice(0,140).replace(NEIN,' '))||(a==='do'?'aktiv':'kultur');
   const q=/^Q\d+$/.test(f.wikidata||'')?'q'+f.wikidata.slice(1):'';
   out.push({id:q||'v'+hash(n+lat.toFixed(3)+lon.toFixed(3)),n,k,lat,lon,x:'',t,oh2:saub(f.hours).slice(0,120),pr:saub(f.price).slice(0,120),datei:(f.image||'').replace(/^(File|Datei):/i,'').trim(),web:/^https?:\/\//.test(f.url||'')?f.url:'',u:`https://${l}.wikivoyage.org/wiki/${encodeURIComponent(p.title.replace(/ /g,'_'))}`,s:'v',spr:l})}
  return out}
 function hash(s){let h=5381;for(const c of norm(s))h=(h*33^c.codePointAt(0))>>>0;return h.toString(36)}
 const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/[^a-z0-9\u0e00-\u9fff]+/g,'');

 /* ---------- OpenStreetMap ---------- */
 async function osm(m,r,basis,int){const a=`(around:${Math.round(r*1000)},${m.lat.toFixed(4)},${m.lon.toFixed(4)})`,b=basis||m,nah=`(around:${Math.round(Math.min(r,6)*1000)},${b.lat.toFixed(4)},${b.lon.toFixed(4)})`;
  const q=`[out:json][timeout:25];(nwr[natural=beach][name]${a};nwr[tourism~"^(viewpoint|museum|zoo|theme_park|aquarium|attraction)$"][name]${a};nwr[waterway=waterfall][name]${a};nwr[leisure=water_park][name]${a};nwr[amenity=marketplace][name]${a};nwr[shop=mall][name]${a};nwr[leisure=nature_reserve][name]${a};);out tags center 300;`
   +(int.includes('essen')||int.includes('cafe')?`(nwr[amenity~"^(restaurant|cafe)$"][name][opening_hours][~"^(website|contact:website|cuisine)$"~"."]${nah};);out tags center 160;`:'')
   +(int.includes('well')?`(nwr[leisure=spa][name]${nah};nwr[shop=massage][name][opening_hours]${nah};nwr[natural=hot_spring][name]${a};);out tags center 60;`:'')
   +(int.includes('nacht')?`(nwr[amenity~"^(nightclub|bar|pub)$"][name][opening_hours]${nah};);out tags center 60;`:'');
  const j=await Netz.json('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:q}),zeit:40000});
  const KU={thai:'Thailändisch',italian:'Italienisch',pizza:'Pizza',seafood:'Fisch und Meeresfrüchte',indian:'Indisch',japanese:'Japanisch',sushi:'Sushi',chinese:'Chinesisch',burger:'Burger',vegetarian:'Vegetarisch',vegan:'Vegan',regional:'Regional',local:'Regional',french:'Französisch',mexican:'Mexikanisch',international:'International',greek:'Griechisch',spanish:'Spanisch',steak_house:'Steak',asian:'Asiatisch',coffee_shop:'Kaffee',breakfast:'Frühstück',german:'Deutsch',american:'Amerikanisch',turkish:'Türkisch',korean:'Koreanisch',vietnamese:'Vietnamesisch'};
  const out=[];for(const e of j.elements||[]){const t=e.tags||{},lat=e.lat??e.center?.lat,lon=e.lon??e.center?.lon;let n=t['name:de']||t['name:en']||t.int_name||t.name;if(!n||lat===undefined)continue;
   const la=/[a-z]/i.test(n),T=t.tourism,A=t.amenity;let k=t.natural==='beach'?'strand':T==='viewpoint'?'aussicht':T==='museum'?'kultur':/^(zoo|theme_park|aquarium)$/.test(T)||t.leisure==='water_park'?'aktiv':t.waterway||t.leisure==='nature_reserve'?'natur':A==='marketplace'||t.shop==='mall'?'shop':A==='restaurant'?'essen':A==='cafe'?'cafe':t.leisure==='spa'||t.shop==='massage'||t.natural==='hot_spring'?'well':A?'nacht':kat('',n)||(t.historic?'kultur':null);if(!k)continue;
   const art={strand:'Strand',aussicht:'Aussichtspunkt'}[k]||{museum:'Museum',zoo:'Zoo',theme_park:'Freizeitpark',aquarium:'Aquarium'}[T]||(t.waterway?'Wasserfall':A==='marketplace'?'Markt':t.shop==='mall'?'Einkaufszentrum':KAT[k].e);
   const ku=(t.cuisine||'').split(';').map(c=>KU[c.trim()]).filter(Boolean).slice(0,3).join(', ');
   const voll=['website','contact:website','phone','wikidata','wikipedia','cuisine','opening_hours','image','description'].filter(x=>t[x]).length;
   const web=t.website||t['contact:website']||'';
   out.push({id:/^Q\d+$/.test(t.wikidata||'')?'q'+t.wikidata.slice(1):'o'+e.type[0]+e.id,n:n.slice(0,120),k,lat,lon,x:ku?art+' · '+ku:art,oh:(t.opening_hours||'').slice(0,200),web:/^https?:\/\//.test(web)?web:'',s:'o',tags:voll+(la?0:-3)})}
  return out}

 /* ---------- Zusammenführen: gleiche Kennung oder gleicher Name in der Nähe ---------- */
 function gleich(a,b){const d=Plan.km(a,b);if(d>1.5)return false;const A=[a.n,a.alt].filter(Boolean).map(norm),B=[b.n,b.alt].filter(Boolean).map(norm);for(const x of A)for(const y of B){if(x===y&&x)return true;if(d<.6&&Math.min(x.length,y.length)>5&&(x.includes(y)||y.includes(x)))return true}return false}
 function misch(listen){const out=[],ids=new Map();for(const l of listen)for(const o of l){let z=ids.get(o.id)||out.find(x=>Math.abs(x.lat-o.lat)<.02&&gleich(x,o));
   if(!z){out.push({...o,q:new Set([o.s])});ids.set(o.id,out.at(-1));continue}
   z.q.add(o.s);for(const f of['x','t','b','bn','u','oh','oh2','pr','web','datei'])if(!z[f]&&o[f])z[f]=o[f];if(o.spr&&!z.spr)z.spr=o.spr;if(o.rang&&!(z.rang<=o.rang))z.rang=o.rang;if(o.tags)z.tags=Math.max(z.tags||0,o.tags);if(z.k==='kultur'&&o.k!=='kultur'&&o.s==='o')z.k=o.k}
  return out}
 /* Bekanntheit 0–100: Rang in Wikipedia, im Reiseführer erwähnt, Foto, Vollständigkeit in OSM */
 function ruhm(o){let p=o.rang?Math.max(8,55-10*Math.log2(1+o.rang/6)):0;if(o.q.has('v'))p+=25;if(o.b)p+=15;if(o.q.has('o'))p+=4+Math.min(8,Math.max(-6,(o.tags||0)*1.5));return Math.round(Math.max(1,Math.min(100,p)))}

 async function bilder(l){const mit=l.filter(o=>!o.b&&o.datei).slice(0,100);for(let i=0;i<mit.length;i+=50){const t=mit.slice(i,i+50);try{const j=await api('commons.wikimedia.org',{prop:'imageinfo',iiprop:'url',iiurlwidth:'960',titles:t.map(o=>'File:'+o.datei).join('|')});const nach=new Map((j.query?.normalized||[]).map(x=>[x.to,x.from]));for(const p of j.query?.pages||[]){const u=bild(p.imageinfo?.[0]?.thumburl);if(!u)continue;for(const o of t)if('File:'+o.datei===p.title||nach.get(p.title)==='File:'+o.datei){o.b=u;o.bn=p.title.replace(/^File:/,'')}}}catch(e){break}}}

 /* Alles holen. sag(text, anteil) meldet den Fortschritt */
 async function suche(reise,sag,zwischen){const m={lat:reise.lat,lon:reise.lon},r=reise.r,basis=reise.unt,dach=/^(DE|AT|CH|LI|LU)$/.test(reise.cc),fehl=[];let fertig=0;const teile=[['Wikipedia',()=>wiki('en',m,r,dach?2:4)],['Wikipedia (deutsch)',()=>wiki('de',m,r,dach?5:2)],['Wikivoyage',()=>voyage('de',m,r)],['Wikivoyage (englisch)',()=>voyage('en',m,r)],['OpenStreetMap',()=>osm(m,r,basis,reise.int)]];
  const l=await Promise.all(teile.map(async([n,f])=>{const ich=teile.find(x=>x[0]===n);try{return ich.erg=await f()}catch(e){fehl.push(n+': '+e.message);return[]}finally{fertig++;ich.ok=true;if(zwischen&&n!=='OpenStreetMap'&&teile.slice(0,4).every(x=>x.ok)&&!teile[4].ok)setTimeout(()=>{if(!teile[4].ok)zusammen(teile.slice(0,4).map(x=>x.erg||[])).then(z=>{if(!teile[4].ok&&z.length)zwischen(z)})});sag&&sag(fertig<teile.length?`${fertig} von ${teile.length} Quellen gelesen`:'Fotos werden zugeordnet',fertig/(teile.length+1))}}));
  /* OpenStreetMap ist oft langsam: Die anderen Quellen zeigen schon Karten, der Rest kommt dazu */
  async function zusammen(l){let o=misch([l[1],l[0],l[2],l[3],l[4]||[]]);const kern=s=>norm(String(s).replace(/\b(ko|koh|insel|island|isla|ilha|isle|provinz|province|region|stadt|city)\b/gi,'')),zn=kern(reise.n);o=o.filter(x=>x.k!=='natur'||kern(x.n)!==zn); /* das Reiseziel selbst ist kein Ausflug */
  for(const x of o)if(x.k==='natur'&&/\b(island|isle|islet|archipelago)\b|insel\b|inselgruppe/i.test(x.x)&&!/\b(park|garden|river|lake)\b/i.test(x.x)&&Plan.km(x,basis||m)>4)x.ins=1;o=o.filter(x=>Plan.km(x,m)<=r*1.15);await bilder(o);for(const x of o)x.r=ruhm(x);
  return o.sort((a,b)=>b.r-a.r).slice(0,450)}
  return{orte:await zusammen(l),fehl}}

 /* kurze Texte für die nächsten Karten nachladen (deutsch, sonst englisch) */
 async function texte(l){const je={};for(const o of l){const m=/^https:\/\/(de|en)\.wikipedia\.org\/wiki\/(.+)$/.exec(o.u||'');if(!m||o.tx)continue;(je[m[1]]||(je[m[1]]=[])).push([o,decodeURIComponent(m[2]).replace(/_/g,' ')])}
  await Promise.all(Object.entries(je).map(async([s,a])=>{a=a.slice(0,20);const j=await api(s+'.wikipedia.org',{prop:'extracts',exintro:'1',explaintext:'1',exsentences:'3',exlimit:'20',redirects:'1',titles:a.map(x=>x[1]).join('|')});const von=new Map();for(const r of[...(j.query?.normalized||[]),...(j.query?.redirects||[])])von.set(r.from,r.to);
   for(const[o,t]of a){let z=t;for(let i=0;i<3&&von.has(z);i++)z=von.get(z);const p=(j.query?.pages||[]).find(x=>x.title===z);o.tx=1;const e=(p?.extract||'').replace(/\s*\([^()]*[\u0e00-\u9fff\u0590-\u06ff][^()]*\)/g,'').replace(/\s+/g,' ').trim();if(e){if(!o.t||o.spr!=='de'){o.t=e.slice(0,600);o.spr=s}}}}))}

 async function urheber(datei){const j=await api('commons.wikimedia.org',{prop:'imageinfo',iiprop:'extmetadata',iiextmetadatafilter:'Artist|LicenseShortName',titles:'File:'+datei});const m=j.query?.pages?.[0]?.imageinfo?.[0]?.extmetadata||{};const d=new DOMParser().parseFromString(m.Artist?.value||'','text/html');return[(d.body.textContent||'').trim().replace(/\s+/g,' ').slice(0,80),(m.LicenseShortName?.value||'').slice(0,40)].filter(Boolean).join(' · ')}

 const ziel=q=>Netz.json('https://geocoding-api.open-meteo.com/v1/search?'+new URLSearchParams({name:q,count:'8',language:'de',format:'json'})).then(j=>(j.results||[]).filter(x=>!/^(AIR|RST|SCH|HSP)/.test(x.feature_code)).slice(0,6).map(x=>({n:x.name,lat:x.latitude,lon:x.longitude,cc:x.country_code||'',sub:[x.admin1!==x.name?x.admin1:'',x.country].filter(Boolean).join(', '),pop:x.population||0,fc:x.feature_code||''})));
 const adresse=(q,m)=>Netz.json('https://nominatim.openstreetmap.org/search?'+new URLSearchParams({q,format:'jsonv2',limit:'6','accept-language':'de',...(m?{viewbox:[m.lon-.6,m.lat+.6,m.lon+.6,m.lat-.6].join(','),bounded:'0'}:{})})).then(j=>(Array.isArray(j)?j:[]).map(x=>({n:String(x.name||x.display_name||'').split(',')[0].slice(0,80),lat:+x.lat,lon:+x.lon,sub:String(x.display_name||'').split(', ').slice(1,4).join(', ').slice(0,120),id:'o'+String(x.osm_type||'n')[0]+x.osm_id,art:x.type||''})).filter(x=>x.n&&Number.isFinite(x.lat)));
 return{gleich,suche,texte,urheber,ziel,adresse,kat,klein,norm,_t:{vorlagen,saub,misch,ruhm,bild}}
})();
if(typeof module!=='undefined')module.exports={Orte,KAT,RL};
