// Sichtschutz (Auge): verdeckt alles Sensible, damit Ratun die App in Videos zeigen kann. Geändert wird nur die Anzeige, nie die Daten.
// Dieselbe Datei liegt in Gewinnspiel-Archiv (PC) und Gewinnspiel-Handy/app, immer beide ändern.
// Jeder Text wird geprüft, bevor er zu sehen ist: feste Muster (Beträge, Nummern, E-Mail …), alles Persönliche aus den Daten und Zeilen mit einem Namen aus GEHEIM.
// In Formularen ist jedes Feld verdeckt, das nicht in FREI steht. Neue Bereiche sind damit von allein geschützt. Neue persönliche Felder in worte() ergänzen
'use strict';
const CREATOR=(()=>{
const MUSTER=[[/[-−]?\d[\d.]*(?:,\d+)?\s*(?:€|\$|Euro(?!\p{L})|(?:EUR|USD)(?!\p{L}))/gu,1],[/(?<![\p{L}\p{N}])0\d{3}(?![\p{L}\p{N}])/gu,1],[/(?<=[Rr]echnung(?:snummer)? )\d{3,}/gu,1],[/(?<![\p{L}\p{N}.])\d{3,4}(?= Rechnung(?: |$))/gu,1],[/(?<![\p{L}\p{N}])[QEA]-\d{4}-\d+/gu,1],
 [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gu],[/(?<![\w.])@[\w.]{2,}/gu],[/(?<![\p{L}\p{N}])[A-Z]{2}\d{2}(?: ?[\dA-Z]{4}){3,}(?: ?[\dA-Z]{1,4})?/gu],[/(?<![\p{L}\p{N}\/])(?=[\p{L}\p{N}]*\d{6})[\p{L}\p{N}]{9,}/gu],[/(?<![\p{L}\p{N}])[A-Z]:\\[^\n]+/gu]];
const GEHEIM=/^(Vorname|Nachname|Name$|Straße|PLZ|Ort$|Adresse|Anschrift|Land$|E-Mail|Telefon|Ansprechpartner|Abgeholt von|Wer hat geholfen|Empfänger|Verkauft an|Käufer|Notiz|Sendungsnummer|Rücksende|Nummer|Bestellnummer|Referenznummer|Aus Angebot|USt|Steuernummer|IBAN|BIC|Account|Gewinner$|Bitte prüfen)/,
 FREI=/^(Suchen|Produkt|Produkte|Name|Name für alles zusammen|Name der Firma.*|Kurzname.*|Was ist es\?|Anzahl.*|Firma \(Hersteller\)|Über Agentur.*|Wo nachgesehen\?.*|Link zum Video|Videos, .*|YouTube|TikTok|Instagram|Gestellt von|Preis, eine Zeile.*|Inhalt, eine Zeile.*|Verfahren|Teilnahmebedingungen.*|Was hast du .*|Titel|Beschreibung.*|Zahlungsziel.*|Plattform|Personen|Wobei geholfen\?|Grund für .*|Wofür .*)$/;
let an=false,zu=false,quelle=()=>({}),W=null,T=null,offen=new Set(),wache=null;
const knapp=v=>String(v??'').trim(),klein=v=>knapp(v).toLowerCase(),teile=v=>knapp(v).split(/[\s,;()]+/);
// Alles Persönliche, das gerade in den Daten steht. Firmen- und Produktnamen dürfen zu sehen sein
function worte(){const{G=[],P=[],B=[],R=[],F=[],ich=[]}=quelle(),s=new Set(),videos=[...G.flatMap(g=>g.videos||[]).map(v=>v.url),...P.map(p=>p.video)].filter(Boolean),namen=[...F.flatMap(f=>[f.name,f.kurz]),...R.flatMap(r=>[r.firma?.name,r.firma?.kurz]),...P.flatMap(p=>[p.firma,p.agentur]),...G.map(g=>g.gestellt),'Ratun','Ratun Gaming','Ratun Hub',...videos.flatMap(u=>[u,u.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,''),...(u.match(/@[\w.]+/)||[]).flatMap(x=>[x,x.slice(1)])])].map(klein).filter(Boolean);
 offen=new Set(namen);const stuecke=new Set(namen.flatMap(teile)),dazu=(...l)=>l.forEach(v=>{v=knapp(v);if(v.length>1&&!offen.has(v.toLowerCase()))s.add(v)}),mensch=(...l)=>l.forEach(v=>{dazu(v);teile(v).forEach(t=>t.length>2&&/^\p{Lu}/u.test(t)&&!stuecke.has(t.toLowerCase())&&dazu(t))}),
  zeilen=v=>dazu(...knapp(v).split('\n')),datei=v=>v&&dazu(v,String(v).split('/').pop());
 for(const g of G){for(const w of[{...g.gewinner,sendungsnummer:g.sendungsnummer,zurueck_nr:g.zurueck_nr,label:g.label},...Object.values(g.weitere||{})]){dazu(w.account,knapp(w.account).replace(/^@/,''),w.vorname,w.nachname,w.strasse,w.plz,w.ort,w.email,w.profil,w.kommentar,w.text,w.sendungsnummer,w.zurueck_nr);mensch(w.vorname,w.nachname);dazu([w.vorname,w.nachname].filter(Boolean).join(' '));datei(w.label)}
  for(const z of g.ziehung||[])dazu(z.account,knapp(z.account).replace(/^@/,''),z.profil,z.kommentar);dazu(g.notiz,...(g.nachweise||[]))}
 for(const p of P){mensch(p.kontakt,p.abgeholt_von,p.helfer);dazu(p.ausgang_nr,p.notiz,p.rechnung);datei(p.label)}
 for(const b of B){mensch(b.person);zeilen(b.adresse);dazu(b.nr,b.ort,b.notiz)}
 for(const r of R){dazu(r.nr,r.storniert,r.storno_zu,r.bestellnr,r.notiz,r.firma?.ustid,r.firma?.email);zeilen(r.firma?.adresse)}
 for(const f of F){dazu(f.ustid,f.email);zeilen(f.adresse)}
 for(const i of ich)for(const[k,v]of Object.entries(i||{}))typeof v==='string'&&(k==='adresse'?zeilen(v):['name','inhaber'].includes(k)?mensch(v):dazu(v));
 // Heißt ein Gewinner wie ein Teil eines Produkts oder einer Firma, bleibt deren Name trotzdem ganz lesbar
 const suche=l=>{l=[...l].sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&'));return l.length?new RegExp('(?<![\\p{L}\\p{N}])(?:'+l.join('|')+')(?![\\p{L}\\p{N}])','giu'):null};
 T=suche(new Set([...namen,...P.map(p=>knapp(p.name).toLowerCase()),...G.flatMap(g=>[g.name,...(g.preise||[]).map(x=>x[1])]).map(klein)].filter(x=>/[^\p{L}]/u.test(x))));return suche(s)}
// Liefert [Anfang, Ende, feste Breite]. Bei Beträgen und Nummern soll auch die Länge nichts verraten
function stellen(t){const l=[],titel=T?[...t.matchAll(T)].map(m=>[m.index,m.index+m[0].length]):[];for(const[r,f]of[...MUSTER,...(W?[[W]]:[])])for(const m of t.matchAll(r))if(!offen.has(klein(m[0]))&&!(r===W&&/^\p{L}+$/u.test(m[0])&&titel.some(([a,b])=>m.index>=a&&m.index+m[0].length<=b)))l.push([m.index,m.index+m[0].length,!!f]);l.sort((a,b)=>a[0]-b[0]||b[1]-a[1]);const aus=[];for(const x of l){const v=aus.at(-1);if(v&&x[0]<v[1]){if(x[1]>v[1]){v[1]=x[1];v[2]=false}}else aus.push([...x])}return aus}
const balken=(t,fest)=>{const s=document.createElement('span');s.className='z'+(fest?' zg':'');s.textContent=t;return s};
function geheimzeile(n){const e=n.parentElement;if(e.closest('.sag-satz'))return true;const r=e.closest('.r,.sag-r'),k=r?.firstElementChild;return!!k&&!k.contains(n)&&GEHEIM.test(knapp(k.textContent))&&!(r.matches('.sag-r')&&knapp(k.textContent)==='Name')&&!e.closest('.todo,.btn,.mini,.h-chip,.h-weg')&&!(knapp(k.textContent)==='Name'&&offen.has(klein(n.data)))&&!/^vergibt dein PC/.test(n.data)}
function text(n){const e=n.parentElement;if(!n.data.trim()||!e||e.closest('.zs,script,style,option,textarea'))return;const g=geheimzeile(n),l=g?[[0,n.data.length,false]]:stellen(n.data);if(!l.length)return;const h=document.createElement('span');h.className='zs';let o=0;for(const[a,b,f]of l){if(a>o)h.append(n.data.slice(o,a));h.append(balken(n.data.slice(a,b),f));o=b}if(o<n.data.length)h.append(n.data.slice(o));n.replaceWith(h)}
const feldname=e=>{const l=e.closest('label');return knapp(e.getAttribute('aria-label')||l&&[...l.childNodes].filter(x=>x!==e&&!x.contains?.(e)).map(x=>x.textContent).join(' ')||e.placeholder)};
function feld(e){if(['password','date','datetime-local','file','checkbox'].includes(e.type))return;const frei=e.id==='such'||FREI.test(feldname(e).replace(/^Suchen.*/,'Suchen'));e.classList.toggle('ze',an&&!!e.value&&(!frei||stellen(e.value).length>0))}
const felder=()=>document.querySelectorAll('input,textarea').forEach(feld);
function zeigtitel(e){if(e.title&&stellen(e.title).length){e.dataset.zt=e.title;e.removeAttribute('title')}}
function durch(n){if(n.nodeType===3)return text(n);if(n.nodeType!==1||!n.isConnected)return;const w=document.createTreeWalker(n,4),l=[];while(w.nextNode())l.push(w.currentNode);l.forEach(text);zeigtitel(n);n.querySelectorAll('[title]').forEach(zeigtitel)}
// Geht hier etwas schief, verschwindet lieber die ganze Seite, als dass etwas Sensibles zu sehen ist
function pruefe(l){try{const alt=W?.source;W=worte();if(!l||zu||W?.source!==alt)durch(document.body);else for(const m of l){if(m.type==='characterData')m.target.isConnected&&durch(m.target);else m.addedNodes.forEach(n=>n.isConnected&&durch(n))}felder();zu=false}catch(e){zu=true;console.error(e)}document.documentElement.classList.toggle('creator-zu',zu);wache.takeRecords()}
function setze(neu){an=!!neu;document.documentElement.classList.toggle('creator',an);wache??=new MutationObserver(pruefe);wache.disconnect();
 if(an){wache.observe(document.body,{childList:true,subtree:true,characterData:true});pruefe()}else{zu=false;document.documentElement.classList.remove('creator-zu');document.querySelectorAll('.zs').forEach(s=>s.replaceWith(s.textContent));document.querySelectorAll('[data-zt]').forEach(e=>{e.title=e.dataset.zt;delete e.dataset.zt})}felder()}
document.addEventListener('input',e=>{if(an&&e.target.matches?.('input,textarea'))feld(e.target)},true);
// Auch Werte, die ein Formular selbst einsetzt, lösen kein input aus
for(const T of[HTMLInputElement,HTMLTextAreaElement]){const v=Object.getOwnPropertyDescriptor(T.prototype,'value');Object.defineProperty(T.prototype,'value',{...v,set(x){v.set.call(this,x);if(an)feld(this)}})}
const frage=window.confirm;window.confirm=t=>{if(an){W=worte();for(const[a,b]of stellen(t).reverse())t=t.slice(0,a)+'•••'+t.slice(b)}return frage.call(window,t)};
// Links auf Profile, Kommentare und Sendungen würden außerhalb der App alles zeigen
const heikel=u=>{if(!an||/^https:\/\/www\.idealo\.de\//.test(u))return false;W=worte();if(offen.has(klein(u)))return false;let t=String(u);try{t=decodeURIComponent(t)}catch{}return stellen(t).length>0};
return{setze,heikel,ZU:'Bleibt zu, solange das Auge durchgestrichen ist. Dort wäre Sensibles zu sehen.',get an(){return an},set quelle(f){quelle=f}}})();
