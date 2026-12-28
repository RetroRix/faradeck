/* ================= FARADECK app.js ================= */
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem('fd_'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('fd_'+k,JSON.stringify(v))}catch(e){}}};
const uid=()=>Math.random().toString(36).slice(2,8).toUpperCase();
const nowT=()=>new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function havMi(a,b){const R=3958.8,dLa=(b[0]-a[0])*Math.PI/180,dLo=(b[1]-a[1])*Math.PI/180;
  const h=Math.sin(dLa/2)**2+Math.cos(a[0]*Math.PI/180)*Math.cos(b[0]*Math.PI/180)*Math.sin(dLo/2)**2;
  return 2*R*Math.asin(Math.sqrt(h))}
function routeLenMi(coords){let d=0;for(let i=1;i<coords.length;i++)d+=havMi(coords[i-1],coords[i]);return d}
function posAlong(coords,frac){ // returns {lat,lng,hdg}
  const total=routeLenMi(coords);let target=total*clamp(frac,0,1);
  for(let i=1;i<coords.length;i++){const seg=havMi(coords[i-1],coords[i]);
    if(target<=seg){const f=seg?target/seg:0;const lat=coords[i-1][0]+(coords[i][0]-coords[i-1][0])*f;
      const lng=coords[i-1][1]+(coords[i][1]-coords[i-1][1])*f;
      const hdg=(Math.atan2(coords[i][1]-coords[i-1][1],coords[i][0]-coords[i-1][0])*180/Math.PI+360)%360;
      return{lat,lng,hdg}}
    target-=seg}
  const l=coords[coords.length-1];return{lat:l[0],lng:l[1],hdg:0}}
function fmtMi(mi){if(mi==null||isNaN(mi))return'—';return mi>=100?Math.round(mi):mi.toFixed(1)}
function fmtDur(min){if(min==null||isNaN(min))return'—';min=Math.round(min);if(min<60)return min+' min';
  return Math.floor(min/60)+'h '+(min%60)+'m'}
function agoStr(t){const s=Math.max(0,(Date.now()-t)/1000);if(s<50)return'just now';if(s<3600)return Math.round(s/60)+' min ago';
  if(s<86400)return Math.round(s/3600)+'h ago';return Math.round(s/86400)+'d ago'}

/* ---------- i18n ---------- */
const I18N={
 en:{live:'LIVE',ontrip:'ON TRIP',arrived:'ARRIVED',tab_map:'Map',tab_dash:'Dashboard',tab_trips:'Trips',tab_people:'People',tab_garage:'Garage',
  startdrive:'Start My Live Drive',stopdrive:'Stop Drive',watchcode:'Watch by code',filetrip:'File a trip',arrivals:'Arrivals Board',
  sos:'SOS',imok:"I'M OK",filledup:'I filled up',settings:'Settings',vehicles:'Vehicles',maint:'Maintenance reminders'},
 es:{live:'EN VIVO',ontrip:'EN VIAJE',arrived:'LLEGÓ',tab_map:'Mapa',tab_dash:'Panel',tab_trips:'Viajes',tab_people:'Gente',tab_garage:'Garaje',
  startdrive:'Iniciar mi viaje en vivo',stopdrive:'Detener viaje',watchcode:'Ver por código',filetrip:'Registrar un viaje',arrivals:'Tablero de llegadas',
  sos:'SOS',imok:'ESTOY BIEN',filledup:'Llené el tanque',settings:'Ajustes',vehicles:'Vehículos',maint:'Recordatorios de mantenimiento'}};
const t=k=>(I18N[S.settings.lang]||I18N.en)[k]||I18N.en[k]||k;

/* ---------- persistent state ---------- */
const S={
  settings:Object.assign({units:'mph',lang:'en',mapStyle:'dark',myName:'Me',myCode:null,overspeed:75,
    rules:{offroute:true,late:true,arrived:true,overspeed:true},convoyGapMi:5,fatigueH:2,preset:'trip'},LS.get('settings',{})),
  vehicles:LS.get('vehicles',null), people:LS.get('people',null), trips:LS.get('trips',null),
  fences:LS.get('fences',[]), feed:LS.get('feed',[]), drives:LS.get('drives',[]),
  passport:LS.get('passport',{states:[],log:[]}), plates:LS.get('plates',[]),
  bingo:LS.get('bingo',null), trivia:LS.get('trivia',{score:0,idx:0}),
  radioFavs:LS.get('radioFavs',[]), maint:LS.get('maint',[]), journal:LS.get('journal',[]),
  places:LS.get('places',[]),
  parkedSpot:LS.get('parkedSpot',null), seeded:LS.get('seeded',false),
  tab:'map', view:'map', scene:'watch', focusCode:null, selPerson:null, selTrip:null, selDrive:null,
};
if(!S.settings.myCode)S.settings.myCode='FD-'+uid().slice(0,5);
S.focusCode=S.settings.myCode;
function save(){LS.set('settings',S.settings);LS.set('vehicles',S.vehicles);LS.set('people',S.people);
  LS.set('trips',S.trips);LS.set('fences',S.fences);LS.set('feed',S.feed.slice(0,80));LS.set('drives',S.drives);
  LS.set('passport',S.passport);LS.set('plates',S.plates);LS.set('bingo',S.bingo);LS.set('trivia',S.trivia);
  LS.set('radioFavs',S.radioFavs);LS.set('maint',S.maint);LS.set('journal',S.journal);LS.set('parkedSpot',S.parkedSpot);LS.set('seeded',true);
  LS.set('places',S.places)}

/* ---------- demo seed ---------- */
const DAD_ROUTE=[[44.049,-94.063],[44.35,-93.60],[44.977,-93.265],[43.40,-93.20],[41.586,-93.625],[40.30,-94.50],[39.099,-94.578],[38.50,-95.70],[37.687,-97.330],[36.50,-99.00],[35.222,-101.831],[34.20,-102.50],[33.578,-101.855],[32.40,-103.10],[31.759,-106.487]];
const ROB_ROUTE=[[32.312,-106.778],[32.45,-106.60],[32.65,-106.45],[32.779,-106.352],[32.899,-105.960]];
const DOL_ROUTE=[[31.759,-106.487],[31.95,-106.60],[32.312,-106.778]];
function seedDemo(){
  if(S.seeded&&S.people)return;
  const t0=Date.now();
  S.vehicles=[
    {id:'v-me',name:'My Vehicle',tank:16,mpg:28,fuel:11.5,milesSinceFill:126,is_demo:0},
    {id:'v-dad',name:"Dad's Silverado",tank:24,mpg:19,fuel:15,milesSinceFill:171,is_demo:1},
    {id:'v-rob',name:"Robert's Outback",tank:18,mpg:30,fuel:13,milesSinceFill:150,is_demo:1}];
  S.people=[
    {id:'p-dad',name:'Dad',rel:'Winsted, MN',code:'FD-DAD01',vehicle:'v-dad',is_demo:1},
    {id:'p-rob',name:'Robert',rel:'Partner',code:'FD-ROB02',vehicle:'v-rob',is_demo:1},
    {id:'p-dol',name:'Dolores',rel:'Family friend',code:'FD-DOL03',vehicle:'v-me',is_demo:1}];
  const mk=(id,code,pid,vname,from,to,route,depMinAgo,planMin,status)=>({id,code,personId:pid,driverName:S.people.find(p=>p.id===pid).name,
    vehicle:vname,fromName:from[0],toName:to[0],route:{coords:route,distMi:routeLenMi(route),durMin:planMin},
    departAt:new Date(t0-depMinAgo*60000).toISOString(),plannedMin:planMin,status,is_demo:1,progress:0});
  S.trips=[
    mk('tr-dad','FD-DAD01','p-dad',"Dad's Silverado",['Winsted, MN',44.049,-94.063],['El Paso, TX',31.759,-106.487],DAD_ROUTE,500,1140,'enroute'),
    mk('tr-rob','FD-ROB02','p-rob',"Robert's Outback",['Las Cruces, NM',32.312,-106.778],['Alamogordo, NM',32.899,-105.960],ROB_ROUTE,18,62,'enroute'),
    mk('tr-dol','FD-DOL03','p-dol','My Vehicle',['El Paso, TX',31.759,-106.487],['Las Cruces, NM',32.312,-106.778],DOL_ROUTE,300,55,'arrived')];
  S.maint=[{id:'m1',label:'Oil change — Silverado',due:'Due at 78,000 mi',is_demo:1},
           {id:'m2',label:'Tire rotation — Outback',due:'Due Jan 2027',is_demo:1}];
  S.feed=[
    {t:t0-18*60000,text:'Robert started his trip to Alamogordo, NM.',kind:'info',is_demo:1},
    {t:t0-62*60000,text:'Dad passed Kansas City — on time.',kind:'info',is_demo:1},
    {t:t0-245*60000,text:'Dolores arrived in Las Cruces, NM. Trip complete.',kind:'good',is_demo:1}];
  S.drives=[{id:'dr-dol',name:'Dolores — El Paso → Las Cruces',startedAt:t0-300*60000,is_demo:1,
    points:Array.from({length:41},(_,i)=>{const f=i/40;const pp=posAlong(DOL_ROUTE,f);
      return{t:t0-(300-f*55)*60000,lat:pp.lat,lng:pp.lng,spd:(f===0||f===1)?0:55+Math.round(Math.sin(f*9)*8),hdg:Math.round(pp.hdg)}}),
    distMi:routeLenMi(DOL_ROUTE)}];
  S.seeded=true;save();
}
seedDemo();

/* ---------- runtime (not persisted) ---------- */
const RT={myPos:null,myPrev:null,driving:false,driveStart:0,lastPub:0,lastMove:0,batt:null,gforce:0,
  watch:{}, mqtt:null, mqttOn:false, rec:null, recTimer:null, fatigueFired:false,
  demo:{}, myState:null, myCity:null, lastGeocode:0, lastTown:null, tourTown:null,
  mediaSendTarget:null, camStream:null, camRec:null, camChunks:[], voiceRec:null, voiceChunks:[],
  replay:{playing:false,idx:0,timer:null}, destPrompt:null, tripPick:{from:null,to:null},
  tripForm:{driver:null,from:'',to:'',when:'',veh:''},
  radar:{on:false,layer:null,path:null,host:null,timer:null,src:null},
  showFences:true, showRoute:true, spot:null, dir:null, layerTap:0, railTimer:null, renamePlace:null};
const DEMO_CFG={'FD-DAD01':{route:DAD_ROUTE,p:0.44,loopMin:16,base:66,driver:'Dad'},
  'FD-ROB02':{route:ROB_ROUTE,p:0.30,loopMin:8,base:58,driver:'Robert',pingpong:true},
  'FD-DOL03':{route:DOL_ROUTE,p:1,loopMin:9,base:0,driver:'Dolores',ended:true}};
for(const code in DEMO_CFG)RT.demo[code]={...DEMO_CFG[code],dir:1,spd:DEMO_CFG[code].base,lastT:Date.now()-4000,trail:[]};
// A demo driver removed in an earlier session stays removed: RT.demo is
// rebuilt from the static DEMO_CFG on every load, so prune any demo code
// that no longer has a person record — no ghost engine, trail or marker.
// (This also keeps the Garage's remove-demo-data effective across reloads.)
if(S.people)for(const code in RT.demo)if(!S.people.find(p=>p.code===code))delete RT.demo[code];

/* helpers bound to state */
const myVehicle=()=>S.vehicles.find(v=>!v.is_demo)||S.vehicles[0];
const personByCode=c=>S.people.find(p=>p.code===c);
const isDemoCode=c=>!!DEMO_CFG[c];
function spdUnit(){return S.settings.units==='kmh'?'km/h':'mph'}
function cvSpd(mph){return S.settings.units==='kmh'?mph*1.60934:mph}
function fmtSpd(mph){return Math.round(cvSpd(mph||0))}
function liveStatusOf(code){
  // RT.demo[code] can be gone while a kept trip still names the code
  // (driver removed, trips kept) — fall through to OFFLINE then.
  if(isDemoCode(code)&&RT.demo[code])return RT.demo[code].ended?'ENDED':'LIVE';
  if(code===S.settings.myCode)return RT.myPos?((Date.now()-RT.myPos.t<60000)?'LIVE':'STALE'):'OFFLINE';
  const w=RT.watch[code];if(!w||!w.pos)return'OFFLINE';
  if(w.ended)return'ENDED';return(Date.now()-w.pos.t>60000)?'STALE':'LIVE'}
function posOf(code){
  if(code===S.settings.myCode)return RT.myPos;
  if(isDemoCode(code)&&RT.demo[code]){const d=RT.demo[code];const p=posAlong(d.route,d.p);
    return{lat:p.lat,lng:p.lng,spd:d.ended?0:d.spd,hdg:p.hdg,t:d.lastT,code}}
  const w=RT.watch[code];return w?w.pos:null}
function tripOf(code){return S.trips.find(tr=>tr.code===code)}
function tripProgress(tr){
  if(!tr)return 0;
  if(tr.status==='arrived')return 1;
  if(isDemoCode(tr.code)&&RT.demo[tr.code])return RT.demo[tr.code].p;
  const pos=posOf(tr.code);if(!pos||!tr.route)return tr.progress||0;
  // nearest-point progress along route coords
  let best=1e9,bi=0;tr.route.coords.forEach((c,i)=>{const d=havMi([pos.lat,pos.lng],c);if(d<best){best=d;bi=i}});
  let done=0;for(let i=1;i<=bi;i++)done+=havMi(tr.route.coords[i-1],tr.route.coords[i]);
  // refine with partial segment
  if(bi<tr.route.coords.length-1){const a=tr.route.coords[bi],b=tr.route.coords[bi+1];
    const seg=havMi(a,b),da=havMi(a,[pos.lat,pos.lng]);if(seg>0)done+=clamp(da,0,seg)}
  return clamp(done/(tr.route.distMi||1),0,1)}
function tripEta(tr){
  if(!tr)return{live:null,planned:null,delta:null};
  const planned=new Date(tr.departAt).getTime()+tr.plannedMin*60000;
  const prog=tripProgress(tr);const pos=posOf(tr.code);
  let live=null;
  if(tr.status==='arrived')live=new Date(tr.departAt).getTime()+tr.plannedMin*60000*0.94;
  else if(pos&&prog>0.02){const elapsed=(Date.now()-new Date(tr.departAt).getTime())/60000;
    const totalEst=elapsed/Math.max(prog,0.02);live=Date.now()+(totalEst-elapsed)*60000}
  return{live,planned,delta:live?Math.round((live-planned)/60000):null}}
function statusSentence(code){
  const p=personByCode(code);const name=code===S.settings.myCode?'You':(p?p.name:'Driver');
  const tr=tripOf(code);const pos=posOf(code);const st=liveStatusOf(code);
  if(st==='OFFLINE')return `${name} ${name==='You'?'are':'is'} not sharing right now — no signal yet.`;
  if(st==='ENDED')return `${name} finished driving. Last trip is complete.`;
  if(!pos)return `${name}: waiting for a position…`;
  const spd=fmtSpd(pos.spd);
  if(tr&&(tr.status==='enroute')){
    const eta=tripEta(tr);const rem=(1-tripProgress(tr))*tr.route.distMi;
    const etaTxt=eta.live?new Date(eta.live).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}):'—';
    const when=eta.live?Math.max(0,Math.round((eta.live-Date.now())/60000)):null;
    const onTime=eta.delta==null?'':(Math.abs(eta.delta)<=3?' — on time':eta.delta>3?` — running ${eta.delta} min late`:` — ${-eta.delta} min early`);
    return `${name} ${name==='You'?'are':'is'} driving to ${tr.toName} — ${fmtMi(rem)} ${S.settings.units==='kmh'?'km':'mi'} to go, ETA ${etaTxt}${when!=null?` (${fmtDur(when)} away)`:''}${onTime}. Currently ${pos.spd>3?`moving at ${spd} ${spdUnit()}`:'stopped'}.`}
  return `${name} ${name==='You'?'are':'is'} ${pos.spd>3?`driving at ${spd} ${spdUnit()}`:'stopped'}${RT.myCity&&code===S.settings.myCode?` near ${RT.myCity}`:''}.`}
function addFeed(text,kind='info',demo=0){S.feed.unshift({t:Date.now(),text,kind,is_demo:demo});S.feed=S.feed.slice(0,80);save();
  if(S.view==='people')renderSheet()}
function toast(msg,kind=''){const d=document.createElement('div');d.className='toast '+kind;d.textContent=msg;
  $('#toastStack').appendChild(d);setTimeout(()=>{d.style.opacity='0';d.style.transition='opacity .4s'},4200);setTimeout(()=>d.remove(),4700)}

/* ================= MAP ================= */
let map,markers={},routeLine=null,fenceLayers={},tileLayers=[],trailLines={};
function initMap(){
  map=L.map('map',{zoomControl:false}).setView([35.5,-102],5);
  setTile(S.settings.mapStyle);
  L.control.zoom({position:'bottomright'}).addTo(map);
  map.on('movestart',()=>{hideRail()});
  map.on('click',e=>{
    if(RT.fencePick){RT.fencePick(e.latlng);RT.fencePick=null;return}
    if(RT.layerTap&&Date.now()-RT.layerTap<350)return; // a marker/layer was tapped, not bare map
    if(document.body.classList.contains('rail-open')){hideRail();return} // tap only dismisses the rail
    const sheetWasOpen=S.view!=='map';
    closeSheetToMap();
    if(sheetWasOpen)return; // tap only dismissed the sheet
    if(mapFull||document.body.classList.contains('overlay'))return;
    if($('#modalRoot').firstChild)return; // modal up — never act on map taps
    if(!$('#promptCard').classList.contains('hidden'))return; // prompt up — never act
    openSpot(e.latlng);
  });
}
const ESRI_BASE='https://server.arcgisonline.com/ArcGIS/rest/services/';
const TILE_SETS={
  dark:['Canvas/World_Dark_Gray_Base','Canvas/World_Dark_Gray_Reference'],
  light:['Canvas/World_Light_Gray_Base','Canvas/World_Light_Gray_Reference'],
  satellite:['World_Imagery','Canvas/World_Dark_Gray_Reference'],
  terrain:null // OpenTopoMap — single keyless layer, labels baked in
};
/* one map-status surface (Skybound #mapNote pattern): names the active
   overlay + source, and carries tile trouble. Exactly one element. */
let noteKind=null;
function showMapNote(text,kind){
  const n=$('#mapNote');if(!n)return;
  noteKind=kind||null;n.textContent=text;n.classList.remove('hidden');
}
function clearMapNote(){const n=$('#mapNote');if(n)n.classList.add('hidden');noteKind=null}
let tileChangeT=0,tileErrs=0,tileOks=0,tileErrNoted=false;
function setTile(style){
  tileLayers.forEach(l=>map.removeLayer(l));tileLayers=[];
  tileChangeT=Date.now();tileErrs=0;tileOks=0;tileErrNoted=false;
  const add=(url,opts)=>{
    const l=L.tileLayer(url,opts);
    l.on('tileerror',()=>{if(Date.now()-tileChangeT<10000){tileErrs++;
      if(tileErrs>6&&!tileErrNoted){tileErrNoted=true;
        showMapNote("Map tiles aren't loading — connection or tile service problem.",'tile')}}});
    l.on('tileload',()=>{tileOks++;if(tileOks>6&&noteKind==='tile')clearMapNote()});
    tileLayers.push(l.addTo(map));
  };
  if(style==='terrain'){add('https://tile.opentopomap.org/{z}/{x}/{y}.png',
    {attribution:'© OpenStreetMap contributors, SRTM',maxZoom:17});return}
  const set=TILE_SETS[style]||TILE_SETS.dark;
  set.forEach(svc=>add(ESRI_BASE+svc+'/MapServer/tile/{z}/{y}/{x}',
    {attribution:'© Esri, © OpenStreetMap contributors',maxZoom:19}));
}
/* ---------- weather radar overlay (RainViewer / IEM NEXRAD) ---------- */
const RV_JSON='https://api.rainviewer.com/public/weather-maps.json';
const IEM_URL='https://mesonet.agron.iastate.edu/cache/tile.py/1.0.0/nexrad-n0q-900913/{z}/{x}/{y}.png';
function inUSBox(ll){return ll.lat>=15&&ll.lat<=75&&ll.lng>=-180&&ll.lng<=-60}
async function radarFetchPath(){
  const r=await fetch(RV_JSON);const j=await r.json();
  const past=(j.radar&&j.radar.past)||[];if(!past.length)throw new Error('no radar frames');
  return{host:j.host,path:past[past.length-1].path}; // frame paths are opaque — never build from timestamps
}
async function setRadar(on){
  const btn=$('#layerRail [data-ov="radar"]');
  if(!on){
    if(RT.radar.layer){map.removeLayer(RT.radar.layer);RT.radar.layer=null}
    if(RT.radar.timer){clearInterval(RT.radar.timer);RT.radar.timer=null}
    RT.radar.on=false;RT.radar.path=null;
    if(btn)btn.classList.remove('on');
    if(noteKind==='radar')clearMapNote();
    return;
  }
  try{
    let url;
    if(inUSBox(map.getCenter())){url=IEM_URL;RT.radar.path=null;
      RT.radar.src='NOAA NEXRAD radar via Iowa State IEM'}
    else{const f=await radarFetchPath();RT.radar.host=f.host;RT.radar.path=f.path;
      url=f.host+f.path+'/256/{z}/{x}/{y}/2/1_1.png';RT.radar.src='RainViewer radar'}
    const opts={opacity:.6,zIndex:400};
    if(RT.radar.path)opts.maxNativeZoom=7; // RainViewer serves a placeholder above z7
    RT.radar.layer=L.tileLayer(url,opts).addTo(map);
    RT.radar.on=true;if(btn)btn.classList.add('on');
    showMapNote('Radar overlay: '+RT.radar.src,'radar');
    if(RT.radar.timer)clearInterval(RT.radar.timer);
    RT.radar.timer=setInterval(refreshRadarPath,600000); // fresh frame path every 10 min
  }catch(e){
    RT.radar.on=false;if(btn)btn.classList.remove('on');
    showMapNote('Weather radar unavailable right now — the radar service did not answer.','radar');
  }
}
async function refreshRadarPath(){
  if(!RT.radar.on||!RT.radar.layer||!RT.radar.path)return; // IEM source needs no path refresh
  try{const f=await radarFetchPath();
    if(f.path!==RT.radar.path){RT.radar.path=f.path;RT.radar.host=f.host;
      RT.radar.layer.setUrl(f.host+f.path+'/256/{z}/{x}/{y}/2/1_1.png')}
  }catch(e){}
}
/* ---------- live breadcrumb trails ---------- */
const TRAIL_COLORS=['#57c8ff','#ffb454','#b48cff','#ff8fa3','#7de08d','#ffd166'];
function trailColor(code){if(code===S.settings.myCode)return'#3dff9e';
  let h=0;for(const ch of code)h=(h*31+ch.charCodeAt(0))>>>0;return TRAIL_COLORS[h%TRAIL_COLORS.length]}
