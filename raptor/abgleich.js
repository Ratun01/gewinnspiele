// Verschlüsselter Abgleich zwischen PC und Handy. Gleiche Verschlüsselung und gleiches Passwort wie im Ratun Hub (kern.js dort), aber eigener Ordner "raptor/".
// Nach draußen geht nur Verschlüsseltes. Schlüssel und Entschlüsselung bleiben auf dem Gerät, das Passwort wird nicht gespeichert
'use strict';
const ABGLEICH=(()=>{
const API='https://api.github.com/repos/Ratun01/gewinnspiel-daten/contents/',DATEN='raptor/daten.enc',ORDNER='raptor/buch';
const T=new TextEncoder(),D=new TextDecoder(),zuB64=b=>{b=new Uint8Array(b);let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)},vonB64=s=>Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0));
const marke=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join(''),warte=ms=>new Promise(r=>setTimeout(r,ms));
class Fehler extends Error{constructor(art,text){super(text);this.art=art}}
async function ableiten(passwort,kopf){const roh=await crypto.subtle.importKey('raw',T.encode(passwort.normalize('NFC')),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:vonB64(kopf.salz),iterations:kopf.runden},roh,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function zu(key,pfad,obj){const iv=crypto.getRandomValues(new Uint8Array(12));return JSON.stringify({iv:zuB64(iv),ct:zuB64(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:T.encode(pfad)},key,T.encode(JSON.stringify(obj))))})}
async function auf(key,pfad,text){const u=JSON.parse(text);return JSON.parse(D.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:vonB64(u.iv),additionalData:T.encode(pfad)},key,vonB64(u.ct))))}
async function ruf(token,pfad,o={}){let r;try{r=await fetch(API+pfad,{...o,cache:'no-store',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}})}catch{throw new Fehler('netz','Keine Verbindung. Deine Einträge bleiben auf dem Gerät und gehen später raus.')}
 if(r.status===401)throw new Fehler('zugang','Der GitHub-Schlüssel ist abgelaufen oder ungültig.');if(r.status===404)throw new Fehler('fehlt','Der Datenspeicher wurde nicht gefunden. Hat der Schlüssel Zugriff auf „gewinnspiel-daten“?');if(r.status===409||r.status===422)throw new Fehler('konflikt','Das andere Gerät hat gerade gespeichert.');
 if(r.status===403||r.status===429)throw new Fehler('recht','GitHub lehnt ab. Der Schlüssel braucht Lese- und Schreibrechte, oder es waren zu viele Anfragen.');if(!r.ok)throw new Fehler('server','GitHub meldet Fehler '+r.status+'.');return r.json()}
const lies=async(token,pfad)=>{const j=await ruf(token,pfad);if(!j.content)throw new Fehler('server','Eine Datei im Datenspeicher ist zu groß.');return{sha:j.sha,text:D.decode(vonB64(j.content))}};
const schreib=async(token,pfad,text,sha)=>(await ruf(token,pfad,{method:'PUT',body:JSON.stringify({message:'Aktualisierung',content:zuB64(T.encode(text)),...(sha?{sha}:{})})})).content.sha;
const liste=async(token,pfad)=>{try{return new Map((await ruf(token,pfad)).filter(f=>f.type==='file').map(f=>[f.name,f.sha]))}catch(e){if(e.art==='fehlt')return new Map();throw e}};

let Z=null,laeuft=null,nochmal=false,zuletzt=null,problem='',ruhe=0,buchzeit=0;const horcher={neu:()=>{},buch:()=>{},fortschritt:()=>{},stand:()=>{}};
async function start(){Z=await DB.geraet('zugang')||null;return!!Z}
// Prüft Schlüssel und Passwort am vorhandenen Datenspeicher. Hier wird nie einer angelegt, sonst käme der Ratun Hub nicht mehr an seine Daten
async function verbinde(token,passwort){let u=null;if(UMZUG.ist(token)){u=await UMZUG.oeffne('raptor',token,passwort);token=u.token}const kopf=JSON.parse((await lies(token,'kopf.json')).text),key=await ableiten(passwort,kopf);try{await auf(key,'kopf.json',JSON.stringify(kopf.probe))}catch{throw new Fehler('passwort','Das Passwort stimmt nicht.')}Z={token,key};await DB.geraet('zugang',Z);if(await DB.geraet('ohnegrund')){await DB.geraet('ohnegrund',false);await DB.lade()}await DB.geraet('sha','');problem='';if(u){if(u.gemini)await DB.geraet('gemini',u.gemini);UMZUG.leere()}}
// Für ein neues Symbol oder Handy. Vorher muss alles oben sein, sonst ginge Eingetragenes mit dem alten Symbol verloren
async function umzug(){await lauf();if(await DB.geraet('offen'))throw new Fehler('offen',problem||'Der Abgleich läuft noch. Bitte gleich noch einmal.');return UMZUG.packe('raptor',Z.key,JSON.parse((await lies(Z.token,'kopf.json')).text),{token:Z.token,gemini:await DB.geraet('gemini')||''})}

