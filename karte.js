/* Karte: MapLibre mit Vektorkacheln von OpenFreeMap (OpenStreetMap-Daten), eigener dunkler Stil, Namen auf Deutsch oder lateinisch.
   Die Bibliothek (1,5 MB) wird erst geladen, wenn eine Karte gebraucht wird. */
'use strict';
const Karte=(()=>{
 const URL0='https://tiles.openfreemap.org';let M=null,lade=null,karte=null,el=null,marken=[],wartet=null;
 const NAME=['coalesce',['get','name:de'],['get','name:latin'],['get','name_en'],['get','name']];
 const b=(z,...s)=>['interpolate',['exponential',1.4],['zoom'],...s];
 const stil={version:8,glyphs:URL0+'/fonts/{fontstack}/{range}.pbf',sources:{o:{type:'vector',url:URL0+'/planet'}},layers:[
  {id:'bg',type:'background',paint:{'background-color':'#1d1f24'}},
  {id:'wald',type:'fill',source:'o','source-layer':'landcover',filter:['in',['get','class'],['literal',['wood','grass','wetland']]],paint:{'fill-color':'#1e2a24','fill-opacity':.8}},
  {id:'sand',type:'fill',source:'o','source-layer':'landcover',filter:['==',['get','class'],'sand'],paint:{'fill-color':'#4a4332'}},
  {id:'park',type:'fill',source:'o','source-layer':'park',paint:{'fill-color':'#20302a','fill-opacity':.6}},
  {id:'ort',type:'fill',source:'o','source-layer':'landuse',filter:['in',['get','class'],['literal',['residential','commercial','retail','industrial']]],paint:{'fill-color':'#26282f','fill-opacity':.9}},
  {id:'wasser',type:'fill',source:'o','source-layer':'water',paint:{'fill-color':'#10303a'}},
  {id:'fluss',type:'line',source:'o','source-layer':'waterway',minzoom:9,paint:{'line-color':'#10303a','line-width':1.4}},
  {id:'haus',type:'fill',source:'o','source-layer':'building',minzoom:14,paint:{'fill-color':'#2f323a'}},
  {id:'weg',type:'line',source:'o','source-layer':'transportation',minzoom:13,filter:['in',['get','class'],['literal',['service','track','path','pedestrian']]],paint:{'line-color':'#3a3d46','line-width':b(0,13,.5,17,3)}},
  {id:'str3',type:'line',source:'o','source-layer':'transportation',minzoom:11,filter:['==',['get','class'],'minor'],layout:{'line-cap':'round'},paint:{'line-color':'#3d414b','line-width':b(0,11,.4,17,9)}},
  {id:'str2',type:'line',source:'o','source-layer':'transportation',minzoom:8,filter:['in',['get','class'],['literal',['secondary','tertiary']]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#4d525e','line-width':b(0,8,.5,17,12)}},
  {id:'str1',type:'line',source:'o','source-layer':'transportation',filter:['in',['get','class'],['literal',['motorway','trunk','primary']]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#656b7a','line-width':b(0,5,.5,17,15)}},
  {id:'bahn',type:'line',source:'o','source-layer':'transportation',minzoom:10,filter:['==',['get','class'],'rail'],paint:{'line-color':'#50545f','line-width':1,'line-dasharray':[4,3]}},
  {id:'grenze',type:'line',source:'o','source-layer':'boundary',filter:['<=',['get','admin_level'],4],paint:{'line-color':'#6b6f7c','line-width':.8,'line-dasharray':[3,2]}},
  {id:'nstr',type:'symbol',source:'o','source-layer':'transportation_name',minzoom:13.5,layout:{'symbol-placement':'line','text-field':NAME,'text-font':['Noto Sans Regular'],'text-size':11},paint:{'text-color':'#a7abb6','text-halo-color':'#1d1f24','text-halo-width':1.4}},
  {id:'nwas',type:'symbol',source:'o','source-layer':'water_name',layout:{'text-field':NAME,'text-font':['Noto Sans Italic'],'text-size':12,'text-max-width':7},paint:{'text-color':'#6fa7b5','text-halo-color':'#10303a','text-halo-width':1}},
  {id:'nort',type:'symbol',source:'o','source-layer':'place',filter:['in',['get','class'],['literal',['city','town','village','suburb','island']]],layout:{'text-field':NAME,'text-font':['Noto Sans Regular'],'text-size':['match',['get','class'],'city',15,'town',13,11.5],'text-max-width':8,'symbol-sort-key':['coalesce',['get','rank'],20]},paint:{'text-color':'#d7d9df','text-halo-color':'#15171b','text-halo-width':1.5}}]};
 /* Strecke des Tages: gerade Verbindung, keine Straßenführung */
 const linie=p=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:p.length>1?p.map(x=>[x.lon,x.lat]):[]}});
 function hole(){return lade||(lade=(async()=>{const l=document.createElement('link');l.rel='stylesheet';l.href='lib/maplibre-gl.css';document.head.append(l);M=await import('./lib/maplibre-gl.mjs');M.setWorkerUrl(new URL('lib/maplibre-gl-worker.mjs',location.href).href);return M})().catch(e=>{lade=null;throw e}))}
 const geht=()=>{try{const c=document.createElement('canvas');return!!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}};
 /* zeigt Punkte [{lat,lon,t,kl,an,fn}] in der Hülle; strecke = Punkte für die Linie */
 async function zeig(huelle,punkte,strecke=[],neu=true){wartet={huelle,punkte,strecke,neu};const w=wartet;
  if(!geht()){huelle.innerHTML='<div class="mld">Dieses Gerät kann die Karte nicht anzeigen. Der Plan funktioniert trotzdem.</div>';return}
  if(!el){el=document.createElement('div');el.className='km'}
  if(el.parentNode!==huelle){huelle.replaceChildren(el)}
  try{await hole()}catch(e){if(w===wartet)huelle.innerHTML='<div class="mld">Karte konnte nicht geladen werden.</div>';return}
  if(w!==wartet)return;
  if(!karte){karte=new M.Map({container:el,style:stil,center:[10,48],zoom:3,attributionControl:{compact:true},dragRotate:false,pitchWithRotate:false,touchPitch:false,locale:{'AttributionControl.ToggleAttribution':'Quellen','Map.Title':'Karte','Marker.Title':'Ort'}});karte.touchZoomRotate.disableRotation();
   karte.on('load',()=>{karte.addSource('tag',{type:'geojson',data:linie(karte.strecke||[])});karte.addLayer({id:'tag',type:'line',source:'tag',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#3fd0c9','line-width':3,'line-dasharray':[1,1.8]}},'nort');karte.fertig=true;$('.maplibregl-compact-show',el)?.classList.remove('maplibregl-compact-show')});
   karte.on('error',()=>{})}
  karte.resize();marken.forEach(x=>x.remove());marken=punkte.map(p=>{const d=document.createElement('button');d.className='nd '+(p.kl||'')+(p.an?' an':'');d.innerHTML=`<i>${p.t}</i>`;d.setAttribute('aria-label',p.n||'Ort');d.onclick=e=>{e.stopPropagation();p.fn&&p.fn()};return new M.Marker({element:d}).setLngLat([p.lon,p.lat]).addTo(karte)});
  karte.strecke=strecke;if(karte.fertig)karte.getSource('tag').setData(linie(strecke));
  if(neu&&punkte.length){const g=new M.LngLatBounds();punkte.forEach(p=>g.extend([p.lon,p.lat]));karte.fitBounds(g,{padding:{top:44,bottom:36,left:40,right:56},maxZoom:14,duration:karte.fertig&&!ruhig.matches?500:0})}}
 const passe=()=>karte&&karte.resize();
 const flieg=p=>karte&&karte.easeTo({center:[p.lon,p.lat],duration:ruhig.matches?0:350});
 /* Kacheln für unterwegs: Übersicht im ganzen Gebiet, Straßen rund um die Orte. Der Service Worker legt sie ab. */
 const kx=(lon,z)=>Math.floor((lon+180)/360*2**z),ky=(lat,z)=>{const r=lat*Math.PI/180;return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*2**z)};
 async function vorladen(m,r,orte,sag){const tj=await Netz.json(URL0+'/planet'),vor=tj.tiles[0];if(!/^https:\/\/tiles\.openfreemap\.org\/planet\/[\w.-]+\/\{z\}\/\{x\}\/\{y\}\.pbf$/.test(vor))throw new Error('Kartendienst antwortet unerwartet');
  const s=new Set(),dl=r/111,dn=r/(111*Math.cos(m.lat*Math.PI/180)),add=(z,x,y)=>{if(s.size<420)s.add(z+'/'+x+'/'+y)};
  for(let z=3;z<=11;z++)for(let x=kx(m.lon-dn,z);x<=kx(m.lon+dn,z);x++)for(let y=ky(m.lat+dl,z);y<=ky(m.lat-dl,z);y++)add(z,x,y);
  for(const o of orte)for(const z of[12,13,14]){const x=kx(o.lon,z),y=ky(o.lat,z);for(const[a,c]of z<14?[[0,0],[1,0],[-1,0],[0,1],[0,-1]]:[[0,0]])add(z,x+a,y+c)}
  const l=[...s].map(k=>{const[z,x,y]=k.split('/');return vor.replace('{z}',z).replace('{x}',x).replace('{y}',y)});
  for(const f of['Noto Sans Regular','Noto Sans Italic'])for(const g of['0-255','256-511','512-767','7680-7935'])l.push(`${URL0}/fonts/${encodeURIComponent(f)}/${g}.pbf`);
  let n=0,fehl=0;const lauf=async()=>{for(let u;u=l.shift();){await Netz.warte('tiles.openfreemap.org');try{const r=await fetch(u);if(!r.ok&&r.status!==404&&r.status!==204)fehl++;await r.arrayBuffer()}catch(e){fehl++}n++;sag&&sag(n,n+l.length)}};await Promise.all([lauf(),lauf(),lauf(),lauf()]);return fehl}
 return{zeig,passe,flieg,vorladen}
})();