function pushTrail(arr,lat,lng){
  if(!arr)return;
  const last=arr[arr.length-1];
  if(last&&havMi(last,[lat,lng])<0.0124)return; // <20 m — not worth a point
  arr.push([lat,lng]);if(arr.length>300)arr.splice(0,arr.length-300);
}
function pinIcon(code,pos){
  const p=personByCode(code);const name=code===S.settings.myCode?'ME':(p?p.name:'?');
  const st=liveStatusOf(code);
  const cls=code===S.settings.myCode?'me':(st==='STALE'?'stale':'');
  const sos=RT.watch[code]&&RT.watch[code].sos;
  return L.divIcon({className:'fd-marker',iconSize:[34,34],iconAnchor:[17,17],
    html:`<div class="fd-pin ${cls} ${sos?'sos':''}">${esc(name.slice(0,2).toUpperCase())}</div>`})}
function refreshMarkers(){
  if(!window.map||typeof L==='undefined')return;
  const codes=new Set([S.settings.myCode,...S.people.map(p=>p.code),...Object.keys(RT.watch)]);
  codes.forEach(code=>{
    const pos=posOf(code);if(!pos){if(markers[code]){map.removeLayer(markers[code]);delete markers[code]}return}
    if(!markers[code]){markers[code]=L.marker([pos.lat,pos.lng],{icon:pinIcon(code,pos)}).addTo(map);
      markers[code].on('click',()=>{RT.layerTap=Date.now();closeSpot();S.focusCode=code;S.selPerson=(personByCode(code)||{}).id||null;updateFocusCard();if(S.view==='dash')renderSheet()});
    }else markers[code].setLatLng([pos.lat,pos.lng]);
    markers[code].setIcon(pinIcon(code,pos));
    const p=personByCode(code);
    markers[code].bindPopup(`<b>${esc(code===S.settings.myCode?'You':(p?p.name:'Driver'))}</b> ${isDemoCode(code)?'<span class="pill demo">DEMO</span>':''}<br>${esc(statusSentence(code))}`);
  });
  // trip route line for focused enroute trip (rail toggle: RT.showRoute)
  const tr=tripOf(S.focusCode);
  if(routeLine){map.removeLayer(routeLine);routeLine=null}
  if(RT.showRoute&&tr&&tr.route&&(tr.status==='enroute'||tr.status==='scheduled')){
    routeLine=L.polyline(tr.route.coords,{color:'#57c8ff',weight:3,opacity:.75,dashArray:'1 7',lineCap:'round'}).addTo(map);
    const dest=tr.route.coords[tr.route.coords.length-1];
    if(!markers['__dest']){markers['__dest']=L.marker(dest,{icon:L.divIcon({className:'fd-dest',html:'<div class="fd-flag">🏁</div>',iconSize:[24,24],iconAnchor:[4,20]})}).addTo(map);
      markers['__dest'].on('click',()=>{RT.layerTap=Date.now()})}
    else markers['__dest'].setLatLng(dest);
  } else if(markers['__dest']){map.removeLayer(markers['__dest']);delete markers['__dest']}
  // geofences (rail toggle: RT.showFences)
  if(RT.showFences)S.fences.forEach(f=>{
    if(!fenceLayers[f.id]){fenceLayers[f.id]=L.circle([f.lat,f.lng],{radius:f.rMi*1609.34,color:'#b48cff',weight:1.5,fillColor:'#b48cff',fillOpacity:.07}).addTo(map).bindPopup(`⌂ ${esc(f.name)}`);
      fenceLayers[f.id].on('click',()=>{RT.layerTap=Date.now()})}
  });
  for(const id in fenceLayers)if(!RT.showFences||!S.fences.find(f=>f.id===id)){map.removeLayer(fenceLayers[id]);delete fenceLayers[id]}
  // live breadcrumb trails — solid, code-coloured, distinct from the dashed planned route
  const want={};
  const addTrail=(code,pts)=>{if(pts&&pts.length>1)want[code]=pts};
  Object.keys(RT.watch).forEach(c=>addTrail(c,RT.watch[c].trail));
  Object.keys(RT.demo).forEach(c=>addTrail(c,RT.demo[c].trail));
  if(RT.rec&&RT.rec.points)addTrail(S.settings.myCode,RT.rec.points.map(p=>[p.lat,p.lng]));
  for(const code in trailLines)if(!want[code]){map.removeLayer(trailLines[code]);delete trailLines[code]}
  for(const code in want){
    if(trailLines[code])trailLines[code].setLatLngs(want[code]);
    else trailLines[code]=L.polyline(want[code],{color:trailColor(code),weight:2,opacity:.55,interactive:false}).addTo(map);
  }
}
function updateCounters(){
  let live=0,ontrip=0;
  const codes=new Set([S.settings.myCode,...S.people.map(p=>p.code),...Object.keys(RT.watch)]);
  codes.forEach(c=>{if(liveStatusOf(c)==='LIVE')live++});
  S.trips.forEach(tr=>{if(tr.status==='enroute')ontrip++});
  const arr=S.trips.filter(tr=>tr.status==='arrived').length;
  $('#cLive').textContent=live;$('#cTrip').textContent=ontrip;$('#cArr').textContent=arr;
}

/* ================= MQTT ================= */
function mqttConnect(){
  if(typeof mqtt==='undefined'){$('#connDot').className='dot off';$('#connLab').textContent='NO NET';return}
  try{
    RT.mqtt=mqtt.connect('wss://broker.emqx.io:8084/mqtt',{clientId:'faradeck-'+uid().toLowerCase(),reconnectPeriod:4000,clean:true});
    RT.mqtt.on('connect',()=>{RT.mqttOn=true;$('#connDot').className='dot on';$('#connLab').textContent='LINK';
      RT.mqtt.subscribe(`faradeck/${S.settings.myCode}/msg`);
      RT.mqtt.subscribe(`faradeck/${S.settings.myCode}/event`);
      Object.keys(RT.watch).forEach(subscribeWatch);});
    RT.mqtt.on('close',()=>{RT.mqttOn=false;$('#connDot').className='dot off';$('#connLab').textContent='OFFLINE'});
    RT.mqtt.on('message',(topic,buf)=>{
      let m;try{m=JSON.parse(buf.toString())}catch(e){return}
      const parts=topic.split('/');const code=parts[1],kind=parts[2];
      if(kind==='pos')onRemotePos(code,m);
      else if(kind==='msg')onRemoteMsg(code,m);
      else if(kind==='event')onRemoteEvent(code,m);
    });
  }catch(e){$('#connDot').className='dot off';$('#connLab').textContent='OFFLINE'}
}
function pub(code,kind,obj){if(RT.mqtt&&RT.mqttOn)RT.mqtt.publish(`faradeck/${code}/${kind}`,JSON.stringify(obj),
  kind==='pos'?{retain:true}:undefined)} // retained pos: a late watcher sees the last position immediately
function subscribeWatch(code){
  if(!RT.mqtt)return;
  RT.mqtt.subscribe(`faradeck/${code}/pos`);RT.mqtt.subscribe(`faradeck/${code}/event`);
  if(!RT.watch[code])RT.watch[code]={pos:null,ended:false,sos:false,trail:[]};
}
function onRemotePos(code,m){
  if(code===S.settings.myCode)return;
  if(!RT.watch[code])RT.watch[code]={pos:null,ended:false,sos:false,trail:[]};
  RT.watch[code].pos={lat:m.lat,lng:m.lng,spd:m.spd||0,hdg:m.hdg||0,alt:m.alt,t:m.t||Date.now(),code};
  RT.watch[code].ended=false;
  if(!RT.watch[code].trail)RT.watch[code].trail=[];
  pushTrail(RT.watch[code].trail,m.lat,m.lng);
  evalRules(code);checkFences(code,RT.watch[code].pos);
  refreshMarkers();updateCounters();updateFocusCard();
  if(S.view==='dash'&&S.focusCode===code)renderSheet();
}
function onRemoteMsg(code,m){
  if(m.type==='note'){showPrompt({title:'💬 Note from a watcher',big:m.text||'',sub:'Message for you',actions:[['Got it',null]]});
    addFeed(`Note received: “${m.text}”`,'info')}
  else if(m.type==='dest'){showPrompt({title:'➤ Destination sent to you',big:m.text||'',sub:'A watcher sent you a place to go',
    actions:[['NAVIGATE?','nav'],['Not now',null]],navQ:m.text});addFeed(`Destination sent to you: ${m.text}`,'info')}
  else if(m.type==='media'){showPrompt({title:'♪ Sent to driver',big:m.name||'Media',sub:(m.kind==='radio'?'Radio station':'Video / link')+' — tap play when safe',
    actions:[['▶ Play','media'],['Dismiss',null]],mediaUrl:m.url});addFeed(`Media sent to you: ${m.name}`,'info')}
}
function onRemoteEvent(code,m){
  const p=personByCode(code);const name=p?p.name:code;
  if(!RT.watch[code])RT.watch[code]={pos:null,ended:false,sos:false,trail:[]};
  if(m.type==='sos'){RT.watch[code].sos=true;toast(`🆘 SOS from ${name}!`,'alert');addFeed(`SOS — ${name} needs help!`,'alert');showPrompt({title:'🆘 SOS',big:`${name} pressed SOS`,sub:'Open their location and head to them if you can.',actions:[['Directions to them','dir'],['Close',null]],code})}
  if(m.type==='ok'){RT.watch[code].sos=false;toast(`✓ ${name} checked in OK`,'good');addFeed(`${name} checked in: I'm OK.`,'good')}
  if(m.type==='crash'){toast(`⚠ Possible crash — ${name}`,'alert');addFeed(`Possible crash detected for ${name}. Check in with them.`,'alert')}
  if(m.type==='ended'){RT.watch[code].ended=true;RT.watch[code].trail=[];addFeed(`${name}'s drive ended.`,'info')}
  refreshMarkers();updateFocusCard();
}

/* ================= MY DRIVE (geolocation) ================= */
let geoWatch=null;
function startDrive(){
  if(!navigator.geolocation){toast('Geolocation is not available on this device.','alert');return}
  RT.driving=true;RT.driveStart=Date.now();RT.fatigueFired=false;
  RT.rec={id:'dr-'+uid(),name:'My drive — '+new Date().toLocaleDateString(),startedAt:Date.now(),points:[],distMi:0,is_demo:0};
  geoWatch=navigator.geolocation.watchPosition(onMyPos,err=>{toast('Location error: '+err.message,'alert')},
    {enableHighAccuracy:true,maximumAge:3000,timeout:20000});
  const tr=S.trips.find(x=>x.code===S.settings.myCode&&x.status==='scheduled');
  if(tr){tr.status='enroute';save()}
  addFeed('You started a live drive. Code '+S.settings.myCode,'good');
  toast('You are LIVE — code '+S.settings.myCode,'good');renderSheet();updateDriveBar();
}
function stopDrive(){
  if(geoWatch!=null)navigator.geolocation.clearWatch(geoWatch);geoWatch=null;
  RT.driving=false;
  pub(S.settings.myCode,'event',{t:Date.now(),type:'ended'});
  if(RT.rec&&RT.rec.points.length>3){RT.rec.distMi=routeLenMi(RT.rec.points.map(p=>[p.lat,p.lng]));S.drives.unshift(RT.rec);save()}
  RT.rec=null;
  const tr=S.trips.find(x=>x.code===S.settings.myCode&&x.status==='enroute');
  if(tr){tr.status='arrived';save();addFeed('You arrived — trip complete.','good')}
  addFeed('Your live drive ended.','info');renderSheet();updateDriveBar();updateCounters();
}
function onMyPos(p){
  const c=p.coords;const prev=RT.myPos;
  const spdMph=c.speed!=null?c.speed*2.23694:(prev?havMi([prev.lat,prev.lng],[c.latitude,c.longitude])/Math.max(1,(Date.now()-prev.t)/1000)*3600:0);
  RT.myPos={lat:c.latitude,lng:c.longitude,spd:spdMph,hdg:c.heading||0,alt:c.altitude,t:Date.now(),code:S.settings.myCode};
  if(prev){const d=havMi([prev.lat,prev.lng],[c.latitude,c.longitude]);
    if(d>0.002){const v=myVehicle();if(v){v.milesSinceFill=(v.milesSinceFill||0)+d;v.fuel=Math.max(0,(v.fuel??v.tank)-d/(v.mpg||25));save()}
      RT.lastMove=Date.now()}}
  if(RT.rec)RT.rec.points.push({t:Date.now(),lat:c.latitude,lng:c.longitude,spd:Math.round(spdMph),hdg:Math.round(c.heading||0)});
  if(Date.now()-RT.lastPub>5000){RT.lastPub=Date.now();
    pub(S.settings.myCode,'pos',{t:Date.now(),lat:c.latitude,lng:c.longitude,spd:Math.round(spdMph*10)/10,hdg:Math.round(c.heading||0),alt:c.altitude,name:S.settings.myName,batt:RT.batt})}
  checkFences(S.settings.myCode,RT.myPos);evalRules(S.settings.myCode);
  if(!RT.fatigueFired&&RT.driveStart&&(Date.now()-RT.driveStart)>S.settings.fatigueH*3600000){
    RT.fatigueFired=true;toast('You have been driving '+S.settings.fatigueH+'h — time for a break.','alert');
    addFeed('Fatigue nudge: '+S.settings.fatigueH+'h of continuous driving.','alert')}
  maybeGeocode();
  refreshMarkers();updateCounters();updateFocusCard();updateDriveBar();
  if(S.view==='dash'&&S.focusCode===S.settings.myCode)renderSheet();
}
if(navigator.getBattery)navigator.getBattery().then(b=>{RT.batt=Math.round(b.level*100);
  b.addEventListener('levelchange',()=>RT.batt=Math.round(b.level*100))}).catch(()=>{});

/* motion: g-force + crash suspect */
let lastAcc=null,crashArmed=false;
window.addEventListener('devicemotion',e=>{
  const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;
  const mag=Math.sqrt(a.x*a.x+a.y*a.y+a.z*a.z)/9.81;RT.gforce=Math.round(mag*10)/10;
  if(lastAcc!=null){const delta=Math.abs(mag-lastAcc);
    if(delta>2.6&&RT.driving&&RT.myPos&&RT.myPos.spd>8&&!crashArmed){crashArmed=true;crashConfirm()}}
  lastAcc=mag;
});
function crashConfirm(){
  let n=20;showModal(`<h3>⚠ Possible crash detected</h3>
    <p style="color:var(--dim);font-size:13.5px">A hard impact was sensed. If you don't respond, an alert goes to your watchers.</p>
    <div class="count-num" id="crashCount">${n}</div>
    <div class="btnrow"><button class="btn green block" id="crashOk">I'm OK — false alarm</button></div>`);
  const iv=setInterval(()=>{n--;const el=$('#crashCount');if(el)el.textContent=n;
    if(n<=0){clearInterval(iv);closeModal();crashArmed=false;
      pub(S.settings.myCode,'event',{t:Date.now(),type:'crash'});
      addFeed('Possible crash alert sent to your watchers (no response).','alert');toast('Crash alert sent.','alert')}},1000);
  $('#crashOk').onclick=()=>{clearInterval(iv);closeModal();crashArmed=false;
    pub(S.settings.myCode,'event',{t:Date.now(),type:'ok'});toast("OK — glad you're fine.",'good')};
}

/* ================= DEMO ENGINE ================= */
setInterval(()=>{
  const tNow=Date.now();
  for(const code in RT.demo){const d=RT.demo[code];if(d.ended)continue;
    const dp=1/(d.loopMin*60);d.p+=dp*d.dir;
    if(d.pingpong){if(d.p>=1){d.p=1;d.dir=-1}if(d.p<=0){d.p=0;d.dir=1}}
    else if(d.p>=1){d.p=1;d.ended=true;const tr=tripOf(code);if(tr){tr.status='arrived';save();addFeed(`${d.driver} arrived at ${tr.toName}.`,'good',1)}}
    d.spd=Math.max(0,d.base+Math.sin(tNow/47000+code.length)*7+(d.p>0.97||d.p<0.02?-(d.base-5):0));
    if(d.p>=1||d.p<=0)d.spd=0;
    d.lastT=tNow;
    const tr=tripOf(code);if(tr)tr.progress=d.p;
    const dpos=posOf(code);if(dpos)pushTrail(d.trail,dpos.lat,dpos.lng);
    checkFences(code,dpos);
  }
  refreshMarkers();updateCounters();updateFocusCard();updateFsChip();
  if(hudFull)renderHudFull();
  if(S.view==='dash'&&isDemoCode(S.focusCode))renderSheet();
  if(S.view==='trips'&&!sheetBusy()&&!tripFormDirty())renderSheet();
},3000);
function sheetBusy(){const ae=document.activeElement;
  // An open autocomplete session also counts as busy: its field may have
  // lost focus (iOS drops it on a suggestion tap) while the user is
  // still mid-pick, and a re-render would tear the dropdown down.
  return !!((ae&&$('#sheet').contains(ae)&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName))||acSess)}
/* The trips sheet re-renders from scratch, so a refresh while the file-a-
   trip form holds anything the user put there — typed text, a picked
   address, a chosen departure time — wipes it all (the fields render
   empty). On iOS the address field loses focus the moment a suggestion
   is tapped (the programmatic focus() in the pick handler does not hold
   there), sheetBusy() goes false, and the 3 s tick rebuilt the form
   under the owner mid-entry: the picked address vanished and the
   departure time he had just set was erased — the "jump + crash" he
   reported. While the form is dirty the tick leaves it alone; the
   arrivals board simply refreshes on the next explicit render. */
function tripFormDirty(){
  if(RT.tripPick.from||RT.tripPick.to||acSess)return true;
  const f=RT.tripForm;if(!f)return false;
  const defDriver=S.settings.myName==='Me'?'':S.settings.myName;
  return !!((f.driver!=null&&f.driver!==defDriver)||f.from||f.to||f.when);
}

/* ================= GEOFENCES + RULES ================= */
const fenceState={};
function checkFences(code,pos){
  if(!pos)return;
  S.fences.forEach(f=>{
    const inside=havMi([pos.lat,pos.lng],[f.lat,f.lng])<=f.rMi;const key=code+f.id;
    if(fenceState[key]===undefined){fenceState[key]=inside;return}
    if(inside&&!fenceState[key]){const who=code===S.settings.myCode?'You':(personByCode(code)||{}).name||code;
      addFeed(`${who} arrived at ${f.name}.`,'good',isDemoCode(code)?1:0);toast(`⌂ ${who} arrived at ${f.name}`,'good')}
    if(!inside&&fenceState[key]){const who=code===S.settings.myCode?'You':(personByCode(code)||{}).name||code;
      addFeed(`${who} left ${f.name}.`,'info',isDemoCode(code)?1:0)}
    fenceState[key]=inside});
}
const ruleState={};
function evalRules(code){
  const pos=posOf(code);if(!pos)return;const R=S.settings.rules;const who=code===S.settings.myCode?'You':(personByCode(code)||{}).name||code;
  const key=(k)=>code+k;
  if(R.overspeed){const over=pos.spd>S.settings.overspeed;
    if(over&&!ruleState[key('sp')])addFeed(`${who} is over the speed alert (${fmtSpd(pos.spd)} ${spdUnit()} > ${fmtSpd(S.settings.overspeed)}).`,'alert',isDemoCode(code)?1:0);
    ruleState[key('sp')]=over}
  const tr=tripOf(code);
  if(tr&&tr.route&&tr.status==='enroute'){
    if(R.offroute){let best=1e9;tr.route.coords.forEach(c=>best=Math.min(best,havMi([pos.lat,pos.lng],c)));
      const off=best>3;if(off&&!ruleState[key('off')])addFeed(`${who} looks off-route (${fmtMi(best)} mi from the planned line).`,'alert',isDemoCode(code)?1:0);
      ruleState[key('off')]=off}
    if(R.late){const eta=tripEta(tr);const late=eta.delta!=null&&eta.delta>15;
      if(late&&!ruleState[key('late')])addFeed(`${who} is running ${eta.delta} min late to ${tr.toName}.`,'alert',isDemoCode(code)?1:0);
      ruleState[key('late')]=late}
    if(R.arrived&&tripProgress(tr)>0.985&&tr.status==='enroute'){tr.status='arrived';save();
      addFeed(`${who} arrived at ${tr.toName}.`,'good',isDemoCode(code)?1:0);toast(`🏁 ${who} arrived at ${tr.toName}`,'good')}
  }
}

