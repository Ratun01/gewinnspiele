// Umzug auf ein neues Symbol oder ein neues Handy: Die alte App verschlüsselt ihre Schlüssel und kopiert sie, die neue öffnet sie mit dem Passwort.
// Dieselbe Datei liegt in Raptor-App/app und Gewinnspiel-Handy/app, immer beide ändern. Unverschlüsselt verlässt nichts die App
'use strict';
const UMZUG=(()=>{
const VOR='RATUN-UMZUG.',NAME={hub:'Ratun Hub',raptor:'Raptor'},T=new TextEncoder(),D=new TextDecoder();
const zuB64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),vonB64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),aad=app=>T.encode('umzug/'+app);
const sag=t=>Object.assign(new Error(t),{umzug:true}),ist=t=>String(t||'').trim().startsWith(VOR);
// key ist der Schlüssel aus Passwort und kopf (Salz, Runden). Beides muss mit, damit das neue Gerät ihn wieder ableiten kann
async function packe(app,key,kopf,inhalt){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(app)},key,T.encode(JSON.stringify(inhalt)));return VOR+app+'.'+btoa(JSON.stringify({salz:kopf.salz,runden:kopf.runden,iv:zuB64(iv),ct:zuB64(ct)}))}
function lies(app,text){const[,von,rest]=String(text).trim().split('.');if(von!==app)throw sag(NAME[von]?`Das ist der Umzug von „${NAME[von]}“. Hier brauchst du den von „${NAME[app]}“.`:'Dieser Umzug ist nicht lesbar. Bitte in der alten App noch einmal kopieren.');
 try{const u=JSON.parse(atob(rest));if(!u.salz||!u.iv||!u.ct||!(u.runden>0&&u.runden<=5e6))throw 0;return u}catch{throw sag('Der Umzug ist unvollständig. Bitte in der alten App noch einmal kopieren.')}}
async function oeffne(app,text,passwort){const u=lies(app,text),roh=await crypto.subtle.importKey('raw',T.encode(passwort.normalize('NFC')),'PBKDF2',false,['deriveKey']),key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:vonB64(u.salz),iterations:u.runden},roh,{name:'AES-GCM',length:256},false,['decrypt']);
 try{return JSON.parse(D.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:vonB64(u.iv),additionalData:aad(app)},key,vonB64(u.ct))))}catch{throw sag('Das Passwort stimmt nicht.')}}
async function kopiere(t,ort){try{await navigator.clipboard.writeText(t);return true}catch{}const f=document.createElement('textarea');f.value=t;f.readOnly=true;f.setAttribute('aria-hidden','true');ort.append(f);f.select();f.setSelectionRange(0,t.length);let ok=false;try{ok=document.execCommand('copy')}catch{}f.remove();return ok}
// Alte App: Anleitung und Knopf. Vorbereitet wird sofort, denn das iPhone erlaubt Kopieren nur direkt beim Tippen
function alt(el,app,klasse,holen){const lage=el('p',{class:'mu',role:'status'},'Einen Moment, der Umzug wird vorbereitet …'),b=el('button',{type:'button',class:klasse,disabled:true},'Kopieren');let x;
 holen().then(t=>{x=t;b.disabled=false;lage.textContent='Kopiert wird nur Verschlüsseltes. Ohne dein Passwort kann damit niemand etwas anfangen.'},e=>{lage.textContent=e.message||'Das hat nicht geklappt.'});
 b.onclick=async()=>{const ok=await kopiere(x,b.parentElement);b.textContent=ok?'Kopiert':'Kopieren';lage.textContent=ok?'Jetzt das neue Symbol öffnen und dort auf „Umzug einfügen“ tippen.':'Das Kopieren hat nicht geklappt. Bitte noch einmal tippen.'};
 return[el('ol',{class:'umzug'},el('li',{},`Füge ${NAME[app]} in Safari neu zum Home-Bildschirm hinzu.`),el('li',{},'Tipp hier auf „Kopieren“.'),el('li',{},'Öffne das neue Symbol, tipp auf „Umzug einfügen“ und gib dein Passwort ein.')),el('p',{class:'mu'},'Lösch das alte Symbol erst, wenn im neuen alles da ist.'),lage,b]}
// Neue App: legt das Kopierte in das Feld für den Schlüssel
async function einfuegen(app,feld,passwort){let t='';try{t=await navigator.clipboard.readText()}catch{throw sag('Das Einfügen wurde nicht erlaubt. Halte das Feld „GitHub-Schlüssel“ gedrückt und wähle „Einsetzen“.')}if(!ist(t))throw sag('Es ist noch kein Umzug kopiert. Tipp in der alten App auf „Umziehen“ und dann auf „Kopieren“.');lies(app,t);feld.value=t.trim();passwort.focus();return'Eingefügt. Jetzt noch dein Passwort.'}
// Danach hat das Kopierte in der Zwischenablage nichts mehr verloren. Klappt nicht auf jedem Gerät, ist aber auch nur Verschlüsseltes
const leere=()=>{try{navigator.clipboard.writeText('').catch(()=>{})}catch{}};
return{ist,packe,oeffne,alt,einfuegen,leere}})();
