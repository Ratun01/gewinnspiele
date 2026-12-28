// Verschlüsselung, GitHub-Zugriff und Schritt-Logik. Gegenstück am PC: pc/abgleich.py
'use strict';
const API='https://api.github.com',REPO='Ratun01/gewinnspiel-daten',SCHRITTE=['Gezogen','Angeschrieben','Bestätigt','Verschickt'];
const zuB64=b=>{let s='';for(const x of new Uint8Array(b))s+=String.fromCharCode(x);return btoa(s)},vonB64=s=>Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)),T=new TextEncoder(),D=new TextDecoder();
class Fehler extends Error{constructor(art,text){super(text);this.art=art}}
async function schluessel(passwort,kopf){const roh=await crypto.subtle.importKey('raw',T.encode(passwort.normalize('NFC')),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:vonB64(kopf.salz),iterations:kopf.runden},roh,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function zu(key,pfad,obj){const iv=crypto.getRandomValues(new Uint8Array(12));return JSON.stringify({iv:zuB64(iv),ct:zuB64(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:T.encode(pfad)},key,T.encode(JSON.stringify(obj))))})}
async function auf(key,pfad,text){const u=JSON.parse(text);return JSON.parse(D.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:vonB64(u.iv),additionalData:T.encode(pfad)},key,vonB64(u.ct))))}
class Github{constructor(token){this.token=token}
 async ruf(pfad,o={}){let r;try{r=await fetch(`${API}/repos/${REPO}/contents/${pfad}`,{...o,cache:'no-store',headers:{Authorization:'Bearer '+this.token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}})}catch{throw new Fehler('netz','Keine Verbindung. Es wurde nichts verändert.')}
  if(r.status===401)throw new Fehler('zugang','Der GitHub-Schlüssel ist abgelaufen oder ungültig.');if(r.status===404)throw new Fehler('fehlt','Nicht gefunden. Hat der Schlüssel Zugriff auf den Datenspeicher?');
  if(r.status===409||r.status===422)throw new Fehler('konflikt','Der Eintrag wurde inzwischen geändert.');if(r.status===403||r.status===429)throw new Fehler('zugang','GitHub lehnt den Zugriff ab. Der Schlüssel braucht Lese- und Schreibrechte, oder es waren zu viele Anfragen.');if(!r.ok)throw new Fehler('server','GitHub meldet Fehler '+r.status+'.');return r.json()}
 async lies(pfad){const j=await this.ruf(pfad);return{sha:j.sha,text:D.decode(vonB64(j.content))}}
 async schreib(pfad,text,sha){return(await this.ruf(pfad,{method:'PUT',body:JSON.stringify({message:'Aktualisierung',content:zuB64(T.encode(text)),sha})})).content.sha}
 async loesch(pfad,sha){await this.ruf(pfad,{method:'DELETE',body:JSON.stringify({message:'Aktualisierung',sha})})}}
const heute=()=>{const d=new Date();return[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-')};
// Mehrere Gewinner: der erste steht wie immer in g.gewinner, jeder weitere samt Schritten und Sendungsnummer in g.weitere[2], [3] …
const anzahl=g=>Math.max(1,Number(g.anzahl)||1),nummern=g=>Array.from({length:anzahl(g)},(_,i)=>i+1);
// Derselbe Eintrag aus Sicht von Gewinner nr
function sicht(g,nr=1){if(nr===1)return g;const w=g.weitere?.[nr]||{};return{...g,gewinner:w,schritte:w.schritte||{},sendungsnummer:w.sendungsnummer,zurueck:w.zurueck,zurueck_nr:w.zurueck_nr,label:w.label}}
// Gleiche Regeln wie Api.schritt in Gewinnspiel-Archiv/app.py
function schritt(g,name,nr=1){const tag=heute();g=structuredClone(g);let s=sicht(g,nr).schritte||{};let zurueck=sicht(g,nr).zurueck;const label=sicht(g,nr).label,i=SCHRITTE.indexOf(name),vorher=s['Bestätigt'];
 if(s[name]&&i)s=Object.fromEntries(Object.entries(s).filter(([k])=>SCHRITTE.indexOf(k)<i));else for(const k of SCHRITTE.slice(0,i+1))s[k]??=tag;
 if(!['selbst','hersteller_direkt'].includes(g.versand_art)){if(s['Bestätigt']&&!vorher&&!zurueck)zurueck=s['Bestätigt'];else if(vorher&&!s['Bestätigt']&&!label&&zurueck===vorher)zurueck=''}
 const neu={schritte:s,...(zurueck===undefined?{}:{zurueck})};if(nr===1)Object.assign(g,neu);else g.weitere={...g.weitere,[nr]:{...g.weitere?.[nr],...neu}};return g}
// Versanddienst am Aufbau der Nummer erkennen; mehrdeutige Nummern (z. B. 14 Stellen: DPD oder Hermes) landen in der Websuche
const verfolgen=n=>{const s=(n||'').replace(/[\s.]/g,'').toUpperCase(),q=encodeURIComponent(s);if(!s)return'';
 if(/^1Z[0-9A-Z]{16}$/.test(s))return'https://www.ups.com/track?loc=de_DE&tracknum='+q;
 if(/^\d{10}$/.test(s))return'https://www.dhl.com/de-de/home/tracking/tracking-express.html?submit=1&tracking-id='+q;
 if(/^(\d{12}|00\d{18}|JJD\w+)$/.test(s))return'https://www.dhl.de/de/privatkunden/pakete-empfangen/verfolgen.html?piececode='+q;
 return'https://www.google.com/search?q='+encodeURIComponent('Sendungsverfolgung '+s)};