/* reverse geocode (throttled) → city/state for passport + tour */
async function maybeGeocode(){
  if(!RT.myPos)return;
  if(Date.now()-RT.lastGeocode<120000)return;
  if(RT.myPos.spd<2&&RT.myCity)return;
  RT.lastGeocode=Date.now();
  try{
    const r=await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${RT.myPos.lat}&longitude=${RT.myPos.lng}&localityLanguage=en`);
    const j=await r.json();RT.myCity=j.city||j.locality||null;RT.myState=j.principalSubdivision||null;
    if(RT.myState){const st=RT.myState;
      if(!S.passport.states.includes(st)){S.passport.states.push(st);
        S.passport.log.unshift({state:st,t:Date.now()});save();
        toast(`🛂 State line: welcome to ${st} — passport stamped!`,'good');
        addFeed(`Crossed into ${st}. Trip Passport stamped.`,'good')}}
    if(j.city||j.locality)RT.tourTown=j.city||j.locality;
  }catch(e){}
}

/* ================= UI FRAMEWORK ================= */
const SCENES=[['watch','👁 Watch'],['care','♥ Care'],['roadtrip','➤ Road Trip'],['convoy','🚗 Convoy'],
  ['parked','🅿 Parked'],['media','♪ Media'],['replay','⏮ Replay'],['tech','⚒ Tech'],
  ['tour','🎧 Tour'],['backseat','🎲 Backseat'],['camp','⛺ Camp'],['passport','🛂 Passport']];
function renderScenes(){
  $('#scenes').innerHTML=SCENES.map(([id,lab])=>`<button class="chip ${S.scene===id?'active':''}" data-scene="${id}">${lab}</button>`).join('');
  $$('#scenes .chip').forEach(c=>c.onclick=()=>applyScene(c.dataset.scene));
}
function applyScene(id){
  if(RT.dir)endDirections(); // scenes replace the sheet — end any in-app route with it
  S.scene=id;renderScenes();
  const go=(view,tab,preset)=>{S.view=view;S.tab=tab;if(preset)S.settings.preset=preset;
    $$('#tabbar .tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));renderSheet();updateFocusCard()};
  switch(id){
    case 'watch':go('map','map');break;
    case 'care':go('dash','dash','care');break;
    case 'roadtrip':go('trips','trips','trip');break;
    case 'convoy':go('convoy','map');break;
    case 'parked':go('parked','map');break;
    case 'media':go('media','dash');break;
    case 'replay':go('replay','trips');break;
    case 'tech':go('dash','dash','tech');break;
    case 'tour':go('tour','map');break;
    case 'backseat':go('backseat','trips');break;
    case 'camp':go('camp','map');break;
    case 'passport':go('passport','people');break;
  }
}
function setTab(tab){if(RT.dir)endDirections(); // leaving the view ends any in-app route
  S.tab=tab;S.view=tab;S.scene='';
  $$('#tabbar .tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
  renderScenes();renderSheet();updateFocusCard()}
/* ---------- tap-the-map spot sheet + saved places ---------- */
function closeSpot(){
  if(RT.spot&&RT.spot.marker&&typeof map!=='undefined'&&map){try{map.removeLayer(RT.spot.marker)}catch(e){}}
  RT.spot=null;
}
async function reverseName(ll){
  try{
    const r=await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${ll.lat}&longitude=${ll.lng}&localityLanguage=en`);
    const j=await r.json();
    const nm=[j.city||j.locality||'',j.principalSubdivision||''].filter(Boolean).join(', ');
    return nm||null;
  }catch(e){return null}
}
function openSpot(ll,nameHint){
  closeSpot();
  const spot={open:true,lat:ll.lat,lng:ll.lng,name:nameHint||null,marker:null,savedId:null};
  RT.spot=spot;
  spot.marker=L.marker([ll.lat,ll.lng],{icon:L.divIcon({className:'fd-dest',
    html:'<div class="fd-spotpin">📍</div>',iconSize:[28,28],iconAnchor:[14,24]})}).addTo(map);
  spot.marker.on('click',()=>{RT.layerTap=Date.now()});
  renderSpotCard();
  if(!nameHint)reverseName(ll).then(nm=>{if(RT.spot===spot&&nm){spot.name=nm;renderSpotCard()}});
}
function renderSpotCard(){
  const fc=$('#focusCard');const spot=RT.spot;
  if(!spot||!spot.open||S.view!=='map')return;
  if(fc.contains(document.activeElement)&&/INPUT/.test(document.activeElement.tagName))return; // don't wipe a name being typed
  fc.classList.add('open');
  const dist=RT.myPos?havMi([RT.myPos.lat,RT.myPos.lng],[spot.lat,spot.lng]):null;
  const saved=spot.savedId?S.places.find(p=>p.id===spot.savedId):null;
  const destCode=(S.focusCode&&S.focusCode!==S.settings.myCode)?S.focusCode:null;
  const destName=destCode?((personByCode(destCode)||{}).name||destCode):null;
  fc.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
      <span class="fc-name">📍 ${esc(spot.name||'Dropped pin')}</span>
      <button class="btn small ghost" id="spotX" aria-label="Close spot">✕</button></div>
    <div class="fc-meta">${spot.lat.toFixed(5)}, ${spot.lng.toFixed(5)}${dist!=null?` • ${fmtMi(dist)} mi from you`:''}</div>
    <label class="flab">Place name</label>
    <input class="inp" id="spotName" value="${esc(saved?saved.name:(spot.name||''))}" placeholder="Name this place">
    <div class="btnrow">
      <button class="btn small" id="spotDir">Directions</button>
      ${destCode?`<button class="btn small" id="spotSend">Send to ${esc(destName)}</button>`:''}
      <button class="btn small ${saved?'':'primary'}" id="spotSave">${saved?'✓ Saved':'☆ Save place'}</button>
    </div>`;
  $('#spotX').onclick=()=>{closeSpot();updateFocusCard()};
  $('#spotDir').onclick=()=>{const nm=($('#spotName')?$('#spotName').value.trim():'')||spot.name||'Dropped pin';
    startDirections({lat:spot.lat,lng:spot.lng,name:nm})};
  const sv=$('#spotSave');if(sv)sv.onclick=()=>{
    const nm=$('#spotName').value.trim()||spot.name||'Dropped pin';
    if(spot.savedId){const pl=S.places.find(p=>p.id===spot.savedId);if(pl){pl.name=nm;save()}}
    else{const pl={id:'pl-'+uid(),name:nm,lat:spot.lat,lng:spot.lng};S.places.unshift(pl);spot.savedId=pl.id;save()}
    toast('Place saved: '+nm,'good');renderSpotCard()};
  const sd=$('#spotSend');if(sd)sd.onclick=()=>{
    const nm=$('#spotName').value.trim()||spot.name||`${spot.lat.toFixed(5)}, ${spot.lng.toFixed(5)}`;
    if(isDemoCode(destCode)){toast('Demo driver — destination simulated: “'+nm+'”','good');
      addFeed(`You sent a destination to ${destName}: ${nm}`,'info');return}
    pub(destCode,'msg',{t:Date.now(),type:'dest',text:nm,from:S.settings.myName});
    toast('Destination sent to '+destName,'good');addFeed(`You sent a destination to ${destName}: ${nm}`,'info')};
}
function updateFocusCard(){
  const fc=$('#focusCard');
  if(S.view!=='map'){fc.classList.remove('open');return}
  if(RT.spot&&RT.spot.open){renderSpotCard();return}
  const code=S.focusCode;const p=personByCode(code);const pos=posOf(code);const st=liveStatusOf(code);
  const name=code===S.settings.myCode?'You':(p?p.name:code);
  fc.classList.add('open');
  fc.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
      <span class="fc-name">${esc(name)} ${isDemoCode(code)?'<span class="pill demo">DEMO</span>':''}</span>
      <span class="pill ${st==='LIVE'?'live':st==='STALE'?'stale':'ended'}">${st}</span></div>
    <div class="fc-status">${esc(statusSentence(code))}</div>
    <div class="fc-meta">${pos?`${fmtSpd(pos.spd)} ${spdUnit()} • updated ${agoStr(pos.t)} • code <span class="kbd">${esc(code)}</span>`:'No position yet'}
    </div>
    <div class="btnrow">
      <button class="btn small" onclick="focusOnMap('${code}')">◎ Center</button>
      <button class="btn small" onclick="S.view='dash';S.tab='dash';syncTabs();renderSheet()">◉ Dashboard</button>
      ${code!==S.settings.myCode&&pos?`<button class="btn small" onclick="dirToDriver('${code}')">Directions to them</button>`:''}
      ${p&&code!==S.settings.myCode?`<button class="btn small danger" onclick="confirmRemoveDriver('${p.id}')">Remove driver</button>`:''}
    </div>`;
}
function focusOnMap(code){closeSpot();const pos=posOf(code);if(pos&&window.map)map.flyTo([pos.lat,pos.lng],Math.max(map.getZoom(),11))}
function openGmaps(url){
  /* Open in a NEW tab via a real anchor click — never window.open().
     Faradeck runs as an iOS standalone (home-screen) web app, and
     window.open() from a standalone app can hand the app's OWN webview
     to the external page: the link the owner tapped opened Maps, and
     when he closed Maps and came back, Faradeck was a blank white
     screen with no navigation chrome to escape it (his report). An
     anchor with target=_blank keeps Faradeck's document untouched in
     its own tab; the resume hardening below is the safety net for the
     return trip. */
  try{const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';
    document.body.appendChild(a);a.click();a.remove()}
  catch(e){try{window.open(url,'_blank')}catch(e2){}}
}
/* ================= IN-APP DIRECTIONS =================
   Directions used to be a Google Maps link (openGmaps): on the
   owner's iPhone it handed him to Apple Maps, and coming back left
   Faradeck on a white screen. Directions are now computed and drawn
   inside Faradeck (OSRM, the same router the trip routes use): the
   route line goes on Faradeck's own map and the steps live in a
   sheet panel (S.view==='directions', rendered from RT.dir, so the
   3 s tick and any other re-render reproduce the panel instead of
   wiping it, and the Leaflet layer is untouched by re-renders).
   "Open in Maps" stays as a secondary button for anyone who wants
   the external app. */
let dirLine=null,dirStartMark=null;
function startDirections(target){
  if(!target||target.lat==null||target.lng==null||isNaN(+target.lat)||isNaN(+target.lng)){
    toast('No destination position to route to.','alert');return}
  endDirections(); // clear any previous route first
  if(mapFull)setMapFull(false);
  if(hudFull)setHudFull(false);
  const d={target:{lat:+target.lat,lng:+target.lng,name:target.name||'Destination'},
    origin:null,fromCentre:false,loading:false,error:null,route:null,steps:null};
  RT.dir=d;
  S.view='directions';
  if(RT.myPos){d.origin={lat:RT.myPos.lat,lng:RT.myPos.lng};d.loading=true;renderSheet();loadDirRoute()}
  else renderSheet(); // no position yet: the panel says so and offers the map-centre start
}
async function loadDirRoute(){
  const d=RT.dir;if(!d||!d.origin)return;
  d.loading=true;d.error=null;renderSheet();
  const res=await getRouteSteps(d.origin,d.target);
  if(RT.dir!==d)return; // directions were ended or replaced while loading
  d.loading=false;
  if(res.error){d.error=res.error;renderSheet();return}
  d.route=res;d.steps=res.steps;drawDirRoute(res.coords);renderSheet();
}
function dirFromCentre(){
  const d=RT.dir;if(!d||typeof map==='undefined'||!map)return;
  const c=map.getCenter();d.origin={lat:c.lat,lng:c.lng};d.fromCentre=true;loadDirRoute();
}
function drawDirRoute(coords){
  if(typeof map==='undefined'||!map||!coords||coords.length<2)return;
  clearDirLayers();
  dirLine=L.polyline(coords,{color:'#57c8ff',weight:5,opacity:.92}).addTo(map);
  const d=RT.dir;
  if(d&&d.origin)dirStartMark=L.circleMarker([d.origin.lat,d.origin.lng],
    {radius:6,color:'#04121c',weight:2,fillColor:'#3dff9e',fillOpacity:1}).addTo(map);
  try{map.fitBounds(dirLine.getBounds(),{padding:[46,46]})}catch(e){}
}
function clearDirLayers(){
  if(typeof map!=='undefined'&&map){
    if(dirLine){try{map.removeLayer(dirLine)}catch(e){}dirLine=null}
    if(dirStartMark){try{map.removeLayer(dirStartMark)}catch(e){}dirStartMark=null}}
  else{dirLine=null;dirStartMark=null}
}
function endDirections(){
  clearDirLayers();
  RT.dir=null;
  if(S.view==='directions'){S.view='map';renderSheet()}
}
function dirMapsUrl(d){
  let u=`https://www.google.com/maps/dir/?api=1&destination=${d.target.lat},${d.target.lng}`;
  if(d.origin)u+=`&origin=${d.origin.lat},${d.origin.lng}`;
  return u;
}
function dirToDriver(code){
  const pos=posOf(code);
  if(!pos){toast('No position for that driver yet.','alert');return}
  const p=personByCode(code);
  startDirections({lat:pos.lat,lng:pos.lng,name:p?p.name:code});
}
function dirToTrip(id){
  const tr=S.trips.find(x=>x.id===id);if(!tr)return;
  const cs=tr.route&&tr.route.coords;
  if(cs&&cs.length){const last=cs[cs.length-1];
    startDirections({lat:last[0],lng:last[1],name:tr.toName});return}
  geocode(tr.toName).then(g=>startDirections({lat:g.lat,lng:g.lng,name:tr.toName}))
    .catch(()=>toast('Could not find that destination.','alert'));
}
function viewDirections(sh){
  const d=RT.dir;
  if(!d){sh.innerHTML=`${head('Directions','')}
    <div class="empty-note">No active route. Tap the map, a driver, or a saved place and choose Directions.</div>
    <div class="btnrow"><button class="btn" onclick="setTab('map')">Back to map</button></div>`;return}
  let body='';
  if(!d.origin){
    body=`<div class="empty-note">We don't have your location yet, so there is nothing to route from. Start a Live Drive, or tap ⌖ Center on me in the Layers rail, then try again.</div>
    <div class="btnrow"><button class="btn primary" onclick="dirFromCentre()">Route from the map centre instead</button></div>
    <div style="font-size:12px;color:var(--faint);margin-top:6px">A route from the map centre starts wherever the map is looking — not from where you are.</div>`;
  }else if(d.loading){
    body=`<div class="empty-note">Finding the road route…</div>`;
  }else if(d.error==='noroute'){
    body=`<div class="empty-note">No driving route found to ${esc(d.target.name)} — the road network doesn't reach there from ${d.fromCentre?'the map centre':'your location'}.</div>`;
  }else if(d.route){
    const r=d.route;const arr=new Date(Date.now()+r.durMin*60000);
    body=`<div class="tiles">
      <div class="tile"><div class="tv">${fmtMi(r.distMi)}</div><div class="tl">Miles</div></div>
      <div class="tile"><div class="tv">${fmtDur(r.durMin)}</div><div class="tl">Drive time</div></div>
      <div class="tile"><div class="tv">${arr.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}</div><div class="tl">Arrive ~</div></div>
    </div>
    <div style="font-size:12px;color:var(--dim);margin-top:8px">${d.fromCentre?'Starts at the map centre — not your live position. ':''}${esc(r.src)}${r.src.indexOf('straight-line')===0?' — not a road route.':''}</div>
    <div class="sec-label">Turn by turn</div>
    <div class="dir-steps">${(d.steps||[]).map(s=>`<div class="dir-step"><div class="dir-step-tx">${esc(s.text)}</div>${s.distMi>0.02?`<div class="dir-step-d">${fmtMi(s.distMi)} mi</div>`:''}</div>`).join('')}</div>`;
  }
  sh.innerHTML=`${head('Directions','to '+d.target.name)}
  ${body}
  <div class="btnrow">
    <button class="btn" id="dirExt">Open in Maps</button>
    <button class="btn danger" id="dirEnd">End directions</button>
  </div>`;
  const ex=$('#dirExt');if(ex)ex.onclick=()=>openGmaps(dirMapsUrl(d));
  const en=$('#dirEnd');if(en)en.onclick=()=>{endDirections();setTab('map')};
}
function syncTabs(){$$('#tabbar .tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===S.tab))}
function closeSheetToMap(){
  if(mapFull)return; // full-screen map has its own exit control
  if(document.body.classList.contains('overlay'))return;
  if($('#modalRoot').firstChild)return; // a modal (SOS / crash confirm) is up — never dismiss via map
  if(!$('#promptCard').classList.contains('hidden'))return; // NAVIGATE? / incoming prompt is up
  if(S.view!=='map')setTab('map');
}
function updateDriveBar(){
  const show=RT.driving&&RT.myPos&&RT.myPos.spd>10;
  $('#driveBar').classList.toggle('hidden',!show);
  if(show){$('#dbSpeed').textContent=fmtSpd(RT.myPos.spd);$('#dbUnit').textContent=spdUnit();
    const tr=S.trips.find(x=>x.code===S.settings.myCode&&x.status==='enroute');
    if(tr){const eta=tripEta(tr);$('#dbEta').textContent='ETA '+(eta.live?new Date(eta.live).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}):'—');
      $('#dbDest').textContent='to '+tr.toName+' • '+fmtMi((1-tripProgress(tr))*tr.route.distMi)+' mi left'}
    else{$('#dbEta').textContent='LIVE DRIVE';$('#dbDest').textContent='Sharing code '+S.settings.myCode}}
  if(RT.driving&&show){$('#sheet').classList.remove('open');$('#focusCard').classList.remove('open')}
  else if(S.view!=='map')$('#sheet').classList.add('open');
  if(hudFull)renderHudFull();
}
function showModal(html){$('#modalRoot').innerHTML=`<div class="modal-veil"><div class="modal glass">${html}</div></div>`}
function closeModal(){$('#modalRoot').innerHTML=''}
function showPrompt(o){
  const pc=$('#promptCard');pc.classList.remove('hidden');
  pc.innerHTML=`<div style="font-size:12px;letter-spacing:.12em;color:var(--dim)">${esc(o.title||'')}</div>
    <div class="pc-big">${esc(o.big||'')}</div><div class="pc-sub">${esc(o.sub||'')}</div>
    <div class="btnrow" style="justify-content:center">${(o.actions||[['OK',null]]).map((a,i)=>
      `<button class="btn ${i===0?'primary':''}" data-pa="${i}">${esc(a[0])}</button>`).join('')}</div>`;
  pc.querySelectorAll('[data-pa]').forEach(b=>b.onclick=()=>{
    const act=o.actions[+b.dataset.pa][1];pc.classList.add('hidden');
    if(act==='nav'&&o.navQ)geocode(o.navQ).then(g=>startDirections({lat:g.lat,lng:g.lng,name:g.name}))
      .catch(()=>toast('Could not find that destination.','alert'));
    if(act==='media'&&o.mediaUrl)playRadio(o.mediaUrl,o.big,'Sent to driver');
    if(act==='dir'&&o.code)dirToDriver(o.code);
  });
  setTimeout(()=>pc.classList.add('hidden'),45000);
}

/* ================= SHEET ROUTER ================= */
function renderSheet(){
  // Leaving the dashcam view — tab switch, scene switch, sheet close, preset
  // change — must never leave the camera live in the background.
  const dashWillShow=S.view==='dash'&&S.settings.preset==='tech'&&S.focusCode===S.settings.myCode;
  if(!dashWillShow&&(RT.camStream||RT.camRec))stopCam();
  const sh=$('#sheet');
  // A re-render replaces the sheet's DOM, which drops keyboard focus
  // (and the caret) from whatever field the user was in. Remember the
  // focused field inside the sheet and hand focus back to its
  // replacement afterwards, so a render preserves the user's place
  // instead of moving it.
  const ae=document.activeElement;
  const fid=ae&&ae.id&&sh.contains(ae)?ae.id:null;
  const caret=ae&&typeof ae.selectionStart==='number'?ae.selectionStart:null;
  const views={dash:viewDash,trips:viewTrips,people:viewPeople,garage:viewGarage,media:viewMedia,
    replay:viewReplay,convoy:viewConvoy,parked:viewParked,tour:viewTour,backseat:viewBackseat,camp:viewCamp,passport:viewPassport,
    directions:viewDirections};
  if(S.view==='map'||!views[S.view]){sh.classList.remove('open');updateFocusCard();return}
  sh.classList.add('open');views[S.view](sh);
  if(fid){const n=document.getElementById(fid);
    if(n&&sh.contains(n)&&n!==document.activeElement){try{n.focus();
      if(caret!=null&&n.setSelectionRange&&n.tagName==='INPUT'&&n.type==='text')n.setSelectionRange(caret,caret)}catch(e){}}}
  updateFocusCard();
}
function head(title,sub){return `<div class="sheet-head"><div><div class="sheet-title">${esc(title)}</div>
  ${sub?`<div class="sheet-sub">${esc(sub)}</div>`:''}</div></div>`}

