// Alles, was gespeichert wird. Jeder Datensatz hat Kennung, Änderungszeit und beim Löschen nur eine Markierung, damit ein Abgleich später sauber zusammenführen kann
'use strict';
const heute=()=>{const d=new Date();return[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-')};
const DB=(()=>{
// Eigener Name: der Ratun Hub benutzt auf derselben Adresse die Datenbank "gewinnspiele"
const lager=(modus,f)=>new Promise((ok,x)=>{const o=indexedDB.open('raptor',1);o.onupgradeneeded=()=>{o.result.createObjectStore('daten');o.result.createObjectStore('geraet')};o.onerror=()=>x(o.error);o.onsuccess=()=>{const db=o.result,t=db.transaction(['daten','geraet'],modus),r=f(t.objectStore('daten'),t.objectStore('geraet'));t.oncomplete=()=>{db.close();ok(r?.result)};t.onabort=t.onerror=()=>{db.close();x(t.error)}}});
const M=new Map(),jetzt=()=>new Date().toISOString();
// Schreiben immer nacheinander, damit sich Eintragen und Abgleich nicht überholen. zahl zählt eigene Änderungen, "offen" heißt: noch nicht beim anderen Gerät
let kette=Promise.resolve(),zahl=0,danach=()=>{};const nach=f=>{const p=kette.then(f);kette=p.catch(()=>{});return p};
// Eine neue Fassung ist immer jünger als die alte, auch wenn die Uhr des anderen Geräts vorgeht
const stempel=id=>{const a=M.get(id)?.geaendert,n=jetzt();return a&&a>=n?new Date(Date.parse(a)+1).toISOString():n};
// Startwerte. Bei der MT-07 gelten für den Motor Yamahas Angaben aus dem MT-07-Handbuch, für alles andere die der Raptor
// Monate 0 heißt: ohne feste Frist, die App zeigt nur, wann es zuletzt war (Ratuns Wunsch bei der Kette)
const START=[['oel','Ölwechsel',12,'oel',1],['filter','Ölfilter',12,'filter',1],['kette','Kette reinigen und schmieren',0,''],['satz','Kettensatz',0,''],['kerze','Zündkerzen',0,'kerze',1],['luft','Luftfilter reinigen',6,'',1],['bremsen','Bremsen prüfen',6,'gelenke'],['fett','Fahrwerk abschmieren',6,'gelenke'],['bremsfl','Bremsflüssigkeit',24,'bremsfl'],['kuehl','Kühlflüssigkeit',24,'kuehl',1],['schlauch','Bremsschläuche',48,'schlauch'],['tuev','TÜV',24,'']];
// Auf Ratuns Wunsch heraus. Ihre Einträge bleiben, die Frist selbst taucht nie wieder auf, auch nicht aus einer alten Sicherung
const WEG={kette:'Kette reinigen und schmieren',bremsen:'Bremsen prüfen',schlauch:'Bremsschläuche',fett:'Fahrwerk abschmieren'};
// Hießen bis zum 30.12.2026 länger. Gespeicherte Wartungen und alte Sicherungen werden beim Lesen umbenannt, selbst gewählte Namen bleiben. Die erste Raptor hieß bis zum 31.12.2026 „Raptor 700“
const KURZ={satz:['Kettensatz wechseln','Kettensatz'],kerze:['Zündkerzen wechseln','Zündkerzen']},neuname=x=>{if(x.id==='quad-r7'&&x.name==='Raptor 700'&&x.geaendert<'2027')return{...x,name:'YFM 700 R'};const k=x.art==='plan'&&KURZ[x.id.split('-')[2]];return k&&x.name===k[0]?{...x,name:k[1]}:x};
// ohne: Auf Geräten, die mit einem anderen Fahrzeug angefangen haben, gibt es die zwei nicht. Das ist nur ein Merker auf dem Gerät
let ohne=false;const grund=()=>ohne?[]:[{id:'quad-r7',art:'quad',quad:'r7',name:'YFM 700 R',farbe:'#ff3b3b'},{id:'quad-mt',art:'quad',quad:'mt',name:'Raptor MT-07',farbe:'#dce04a'},...['r7','mt'].flatMap(q=>START.filter(([k])=>!WEG[k]).map(([k,name,monate,y,motor],i)=>({id:`plan-${q}-${k}`,art:'plan',quad:q,name,monate,yamaha:q==='mt'&&motor?'mt-'+k:y,platz:i})))].map(x=>({...x,geaendert:'2026-01-01T00:00:00.000Z'}));
async function lade(){ohne=!!await geraet('ohnegrund');const a=await lager('readonly',d=>d.getAll());M.clear();for(const x of[...grund(),...a])if(!(M.get(x.id)?.geaendert>x.geaendert))M.set(x.id,neuname(x))}
const schreibe=async x=>{const id=x.id||`${x.art}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`;x={...x,id,geaendert:stempel(id)};await lager('readwrite',(d,g)=>{d.put(x,id);g.put(true,'offen')});zahl++;M.set(id,x);danach();return x},sichere=x=>nach(()=>schreibe(x));
// Ändert nur einzelne Felder und nimmt dafür den Stand, der beim Schreiben gilt. Zwei schnelle Änderungen an derselben Raptor überschreiben sich so nicht. undefined nimmt das Feld weg
const aendere=(id,teil)=>nach(()=>{const x={...M.get(id),...teil};for(const k in x)if(x[k]===undefined)delete x[k];return schreibe(x)});
const weg=x=>sichere({id:x.id,art:x.art,quad:x.quad,geloescht:true});
const raus=x=>x.art==='plan'&&!!WEG[x.id.replace(/^plan-(r7|mt|f[a-z0-9]+)-/,'')],alle=(art,quad)=>[...M.values()].filter(x=>x.art===art&&!x.geloescht&&!raus(x)&&(!quad||x.quad===quad)),hol=id=>{const x=M.get(id);return!x||x.geloescht||raus(x)?undefined:x};
// Der Gemini-Schlüssel und die zuletzt gewählte Raptor bleiben nur auf diesem Gerät und kommen nie in die Sicherung
const geraet=(k,v)=>v===undefined?lager('readonly',(d,g)=>g.get(k)):lager('readwrite',(d,g)=>g.put(v,k));
const schluessel=()=>lager('readonly',(d,g)=>g.getAllKeys()),loesche=k=>lager('readwrite',(d,g)=>{g.delete(k)});
const sicherung=()=>JSON.stringify({app:'raptor',version:1,am:jetzt(),daten:[...M.values()]});
function pruefe(text){let j;try{j=JSON.parse(text)}catch{throw Error('Das ist keine Sicherung der Raptor-App.')}if(j?.app!=='raptor'||j.version!==1||!Array.isArray(j.daten)||!j.daten.every(x=>x&&typeof x.id==='string'&&['quad','plan','eintrag','teil','kreis','nuss'].includes(x.art)))throw Error('Das ist keine Sicherung der Raptor-App.');return j}
// Sicherung laden: Sie gilt als neueste Fassung, sonst holte der nächste Abgleich den alten Stand zurück. Was nicht darin steht, ist danach gelöscht
const ersetze=j=>nach(async()=>{const n=new Map(j.daten.map(x=>[x.id,x])),g0=new Map(grund().map(x=>[x.id,x]));for(const[id,x]of M)if(!n.has(id))n.set(id,g0.get(id)||{id,art:x.art,quad:x.quad,geloescht:true});const l=[...n.values()].map(x=>({...x,geaendert:stempel(x.id)}));await lager('readwrite',(d,g)=>{d.clear();for(const x of l)d.put(x,x.id);g.put(true,'offen')});zahl++;await lade();danach()});
// Vom anderen Gerät: je Datensatz gewinnt die jüngere Fassung, auch eine Löschung. Liefert, wie viele neu sind
const misch=l=>nach(async()=>{const n=l.filter(x=>typeof x.geaendert==='string'&&(!M.has(x.id)||x.geaendert>M.get(x.id).geaendert));if(n.length){await lager('readwrite',d=>{for(const x of n)d.put(x,x.id)});for(const x of n)M.set(x.id,neuname(x))}return n.length});
const gespeichert=()=>lager('readonly',d=>d.getAll()),fertig=z=>nach(async()=>{if(z!==zahl)return false;await lager('readwrite',(d,g)=>g.put(false,'offen'));return true});
const fort=art=>[...M.values()].filter(x=>x.art===art&&x.geloescht);
return{schluessel,loesche,WEG,START,fort,lade,sichere,aendere,weg,alle,hol,geraet,sicherung,pruefe,ersetze,misch,gespeichert,fertig,zahl:()=>zahl,horche:f=>danach=f}})();
// Fällig am: letzter Tag plus Monate. Aus dem 31. wird im kürzeren Monat der letzte Tag
function plus(tag,monate){const[j,m,t]=tag.split('-').map(Number),z=new Date(Date.UTC(j,m-1+monate,1)),l=new Date(Date.UTC(z.getUTCFullYear(),z.getUTCMonth()+1,0)).getUTCDate();z.setUTCDate(Math.min(t,l));return z.toISOString().slice(0,10)}
const tage=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
function stand(p){const e=DB.alle('eintrag',p.quad).filter(e=>e.plan===p.id).sort((a,b)=>b.tag.localeCompare(a.tag)||b.geaendert.localeCompare(a.geaendert)),l=e[0];if(p.id.endsWith('-tuev'))return tuev(p,e);if(!l)return{e,rest:null,teil:0,kurz:'–',einheit:'',text:'noch nichts eingetragen',art:'leer'};
 if(!p.monate){const n=Math.max(0,tage(l.tag,heute())),m=Math.floor(n/30.4);return{e,l,rest:null,teil:1,art:'ohne',kurz:!n?'heute':n<61?n:m,einheit:!n?'':n===1?'Tag her':n<61?'Tage her':'Mon. her',text:!n?'zuletzt heute':n===1?'zuletzt gestern':n<61?`zuletzt vor ${n} Tagen`:`zuletzt vor ${m} Monaten`}}
 const am=plus(l.tag,p.monate),rest=tage(heute(),am),teil=Math.max(0,Math.min(1,rest/Math.max(1,tage(l.tag,am)))),mon=Math.floor(rest/30.4);
 return{e,l,am,rest,teil,kurz:rest<=0?'fällig':rest<61?rest:mon,einheit:rest<=0?'':rest===1?'Tag':rest<61?'Tage':'Monate',text:rest<0?`seit ${-rest} ${rest===-1?'Tag':'Tagen'} fällig`:!rest?'heute fällig':rest<61?`in ${rest} ${rest===1?'Tag':'Tagen'} fällig`:`in ${mon} Monaten fällig`,art:rest<=0?'faellig':rest<=30?'bald':'gut'}}
// TÜV: Rot ab dem ersten Tag des Monats auf der Plakette, dann muss er gemacht werden. Bis dahin wird gezählt, orange zwei Monate vorher. Abgelaufen ist er erst nach dem letzten Tag des Monats
function tuev(p,e){if(!p.bis)return{e,rest:null,teil:0,kurz:'–',einheit:'',text:'noch kein Datum eingetragen',art:'leer'};const[j,m]=p.bis.split('-').map(Number),am=p.bis+'-01',vorbei=heute()>new Date(Date.UTC(j,m,0)).toISOString().slice(0,10),rest=tage(heute(),am),mon=Math.floor(rest/30.4);return{e,am,rest,vorbei,teil:Math.max(0,Math.min(1,rest/730)),kurz:rest<=0?'fällig':rest<61?rest:mon,einheit:rest<=0?'':rest===1?'Tag':rest<61?'Tage':'Monate',text:vorbei?'abgelaufen':rest<=0?'diesen Monat fällig':`fällig im ${p.bis.split('-').reverse().join('/')}`,art:rest<=0?'faellig':rest<=62?'bald':'gut'}}
// Dieselbe Wartung am selben Tag am selben Fahrzeug gibt es nur einmal. Wer einen Eintrag ändert, ohne Tag oder Wartung anzufassen, stößt sich nicht an sich selbst
const gleich=(a,b)=>a.quad===b.quad&&a.tag===b.tag&&(a.plan||b.plan?a.plan===b.plan:(a.titel||'').trim().toLowerCase()===(b.titel||'').trim().toLowerCase()),doppelt=e=>{const alt=e.id&&DB.hol(e.id);return!(alt&&gleich(alt,e))&&DB.alle('eintrag',e.quad).some(x=>x.id!==e.id&&gleich(x,e))};
// Teilenummern vergleichen ohne Striche und Leerzeichen, zeigen im Muster von Yamaha
const nummer=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const schoen=s=>{const n=nummer(s);return n.length===10&&n[0]==='9'?n.replace(/^(.{5})(.{5})$/,'$1-$2'):n.length===10?n.replace(/^(.{3})(.{5})(..)$/,'$1-$2-$3'):n.length===12?(n[0]==='9'?n.replace(/^(.{5})(.{5})(..)$/,'$1-$2-$3'):n.replace(/^(.{3})(.{5})(..)(..)$/,'$1-$2-$3-$4')):String(s||'').trim()};