// Fotos und Fahrzeugschein: je Bild eine verschlüsselte Datei. Der Datensatz der Raptor nennt nur die Prüfsumme. Hoch geht das Bild vor dem Datensatz, sonst suchte das andere Gerät etwas, das es noch nicht gibt
async function gesucht(){const l=[];for(const x of DB.alle('quad')){const q=x.quad;if(x?.foto)l.push(['foto-'+q,x.foto]);if(x?.schein){l.push(['schein-'+q,x.schein]);const v=await DB.geraet('schein-'+q);if(v?.marke===x.schein)JSON.parse(D.decode(v.daten)).seiten.forEach((s,i)=>l.push([`seite-${q}-${i}`,s.m]))}}for(const e of DB.alle('eintrag'))if(e.foto?.m)l.push(['wfoto-'+e.id,e.foto.m]);return l}
// Von den Wartungsfotos wird nur Prüfsumme und Stand gemerkt, sonst läse jeder Durchlauf alle Bilder aus dem Speicher
const kenn=new Map(),kurz=async n=>{if(!n.startsWith('wfoto-'))return DB.geraet(n);if(!kenn.has(n)){const a=await DB.geraet(n);kenn.set(n,a?{marke:a.marke,oben:a.oben}:null)}return kenn.get(n)},vergiss=n=>{kenn.delete(n)};
const entferne=async n=>{if(n.length)await DB.geraet('bildweg',[...new Set([...(await DB.geraet('bildweg')||[]),...n])])};
async function bilderhoch(){const l=await gesucht(),hoch=[],weg=(await DB.geraet('bildweg')||[]).filter(n=>!l.some(x=>x[0]===n));for(const[n,m]of l){const a=await kurz(n);if(a?.marke===m&&!a.oben)hoch.push([n,await DB.geraet(n)])}if(!hoch.length&&!weg.length)return;const da=await liste(Z.token,'raptor');
 for(const[n,a]of hoch){const p=`raptor/${n}.enc`;await schreib(Z.token,p,await zu(Z.key,p,{daten:zuB64(a.daten)}),da.get(n+'.enc'));const jetzt=await DB.geraet(n);if(jetzt?.marke===a.marke){await DB.geraet(n,{...a,oben:true});vergiss(n)}}
 for(const n of weg)if(da.has(n+'.enc'))await ruf(Z.token,`raptor/${n}.enc`,{method:'DELETE',body:JSON.stringify({message:'Aktualisierung',sha:da.get(n+'.enc')})});await DB.geraet('bildweg',[])}
async function bilderrunter(){let neu=0;for(let runde=0;runde<2;runde++)for(const[n,m]of await gesucht()){if((await kurz(n))?.marke===m)continue;const p=`raptor/${n}.enc`;let x;try{x=vonB64((await auf(Z.key,p,(await lies(Z.token,p)).text)).daten)}catch(e){if(e.art==='fehlt')continue;throw e}if(await marke(x)===m){await DB.geraet(n,{marke:m,daten:x.buffer,oben:true});vergiss(n);neu++}}return neu}

async function daten(){let neu=0;for(let v=0;;v++){if(v>5)throw new Fehler('konflikt','Das andere Gerät speichert gerade. Der Abgleich läuft gleich noch einmal.');
  const da=(await liste(Z.token,'raptor')).get('daten.enc');let sha=da;
  if(da&&da!==await DB.geraet('sha')){const f=await lies(Z.token,DATEN);sha=f.sha;neu+=await DB.misch(DB.pruefe(JSON.stringify(await auf(Z.key,DATEN,f.text))).daten);await DB.geraet('sha',sha)}
  const z=DB.zahl();if(!await DB.geraet('offen'))return neu;
  try{sha=await schreib(Z.token,DATEN,await zu(Z.key,DATEN,{app:'raptor',version:1,daten:await DB.gespeichert()}),sha)}catch(e){if(e.art!=='konflikt')throw e;await DB.geraet('sha','');await warte(400*(v+1));continue}
  await DB.geraet('sha',sha);if(await DB.fertig(z))return neu}}