/* ================= DASHBOARD ================= */
function gaugeTileData(code){
  const pos=posOf(code);const v=code===S.settings.myCode?myVehicle():(S.vehicles.find(x=>x.id===(personByCode(code)||{}).vehicle)||myVehicle());
  const preset=S.settings.preset;const tiles=[];
  const hdgTxt=pos?['N','NE','E','SE','S','SW','W','NW'][Math.round(((pos.hdg%360)+360)%360/45)%8]:'—';
  const fuelPct=v?clamp((v.fuel??v.tank)/v.tank*100,0,100):0;
  const fuelTile={v:v?Math.round(fuelPct)+'%':'—',l:'Fuel — EST',s:v?('~'+fmtMi((v.fuel||0)*(v.mpg||25))+' mi range • EST'):''};
  const battTile={v:code===S.settings.myCode&&RT.batt!=null?RT.batt+'%':'—',l:'Battery',s:code===S.settings.myCode?'this phone':'—'};
  const altTile={v:pos&&pos.alt!=null?Math.round(S.settings.units==='kmh'?pos.alt:pos.alt*3.28084):'—',l:'Elevation '+(S.settings.units==='kmh'?'m':'ft'),s:''};
  const gTile={v:code===S.settings.myCode?RT.gforce.toFixed(1)+' g':'—',l:'G-force',s:code===S.settings.myCode?'phone sensors':'driver phone only'};
  const hdgTile={v:pos?Math.round(((pos.hdg%360)+360)%360)+'° '+hdgTxt:'—',l:'Heading',s:''};
  const tr=tripOf(code);
  const progTile=tr&&tr.route?{v:Math.round(tripProgress(tr)*100)+'%',l:'Trip progress',s:fmtMi(tripProgress(tr)*tr.route.distMi)+' of '+fmtMi(tr.route.distMi)+' mi'}:{v:'—',l:'Trip progress',s:'no active trip'};
  const eta=tripEta(tr);
  const etaTile=tr?{v:eta.live?new Date(eta.live).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}):'—',l:'Live ETA',s:'planned '+new Date(eta.planned).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})+(eta.delta!=null?(eta.delta>3?' • '+eta.delta+' min late':eta.delta<-3?' • '+(-eta.delta)+' min early':' • on time'):'')}:{v:'—',l:'Live ETA',s:'no active trip'};
  const remTile=tr&&tr.route?{v:fmtMi((1-tripProgress(tr))*tr.route.distMi),l:'Miles to go',s:''}:{v:'—',l:'Miles to go',s:''};
  const set={simple:[progTile,etaTile,battTile],trip:[progTile,etaTile,remTile,fuelTile,hdgTile,battTile],
    care:[etaTile,progTile,battTile,fuelTile],tech:[gTile,altTile,hdgTile,battTile,fuelTile,progTile],
    night:[progTile,etaTile]}[preset]||[progTile,etaTile,fuelTile];
  return set;
}
function gaugeTiles(code){
  return gaugeTileData(code).map(x=>`<div class="tile"><div class="tv">${x.v}</div><div class="tl">${x.l}</div>${x.s?`<div class="ts">${x.s}</div>`:''}</div>`).join('');
}
function viewDash(sh){
  const code=S.focusCode;const p=personByCode(code);const pos=posOf(code);const st=liveStatusOf(code);
  const name=code===S.settings.myCode?'You':(p?p.name:code);
  const isMe=code===S.settings.myCode;
  const spd=pos?pos.spd:0;const ringC=2*Math.PI*64;const ringOff=ringC*(1-clamp(spd/100,0,1));
  const hdg=pos?((pos.hdg%360)+360)%360:0;
  const presets=[['simple','Simple'],['trip','Trip'],['care','Care'],['tech','Tech'],['night','Night HUD']];
  document.body.classList.toggle('night',S.settings.preset==='night');
  sh.innerHTML=`${head('Dashboard',name+' • '+st+(isDemoCode(code)?' • DEMO':''))}
  <div class="hud-top">
    <div class="ringwrap"><svg width="148" height="148" viewBox="0 0 148 148">
      <circle class="ring-bg" cx="74" cy="74" r="64"></circle>
      <circle class="ring-fg" cx="74" cy="74" r="64" stroke-dasharray="${ringC}" stroke-dashoffset="${ringOff}"></circle></svg>
      <div class="ring-center"><div class="ring-speed">${fmtSpd(spd)}</div><div class="ring-unit">${spdUnit().toUpperCase()}</div>
      <div class="ring-sub">${pos?(spd>3?'MOVING':'STOPPED'):'NO SIGNAL'}</div></div></div>
    <div class="compass"><span class="rose" style="transform:rotate(${hdg}deg)">➤</span>
      <div class="hdg">${pos?Math.round(hdg)+'°':'—'}</div><div class="card">${pos?['N','NE','E','SE','S','SW','W','NW'][Math.round(hdg/45)%8]:'—'}</div>
      <div style="margin-top:8px"><span class="pill ${st==='LIVE'?'live':st==='STALE'?'stale':'ended'}">${st}</span></div></div>
  </div>
  <div class="presets">${presets.map(([id,l])=>`<button class="preset ${S.settings.preset===id?'active':''}" data-preset="${id}">${l}</button>`).join('')}</div>
  <div class="btnrow" style="margin:0 0 10px"><button class="btn" id="btnHudFull">⛶ Full-screen HUD</button></div>
  <div style="font-size:13.5px;line-height:1.45;margin:2px 0 10px">${esc(statusSentence(code))}</div>
  <div class="tiles">${gaugeTiles(code)}</div>
  ${isMe?`<div class="big-actions">
      <button class="big-btn sos" id="btnSOS">${t('sos')}</button>
      <button class="big-btn okb" id="btnOK">${t('imok')}</button></div>
    <div class="btnrow">
      ${RT.driving?`<button class="btn danger" id="btnDrive">${t('stopdrive')}</button>`:`<button class="btn primary" id="btnDrive">${t('startdrive')}</button>`}
      <button class="btn" id="btnFill">${t('filledup')}</button>
      <button class="btn" onclick="focusOnMap('${code}')">◎ Map</button></div>
    <div class="sec-label">My share code</div>
    <div style="font-size:13px;color:var(--dim)">Anyone with this code — or your follow link — can watch your drive, no sign-in:<br>
      <span class="kbd" style="font-size:16px">${esc(S.settings.myCode)}</span></div>
    <div class="btnrow">
      <button class="btn small primary" id="btnShareCode">⤴ Share follow link</button>
      <button class="btn small" id="btnCopyCode">Copy link</button>
    </div>`
  :`<div class="btnrow">
      <button class="btn" onclick="focusOnMap('${code}')">◎ Center on map</button>
      ${pos?`<button class="btn" onclick="dirToDriver('${code}')">Directions to them</button>`:''}
    </div>
    <div class="sec-label">Ride Shotgun</div>
    <div style="font-size:13px;color:var(--dim)">You are seeing the exact dashboard ${esc(name)} sees. Send a note or a destination from the People tab.</div>`}
  ${S.settings.preset==='tech'&&isMe?dashcamHTML():''}
  <div class="sec-label">Event feed</div>
  ${S.feed.slice(0,6).map(feedHTML).join('')||'<div class="empty-note">No events yet.</div>'}`;
  sh.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{S.settings.preset=b.dataset.preset;save();renderSheet()});
  const bhf=$('#btnHudFull');if(bhf)bhf.onclick=()=>setHudFull(true);
  const bd=$('#btnDrive');if(bd)bd.onclick=()=>RT.driving?stopDrive():startDrive();
  const bs=$('#btnSOS');if(bs)bs.onclick=sendSOS;
  const bo=$('#btnOK');if(bo)bo.onclick=sendOK;
  const bf=$('#btnFill');if(bf)bf.onclick=()=>{const v=myVehicle();v.fuel=v.tank;v.milesSinceFill=0;save();toast('Tank marked full. Fuel EST reset.','good');renderSheet()};
  const followUrl=()=>location.origin+location.pathname+'?watch='+encodeURIComponent(S.settings.myCode);
  const copyFollow=async()=>{const url=followUrl();
    try{await navigator.clipboard.writeText(url);toast('Follow link copied.','good')}
    catch(e){const ta=document.createElement('textarea');ta.value=url;document.body.appendChild(ta);
      ta.select();try{document.execCommand('copy');toast('Follow link copied.','good')}
      catch(e2){toast('Copy this link: '+url,'alert')}ta.remove()}};
  const bsh=$('#btnShareCode');if(bsh)bsh.onclick=async()=>{
    const url=followUrl();
    if(navigator.share){try{await navigator.share({title:'Follow my drive on Faradeck',
      text:'Watch my drive LIVE — no sign-in:',url})}catch(e){/* user closed the share sheet */}}
    else copyFollow()};
  const bcp=$('#btnCopyCode');if(bcp)bcp.onclick=copyFollow;
  bindDashcam(sh);
}
function feedHTML(f){return `<div class="feed-item ${f.kind==='alert'?'alert':f.kind==='good'?'good':''}">
  ${esc(f.text)} ${f.is_demo?'<span class="pill demo">DEMO</span>':''}<div class="ft">${new Date(f.t).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</div></div>`}
function sendSOS(){pub(S.settings.myCode,'event',{t:Date.now(),type:'sos'});
  addFeed('You pressed SOS — alert sent to everyone watching your code.','alert');
  toast('SOS sent to your watchers.','alert');renderSheet()}
function sendOK(){pub(S.settings.myCode,'event',{t:Date.now(),type:'ok'});
  addFeed('You checked in: I\'m OK.','good');toast('Check-in sent.','good')}

/* ================= GEOCODE + ROUTE ================= */
async function geocode(q){
  const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q='+encodeURIComponent(q),{headers:{'Accept':'application/json'}});
  const j=await r.json();if(!j.length)throw new Error('Place not found: '+q);
  return{lat:+j[0].lat,lng:+j[0].lon,name:j[0].display_name.split(',').slice(0,2).join(',')};
}
async function getRoute(a,b){
  try{
    const r=await fetch(`https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`);
    const j=await r.json();
    if(j.routes&&j.routes.length){const rt=j.routes[0];
      return{coords:rt.geometry.coordinates.map(c=>[c[1],c[0]]),distMi:rt.distance/1609.34,durMin:rt.duration/60,src:'OSRM road route'}}
    throw new Error('no route');
  }catch(e){
    const d=havMi([a.lat,a.lng],[b.lat,b.lng]);
    return{coords:[[a.lat,a.lng],[b.lat,b.lng]],distMi:d,durMin:d/45*60,src:'straight-line estimate (router offline)'}}
}
/* Turn-by-turn route for the in-app directions panel. Same OSRM
   service as getRoute, with steps=true. Honesty rules match the rest
   of the app: an OSRM "NoRoute" answer is reported as no-route (never
   papered over), and only a network/service failure falls back to the
   labelled straight line. */
function stepText(st){
  const m=st.maneuver||{};const nm=(st.name&&st.name!=='-')?st.name:'';
  const onto=nm?` onto ${nm}`:'',on=nm?` on ${nm}`:'';
  const mod=m.modifier||'';
  let s;
  switch(m.type){
    case 'depart':s=`Head ${mod||'forward'}${on}`;break;
    case 'arrive':s='Arrive at your destination';break;
    case 'turn':s=mod==='straight'?`Continue straight${onto}`:`Turn ${mod}${onto}`;break;
    case 'continue':s=`Continue${on}`;break;
    case 'new name':s=`Continue${onto}`;break;
    case 'merge':s=`Merge${onto}`;break;
    case 'on ramp':s=`Take the ramp${onto}`;break;
    case 'off ramp':s=`Take the exit${m.exit?' '+m.exit:''}${onto}`;break;
    case 'fork':s=`Keep ${mod||'straight'} at the fork${onto}`;break;
    case 'end of road':s=`At the end of the road, turn ${mod}${onto}`;break;
    case 'roundabout':case 'rotary':s=`At the roundabout, take exit ${m.exit||''}${onto}`.replace('  ',' ');break;
    case 'roundabout turn':s=`At the roundabout, turn ${mod}${onto}`;break;
    case 'exit roundabout':case 'exit rotary':s=`Exit the roundabout${onto}`;break;
    default:s=(mod?`Bear ${mod}`:'Continue')+onto;
  }
  return s.charAt(0).toUpperCase()+s.slice(1);
}
async function getRouteSteps(a,b){
  try{
    const r=await fetch(`https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson&steps=true`);
    const j=await r.json();
    if(j.code==='NoRoute')return{error:'noroute'};
    if(j.routes&&j.routes.length){const rt=j.routes[0];const steps=[];
      (rt.legs||[]).forEach(leg=>(leg.steps||[]).forEach(st=>
        steps.push({text:stepText(st),distMi:st.distance/1609.34})));
      return{coords:rt.geometry.coordinates.map(c=>[c[1],c[0]]),distMi:rt.distance/1609.34,
        durMin:rt.duration/60,steps,src:'OSRM road route'}}
    return{error:'noroute'};
  }catch(e){
    const d=havMi([a.lat,a.lng],[b.lat,b.lng]);
    return{coords:[[a.lat,a.lng],[b.lat,b.lng]],distMi:d,durMin:d/45*60,
      steps:[{text:'No road route could be loaded — this line is straight to the destination, not a driving route.',distMi:d}],
      src:'straight-line estimate (router offline)'}}
}

/* ================= PLACE AUTOCOMPLETE =================
   Live place suggestions under an input. Primary source is Photon
   (prefix-matching autocomplete geocoder); the tiered Nominatim search
   below is the fallback when Photon errors or its results fail the
   usefulness gate (see acPhotonUseful). The dropdown renders
   IN FLOW inside a wrapper (.ac-wrap) around the input, so it is glued
   directly under its field and scrolls with the form — the old body-level
   position:fixed panel detached from the field on iOS when the keyboard
   shifted the visual viewport (results rendered at the top of the sheet).
   An open session is keyed by input id (acSess): if a sheet re-render
   replaces the field mid-search, attachAutocomplete() on the fresh
   element restores the query text, focus and current results. Results
   are biased to the user's area (viewbox; locally bounded first, then a
   widened fallback) and rows are composed from the structured address,
   not raw display_name segments. Picking a row fills the input and, for
   the trip form, stores the coordinates so filing skips geocoding. */
let acDrop=null,acInput=null,acTimer=null,acSeq=0,acSess=null;
function acClose(){acSeq++;if(acDrop){acDrop.remove();acDrop=null}acInput=null;acSess=null}
function acWrapOf(input){
  const p=input.parentElement;
  if(p&&p.classList&&p.classList.contains('ac-wrap'))return p;
  const w=document.createElement('div');w.className='ac-wrap';
  input.parentNode.insertBefore(w,input);w.appendChild(input);return w;
}
function acRowParts(r){
  const a=r.address||{};const segs=(r.display_name||'').split(',').map(s=>s.trim()).filter(Boolean);
  let title=(r.name||'').trim();
  if(!title){const hn=(a.house_number||'').trim(),road=(a.road||'').trim();
    if(hn||road)title=(hn+' '+road).trim()}
  if(!title)title=segs[0]||'';
  const city=a.city||a.town||a.village||a.hamlet||a.county||'';
  // Drop any bit that just repeats the title (a city result's city IS
  // its title) so the row reads "Las Vegas / Nevada, United States"
  // and a pick names it "Las Vegas, Nevada", not "Las Vegas, Las Vegas".
  const bits=[city,a.state||'',a.country||''].filter(b=>b&&b!==title);
  let sub=bits.join(', ');
  if(!sub||sub===title)sub=segs.slice(1).join(', ');
  return{title,sub};
}
function acShow(input,rows,cb,q){
  if(acDrop){acDrop.remove();acDrop=null}
  acInput=input;acSess={id:input.id||'',rows,cb,q:q!=null?q:input.value};
  const d=document.createElement('div');d.className='ac-drop glass';acDrop=d;
  if(rows===null)d.innerHTML='<div class="ac-row ac-none">Place search unavailable</div>';
  else if(!rows.length)d.innerHTML='<div class="ac-row ac-none">No matches</div>';
  else d.innerHTML=rows.map((r,i)=>{const p=acRowParts(r);
    return `<button type="button" class="ac-row" data-ac="${i}"><span class="ac-main">${esc(p.title)}</span>${p.sub?`<span class="ac-sub">${esc(p.sub)}</span>`:''}</button>`}).join('');
  acWrapOf(input).appendChild(d);
  d.querySelectorAll('[data-ac]').forEach(b=>b.addEventListener('pointerdown',e=>{
    e.preventDefault();
    const r=rows[+b.dataset.ac];if(!r)return;
    const p=acRowParts(r);
    const nm=p.title&&p.sub?p.title+', '+p.sub.split(',')[0]:r.display_name.split(',').slice(0,2).join(',');
    input.value=r.display_name;acClose();
    // No forced refocus here: on desktop the pointerdown preventDefault
    // already kept focus in the field, and on iOS a programmatic
    // focus() from this handler does not restore keyboard focus — the
    // tap leaves focus on <body> and the keyboard closes over a filled
    // field, which is the sane end state for a pick. Yanking focus
    // around (or into some other field) as a pick side effect is what
    // made the form appear to "jump". A callback that wants focus
    // somewhere specific (the trip form advancing From → To) does it
    // itself, inside onPick.
    if(cb&&cb.onPick){try{cb.onPick({lat:+r.lat,lng:+r.lon,name:nm,display:r.display_name})}
      catch(err){console.warn('autocomplete onPick failed:',err)}}
  }));
}
function acCentre(){
  if(RT.myPos)return[RT.myPos.lat,RT.myPos.lng];
  try{if(typeof map!=='undefined'&&map&&map.getCenter){const c=map.getCenter();return[c.lat,c.lng]}}catch(e){}
  return null;
}
async function acFetch(q,extra){
  const r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&addressdetails=1'+extra+'&q='+encodeURIComponent(q),
    {headers:{'Accept':'application/json'}});
  const j=await r.json();return Array.isArray(j)?j:null;
}
/* Nominatim tiered search — now the fallback. Bias to the user's area:
   ±1.2° lon / ±0.8° lat around them (or the map centre). Locally
   bounded first so a partial street address resolves to the street on
   their side of town, and only if the area has no match, widen — kept
   to the US when the user is in the US region so a garbled partial
   can't surface a foreign namesake (an El Paso "Saint ro" matched a
   St. Petersburg riverbank named "Ro"). Returns an array (possibly
   empty); throws only when the bounded request itself fails. */
async function acSearchNominatim(q,c){
  if(!c)return acFetch(q,'');
  const vb='&viewbox='+(c[1]-1.2)+','+(c[0]+0.8)+','+(c[1]+1.2)+','+(c[0]-0.8);
  let rows=await acFetch(q,vb+'&bounded=1');
  if(rows&&!rows.length){
    const inUS=c[0]>=15&&c[0]<=75&&c[1]>=-180&&c[1]<=-60;
    try{rows=await acFetch(q,vb+'&bounded=0'+(inUS?'&countrycodes=us':''))}catch(e){/* keep the local (empty) result */}
  }
  return rows;
}
/* Photon — the primary source. Nominatim's free-text search matches
   whole tokens only, so a truncated word ranks a literal namesake
   above the intended place (the owner's "Las vegas neva" returned
   Neva Ranch Avenue, not Las Vegas). Photon is built for autocomplete:
   it prefix-matches partial tokens and tolerates typos, biased by the
   same centre. Its GeoJSON features are normalized into the exact row
   shape the dropdown already renders ({display_name, name, lat, lon,
   address{...}}), so both sources paint identically. */
function acNormalizePhoton(f){
  const p=(f&&f.properties)||{};const co=(f&&f.geometry&&f.geometry.coordinates)||[];
  if(co.length<2||!isFinite(+co[0])||!isFinite(+co[1]))return null;
  const hn=(p.housenumber==null?'':String(p.housenumber)).trim(),st=(p.street||'').trim();
  const name=(p.name||'').trim();
  const head=name||(hn+' '+st).trim();if(!head)return null;
  const parts=[head];
  [p.city,p.state,p.postcode,p.country].forEach(x=>{x=(x==null?'':String(x)).trim();
    if(x&&parts.indexOf(x)<0)parts.push(x)});
  return{display_name:parts.join(', '),name,lat:+co[1],lon:+co[0],
    address:{house_number:hn,road:st,city:p.city||'',state:p.state||'',country:p.country||''},
    _pk:p.osm_key||'',_pv:p.osm_value||''};
}
async function acFetchPhoton(q,c){
  let u='https://photon.komoot.io/api/?limit=6&lang=en&q='+encodeURIComponent(q);
  if(c)u+='&lat='+c[0]+'&lon='+c[1];
  const r=await fetch(u,{headers:{'Accept':'application/json'}});
  if(!r.ok)throw new Error('photon '+r.status);
  const j=await r.json();
  const feats=j&&Array.isArray(j.features)?j.features:[];
  const seen=new Set();
  return feats.map(acNormalizePhoton).filter(x=>x&&!seen.has(x.display_name)&&seen.add(x.display_name));
}
/* Photon's weak spot is the mirror of Nominatim's: with no address
   interpolation, a house-number query can return only far-off fuzzy
   junk (an El Paso "12117 Montana" came back with hits in Honduras,
   France, the Netherlands and Colombia). Trust its results only when
   at least one is a populated/administrative place (city, town,
   state, … — an isolated_dwelling in Honduras does NOT count) or
   lands inside the user's area box; otherwise treat the query as
   unanswered and let Nominatim — which does interpolate house numbers
   along a street — take it. */
const AC_PLACE_VALS=['city','town','village','hamlet','suburb','neighbourhood',
  'neighborhood','borough','state','county','region','country','island',
  'archipelago','administrative'];
function acPhotonUseful(rows,c){
  if(!rows||!rows.length)return false;
  if(!c)return true;
  return rows.some(r=>AC_PLACE_VALS.indexOf(r._pv)>=0||
    (Math.abs(r.lat-c[0])<=0.8&&Math.abs(r.lon-c[1])<=1.2));
}
async function acSearch(input,q,cb){
  const seq=++acSeq;let rows=null;
  const c=acCentre();
  try{const pr=await acFetchPhoton(q,c);if(acPhotonUseful(pr,c))rows=pr}
  catch(e){/* Photon unreachable — fall through to Nominatim */}
  if(!rows){
    try{rows=await acSearchNominatim(q,c)}catch(e){rows=null}
    if(rows){const seen=new Set();
      rows=rows.filter(r=>r.display_name&&!seen.has(r.display_name)&&seen.add(r.display_name))}
  }
  if(seq!==acSeq)return;
  // The sheet may have re-rendered mid-search, replacing the field:
  // land the results on the live element for the same field id.
  let target=input;
  if(!input.isConnected&&input.id)target=document.getElementById(input.id);
  if(!target||!target.isConnected)return;
  if(document.activeElement!==target&&document.activeElement!==input)return;
  acShow(target,rows,cb,q);
}
function attachAutocomplete(input,cb){
  if(!input||input.dataset.acBound)return;input.dataset.acBound='1';
  input.setAttribute('autocomplete','off');
  acWrapOf(input);
  input.addEventListener('input',()=>{
    if(cb&&cb.onType)cb.onType();
    const q=input.value.trim();clearTimeout(acTimer);
    if(q.length<2){acClose();return}
    acTimer=setTimeout(()=>acSearch(input,q,cb),300);
  });
  input.addEventListener('keydown',e=>{if(e.key==='Escape')acClose()});
  input.addEventListener('blur',()=>setTimeout(()=>{if(acInput===input)acClose()},180));
  // A sheet re-render replaced this field while a search session was
  // open on it: restore the query text and current results onto the
  // fresh element so the dropdown survives the re-render. Focus is NOT
  // restored here — renderSheet() hands focus back to whichever field
  // held it when the render began; forcing it from here yanked focus
  // back into the search field on unrelated renders.
  if(acSess&&input.id&&acSess.id===input.id){
    if(!input.value&&acSess.q)input.value=acSess.q;
    if(input.value.trim().length>=2){acShow(input,acSess.rows,cb,acSess.q)}
  }
}
document.addEventListener('pointerdown',e=>{
  if(acDrop&&acInput&&!acDrop.contains(e.target)&&e.target!==acInput)acClose()},true);

/* ================= TRIPS ================= */
function tripRow(tr){
  const eta=tripEta(tr);const prog=Math.round(tripProgress(tr)*100);
  const stPill=tr.status==='enroute'?'<span class="pill live">EN ROUTE</span>':tr.status==='arrived'?'<span class="pill live">ARRIVED</span>':'<span class="pill stale">SCHEDULED</span>';
  return `<div class="lrow ${S.selTrip===tr.id?'sel':''}" data-trip="${tr.id}">
    <div class="avatar">${esc(tr.driverName.slice(0,2).toUpperCase())}</div>
    <div class="lm"><div class="lt">${esc(tr.driverName)} → ${esc(tr.toName)} ${tr.is_demo?'<span class="pill demo">DEMO</span>':''}</div>
    <div class="ls">${esc(tr.fromName)} • ${fmtMi(tr.route?tr.route.distMi:0)} mi • code ${esc(tr.code)}</div>
    ${tr.status==='enroute'?`<div class="pbar" style="margin-top:6px"><div style="width:${prog}%"></div></div>`:''}</div>
    <div class="lr">${stPill}<div class="ls" style="margin-top:4px">${tr.status==='enroute'&&eta.live?'ETA '+new Date(eta.live).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}):new Date(tr.departAt).toLocaleDateString([], {month:'short',day:'numeric'})}</div></div></div>`;
}
function viewTrips(sh){
  const sorted=[...S.trips].sort((a,b)=>(a.status==='enroute'?0:a.status==='scheduled'?1:2)-(b.status==='enroute'?0:b.status==='scheduled'?1:2));
  sh.innerHTML=`${head(t('arrivals'),'Flight-style board for the road')}
  ${sorted.map(tripRow).join('')||'<div class="empty-note">No trips yet — file one below.</div>'}
  <div id="tripDetail">${S.selTrip?tripDetailHTML(S.trips.find(x=>x.id===S.selTrip)):''}</div>
  <div class="rule"></div>
  <div class="sec-label">${t('filetrip')}</div>
  <label class="flab">Driver name</label><input class="inp" id="tfDriver" tabindex="1" value="${esc(RT.tripForm.driver==null?(S.settings.myName==='Me'?'':S.settings.myName):RT.tripForm.driver)}" placeholder="e.g. Dad">
  <div class="row"><div><label class="flab">From</label><input class="inp" id="tfFrom" tabindex="2" value="${esc(RT.tripForm.from)}" placeholder="City, ST"></div>
  <div><label class="flab">To</label><input class="inp" id="tfTo" tabindex="3" value="${esc(RT.tripForm.to)}" placeholder="City, ST"></div></div>
  <div class="row"><div><label class="flab">Departure</label><input class="inp" id="tfWhen" tabindex="4" type="datetime-local" value="${esc(RT.tripForm.when)}"></div>
  <div><label class="flab">Vehicle</label><select class="inp" id="tfVeh" tabindex="5">${S.vehicles.map(v=>`<option value="${v.id}"${v.id===RT.tripForm.veh?' selected':''}>${esc(v.name)}</option>`).join('')}</select></div></div>
  <div class="btnrow"><button class="btn primary" id="tfGo" tabindex="6">File trip & get code</button></div>
  <div class="rule"></div>
  <div class="sec-label">${t('watchcode')}</div>
  <div class="row"><input class="inp" id="wCode" placeholder="FD-XXXXX" style="text-transform:uppercase">
  <button class="btn" id="wGo" style="flex:0 0 auto">Watch</button></div>
  <div style="font-size:12px;color:var(--dim);margin-top:6px">Demo codes to try: <span class="kbd">FD-DAD01</span> <span class="kbd">FD-ROB02</span></div>`;
  sh.querySelectorAll('[data-trip]').forEach(r=>r.onclick=()=>{S.selTrip=r.dataset.trip;
    const tr=S.trips.find(x=>x.id===S.selTrip);if(tr){S.focusCode=tr.code}renderSheet();refreshMarkers()});
  const det=$('#tripDetail');if(det)bindTripDetail(det);
  // Field order is contractual: Driver → From → To → Departure → Vehicle.
  // The visual grid pairs From|To and Departure|Vehicle in rows, and the
  // keyboard's next-field navigation (the iOS accessory chevrons, Tab)
  // must walk the fields in that order — explicit tabindex 1..6 on the
  // form pins it, so From's "next" is always To, never Departure.
  // The form renders from RT.tripForm (see tripFormDirty): every keystroke
  // and change is stashed, so even an explicit re-render (trip-row tap,
  // filing) can no longer blank a half-filled form.
  const stash=(sel,key,evs)=>{const el=$(sel);if(el)(evs||['input']).forEach(ev=>
    el.addEventListener(ev,()=>{RT.tripForm[key]=el.value}))};
  stash('#tfDriver','driver');stash('#tfFrom','from');stash('#tfTo','to');
  stash('#tfWhen','when',['input','change']);stash('#tfVeh','veh',['change']);
  attachAutocomplete($('#tfFrom'),{onType:()=>{RT.tripPick.from=null},
    onPick:r=>{RT.tripPick.from={lat:r.lat,lng:r.lng,name:r.name,q:r.display};RT.tripForm.from=r.display;
      // The one deliberate focus move: From is filed, so offer To next.
      // Focus never advances to the departure field from a pick.
      const nx=$('#tfTo');if(nx&&!nx.value){try{nx.focus()}catch(e){}}}});
  attachAutocomplete($('#tfTo'),{onType:()=>{RT.tripPick.to=null},
    onPick:r=>{RT.tripPick.to={lat:r.lat,lng:r.lng,name:r.name,q:r.display};RT.tripForm.to=r.display}});
  $('#tfGo').onclick=async()=>{
    const btn=$('#tfGo');btn.disabled=true;btn.textContent='Routing…';
    try{
      const fromQ=$('#tfFrom').value.trim(),toQ=$('#tfTo').value.trim();
      if(!fromQ||!toQ)throw new Error('Enter both From and To places.');
      const pf=RT.tripPick.from,pt=RT.tripPick.to;
      const a=(pf&&pf.q===fromQ)?{lat:pf.lat,lng:pf.lng,name:pf.name}:await geocode(fromQ);
      const b=(pt&&pt.q===toQ)?{lat:pt.lat,lng:pt.lng,name:pt.name}:await geocode(toQ);
      const route=await getRoute(a,b);
      const driver=$('#tfDriver').value.trim()||'Driver';
      const veh=S.vehicles.find(v=>v.id===$('#tfVeh').value);
      // A datetime-local value can be non-empty yet unparseable in
      // intermediate states on some pickers; never let an Invalid Date
      // reach toISOString() (it throws) — fall back to "now".
      const wv=$('#tfWhen').value;const wd=wv?new Date(wv):new Date();
      const when=isNaN(wd.getTime())?new Date():wd;
      const code='FD-'+uid().slice(0,5);
      const tr={id:'tr-'+uid(),code,personId:null,driverName:driver,vehicle:veh?veh.name:'',
        fromName:a.name,toName:b.name,route:{coords:route.coords,distMi:route.distMi,durMin:route.durMin},
        departAt:when.toISOString(),plannedMin:Math.round(route.durMin),status:'scheduled',is_demo:0,progress:0,routeSrc:route.src};
      RT.tripPick.from=null;RT.tripPick.to=null;
      RT.tripForm={driver:null,from:'',to:'',when:'',veh:RT.tripForm.veh};
      S.trips.unshift(tr);
      if(!S.people.find(p=>p.code===code)){S.people.push({id:'p-'+uid(),name:driver,rel:'Trip driver',code,vehicle:veh?veh.id:null,is_demo:0})}
      save();addFeed(`Trip filed: ${driver} → ${b.name}. Share code ${code}. (${route.src})`,'good');
      toast('Trip filed — code '+code,'good');S.selTrip=tr.id;renderSheet();
    }catch(e){toast(e.message,'alert');btn.disabled=false;btn.textContent='File trip & get code'}
  };
  $('#wGo').onclick=()=>watchCode($('#wCode').value.trim().toUpperCase());
}
function tripDetailHTML(tr){
  if(!tr)return'';
  const eta=tripEta(tr);const prog=Math.round(tripProgress(tr)*100);
  return `<div class="sec-label">Trip detail</div>
  <div style="font-size:14px"><b>${esc(tr.driverName)}</b> — ${esc(tr.fromName)} → ${esc(tr.toName)} ${tr.is_demo?'<span class="pill demo">DEMO</span>':''}</div>
  <div class="pbar" style="margin:10px 0"><div style="width:${prog}%"></div></div>
  <div class="tiles">
    <div class="tile"><div class="tv">${prog}%</div><div class="tl">Complete</div></div>
    <div class="tile"><div class="tv">${eta.live?new Date(eta.live).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}):'—'}</div><div class="tl">Live ETA</div><div class="ts">planned ${new Date(eta.planned).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}</div></div>
    <div class="tile"><div class="tv">${fmtMi((1-tripProgress(tr))*(tr.route?tr.route.distMi:0))}</div><div class="tl">Miles to go</div></div>
  </div>
  <div style="font-size:13px;color:var(--dim);margin-top:8px">${esc(statusSentence(tr.code))}<br>Share code <span class="kbd">${esc(tr.code)}</span>${tr.routeSrc?' • '+esc(tr.routeSrc):''}</div>
  <div class="btnrow">
    <button class="btn small" onclick="S.focusCode='${tr.code}';S.view='dash';S.tab='dash';syncTabs();renderSheet()">◉ Open dashboard</button>
    <button class="btn small" id="tdDir">Directions</button>
    ${!tr.is_demo?`<button class="btn small danger" id="tdDel">Delete trip</button>`:''}
  </div>`;
}
function bindTripDetail(det){const d=det.querySelector('#tdDel');if(d)d.onclick=()=>{
  S.trips=S.trips.filter(x=>x.id!==S.selTrip);S.selTrip=null;save();renderSheet();refreshMarkers()}
  const tb=det.querySelector('#tdDir');if(tb)tb.onclick=()=>dirToTrip(S.selTrip)}
function watchCode(code){
  if(!code)return;
  if(isDemoCode(code)||code===S.settings.myCode||personByCode(code)){
    S.focusCode=code;S.view='dash';S.tab='dash';syncTabs();renderSheet();focusOnMap(code);
    toast('Watching '+code,'good');return}
  subscribeWatch(code);S.focusCode=code;S.view='dash';S.tab='dash';syncTabs();renderSheet();
  if(!personByCode(code))S.people.push({id:'p-'+uid(),name:'Driver '+code,rel:'Watched by code',code,vehicle:null,is_demo:0});
  save();toast('Subscribed to '+code+' — waiting for their signal…');
  setTimeout(()=>{if(!posOf(code))toast('No signal from '+code+' yet — they may not be driving.','alert')},9000);
}

/* ---------- remove a driver ---------- */
// A driver's trips: seeded trips carry personId, filed trips carry the
// driver's code (personId is null on those) — match on either.
function tripsOfDriver(p){return S.trips.filter(tr=>tr.personId===p.id||tr.code===p.code)}
function confirmRemoveDriver(personId){
  const p=S.people.find(x=>x.id===personId);if(!p)return;
  if(p.code===S.settings.myCode){toast('That is your own entry — it cannot be removed.','alert');return}
  const n=tripsOfDriver(p).length;
  showModal(`<h3>Remove ${esc(p.name)}?${p.is_demo?' <span class="pill demo">DEMO</span>':''}</h3>
  <p style="color:var(--dim);font-size:13.5px;line-height:1.55">Faradeck will stop following code <span class="kbd">${esc(p.code)}</span> and remove ${esc(p.name)} from your People list and the map.
  ${n?`<br><br>${esc(p.name)} has <b style="color:var(--ink)">${n} filed trip${n===1?'':'s'}</b>. You can delete those trips too, or keep them — kept trips stay in your Trips list under the name “${esc(p.name)}” as plain history, but nothing will track that code live anymore.`
     :`<br><br>${esc(p.name)} has no filed trips, so nothing else is affected.`}</p>
  <div class="btnrow" style="margin-top:14px">
    ${n?`<button class="btn danger" onclick="doRemoveDriver('${p.id}',true)">Remove driver &amp; ${n} trip${n===1?'':'s'}</button>
    <button class="btn" onclick="doRemoveDriver('${p.id}',false)">Keep the trips, remove the driver</button>`
       :`<button class="btn danger" onclick="doRemoveDriver('${p.id}',true)">Remove driver</button>`}
    <button class="btn ghost" onclick="closeModal()">Cancel</button>
  </div>`);
}
function doRemoveDriver(personId,withTrips){
  const p=S.people.find(x=>x.id===personId);if(!p)return;
  if(p.code===S.settings.myCode)return; // your own entry is never removable
  const code=p.code,name=p.name;
  const mine=tripsOfDriver(p);
  if(withTrips){const ids=new Set(mine.map(tr=>tr.id));
    S.trips=S.trips.filter(tr=>!ids.has(tr.id));
    if(ids.has(S.selTrip))S.selTrip=null}
  else mine.forEach(tr=>{tr.personId=null}); // kept trips: driver name stays as plain text; the code is no longer tracked
  S.people=S.people.filter(x=>x.id!==personId);
  if(S.selPerson===personId)S.selPerson=null;
  // tear down the live link: unsubscribe, drop watch state + demo runtime,
  // and pull the marker and breadcrumb trail off the map
  if(RT.mqtt&&RT.mqttOn){try{RT.mqtt.unsubscribe(`faradeck/${code}/pos`);RT.mqtt.unsubscribe(`faradeck/${code}/event`)}catch(e){}}
  delete RT.watch[code];
  if(RT.demo[code])delete RT.demo[code];
  if(window.map){if(markers[code]){map.removeLayer(markers[code]);delete markers[code]}
    if(trailLines[code]){map.removeLayer(trailLines[code]);delete trailLines[code]}}
  if(S.focusCode===code)S.focusCode=S.settings.myCode; // focus falls back to You
  save();closeModal();
  refreshMarkers();updateCounters();updateFocusCard();
  if(S.view!=='map')renderSheet();
  toast(withTrips?`Removed ${name} and their trips.`:`Removed ${name}.`,'good');
}

/* ================= PEOPLE / CARE ================= */
function viewPeople(sh){
  const sel=S.people.find(p=>p.id===S.selPerson);
  sh.innerHTML=`${head('People & Care','Plain-language status for everyone you follow')}
  ${S.people.map(p=>{const st=liveStatusOf(p.code);
    return `<div class="lrow ${S.selPerson===p.id?'sel':''}" data-person="${p.id}">
    <div class="avatar">${esc(p.name.slice(0,2).toUpperCase())}</div>
    <div class="lm"><div class="lt">${esc(p.name)} ${p.is_demo?'<span class="pill demo">DEMO</span>':''}</div>
    <div class="ls">${esc(statusSentence(p.code))}</div></div>
    <div class="lr"><span class="pill ${st==='LIVE'?'live':st==='STALE'?'stale':'ended'}">${st}</span></div>
    ${p.code!==S.settings.myCode?`<button class="btn small danger" data-rmdriver="${p.id}" title="Remove driver">✕</button>`:''}</div>`}).join('')}
  ${sel?personDetailHTML(sel):''}
  <div class="sec-label">Geofences</div>
  ${S.fences.map(f=>`<div class="lrow"><div class="lm"><div class="lt">⌂ ${esc(f.name)}</div><div class="ls">${fmtMi(f.rMi)} mi radius</div></div>
    <button class="btn small danger" data-delfence="${f.id}">✕</button></div>`).join('')||'<div class="empty-note">No geofences yet.</div>'}
  <div class="row"><input class="inp" id="gfName" placeholder="Name (Home, Work…)"><input class="inp" id="gfR" type="number" value="0.5" step="0.1" min="0.1" style="flex:0 0 90px"></div>
  <div class="btnrow"><button class="btn small" id="gfAdd">Add at my location</button>
  <button class="btn small ghost" id="gfPick">Add by tapping map</button></div>
  <div class="sec-label">Watcher alert rules (set once)</div>
  ${[['overspeed','Speeding over my threshold'],['offroute','Goes off-route (>3 mi)'],['late','Running 15+ min late'],['arrived','Arrives at destination']].map(([k,l])=>
    `<div class="switch-row"><span>${l}</span><input type="checkbox" data-rule="${k}" ${S.settings.rules[k]?'checked':''}></div>`).join('')}
  <div class="switch-row"><span>Speed threshold</span><span><input class="inp" id="ruleSpd" type="number" value="${S.settings.overspeed}" style="width:74px;display:inline-block"> ${spdUnit()}</span></div>
  <div class="sec-label">Event feed</div>
  ${S.feed.slice(0,14).map(feedHTML).join('')||'<div class="empty-note">No events yet.</div>'}`;
  sh.querySelectorAll('[data-person]').forEach(r=>r.onclick=()=>{S.selPerson=r.dataset.person;
    const p=S.people.find(x=>x.id===S.selPerson);if(p)S.focusCode=p.code;renderSheet();refreshMarkers()});
  sh.querySelectorAll('[data-delfence]').forEach(b=>b.onclick=e=>{e.stopPropagation();
    S.fences=S.fences.filter(f=>f.id!==b.dataset.delfence);save();renderSheet();refreshMarkers()});
  sh.querySelectorAll('[data-rmdriver]').forEach(b=>b.onclick=e=>{e.stopPropagation();
    confirmRemoveDriver(b.dataset.rmdriver)});
  sh.querySelectorAll('[data-rule]').forEach(c=>c.onchange=()=>{S.settings.rules[c.dataset.rule]=c.checked;save();toast('Alert rules updated.','good')});
  const rs=$('#ruleSpd');if(rs)rs.onchange=()=>{S.settings.overspeed=+rs.value||75;save()};
  const ga=$('#gfAdd');if(ga)ga.onclick=()=>{const pos=RT.myPos||posOf(S.focusCode);
    if(!pos){toast('No location available yet.','alert');return}
    S.fences.push({id:'f-'+uid(),name:$('#gfName').value.trim()||'Place',lat:pos.lat,lng:pos.lng,rMi:+$('#gfR').value||0.5});
    save();renderSheet();refreshMarkers();toast('Geofence added.','good')};
  const gp=$('#gfPick');if(gp)gp.onclick=()=>{toast('Tap the map to drop the geofence center…');
    RT.fencePick=(ll)=>{S.fences.push({id:'f-'+uid(),name:$('#gfName')?$('#gfName').value.trim()||'Place':'Place',lat:ll.lat,lng:ll.lng,rMi:0.5});
      save();renderSheet();refreshMarkers();toast('Geofence added.','good')}};
  bindPersonDetail(sh);
}
function personDetailHTML(p){
  const pos=posOf(p.code);
  return `<div class="sec-label">Watching — ${esc(p.name)}</div>
  <div style="font-size:13.5px;line-height:1.5">${esc(statusSentence(p.code))}</div>
  <div class="btnrow">
    <button class="btn small" onclick="focusOnMap('${p.code}')">◎ Center</button>
    ${pos?`<button class="btn small" onclick="dirToDriver('${p.code}')">Directions to them</button>`:''}
    <button class="btn small" onclick="S.focusCode='${p.code}';S.view='dash';S.tab='dash';syncTabs();renderSheet()">◉ Their dashboard</button>
    ${p.code!==S.settings.myCode?`<button class="btn small danger" onclick="confirmRemoveDriver('${p.id}')">Remove driver</button>`:''}
  </div>
  <div class="sec-label">Send to ${esc(p.name)}</div>
  <div class="row"><input class="inp" id="cmNote" placeholder="Quick note (read aloud on their end)"><button class="btn" id="cmNoteGo" style="flex:0 0 auto">Send</button></div>
  <div class="row" style="margin-top:8px"><input class="inp" id="cmDest" placeholder="Send a destination (place or address)"><button class="btn" id="cmDestGo" style="flex:0 0 auto">Send ➤</button></div>
  <div class="btnrow"><button class="btn small" id="cmVoice">🎙 Record voice note</button><span id="cmVoiceList" style="font-size:12px;color:var(--dim)"></span></div>
  <div style="font-size:11.5px;color:var(--faint);margin-top:6px">Notes & destinations travel over the live link to code <span class="kbd">${esc(p.code)}</span>${isDemoCode(p.code)?' (demo driver — sends are simulated locally)':''}.</div>`;
}
function bindPersonDetail(sh){
  const p=S.people.find(x=>x.id===S.selPerson);if(!p)return;
  const send=(kind,val)=>{if(isDemoCode(p.code)){toast('Demo driver — message simulated: “'+val+'”','good');addFeed(`You sent to ${p.name}: ${val}`,'info');return}
    pub(p.code,'msg',{t:Date.now(),type:kind,text:val,from:S.settings.myName});toast('Sent to '+p.name,'good');addFeed(`You sent to ${p.name}: ${val}`,'info')};
  attachAutocomplete($('#cmDest'));
  const ng=$('#cmNoteGo');if(ng)ng.onclick=()=>{const v=$('#cmNote').value.trim();if(v){send('note',v);$('#cmNote').value=''}};
  const dg=$('#cmDestGo');if(dg)dg.onclick=()=>{const v=$('#cmDest').value.trim();if(v){send('dest',v);$('#cmDest').value=''}};
  const vb=$('#cmVoice');if(vb)vb.onclick=()=>toggleVoiceNote(vb);
}
let voiceStream=null;
async function toggleVoiceNote(btn){
  if(RT.voiceRec){RT.voiceRec.stop();return}
  try{
    voiceStream=await navigator.mediaDevices.getUserMedia({audio:true});
    RT.voiceRec=new MediaRecorder(voiceStream);RT.voiceChunks=[];
    RT.voiceRec.ondataavailable=e=>RT.voiceChunks.push(e.data);
    RT.voiceRec.onstop=()=>{voiceStream.getTracks().forEach(x=>x.stop());
      const url=URL.createObjectURL(new Blob(RT.voiceChunks,{type:'audio/webm'}));
      const list=$('#cmVoiceList');if(list)list.innerHTML=`<audio controls src="${url}" style="height:32px;vertical-align:middle"></audio>`;
      S.journal.unshift({t:Date.now(),text:'🎙 Voice note (recorded, playable here)'});save();
      btn.textContent='🎙 Record voice note';RT.voiceRec=null;toast('Voice note recorded.','good')};
    RT.voiceRec.start();btn.textContent='⏹ Stop recording';toast('Recording… tap stop when done.');
  }catch(e){toast('Microphone unavailable: '+e.message,'alert')}
}