// Das Handbuch: der PC schickt nur, was sich geändert hat, das Verzeichnis zuletzt. Das Handy holt nur, was ihm fehlt
async function buch(){const da=await liste(Z.token,ORDNER),kopf=ORDNER+'/buch.enc',hat=da.get('buch.enc');
 if(BUCH.lokal){const json=await(await fetch('buch/buch.json')).json(),b={},roh={};for(const n of[...Object.keys(json.bilder),...Object.keys(json.dekore||{}).map(k=>'dekor-'+k)]){roh[n]=await(await fetch(`buch/${n}.${n.startsWith('dekor-')?'bin':'jpg'}`)).arrayBuffer();b[n]=await marke(roh[n])}
  const m=await marke(T.encode(JSON.stringify([json,b]))),alt=await DB.geraet('buchhoch');if(hat&&alt?.sha===hat&&alt.marke===m)return;
  let fern={};if(hat)fern=(await auf(Z.key,kopf,(await lies(Z.token,kopf)).text)).bilder;const los=Object.keys(b).filter(n=>fern[n]!==b[n]||!da.has(n+'.enc'));let i=0;
  for(const n of los){horcher.fortschritt(`Handbuch wird verschlüsselt hochgeladen: ${++i} von ${los.length}`);const p=`${ORDNER}/${n}.enc`;await schreib(Z.token,p,await zu(Z.key,p,{daten:zuB64(roh[n])}),da.get(n+'.enc'));await warte(ruhe)}
  await DB.geraet('buchhoch',{sha:await schreib(Z.token,kopf,await zu(Z.key,kopf,{json,bilder:b}),hat),marke:m});horcher.fortschritt('Das Handbuch ist oben. Dein Handy kann es jetzt holen.');return}
 const alt=await DB.geraet('buch');if(!hat){if(!alt)throw new Fehler('buch','Das Handbuch ist noch nicht da. Öffne zuerst die Raptor-App am PC und verbinde sie dort.');return}if(alt?.sha===hat)return;
 const f=await lies(Z.token,kopf),n=await auf(Z.key,kopf,f.text),los=Object.keys(n.bilder).filter(k=>alt?.bilder[k]!==n.bilder[k]);let i=0;
 const hole=async()=>{for(let k;k=los.shift();){const p=`${ORDNER}/${k}.enc`,x=vonB64((await auf(Z.key,p,(await lies(Z.token,p)).text)).daten);if(await marke(x)!==n.bilder[k])throw new Fehler('buch','Das Handbuch wird am PC gerade erneuert. Gleich noch einmal.');await DB.geraet('bild-'+k,x.buffer);horcher.fortschritt(`Handbuch wird geholt: ${++i} Bilder`)}};await Promise.all([hole(),hole(),hole(),hole()]);
 await DB.geraet('buch',{sha:f.sha,json:n.json,bilder:n.bilder});await horcher.buch()}

// Ein Durchlauf nach dem anderen. Kommt währenddessen eine Änderung, läuft er danach noch einmal
function lauf(){if(!Z)return Promise.resolve(false);if(laeuft){nochmal=true;return laeuft}return laeuft=(async()=>{try{let f;do{nochmal=false;f=null;try{let bf=null;try{await bilderhoch()}catch(e){bf=e}const n=await daten()+await bilderrunter();if(n)horcher.neu(n);if(bf)throw bf}catch(e){f=e}}while(nochmal);if(f)throw f;zuletzt=new Date();problem='';if(Date.now()-buchzeit>6e5){await buch();buchzeit=Date.now()}return true}catch(e){problem=e.name==='OperationError'?'Die Daten lassen sich mit diesem Passwort nicht öffnen.':e.message||'Der Abgleich hat nicht geklappt.';return false}finally{laeuft=null;horcher.stand()}})()}
let uhr;const bald=()=>{clearTimeout(uhr);uhr=setTimeout(lauf,900)};
return{entferne,vergiss,start,verbinde,umzug,lauf,bald,horcher,Fehler,verbunden:()=>!!Z,laeuft:()=>!!laeuft,stand:()=>!Z?'':problem||(zuletzt?`Abgeglichen um ${zuletzt.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})} Uhr`:'Wird abgeglichen …'),fehler:()=>problem,pause:n=>ruhe=n}})();