/* ================= DASHCAM ================= */
function dashcamHTML(){
  return `<div class="sec-label">Dashcam (mounted phone) <span id="camState" class="pill ended">● CAMERA OFF</span></div>
  <video class="cam" id="camVid" autoplay muted playsinline></video>
  <div style="font-size:12px;color:var(--dim);margin-top:6px">Preview uses your camera. Record an incident clip and download it — clips never leave this device unless you share them. Use mounted or parked only.</div>
  <div class="btnrow"><button class="btn small" id="camStart">Start camera</button>
  <button class="btn small danger" id="camStop" disabled>■ Camera off</button>
  <button class="btn small" id="camRec" disabled>● Record clip</button><span id="camDl"></span></div>`;
}
function camIsOn(){return !!(RT.camStream&&RT.camStream.getVideoTracks().some(t=>t.readyState==='live'))}
function syncCamUI(){
  const on=camIsOn(); // the indicator tells the truth: on only while a live track exists
  const st=document.querySelector('#camState');
  if(st){st.textContent=on?'● CAMERA ON':'● CAMERA OFF';st.className='pill '+(on?'live':'ended')}
  const sv=document.querySelector('#camStart'),ov=document.querySelector('#camStop'),rv=document.querySelector('#camRec'),vid=document.querySelector('#camVid');
  if(sv){sv.disabled=on;sv.textContent=on?'Camera on':'Start camera'}
  if(ov)ov.disabled=!on;
  if(rv&&!RT.camRec)rv.disabled=!on;
  if(vid){if(on&&vid.srcObject!==RT.camStream)vid.srcObject=RT.camStream; // re-attach after a same-view re-render
    else if(!on&&vid.srcObject)vid.srcObject=null}
}
function stopCam(){
  if(RT.camRec){try{RT.camRec.stop()}catch(e){}} // flush + save the clip first if recording
  if(RT.camStream){RT.camStream.getTracks().forEach(t=>{try{t.stop()}catch(e){}});RT.camStream=null}
  syncCamUI();
}
function bindDashcam(sh){
  const sv=sh.querySelector('#camStart'),rv=sh.querySelector('#camRec'),vid=sh.querySelector('#camVid'),ov=sh.querySelector('#camStop');
  if(!sv)return;
  sv.onclick=async()=>{try{RT.camStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});
    RT.camStream.getVideoTracks().forEach(t=>t.addEventListener('ended',syncCamUI));
    syncCamUI()}catch(e){toast('Camera unavailable: '+e.message,'alert');syncCamUI()}};
  if(ov)ov.onclick=()=>{stopCam();toast('Camera off.','good')};
  rv.onclick=()=>{if(RT.camRec){RT.camRec.stop();return}
    RT.camChunks=[];RT.camRec=new MediaRecorder(RT.camStream);
    RT.camRec.ondataavailable=e=>RT.camChunks.push(e.data);
    RT.camRec.onstop=()=>{const url=URL.createObjectURL(new Blob(RT.camChunks,{type:'video/webm'}));
      const dl=sh.querySelector('#camDl');if(dl)dl.innerHTML=`<a class="btn small green" href="${url}" download="faradeck-clip-${Date.now()}.webm">⬇ Download clip</a>`;
      rv.textContent='● Record clip';RT.camRec=null;addFeed('Dashcam incident clip recorded (on this device).','info');syncCamUI()};
    RT.camRec.start();rv.textContent='⏹ Stop & save';setTimeout(()=>{if(RT.camRec)RT.camRec.stop()},30000)};
  syncCamUI();
}

/* ================= MEDIA ================= */
const US_STATES=['Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut','Delaware','Florida','Georgia','Hawaii','Idaho','Illinois','Indiana','Iowa','Kansas','Kentucky','Louisiana','Maine','Maryland','Massachusetts','Michigan','Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada','New Hampshire','New Jersey','New Mexico','New York','North Carolina','North Dakota','Ohio','Oklahoma','Oregon','Pennsylvania','Rhode Island','South Carolina','South Dakota','Tennessee','Texas','Utah','Vermont','Virginia','Washington','West Virginia','Wisconsin','Wyoming'];
const TV_SERVICES=[['Pluto TV','Free live channels','https://pluto.tv/live-tv'],['Tubi','Free movies & TV','https://tubitv.com/live'],
  ['Xumo Play','Free live streaming','https://play.xumo.com/'],['The Roku Channel','Free live TV','https://therokuchannel.roku.com/'],
  ['YouTube Live','Live streams','https://www.youtube.com/live'],['Sling Freestream','Free live TV','https://www.sling.com/freestream']];
const MARKETS=[ // [city, lat, lng, [[callsign, network, url],...]]
 ['El Paso',31.76,-106.49,[['KTSM','NBC','https://www.ktsm.com/'],['KFOX','FOX','https://kfoxtv.com/'],['KVIA','ABC','https://kvia.com/'],['KDBC','CBS','https://cbs4local.com/']]],
 ['Albuquerque',35.08,-106.65,[['KRQE','CBS/FOX','https://www.krqe.com/'],['KOB','NBC','https://www.kob.com/'],['KOAT','ABC','https://www.koat.com/']]],
 ['Phoenix',33.45,-112.07,[['12News KPNX','NBC','https://www.12news.com/'],['ABC15 KNXV','ABC','https://www.abc15.com/'],['FOX 10 KSAZ','FOX','https://www.fox10phoenix.com/'],['3TV/KPHO','CBS','https://www.azfamily.com/']]],
 ['Dallas–Fort Worth',32.78,-96.80,[['WFAA','ABC','https://www.wfaa.com/'],['NBC DFW KXAS','NBC','https://www.nbcdfw.com/'],['FOX 4 KDFW','FOX','https://www.fox4news.com/'],['CBS Texas KTVT','CBS','https://www.cbsnews.com/texas/']]],
 ['Denver',39.74,-104.99,[['9NEWS KUSA','NBC','https://www.9news.com/'],['Denver7 KMGH','ABC','https://www.denver7.com/'],['FOX31 KDVR','FOX','https://kdvr.com/'],['CBS Colorado KCNC','CBS','https://www.cbsnews.com/colorado/']]],
 ['Las Vegas',36.17,-115.14,[['8 News Now KLAS','CBS','https://www.8newsnow.com/'],['FOX5 KVVU','FOX','https://www.fox5vegas.com/'],['KTNV ABC13','ABC','https://www.ktnv.com/'],['News 3 KSNV','NBC','https://news3lv.com/']]],
 ['Tucson',32.22,-110.97,[['KOLD 13','CBS','https://www.kold.com/'],['KGUN 9','ABC','https://www.kgun9.com/'],['KVOA News 4','NBC','https://www.kvoa.com/'],['KMSB FOX 11','FOX','https://www.fox11tucson.com/']]],
 ['Salt Lake City',40.76,-111.89,[['KSL','NBC','https://www.ksl.com/'],['KUTV 2','CBS','https://kutv.com/'],['ABC4 KTVX','ABC','https://www.abc4.com/'],['FOX 13 KSTU','FOX','https://www.fox13now.com/']]],
 ['Oklahoma City',35.47,-97.52,[['KOCO 5','ABC','https://www.koco.com/'],['News 9 KWTV','CBS','https://www.news9.com/'],['KFOR 4','NBC','https://kfor.com/'],['FOX 25 KOKH','FOX','https://okcfox.com/']]],
 ['Kansas City',39.10,-94.58,[['KMBC 9','ABC','https://www.kmbc.com/'],['KSHB 41','NBC','https://www.kshb.com/'],['FOX4 KC WDAF','FOX','https://fox4kc.com/'],['KCTV5','CBS','https://www.kctv5.com/']]],
 ['Minneapolis',44.98,-93.27,[['KARE 11','NBC','https://www.kare11.com/'],['WCCO','CBS','https://www.cbsnews.com/minnesota/'],['KSTP 5','ABC','https://kstp.com/'],['FOX 9 KMSP','FOX','https://www.fox9.com/']]],
 ['Chicago',41.88,-87.63,[['ABC7 WLS','ABC','https://abc7chicago.com/'],['NBC 5 WMAQ','NBC','https://www.nbcchicago.com/'],['CBS 2 WBBM','CBS','https://www.cbsnews.com/chicago/'],['FOX 32 WFLD','FOX','https://www.fox32chicago.com/']]],
 ['Houston',29.76,-95.37,[['KHOU 11','CBS','https://www.khou.com/'],['ABC13 KTRK','ABC','https://abc13.com/'],['FOX 26 KRIV','FOX','https://www.fox26houston.com/'],['KPRC 2','NBC','https://www.click2houston.com/']]],
 ['San Antonio',29.42,-98.49,[['KSAT 12','ABC','https://www.ksat.com/'],['KENS 5','CBS','https://www.kens5.com/'],['WOAI News 4','NBC','https://news4sanantonio.com/'],['KABB FOX 29','FOX','https://foxsanantonio.com/']]],
 ['Los Angeles',34.05,-118.24,[['ABC7 KABC','ABC','https://abc7.com/'],['NBC4 KNBC','NBC','https://www.nbclosangeles.com/'],['KTLA 5','CW','https://ktla.com/'],['FOX 11 KTTV','FOX','https://www.foxla.com/']]],
 ['Seattle',47.61,-122.33,[['KING 5','NBC','https://www.king5.com/'],['KIRO 7','CBS','https://www.kiro7.com/'],['KOMO 4','ABC','https://komonews.com/'],['FOX 13 KCPQ','FOX','https://www.fox13seattle.com/']]]];
let mediaTab='radio',radioList=[],noaaList=[],radioState=null;
function nearestMarket(pos){
  if(!pos)return MARKETS[0];let best=1e9,bm=MARKETS[0];
  MARKETS.forEach(m=>{const d=havMi([pos.lat,pos.lng],[m[1],m[2]]);if(d<best){best=d;bm=m}});return bm}
function viewMedia(sh){
  const pos=RT.myPos||posOf(S.focusCode);
  const mkt=nearestMarket(pos);
  sh.innerHTML=`${head('Media Deck','TV & radio, like the MediaWall — rebuilt for the road')}
  <div class="seg" style="margin-bottom:12px">
    <button data-mtab="radio" class="${mediaTab==='radio'?'active':''}">📻 Radio</button>
    <button data-mtab="tv" class="${mediaTab==='tv'?'active':''}">📺 TV</button>
    <button data-mtab="send" class="${mediaTab==='send'?'active':''}">➤ Send to Driver</button></div>
  <div id="mediaBody"></div>`;
  sh.querySelectorAll('[data-mtab]').forEach(b=>b.onclick=()=>{mediaTab=b.dataset.mtab;renderSheet()});
  const body=sh.querySelector('#mediaBody');
  if(mediaTab==='radio')renderRadio(body,pos);
  else if(mediaTab==='tv'){
    body.innerHTML=`<div class="sec-label">Free live TV — tap to open</div><div class="tv-grid">
      ${TV_SERVICES.map(s=>`<button class="tv-btn" onclick="openGmaps('${s[2]}')">${esc(s[0])}<small>${esc(s[1])}</small></button>`).join('')}</div>
      <div class="sec-label">Local stations near ${esc(mkt[0])}</div><div class="tv-grid">
      ${mkt[3].map(s=>`<button class="tv-btn" onclick="openGmaps('${s[2]}')">${esc(s[0])}<small>${esc(s[1])} • Watch live</small></button>`).join('')}</div>
      <div style="font-size:12px;color:var(--dim);margin-top:8px">Local picks follow your position (nearest of ${MARKETS.length} built-in markets).</div>`;
  }
  else{ // send
    const targets=[...S.people];
    body.innerHTML=`<div class="sec-label">Send to a driver</div>
    <label class="flab">Driver</label><select class="inp" id="sdWho">${targets.map(p=>`<option value="${p.code}">${esc(p.name)} (${esc(p.code)})</option>`).join('')}
      <option value="${S.settings.myCode}">Me (test)</option></select>
    <label class="flab">Station / video link</label><input class="inp" id="sdUrl" placeholder="Paste a stream or video URL">
    <label class="flab">Or a destination</label><input class="inp" id="sdDest" placeholder="Place or address for NAVIGATE?">
    <div class="btnrow"><button class="btn primary" id="sdGo">Send to driver</button></div>
    <div style="font-size:12px;color:var(--dim)">The driver gets a big prompt. Radio favorites below can also be sent from the Radio tab with the ➤ button.</div>
    <div class="sec-label">Passenger picks — radio near ${esc(mkt[0])}</div><div id="sdStations"><div class="empty-note">Open the Radio tab to load stations, then send from there.</div></div>`;
    attachAutocomplete(body.querySelector('#sdDest'));
    body.querySelector('#sdGo').onclick=()=>{
      const code=body.querySelector('#sdWho').value;const url=body.querySelector('#sdUrl').value.trim();
      const dest=body.querySelector('#sdDest').value.trim();
      if(dest){pub(code,'msg',{t:Date.now(),type:'dest',text:dest,from:S.settings.myName});toast('Destination sent.','good')}
      if(url){pub(code,'msg',{t:Date.now(),type:'media',kind:'link',name:url,url,from:S.settings.myName});toast('Media sent.','good')}
      if(!dest&&!url)toast('Add a link or a destination first.','alert');
      if(code===S.settings.myCode&&dest)onRemoteMsg(code,{type:'dest',text:dest});
      if(code===S.settings.myCode&&url)onRemoteMsg(code,{type:'media',kind:'link',name:url,url});
    };
  }
}
async function renderRadio(body,pos){
  const myState=RT.myState||'New Mexico';
  body.innerHTML=`<div class="row"><div><label class="flab">Stations in</label>
    <select class="inp" id="rState">${US_STATES.map(s=>`<option ${s===myState?'selected':''}>${s}</option>`).join('')}</select></div>
    <div style="flex:0 0 auto;align-self:end"><button class="btn" id="rLoad">Load</button></div></div>
    <div class="sec-label">NOAA Weather Radio</div><div id="rNoaa"><div class="empty-note">Loading NOAA streams…</div></div>
    <div class="sec-label">Stations</div><div id="rList"><div class="empty-note">Loading stations…</div></div>
    <div class="sec-label">★ Favorites</div><div id="rFavs"></div>`;
  const drawFavs=()=>{const favs=[...radioList,...noaaList].filter(s=>S.radioFavs.includes(s.stationuuid));
    body.querySelector('#rFavs').innerHTML=favs.length?favs.map(stationHTML).join(''):'<div class="empty-note">Star a station to pin it here.</div>';
    bindStations(body)};
  const RB_HOSTS=['de1.api.radio-browser.info','de2.api.radio-browser.info','all.api.radio-browser.info'];
  const rbFetch=async(path)=>{let lastErr;
    for(const h of RB_HOSTS){try{const r=await fetch(`https://${h}${path}`);if(!r.ok)throw new Error(r.status);return await r.json()}catch(e){lastErr=e}}
    throw lastErr||new Error('radio unreachable')};
  const load=async(state)=>{
    try{
      const [a,b]=await Promise.all([
        rbFetch(`/json/stations/search?state=${encodeURIComponent(state)}&countrycode=US&order=votes&reverse=true&limit=28&hidebroken=true`),
        rbFetch(`/json/stations/search?tag=noaa&order=votes&reverse=true&limit=8&hidebroken=true`).catch(()=>[])]);
      radioList=a.map(normStation).filter(Boolean);
      noaaList=(b||[]).map(normStation).filter(Boolean);
      body.querySelector('#rList').innerHTML=radioList.length?radioList.map(stationHTML).join(''):'<div class="empty-note">No playable stations found for that state.</div>';
      body.querySelector('#rNoaa').innerHTML=noaaList.length?noaaList.map(stationHTML).join(''):'<div class="empty-note">NOAA streams unavailable right now.</div>';
      bindStations(body);drawFavs();
    }catch(e){body.querySelector('#rList').innerHTML='<div class="empty-note">Radio directory unreachable — check connection.</div>';
      const nn=body.querySelector('#rNoaa');if(nn)nn.innerHTML='<div class="empty-note">NOAA streams unavailable right now.</div>'}
  };
  body.querySelector('#rLoad').onclick=()=>load(body.querySelector('#rState').value);
  load(myState);
}
/* Directory search must use countrycode=US: Radio Browser's country name is
   "The United States Of America", so country=<name> matched nothing and the
   state list came back empty for every state (diagnosed 2026-12-27).
   Streams: this page is HTTPS, and iOS blocks plain-http audio as mixed
   content — silently. Most hosts serve the identical stream over https
   (verified by curl), so upgrade http→https up front; whatever still fails
   gets an honest per-station state below instead of failing in silence. */
function rbPlayUrl(s){
  let u=((s&&(s.url_resolved||s.url))||'').trim();if(!u)return '';
  if(u.startsWith('http://'))u='https://'+u.slice(7);
  return u;
}
function normStation(s){const u=rbPlayUrl(s);return u?{...s,playUrl:u}:null}
const radioStat={}; // playUrl -> 'blocked' | 'error' — per-station failure state, painted into its row
function statText(why){return why==='blocked'?'⚠ Can\'t play here — HTTP-only station; its secure stream didn\'t answer, and plain HTTP is blocked on this page.':'⚠ Station unreachable — stream didn\'t answer. Tap another station.'}
function paintStationStat(url){
  const why=radioStat[url];
  $$('.station').forEach(row=>{const b=row.querySelector('[data-play]');if(!b||b.dataset.play!==url)return;
    const el=row.querySelector('.sstat');if(!el)return;
    if(why){el.textContent=statText(why);el.classList.remove('hidden')}else{el.textContent='';el.classList.add('hidden')}});
}
function stationHTML(s){
  const url=s.playUrl||rbPlayUrl(s);const fav=S.radioFavs.includes(s.stationuuid);
  const why=radioStat[url];
  return `<div class="station"><button class="play-btn" data-play="${esc(url)}" data-name="${esc(s.name)}">▶</button>
    <div class="sm"><div class="sn">${esc(s.name)}</div><div class="ss">${esc(s.state||s.country||'')} ${s.bitrate?'• '+s.bitrate+' kbps':''} ${s.tags?'• '+esc(String(s.tags).split(',').slice(0,3).join(', ')):''}</div>
    <div class="sstat${why?'':' hidden'}">${why?statText(why):''}</div></div>
    <button class="fav-btn ${fav?'on':''}" data-fav="${s.stationuuid}">★</button>
    <button class="fav-btn" data-send="${esc(url)}" data-sname="${esc(s.name)}" title="Send to driver">➤</button></div>`;
}
function bindStations(root){
  root.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>playRadio(b.dataset.play,b.dataset.name,'Radio'));
  root.querySelectorAll('[data-fav]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.fav;const i=S.radioFavs.indexOf(id);
    if(i>=0)S.radioFavs.splice(i,1);else S.radioFavs.push(id);save();renderSheet()});
  root.querySelectorAll('[data-send]').forEach(b=>b.onclick=()=>{
    const targets=[...S.people.map(p=>p),{name:'Me',code:S.settings.myCode}];
    showModal(`<h3>Send to driver</h3><p style="color:var(--dim);font-size:13px;margin-bottom:10px">${esc(b.dataset.sname)}</p>
      ${targets.map(p=>`<button class="btn block" style="margin-bottom:7px" data-st="${p.code}">${esc(p.name)} (${esc(p.code)})</button>`).join('')}
      <button class="btn ghost block" onclick="closeModal()">Cancel</button>`);
    $$('#modalRoot [data-st]').forEach(x=>x.onclick=()=>{const code=x.dataset.st;
      pub(code,'msg',{t:Date.now(),type:'media',kind:'radio',name:b.dataset.sname,url:b.dataset.send,from:S.settings.myName});
      if(code===S.settings.myCode)onRemoteMsg(code,{type:'media',kind:'radio',name:b.dataset.sname,url:b.dataset.send});
      closeModal();toast('Sent to driver.','good')})});
}
let npUrl='',npHttp=false,npSubText='Radio';
function failStation(url){
  if(!url||npUrl!==url||radioStat[url])return; // stale attempt, or already reported
  radioStat[url]=npHttp?'blocked':'error';
  paintStationStat(url);
  $('#npSub').textContent=npHttp?'HTTP-only station — secure stream unavailable':'Couldn\'t play — station unreachable';
  toast(npHttp?'That station is HTTP-only — blocked on this secure page.':'That stream would not play — station unreachable.','alert');
}
function playRadio(url,name,sub){
  const a=$('#radioPlayer');
  npHttp=/^http:\/\//i.test(url||'');
  if(npHttp)url='https://'+url.slice(7); // try the secure form of the same stream first
  if(a.src===url&&!a.paused){a.pause();updateNp();return}
  npUrl=url;npSubText=sub||'Radio';
  if(radioStat[url]){delete radioStat[url];paintStationStat(url)}
  a.src=url;
  const p=a.play();if(p&&p.catch)p.catch(()=>failStation(url));
  $('#npName').textContent=name;$('#npSub').textContent=npSubText;
  $('#npBar').classList.remove('hidden');updateNp();
}
function updateNp(){const a=$('#radioPlayer');$('#npToggle').textContent=a.paused?'▶':'❚❚'}
$('#npToggle').onclick=()=>{const a=$('#radioPlayer');a.paused?a.play():a.pause();updateNp()};
$('#npStop').onclick=()=>{const a=$('#radioPlayer');npUrl='';a.pause();a.removeAttribute('src');a.load();$('#npBar').classList.add('hidden')};
$('#radioPlayer').addEventListener('play',updateNp);$('#radioPlayer').addEventListener('pause',updateNp);
$('#radioPlayer').addEventListener('error',()=>{const a=$('#radioPlayer');if(!a.paused&&!a.ended&&a.readyState>2)return;failStation(npUrl)});
$('#radioPlayer').addEventListener('playing',()=>{if(npUrl&&radioStat[npUrl]){delete radioStat[npUrl];paintStationStat(npUrl);$('#npSub').textContent=npSubText}});

/* ================= GARAGE ================= */
function viewGarage(sh){
  const v=myVehicle();
  sh.innerHTML=`${head('Garage','Vehicles, fuel EST, reminders & settings')}
  <div class="sec-label">${t('vehicles')}</div>
  ${S.vehicles.map(x=>`<div class="lrow ${v&&x.id===v.id?'sel':''}" data-veh="${x.id}">
    <div class="lm"><div class="lt">${esc(x.name)} ${x.is_demo?'<span class="pill demo">DEMO</span>':''}</div>
    <div class="ls">Tank ${x.tank} gal • ${x.mpg} mpg • fuel EST ${x.fuel!=null?x.fuel.toFixed(1):x.tank} gal • ${Math.round(x.milesSinceFill||0)} mi since fill</div></div>
    ${!x.is_demo?`<button class="btn small danger" data-delveh="${x.id}">✕</button>`:''}</div>`).join('')}
  <div class="row"><input class="inp" id="nvName" placeholder="Vehicle name"><input class="inp" id="nvTank" type="number" placeholder="Tank gal" style="flex:0 0 92px">
  <input class="inp" id="nvMpg" type="number" placeholder="MPG" style="flex:0 0 74px"></div>
  <div class="btnrow"><button class="btn small" id="nvAdd">Add vehicle</button>
  <button class="btn small" id="gvFill">${t('filledup')} (active vehicle)</button></div>
  <div style="font-size:12px;color:var(--dim)">Fuel is an <b>estimate only</b> — tank size and MPG minus miles driven. Faradeck has no dongle and never fakes engine data (no RPM, coolant or fault codes — those need OBD hardware).</div>
  <div class="sec-label">${t('maint')}</div>
  ${S.maint.map(m=>`<div class="lrow"><div class="lm"><div class="lt">${esc(m.label)} ${m.is_demo?'<span class="pill demo">DEMO</span>':''}</div><div class="ls">${esc(m.due)}</div></div>
    ${!m.is_demo?`<button class="btn small danger" data-delmaint="${m.id}">✕</button>`:''}</div>`).join('')||'<div class="empty-note">No reminders.</div>'}
  <div class="row"><input class="inp" id="nmLabel" placeholder="Reminder (e.g. Oil change)"><input class="inp" id="nmDue" placeholder="Due (date or miles)" style="flex:0 0 130px"></div>
  <div class="btnrow"><button class="btn small" id="nmAdd">Add reminder</button></div>
  <div class="sec-label">${t('settings')}</div>
  <label class="flab">Your display name</label><input class="inp" id="gsName" value="${esc(S.settings.myName)}">
  <label class="flab">Units</label><div class="seg"><button data-u="mph" class="${S.settings.units==='mph'?'active':''}">mph / miles</button>
  <button data-u="kmh" class="${S.settings.units==='kmh'?'active':''}">km/h / km</button></div>
  <label class="flab">Language / Idioma</label><div class="seg"><button data-l="en" class="${S.settings.lang==='en'?'active':''}">English</button>
  <button data-l="es" class="${S.settings.lang==='es'?'active':''}">Español</button></div>
  <label class="flab">Map style</label><div class="seg"><button data-ms="dark" class="${S.settings.mapStyle==='dark'?'active':''}">Dark</button>
  <button data-ms="light" class="${S.settings.mapStyle==='light'?'active':''}">Light</button>
  <button data-ms="satellite" class="${S.settings.mapStyle==='satellite'?'active':''}">Satellite</button>
  <button data-ms="terrain" class="${S.settings.mapStyle==='terrain'?'active':''}">Terrain</button></div>
  <label class="flab">Fatigue nudge after (hours of driving)</label><input class="inp" id="gsFat" type="number" min="1" max="8" value="${S.settings.fatigueH}">
  <label class="flab">My share code</label>
  <div style="font-size:13px;color:var(--dim)">Your code is <span class="kbd" style="font-size:15px">${esc(S.settings.myCode)}</span>. Rotating it gives you a fresh code — anyone following the old one stops seeing your drive.</div>
  <div class="btnrow"><button class="btn danger" id="gNewCode">New code</button></div>
  <div class="sec-label">Demo data</div>
  <div style="font-size:13px;color:var(--dim)">The demo cast (Dad, Robert, Dolores) is badged DEMO everywhere. Removing it never touches your real trips, people or vehicles.</div>
  <div class="btnrow"><button class="btn danger" id="gDemo">Remove demo data</button>
  <button class="btn ghost" id="gReset">Reset everything</button></div>
  <div class="sec-label">About</div>
  <div style="font-size:12.5px;color:var(--dim);line-height:1.55">Faradeck — Every drive, LIVE. Phone-only: GPS + motion sensors, no dongle. Data lives on this device (localStorage); live sharing rides a public MQTT relay by share code — anyone with a code can watch that drive, so share codes like keys.</div>`;
  sh.querySelectorAll('[data-veh]').forEach(r=>r.onclick=()=>{const x=S.vehicles.find(v2=>v2.id===r.dataset.veh);
    if(x&&x.is_demo)return; // demo vehicles are illustrative
    S.vehicles.forEach(v2=>v2._active=false);save();toast('Active vehicle: '+x.name)});
  sh.querySelectorAll('[data-delveh]').forEach(b=>b.onclick=e=>{e.stopPropagation();S.vehicles=S.vehicles.filter(v2=>v2.id!==b.dataset.delveh);save();renderSheet()});
  sh.querySelectorAll('[data-delmaint]').forEach(b=>b.onclick=e=>{e.stopPropagation();S.maint=S.maint.filter(m=>m.id!==b.dataset.delmaint);save();renderSheet()});
  $('#nvAdd').onclick=()=>{const n=$('#nvName').value.trim();if(!n)return;
    S.vehicles.push({id:'v-'+uid(),name:n,tank:+$('#nvTank').value||15,mpg:+$('#nvMpg').value||25,fuel:+$('#nvTank').value||15,milesSinceFill:0,is_demo:0});save();renderSheet();toast('Vehicle added.','good')};
  $('#gvFill').onclick=()=>{const x=myVehicle();x.fuel=x.tank;x.milesSinceFill=0;save();renderSheet();toast('Tank marked full — EST reset.','good')};
  $('#nmAdd').onclick=()=>{const l=$('#nmLabel').value.trim();if(!l)return;
    S.maint.push({id:'m-'+uid(),label:l,due:$('#nmDue').value.trim()||'—',is_demo:0});save();renderSheet()};
  sh.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{S.settings.units=b.dataset.u;save();renderSheet();updateDriveBar()});
  sh.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{S.settings.lang=b.dataset.l;save();applyI18n();renderSheet()});
  sh.querySelectorAll('[data-ms]').forEach(b=>b.onclick=()=>{S.settings.mapStyle=b.dataset.ms;save();setTile(b.dataset.ms);renderSheet()});
  $('#gsName').onchange=e=>{S.settings.myName=e.target.value.trim()||'Me';save()};
  $('#gsFat').onchange=e=>{S.settings.fatigueH=clamp(+e.target.value||2,1,8);save()};
  $('#gNewCode').onclick=()=>{
    if(!confirm('Generate a new share code? Anyone using your old code will stop seeing your drive.'))return;
    const old=S.settings.myCode;
    if(RT.mqtt&&RT.mqttOn){try{RT.mqtt.unsubscribe(`faradeck/${old}/msg`);RT.mqtt.unsubscribe(`faradeck/${old}/event`)}catch(e){}}
    S.settings.myCode='FD-'+uid().slice(0,5);
    if(S.focusCode===old)S.focusCode=S.settings.myCode;
    save();
    if(RT.mqtt&&RT.mqttOn){RT.mqtt.subscribe(`faradeck/${S.settings.myCode}/msg`);
      RT.mqtt.subscribe(`faradeck/${S.settings.myCode}/event`)}
    renderSheet();updateFocusCard();toast('New share code: '+S.settings.myCode,'good')};
  $('#gDemo').onclick=()=>{
    S.people=S.people.filter(p=>!p.is_demo);S.trips=S.trips.filter(x=>!x.is_demo);
    S.vehicles=S.vehicles.filter(x=>!x.is_demo);S.maint=S.maint.filter(m=>!m.is_demo);
    S.feed=S.feed.filter(f=>!f.is_demo);S.drives=S.drives.filter(d=>!d.is_demo);
    for(const c in RT.demo)delete RT.demo[c];
    if(isDemoCode(S.focusCode))S.focusCode=S.settings.myCode;
    save();refreshMarkers();updateCounters();renderSheet();toast('Demo data removed. Your real data is untouched.','good')};
  $('#gReset').onclick=()=>{if(confirm('Erase ALL Faradeck data on this device and start over?')){localStorage.clear();location.reload()}};
}
function applyI18n(){$$('[data-i18n]').forEach(el=>{el.textContent=t(el.dataset.i18n)})}

/* ================= REPLAY THEATER + BLACK-BOX ================= */
function viewReplay(sh){
  const d=S.drives.find(x=>x.id===S.selDrive)||S.drives[0];
  sh.innerHTML=`${head('Replay Theater','Drives recorded on this device')}
  ${S.drives.map(x=>`<div class="lrow ${d&&x.id===d.id?'sel':''}" data-drive="${x.id}">
    <div class="lm"><div class="lt">${esc(x.name)} ${x.is_demo?'<span class="pill demo">DEMO</span>':''}</div>
    <div class="ls">${new Date(x.startedAt).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})} • ${fmtMi(x.distMi||routeLenMi(x.points.map(p=>[p.lat,p.lng])))} mi • ${x.points.length} points</div></div></div>`).join('')
    ||'<div class="empty-note">No recorded drives yet. Start a Live Drive and your track is kept here.</div>'}
  ${d?replayDetailHTML(d):''}
  <div class="sec-label">Voice journal</div>
  ${S.journal.slice(0,6).map(j=>`<div class="feed-item"><div>${esc(j.text)}</div><div class="ft">${new Date(j.t).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</div></div>`).join('')||'<div class="empty-note">No journal entries.</div>'}
  <div class="row"><input class="inp" id="jText" placeholder="Add a journal note for the road…"><button class="btn" id="jAdd" style="flex:0 0 auto">Add</button></div>`;
  sh.querySelectorAll('[data-drive]').forEach(r=>r.onclick=()=>{S.selDrive=r.dataset.drive;RT.replay.idx=0;renderSheet()});
  const ja=$('#jAdd');if(ja)ja.onclick=()=>{const v=$('#jText').value.trim();if(!v)return;
    S.journal.unshift({t:Date.now(),text:v});save();renderSheet()};
  if(d)bindReplay(sh,d);
}
function replayDetailHTML(d){
  const pts=d.points;const i=clamp(RT.replay.idx,0,pts.length-1);const p=pts[i]||{spd:0,hdg:0};
  const stops=[];let runStart=null;
  pts.forEach((q,ix)=>{if((q.spd||0)<2){if(runStart==null)runStart=ix}
    else{if(runStart!=null&&ix-runStart>2)stops.push(runStart);runStart=null}});
  return `<div class="sec-label">Now replaying</div>
  <div class="tiles">
    <div class="tile"><div class="tv">${fmtSpd(p.spd)}</div><div class="tl">Speed ${spdUnit()}</div></div>
    <div class="tile"><div class="tv">${p.hdg!=null?Math.round(p.hdg)+'°':'—'}</div><div class="tl">Heading</div></div>
    <div class="tile"><div class="tv">${pts.length?Math.round(i/(pts.length-1||1)*100):0}%</div><div class="tl">Through drive</div></div></div>
  <input type="range" id="rpRange" min="0" max="${Math.max(0,pts.length-1)}" value="${i}" style="margin-top:12px">
  <div class="btnrow"><button class="btn primary" id="rpPlay">${RT.replay.playing?'❚❚ Pause':'▶ Play replay'}</button>
  <button class="btn" id="rpSummary">🧾 Trip summary</button>
  <button class="btn" id="rpJson">⬇ Black-Box Packet (JSON)</button></div>
  <div class="sec-label">Stops on this drive</div>
  ${stops.length?stops.map(si=>`<div class="feed-item">Stop near point ${si+1} — ${new Date(pts[si].t).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})} <button class="btn small ghost" onclick="startDirections({lat:${pts[si].lat},lng:${pts[si].lng},name:'Stop near point ${si+1}'})">Directions to stop</button></div>`).join(''):'<div class="empty-note">No stops long enough to list.</div>'}`;
}
let replayMarker=null;
function bindReplay(sh,d){
  const range=sh.querySelector('#rpRange');
  const draw=()=>{const p=d.points[clamp(RT.replay.idx,0,d.points.length-1)];if(!p||!window.map)return;
    if(!replayMarker)replayMarker=L.marker([p.lat,p.lng],{icon:L.divIcon({className:'fd-dest',html:'<div class="fd-flag">▶</div>',iconSize:[22,22]})}).addTo(map);
    replayMarker.setLatLng([p.lat,p.lng])};
  if(range)range.oninput=()=>{RT.replay.idx=+range.value;draw();renderSheet()};
  draw();
  const pb=sh.querySelector('#rpPlay');
  if(pb)pb.onclick=()=>{if(RT.replay.playing){clearInterval(RT.replay.timer);RT.replay.playing=false;renderSheet();return}
    RT.replay.playing=true;pb.textContent='❚❚ Pause';
    RT.replay.timer=setInterval(()=>{RT.replay.idx+=Math.max(1,Math.round(d.points.length/120));
      if(RT.replay.idx>=d.points.length-1){RT.replay.idx=d.points.length-1;clearInterval(RT.replay.timer);RT.replay.playing=false}
      draw();const r2=$('#rpRange');if(r2)r2.value=RT.replay.idx;
      if(RT.replay.idx%6===0)renderSheet()},120)};
  const sm=sh.querySelector('#rpSummary');if(sm)sm.onclick=()=>printSummary(d);
  const js=sh.querySelector('#rpJson');if(js)js.onclick=()=>{
    const blob=new Blob([JSON.stringify({app:'Faradeck Black-Box Packet',exportedAt:new Date().toISOString(),drive:d},null,2)],{type:'application/json'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='faradeck-blackbox-'+d.id+'.json';a.click();
    toast('Black-Box Packet downloaded.','good')};
}
function printSummary(d){
  const pts=d.points;const maxSpd=pts.reduce((m,p)=>Math.max(m,p.spd||0),0);
  const dur=pts.length?Math.round((pts[pts.length-1].t-pts[0].t)/60000):0;
  $('#printSummary').innerHTML=`<h1>Faradeck — Trip Summary</h1><p>${esc(d.name)} ${d.is_demo?'(DEMO)':''}</p>
  <table><tr><th>Started</th><td>${new Date(d.startedAt).toLocaleString()}</td></tr>
  <tr><th>Distance</th><td>${fmtMi(d.distMi||routeLenMi(pts.map(p=>[p.lat,p.lng])))} mi</td></tr>
  <tr><th>Duration</th><td>${fmtDur(dur)}</td></tr>
  <tr><th>Top speed</th><td>${fmtSpd(maxSpd)} ${spdUnit()}</td></tr>
  <tr><th>Track points</th><td>${pts.length}</td></tr>
  <tr><th>From</th><td>${pts[0]?pts[0].lat.toFixed(4)+', '+pts[0].lng.toFixed(4):'—'}</td></tr>
  <tr><th>To</th><td>${pts.length?pts[pts.length-1].lat.toFixed(4)+', '+pts[pts.length-1].lng.toFixed(4):'—'}</td></tr></table>
  <p style="margin-top:14px;font-size:12px">Generated by Faradeck — Every drive, LIVE. Phone GPS data only; no vehicle-bus data.</p>`;
  window.print();
}

/* ================= CONVOY ================= */
function viewConvoy(sh){
  const codes=S.people.map(p=>p.code);
  const rows=codes.map(c=>({c,pos:posOf(c)})).filter(x=>x.pos);
  let gaps='';
  for(let i=1;i<rows.length;i++){const g=havMi([rows[i-1].pos.lat,rows[i-1].pos.lng],[rows[i].pos.lat,rows[i].pos.lng]);
    const over=g>S.settings.convoyGapMi;
    gaps+=`<div class="feed-item ${over?'alert':''}">${esc((personByCode(rows[i-1].c)||{}).name||rows[i-1].c)} → ${esc((personByCode(rows[i].c)||{}).name||rows[i].c)}: <b>${fmtMi(g)} mi</b> gap ${over?'— REGROUP: gap over '+fmtMi(S.settings.convoyGapMi)+' mi!':''}</div>`}
  sh.innerHTML=`${head('Convoy','Everyone on one map, gaps watched')}
  ${rows.map(x=>`<div class="lrow" onclick="focusOnMap('${x.c}')"><div class="avatar">${esc(((personByCode(x.c)||{}).name||'?').slice(0,2).toUpperCase())}</div>
    <div class="lm"><div class="lt">${esc((personByCode(x.c)||{}).name||x.c)} ${isDemoCode(x.c)?'<span class="pill demo">DEMO</span>':''}</div>
    <div class="ls">${esc(statusSentence(x.c))}</div></div></div>`).join('')||'<div class="empty-note">No live positions yet.</div>'}
  <div class="sec-label">Gaps between drivers</div>${gaps||'<div class="empty-note">Add two or more drivers to see gaps.</div>'}
  <label class="flab">Regroup alert when a gap exceeds (mi)</label>
  <input class="inp" id="cvGap" type="number" step="0.5" min="0.5" value="${S.settings.convoyGapMi}">
  <div style="font-size:12px;color:var(--dim);margin-top:8px">Tip: add drivers in People, or watch extra codes from the Trips tab — they join the convoy map automatically.</div>`;
  const cg=$('#cvGap');if(cg)cg.onchange=()=>{S.settings.convoyGapMi=+cg.value||5;save();renderSheet()};
}

/* ================= PARKED ================= */
async function overpass(lat,lng,q){
  const query=`[out:json][timeout:12];node[${q}](around:6000,${lat},${lng});out 12;`;
  const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:'data='+encodeURIComponent(query)});
  const j=await r.json();return j.elements||[];
}
function viewParked(sh){
  const pos=RT.myPos||posOf(S.focusCode);
  sh.innerHTML=`${head('Parked Mode','Engine off — here is what is around you')}
  <div class="btnrow">${S.parkedSpot?`<button class="btn" onclick="startDirections({lat:${S.parkedSpot.lat},lng:${S.parkedSpot.lng},name:'Your parked car'})">🧭 Walk me back to my car</button>
  <button class="btn ghost" id="pkClear">Forget spot</button>`:`<button class="btn primary" id="pkSave">📍 Remember where I parked</button>`}</div>
  <div class="sec-label">Saved places</div>
  ${S.places.map(pl=>RT.renamePlace===pl.id
    ?`<div class="lrow"><input class="inp" id="plRename" value="${esc(pl.name)}" style="flex:1">
      <button class="btn small primary" data-plsave="${pl.id}">Save</button>
      <button class="btn small ghost" data-plcancel="1">✕</button></div>`
    :`<div class="lrow" data-place="${pl.id}"><div class="lm"><div class="lt">📍 ${esc(pl.name)}</div>
      <div class="ls">${pl.lat.toFixed(4)}, ${pl.lng.toFixed(4)}${RT.myPos?` • ${fmtMi(havMi([RT.myPos.lat,RT.myPos.lng],[pl.lat,pl.lng]))} mi away`:''}</div></div>
      <button class="btn small ghost" data-plrename="${pl.id}" title="Rename">✎</button>
      <button class="btn small danger" data-pldel="${pl.id}" title="Delete">✕</button></div>`).join('')
    ||'<div class="empty-note">No saved places yet — tap anywhere on the map, then ☆ Save place.</div>'}
  <div class="sec-label">Things to do nearby</div><div id="pkList"><div class="empty-note">${pos?'Searching around you…':'Need a location first — start a drive or pick a person on the map.'}</div></div>
  <div class="sec-label">Golden hour & tonight</div>
  <div class="feed-item">Golden Hour Stop: the hour before sunset is the best photo light of the day — if a viewpoint is on your route, that is the stop to make.</div>
  <div class="feed-item">Dark Sky: away from town lights, park, kill the headlights for two minutes, and look up. Best after 10 pm with a clear sky.</div>`;
  const pk=$('#pkSave');if(pk)pk.onclick=()=>{if(!pos){toast('No location yet.','alert');return}
    S.parkedSpot={lat:pos.lat,lng:pos.lng,t:Date.now()};save();renderSheet();toast('Parking spot saved.','good')};
  const pc=$('#pkClear');if(pc)pc.onclick=()=>{S.parkedSpot=null;save();renderSheet()};
  sh.querySelectorAll('[data-place]').forEach(r=>r.onclick=()=>{
    const pl=S.places.find(x=>x.id===r.dataset.place);if(!pl||!window.map)return;
    setTab('map');map.flyTo([pl.lat,pl.lng],Math.max(map.getZoom(),13));
    openSpot(L.latLng(pl.lat,pl.lng),pl.name);if(RT.spot){RT.spot.savedId=pl.id;renderSpotCard()}});
  sh.querySelectorAll('[data-plrename]').forEach(b=>b.onclick=e=>{e.stopPropagation();RT.renamePlace=b.dataset.plrename;renderSheet();
    const inp=$('#plRename');if(inp){inp.focus();inp.select()}});
  sh.querySelectorAll('[data-pldel]').forEach(b=>b.onclick=e=>{e.stopPropagation();
    S.places=S.places.filter(x=>x.id!==b.dataset.pldel);save();renderSheet();toast('Place deleted.')});
  const psv=sh.querySelector('[data-plsave]');if(psv)psv.onclick=()=>{
    const pl=S.places.find(x=>x.id===psv.dataset.plsave);const inp=$('#plRename');
    if(pl&&inp&&inp.value.trim()){pl.name=inp.value.trim();save()}
    RT.renamePlace=null;renderSheet();toast('Place renamed.','good')};
  const pcn=sh.querySelector('[data-plcancel]');if(pcn)pcn.onclick=()=>{RT.renamePlace=null;renderSheet()};
  if(pos)overpass(pos.lat,pos.lng,'"tourism"~"attraction|museum|viewpoint|gallery"').then(els=>{
    const el=$('#pkList');if(!el)return;
    const list=els.slice(0,8);
    el.innerHTML=list.length?list.map((e,ix)=>`<div class="lrow"><div class="lm"><div class="lt">${esc(e.tags.name||'Point of interest')}</div>
      <div class="ls">${esc(e.tags.tourism||'attraction')} • ${fmtMi(havMi([pos.lat,pos.lng],[e.lat,e.lon]))} mi away</div></div>
      <button class="btn small" data-poidir="${ix}">Go</button></div>`).join('')
      :'<div class="empty-note">No listed attractions within a few miles — try the Media deck or a local station site for events.</div>';
    el.querySelectorAll('[data-poidir]').forEach(b=>b.onclick=()=>{const e=list[+b.dataset.poidir];
      startDirections({lat:e.lat,lng:e.lon,name:e.tags.name||'Point of interest'})});
  }).catch(()=>{const el=$('#pkList');if(el)el.innerHTML='<div class="empty-note">Places service is offline right now. Your parked spot and media still work.</div>'});
}

/* ================= TOUR ================= */
function viewTour(sh){
  const town=RT.tourTown||RT.myCity;
  sh.innerHTML=`${head('Tour Radio','Stories for the miles you are driving')}
  <div id="tourCard">${town?`<div class="empty-note">Loading the story of ${esc(town)}…</div>`:'<div class="empty-note">Once you are moving, Faradeck names the town you are passing and tells you something true about it.</div>'}</div>
  <div class="sec-label">State Line Panel</div>
  ${S.passport.log.slice(0,5).map(l=>`<div class="feed-item good">Crossed into <b>${esc(l.state)}</b> — ${new Date(l.t).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}</div>`).join('')||'<div class="empty-note">No state lines crossed yet on this device.</div>'}
  <div class="sec-label">How it works</div>
  <div style="font-size:13px;color:var(--dim);line-height:1.55">Tour Radio watches your position, names the nearest town, and pulls its real story from Wikipedia. Tap “Read it to me” and it narrates aloud — history, geology, and the occasional legend, at exactly the mile you are passing it.</div>`;
  if(town)wikiTown(town);
}
async function wikiTown(town){
  try{
    const r=await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(town.replace(/ /g,'_')));
    const j=await r.json();const el=$('#tourCard');if(!el)return;
    if(!j.extract)throw 0;
    el.innerHTML=`<div style="font-family:var(--disp);font-size:17px;font-weight:700">${esc(j.title||town)}</div>
    ${j.thumbnail?`<img src="${esc(j.thumbnail.source)}" style="width:100%;border-radius:10px;margin:9px 0;border:1px solid var(--line)">`:''}
    <p style="font-size:13.5px;line-height:1.55">${esc(j.extract)}</p>
    <div class="btnrow"><button class="btn primary" id="twSpeak">🎧 Read it to me</button>
    <button class="btn" onclick="openGmaps('${esc(j.content_urls&&j.content_urls.desktop?j.content_urls.desktop.page:'https://en.wikipedia.org/wiki/'+encodeURIComponent(town))}')">Full article</button></div>`;
    const sp=$('#twSpeak');if(sp)sp.onclick=()=>{speechSynthesis.cancel();
      speechSynthesis.speak(new SpeechSynthesisUtterance((j.title||town)+'. '+j.extract))};
  }catch(e){const el=$('#tourCard');if(el)el.innerHTML='<div class="empty-note">No story found for this town yet — the road goes on.</div>'}
}

/* ================= BACKSEAT ================= */
const US_STATE_ABBR=['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','DC'];
const BINGO_ITEMS=['Red pickup','Cattle','Windmill','Water tower','Train','Motorcycle','Convertible','Route 66 sign','Tumbleweed','Oil pumpjack','Silo','Barn','Church steeple','School bus','RV camper','Horse trailer','Semi truck','Police car','Mailbox flag up','Hawk on a pole','Cactus','Mountain view','River bridge','Small-town main street'];
const TRIVIA=[['Which state is called the Land of Enchantment?','New Mexico'],['What does a double yellow line mean?','No passing either direction'],
 ['How many feet are in a mile?','5,280'],['Which interstate runs coast to coast along the south?','I-10'],
 ['What year was Route 66 established?','1926'],['Which state has the most miles of interstate?','Texas'],
 ['What should you do at a flashing yellow light?','Slow down and proceed with caution'],['Which national park is the oldest?','Yellowstone (1872)']];
function viewBackseat(sh){
  if(!S.bingo){const items=[...BINGO_ITEMS].sort(()=>Math.random()-.5).slice(0,24);
    S.bingo={cells:[...items.slice(0,12),'FREE',...items.slice(12)],hits:[12]};save()}
  const tr=S.trips.find(x=>x.status==='enroute');const prog=tr?Math.round(tripProgress(tr)*100):0;
  const tv=TRIVIA[S.trivia.idx%TRIVIA.length];
  sh.innerHTML=`${head('Backseat Mode','Games for the cheap seats')}
  <div class="sec-label">Are we there yet?</div>
  ${tr?`<div style="font-size:13px;margin-bottom:6px">${esc(tr.driverName)} → ${esc(tr.toName)}: <b>${prog}%</b> of the way there.</div><div class="pbar"><div style="width:${prog}%"></div></div>`
    :'<div class="empty-note">No trip en route — the bar wakes up when a trip is live.</div>'}
  <div class="sec-label">License plate game — ${S.plates.length} / ${US_STATE_ABBR.length}</div>
  <div class="plate-grid">${US_STATE_ABBR.map(a=>`<div class="plate ${S.plates.includes(a)?'got':''}" data-plate="${a}">${a}</div>`).join('')}</div>
  <div class="sec-label">Road-trip bingo</div>
  <div class="bingo">${S.bingo.cells.map((c,i)=>`<div class="${S.bingo.hits.includes(i)?'hit':''}" data-bingo="${i}">${esc(c)}</div>`).join('')}</div>
  <div class="btnrow"><button class="btn small" id="bgNew">New bingo card</button></div>
  <div class="sec-label">Trivia — score ${S.trivia.score}</div>
  <div style="font-size:14.5px;margin-bottom:8px">${esc(tv[0])}</div>
  <div class="btnrow"><button class="btn" id="tvShow">Show answer</button><button class="btn" id="tvNext">Next question</button></div>
  <div id="tvAns" style="font-size:14px;color:var(--grn);margin-top:6px"></div>`;
  sh.querySelectorAll('[data-plate]').forEach(el=>el.onclick=()=>{const a=el.dataset.plate;
    const i=S.plates.indexOf(a);if(i>=0)S.plates.splice(i,1);else S.plates.push(a);save();renderSheet()});
  sh.querySelectorAll('[data-bingo]').forEach(el=>el.onclick=()=>{const i=+el.dataset.bingo;
    const ix=S.bingo.hits.indexOf(i);if(ix>=0)S.bingo.hits.splice(ix,1);else S.bingo.hits.push(i);save();renderSheet()});
  $('#bgNew').onclick=()=>{S.bingo=null;save();renderSheet()};
  $('#tvShow').onclick=()=>{$('#tvAns').textContent='Answer: '+tv[1];S.trivia.score++;save()};
  $('#tvNext').onclick=()=>{S.trivia.idx++;save();renderSheet()};
}

/* ================= CAMP ================= */
function viewCamp(sh){
  const pos=RT.myPos||posOf(S.focusCode);
  sh.innerHTML=`${head('Camp Mode','Sleep here, under real stars')}
  <div class="sec-label">Campgrounds near you</div><div id="cpList"><div class="empty-note">${pos?'Searching…':'Need a location first.'}</div></div>
  <div class="sec-label">Tonight near you</div>
  <div class="feed-item">Sleep Here board: campgrounds above are live from OpenStreetMap. Always confirm rules, water and fire restrictions locally.</div>
  <div class="feed-item">Pet stops: rest areas and campgrounds usually allow leashed pets — the Things To Do list in Parked Mode shows dog-friendly parks when listed.</div>
  <div class="feed-item">Dark Sky panel: no light dome + clear sky = Milky Way season. Kill white lights, use red light, give your eyes 20 minutes.</div>`;
  if(pos)overpass(pos.lat,pos.lng,'"tourism"="camp_site"').then(els=>{
    const el=$('#cpList');if(!el)return;
    const list=els.slice(0,8);
    el.innerHTML=list.length?list.map((e,ix)=>`<div class="lrow"><div class="lm"><div class="lt">⛺ ${esc(e.tags.name||'Campground')}</div>
      <div class="ls">${fmtMi(havMi([pos.lat,pos.lng],[e.lat,e.lon]))} mi away</div></div>
      <button class="btn small" data-campdir="${ix}">Go</button></div>`).join('')
      :'<div class="empty-note">No mapped campgrounds within a few miles.</div>';
    el.querySelectorAll('[data-campdir]').forEach(b=>b.onclick=()=>{const e=list[+b.dataset.campdir];
      startDirections({lat:e.lat,lng:e.lon,name:e.tags.name||'Campground'})});
  }).catch(()=>{const el=$('#cpList');if(el)el.innerHTML='<div class="empty-note">Places service offline.</div>'});
}

/* ================= PASSPORT ================= */
function viewPassport(sh){
  sh.innerHTML=`${head('Trip Passport','Stamps the road gives you')}
  <div style="font-size:13.5px;color:var(--dim);margin-bottom:10px">${S.passport.states.length} states stamped on this device. Cross a state line while sharing your drive and the stamp lands here automatically.</div>
  <div class="pass-grid">${US_STATES.map(s=>`<div class="pass-stamp ${S.passport.states.includes(s)?'got':''}">${esc(s.toUpperCase())}</div>`).join('')}</div>
  <div class="sec-label">Crossing log</div>
  ${S.passport.log.map(l=>`<div class="feed-item good">🛂 <b>${esc(l.state)}</b> — ${new Date(l.t).toLocaleString([], {month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})}</div>`).join('')||'<div class="empty-note">No crossings logged yet.</div>'}
  <div class="sec-label">Signature drives</div>
  <div class="feed-item">I-10 — coast to coast, Santa Monica to Jacksonville. Drive any of it and you are on a signature road.</div>
  <div class="feed-item">Route 66 — the Mother Road. Surviving stretches run through NM, AZ, OK and TX.</div>
  <div class="feed-item">Your Daily Road Reel lives in Replay Theater: every drive you record can be replayed, summarized, and exported as a Black-Box Packet.</div>`;
}

/* ================= OVERLAY MODE ================= */
const qs=new URLSearchParams(location.search);
if(qs.get('overlay')){
  document.body.classList.add('overlay');
  const code=qs.get('overlay').toUpperCase();
  setInterval(()=>{const pos=posOf(code);const tr=tripOf(code);
    if(pos){$('#ovSpeed').textContent=fmtSpd(pos.spd);$('#ovUnit').textContent=spdUnit()}
    const p=personByCode(code);
    $('#ovName').textContent=(p?p.name:code)+' • '+liveStatusOf(code);
    $('#ovStatus').textContent=statusSentence(code);
    if(tr){const pr=tripProgress(tr);$('#ovProg').style.width=(pr*100)+'%';
      const eta=tripEta(tr);$('#ovEta').textContent='ETA '+(eta.live?new Date(eta.live).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}):'—')+' • '+fmtMi((1-pr)*tr.route.distMi)+' mi to '+tr.toName}
  },1500);
  if(!isDemoCode(code)&&code!==S.settings.myCode)subscribeWatch(code);
}

/* ================= FULL-SCREEN MAP ================= */
let mapFull=false;
function updateFsChip(){
  if(!mapFull)return;
  const code=S.focusCode;const pos=posOf(code);const st=liveStatusOf(code);
  const name=code===S.settings.myCode?'You':((personByCode(code)||{}).name||code);
  let html=`<span class="pill ${st==='LIVE'?'live':st==='STALE'?'stale':'ended'}">${st}</span><b>${esc(name)}</b>`;
  if(pos)html+=`<span>${fmtSpd(pos.spd)} ${spdUnit()}</span>`;
  const tr=tripOf(code);
  if(tr&&tr.route){const eta=tripEta(tr);
    html+=`<span>ETA ${eta.live?new Date(eta.live).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}):'—'} • ${fmtMi((1-tripProgress(tr))*tr.route.distMi)} mi to ${esc(tr.toName)}</span>`}
  $('#fsChip').innerHTML=html;
}
function applyMapFull(){
  document.body.classList.toggle('mapfull',mapFull);
  $('#fsUI').classList.toggle('hidden',!mapFull);
  updateFsChip();
  [60,320].forEach(ms=>setTimeout(()=>{if(window.map)map.invalidateSize()},ms));
}
function setMapFull(on){
  if(on===mapFull)return;
  if(on&&hudFull){hudFull=false;applyHudFull();setHudWakeLock(false)}
  mapFull=on;applyMapFull();
  if(on){try{const p=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();
      if(p&&p.catch)p.catch(()=>{})}catch(e){}}
  else if(document.fullscreenElement){try{document.exitFullscreen()}catch(e){}}
}
document.addEventListener('fullscreenchange',()=>{
  if(document.fullscreenElement)return;
  if(mapFull){mapFull=false;applyMapFull()}
  if(hudFull){hudFull=false;applyHudFull();setHudWakeLock(false)}});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&mapFull&&!document.fullscreenElement)setMapFull(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&hudFull&&!document.fullscreenElement)setHudFull(false)});

/* ================= FULL-SCREEN HUD ================= */
let hudFull=false,hudLock=null;
async function setHudWakeLock(on){
  if(on){
    if(!('wakeLock' in navigator))return; // unsupported platform — silent no-op
    try{hudLock=await navigator.wakeLock.request('screen')}catch(e){hudLock=null}
  }else{
    try{if(hudLock)await hudLock.release()}catch(e){}
    hudLock=null;
  }
}
document.addEventListener('visibilitychange',()=>{
  if(hudFull&&document.visibilityState==='visible')setHudWakeLock(true)});

/* ================= RESUME HARDENING =================
   Returning to Faradeck from another app (Maps, a TV/radio link, the
   app switcher) must always land on a live app — never the white
   screen the owner hit after closing Apple Maps. Investigation: the
   old Directions path used window.open() from this standalone
   home-screen app, which on iOS can hand the app's own webview to
   the external page; on return the webview was left showing that
   blank page with no way back (see openGmaps). There was also NO
   pageshow handler at all, so nothing repaired the app on return.
   Directions are in-app now and external opens use a target=_blank
   anchor; this handler is the safety net for every return path.
   It never throws, it re-sizes (and if needed re-creates) the map,
   it makes sure the "map failed" fallback never covers a healthy
   map, and it re-renders whatever view state says is on screen. */
function resumeApp(){
  try{
    if((!window.map||typeof map==='undefined')&&typeof L!=='undefined'&&typeof initMap==='function'){
      try{initMap();refreshMarkers()}catch(e){} // map died while away — rebuild it
    }
    if(window.map){
      try{map.invalidateSize()}catch(e){}
      const fb=$('#mapFallback');if(fb)fb.classList.add('hidden');
      // A backgrounded webview can come back with the map container
      // collapsed; re-check after a beat and force the size again.
      setTimeout(()=>{try{if(window.map){const el=document.getElementById('map');
        if(el&&el.clientHeight===0)el.style.height='100%';
        map.invalidateSize()}}catch(e){}},350);
    }
    renderSheet(); // re-render whichever view is current (map view just re-shows the focus card)
    if(hudFull)renderHudFull();
    if(mapFull)updateFsChip();
  }catch(e){/* a resume handler must never take the app down with it */}
}
window.addEventListener('pageshow',()=>{resumeApp()}); // covers bfcache restores (e.persisted) too
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible')resumeApp()});
window.addEventListener('focus',()=>{resumeApp()});
function renderHudFull(){
  if(!hudFull)return;
  const body=$('#hudFullBody');if(!body)return;
  const code=S.focusCode;const p=personByCode(code);const pos=posOf(code);const st=liveStatusOf(code);
  const name=code===S.settings.myCode?'You':(p?p.name:code);
  const isMe=code===S.settings.myCode;
  const spd=pos?pos.spd:0;const spdTxt=fmtSpd(spd);
  const hdg=pos?((pos.hdg%360)+360)%360:0;
  const hdgCard=pos?['N','NE','E','SE','S','SW','W','NW'][Math.round(hdg/45)%8]:'—';
  document.body.classList.toggle('night',S.settings.preset==='night');
  const presets=[['simple','Simple'],['trip','Trip'],['care','Care'],['tech','Tech'],['night','Night HUD']];
  body.innerHTML=`
  <div class="hf-top">
    <div class="hf-id"><span class="pill ${st==='LIVE'?'live':st==='STALE'?'stale':'ended'}">${st}</span>
      <span class="hf-name">${esc(name)}${isDemoCode(code)?' • DEMO':''}</span></div>
  </div>
  <div class="hf-body">
    <div class="hf-speedbox">
      <div class="hf-speed${String(spdTxt).length>=3?' long':''}">${spdTxt}</div>
      <div class="hf-unitrow"><span class="hf-unit">${spdUnit().toUpperCase()}</span>
        <span class="hf-state">${pos?(spd>3?'MOVING':'STOPPED'):'NO SIGNAL'}</span>
        <span class="hf-hdg">${pos?Math.round(hdg)+'° '+hdgCard:''}</span></div>
    </div>
    <div class="hf-side">
      <div class="hf-status">${esc(statusSentence(code))}</div>
      <div class="hf-tiles">${gaugeTileData(code).map(x=>`<div class="hf-tile"><div class="hv${String(x.v).length>6?' fit':''}">${x.v}</div><div class="hl">${x.l}</div>${x.s?`<div class="hs">${x.s}</div>`:''}</div>`).join('')}</div>
      ${S.settings.preset==='care'&&isMe?`<div class="hf-care">
        <button class="big-btn sos" id="hfSOS">${t('sos')}</button>
        <button class="big-btn okb" id="hfOK">${t('imok')}</button></div>`:''}
    </div>
  </div>
  <div class="hf-presets">${presets.map(([id,l])=>`<button class="preset hf-preset ${S.settings.preset===id?'active':''}" data-hfpreset="${id}">${l}</button>`).join('')}</div>`;
  body.querySelectorAll('[data-hfpreset]').forEach(b=>b.onclick=()=>{
    S.settings.preset=b.dataset.hfpreset;save();renderHudFull();
    if(S.view==='dash')renderSheet()});
  const bso=$('#hfSOS');if(bso)bso.onclick=sendSOS;
  const bok=$('#hfOK');if(bok)bok.onclick=sendOK;
}
function applyHudFull(){
  document.body.classList.toggle('hudfull',hudFull);
  $('#hudFull').classList.toggle('hidden',!hudFull);
  if(hudFull)renderHudFull();
}
function setHudFull(on){
  if(on===hudFull)return;
  if(on&&mapFull){mapFull=false;applyMapFull()} // the two full-screen modes never fight
  hudFull=on;applyHudFull();
  if(on){try{const p=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();
      if(p&&p.catch)p.catch(()=>{})}catch(e){}
    setHudWakeLock(true)}
  else{setHudWakeLock(false);
    if(document.fullscreenElement){try{document.exitFullscreen()}catch(e){}}}
}

/* ================= LAYERS RAIL (slide-out, Skybound pattern) ================= */
function openRail(){
  document.body.classList.add('rail-open');
  const tab=$('#railTab');if(tab)tab.setAttribute('aria-expanded','true');
  const rail=$('#layerRail');if(rail)rail.setAttribute('aria-hidden','false');
  pokeRail();
}
function hideRail(){
  if(!document.body.classList.contains('rail-open'))return;
  document.body.classList.remove('rail-open');
  const tab=$('#railTab');if(tab)tab.setAttribute('aria-expanded','false');
  const rail=$('#layerRail');if(rail)rail.setAttribute('aria-hidden','true');
  if(RT.railTimer){clearTimeout(RT.railTimer);RT.railTimer=null}
}
function pokeRail(){ // auto-hide after ~4 s idle, Skybound-style
  if(RT.railTimer)clearTimeout(RT.railTimer);
  if(document.body.classList.contains('rail-open'))
    RT.railTimer=setTimeout(hideRail,4000);
}
function syncRailBase(){
  $$('#layerRail [data-base]').forEach(b=>b.classList.toggle('on',b.dataset.base===S.settings.mapStyle));
}
function locateMe(){
  if(typeof map==='undefined'||!map){toast('Map unavailable.','alert');return}
  if(RT.myPos){map.flyTo([RT.myPos.lat,RT.myPos.lng],Math.max(map.getZoom(),13));return}
  if(!navigator.geolocation){toast('Geolocation is not available on this device.','alert');return}
  toast('Finding you…');
  navigator.geolocation.getCurrentPosition(p=>{onMyPos(p);
    if(RT.myPos)map.flyTo([RT.myPos.lat,RT.myPos.lng],Math.max(map.getZoom(),13))},
    err=>toast('Location error: '+err.message,'alert'),{enableHighAccuracy:true,timeout:10000});
}
function initRail(){
  syncRailBase();
  $('#railTab').onclick=()=>{
    if(document.body.classList.contains('rail-open'))hideRail();else openRail()};
  $$('#layerRail [data-base]').forEach(b=>b.onclick=()=>{
    if(typeof map==='undefined'||!map){toast('Map unavailable.','alert');return}
    S.settings.mapStyle=b.dataset.base;save();setTile(b.dataset.base);syncRailBase();pokeRail()});
  $$('#layerRail [data-ov]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.ov;
    if(k==='radar'){if(typeof map==='undefined'||!map){toast('Map unavailable.','alert');return}
      setRadar(!RT.radar.on)}
    else if(k==='fences'){RT.showFences=!RT.showFences;b.classList.toggle('on',RT.showFences);refreshMarkers()}
    else if(k==='route'){RT.showRoute=!RT.showRoute;b.classList.toggle('on',RT.showRoute);refreshMarkers()}
    pokeRail()});
  $('#railMe').onclick=()=>{locateMe();pokeRail()};
  $('#railFocus').onclick=()=>{focusOnMap(S.focusCode);pokeRail()};
  $('#railFs').onclick=()=>{hideRail();setMapFull(true)};
  const rail=$('#layerRail');
  rail.addEventListener('pointerdown',pokeRail);
  rail.addEventListener('input',pokeRail);
  attachAutocomplete($('#mapSearch'),{onPick:r=>{
    if(typeof map==='undefined'||!map)return;
    map.flyTo([r.lat,r.lng],Math.max(map.getZoom(),13));
    openSpot(L.latLng(r.lat,r.lng),r.name);hideRail()}});
  openRail(); // visible on first load, then auto-hides after ~4 s idle
}

/* ================= WIRING + INIT ================= */
$$('#tabbar .tab').forEach(b=>b.onclick=()=>{
  const tab=b.dataset.tab;
  if(tab!=='map'&&tab===S.tab)setTab('map'); // tapping the active tab again closes its sheet
  else setTab(tab)});
$('#mapFsBtn').onclick=()=>setMapFull(true);
$('#fsExitBtn').onclick=()=>setMapFull(false);
$('#hudExitBtn').onclick=()=>setHudFull(false);
const dbf=$('#dbFull');if(dbf)dbf.onclick=()=>setHudFull(true);
$('#dbSos').onclick=sendSOS;
$('#dbOk').onclick=sendOK;
function applyLabels(){applyI18n()}
try{initMap()}catch(e){console.warn('Map unavailable:',e);window.map=null;
  const fb=$('#mapFallback');if(fb)fb.classList.remove('hidden')}
renderScenes();applyLabels();mqttConnect();
refreshMarkers();updateCounters();updateFocusCard();renderSheet();
initRail();
if('serviceWorker' in navigator)window.addEventListener('load',()=>{
  navigator.serviceWorker.register('sw.js').catch(()=>{})});
if(qs.get('overlay')){$('#overlayUI').classList.remove('hidden')}
if(qs.get('mapfull'))setMapFull(true);
if(qs.get('view')){S.view=qs.get('view');S.tab=['dash','trips','people','garage'].includes(S.view)?S.view:'map';syncTabs();renderSheet();updateFocusCard()}
if(qs.get('scene'))applyScene(qs.get('scene'));
if(qs.get('focus')){S.focusCode=qs.get('focus').toUpperCase();updateFocusCard();if(S.view==='dash')renderSheet();focusOnMap(S.focusCode)}
const watchQ=qs.get('watch')||qs.get('follow');
if(watchQ&&!qs.get('overlay'))watchCode(watchQ.trim().toUpperCase()); // follow link: land on their dashboard
if(qs.get('hudfull')){ // deep link: open straight into the full-screen HUD (optional &preset=)
  const pr=qs.get('preset');
  if(pr&&['simple','trip','care','tech','night'].includes(pr))S.settings.preset=pr;
  S.view='dash';S.tab='dash';syncTabs();renderSheet();setHudFull(true)}
// gentle demo/live refresh for sheet views that show live data
setInterval(()=>{if(['people','convoy','passport'].includes(S.view)&&!sheetBusy())renderSheet()},20000);
