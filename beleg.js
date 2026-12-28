// Belege: Quittung für Verkäufe, Eigenbeleg für Ausgaben. Formular, Ansicht und Unterschriftsfeld für PC und Handy, Nummer und PDF macht belege.py am PC.
// Dieselbe Datei liegt in Gewinnspiel-Archiv (PC) und Gewinnspiel-Handy/app, immer beide ändern. Braucht el, dat und eur aus der jeweiligen App.
'use strict';
const BELEG=(()=>{
const ART={quittung:'Quittung',eigenbeleg:'Eigenbeleg'},ZU={verkauft:'quittung',hilfe:'eigenbeleg'},SATZ=[['19','19 %'],['7','7 %'],['0','Ohne Mehrwertsteuer']],GRUND='Bezahlung mit einem Produkt statt mit Geld';
// Ändert sich davon etwas, gilt die Unterschrift nicht mehr. Gleiche Liste wie KERN in belege.py
const KERN=['datum','was','betrag','mwst','person','adresse','grund','zahlart','ort','notiz'],kern=b=>JSON.stringify(KERN.map(k=>b[k]??'')),pruefe=(neu,alt)=>alt?.unterschrift?.length&&kern(neu)!==kern(alt)?{...neu,unterschrift:[],unterschrieben_am:''}:neu;
const art=(p,G)=>ZU[HUB.ausgang(p,G).art]||'',zumProdukt=(p,G,B)=>B.find(b=>b.produkt===p.id&&b.art===art(p,G)),netto=(w,s)=>Math.round(w/(1+Number(s)/100)*100)/100,name=b=>ART[b.art]+(b.nr?' '+b.nr:''),fertig=b=>!!b.unterschrift?.length;
// Was der Produkt-Tracker schon weiß, steht gleich im Beleg
function ausprodukt(p,G){const a=HUB.ausgang(p,G),k=art(p,G);return k&&{art:k,produkt:p.id,datum:a.am,betrag:a.wert,...(k==='quittung'?{was:HUB.titel(p),person:p.abgeholt_von||''}:{was:(p.hilfe_wobei?'Hilfe: '+p.hilfe_wobei+', bezahlt mit ':'Hilfe, bezahlt mit ')+HUB.titel(p),person:p.helfer||'',grund:GRUND})}}
const status=b=>HUB.chip(fertig(b)?'Unterschrieben':'Unterschrift fehlt',fertig(b)?'g1':'r1');

// Verkauft oder als Bezahlung für Hilfe weggegeben, aber noch ohne Beleg
const offen=(P,G,B)=>P.filter(p=>art(p,G)&&!zumProdukt(p,G,B)).sort((a,b)=>(HUB.ausgang(b,G).am||'').localeCompare(HUB.ausgang(a,G).am||''));
const wozu=(p,G)=>{const a=HUB.ausgang(p,G);return[(a.art==='verkauft'?'Verkauft':'Bezahlung für Hilfe')+(a.am?' am '+dat(a.am):''),eur(a.wert)].filter(Boolean).join(', ')};
// Karte in „Belege“: was noch fehlt. schreib(p) öffnet das ausgefüllte Formular
function fehlkarte(P,G,B,schreib){const l=offen(P,G,B);return l.length?el('div',{class:'card h-ab h-fehlt'},el('h3',{},'Beleg fehlt'),l.map(p=>el('div',{class:'h-fz'},el('span',{class:'h-text'},el('b',{},HUB.titel(p)),el('span',{class:'h-mu'},wozu(p,G))),el('button',{type:'button',class:'btn',onclick:()=>schreib(p)},ART[art(p,G)]+' schreiben')))):null}
// Karte am Produkt
function produktkarte(p,G,B,schreib,zeig){const k=art(p,G),b=k&&zumProdukt(p,G,B);return k?el('div',{class:'card h-ab'},el('h3',{},'Beleg'),b?el('div',{class:'h-chips'},HUB.chip(name(b),''),status(b)):el('div',{class:'h-chips'},HUB.chip('Beleg fehlt','r1')),el('div',{class:'reihe'},el('button',{type:'button',class:'btn',onclick:()=>b?zeig(b.id):schreib(p)},ART[k]+(b?' ansehen':' schreiben')))):null}

// neu(vor) baut das Formular mit anderer Art oder anderem Produkt neu auf. lies() wirft bei falschen Eingaben einen Fehler mit Text
function felder(b,{G,P,B,neu}){const alt=!!b.id;b={art:'quittung',datum:HUB.heute(),ort:B.find(x=>x.ort)?.ort||'',...b};b.mwst??=b.art==='quittung'?'19':'0';const I={},q=b.art==='quittung',K=el('p',{class:'h-mu'}),
  feld=(k,t,typ='text',a={})=>{I[k]=el(typ==='area'?'textarea':'input',{type:typ==='area'?null:typ,rows:typ==='area'?2:null,autocomplete:'off',...a});I[k].value=k==='betrag'?String(b.betrag??'').replace('.',','):b[k]??'';return el('label',{},el('span',{},t),I[k])},
  wahl=(k,t,o,beim=()=>{})=>{I[k]=HUB.liste(o,b[k]??'',false,beim,t);return el('div',{class:'feld'},el('span',{},t),I[k])},
  geld=()=>{const w={};HUB.setze(w,'wert',I.betrag.value.trim());return w.wert},rechne=()=>{let w=null;try{w=geld()}catch{}const s=I.mwst.value,n=netto(w,s);K.textContent=w&&s!=='0'?`Netto ${eur(n)}, darin ${s} % Mehrwertsteuer: ${eur(w-n)}`:''},
  passend=P.filter(p=>art(p,G)===b.art),
  artwahl=!alt&&el('div',{class:'card h-ab'},el('h3',{},'Was möchtest du schreiben?'),el('div',{class:'wahl h-wahl h-belegart',role:'group'},[['quittung','Du hast etwas verkauft'],['eigenbeleg','Du hast etwas ausgegeben, auch ein Produkt']].map(([k,u])=>el('button',{type:'button',class:k===b.art?'an':'','aria-pressed':String(k===b.art),onclick:()=>k!==b.art&&neu({art:k,datum:I.datum.value})},ART[k],el('small',{},u))))),
  produkt=!alt&&passend.length>0&&el('div',{class:'card h-ab'},el('h3',{},'Aus dem Produkt-Tracker übernehmen'),wahl('produkt',q?'Verkauftes Produkt':'Produkt, das du für Hilfe gegeben hast',[['','Ohne Produkt, selbst ausfüllen'],...passend.map(p=>[p.id,HUB.titel(p)+(zumProdukt(p,G,B)?' (Beleg ist schon da)':'')])],()=>{const p=P.find(p=>p.id===I.produkt.value);neu(p?ausprodukt(p,G):{art:b.art})})),
  daten=el('div',{class:'card h-ab'},el('h3',{},alt?name(b):ART[b.art]),feld('datum','Datum','date'),feld('betrag',q?'Verkaufspreis, zusammen in Euro':'Betrag, zusammen in Euro','text',{inputmode:'decimal',placeholder:'129,00',oninput:rechne}),wahl('mwst','Mehrwertsteuer',SATZ,rechne),K,feld('was',q?'Was hast du verkauft?':'Wofür war die Ausgabe?','area'),!q&&feld('grund','Grund für den Eigenbeleg'),q&&wahl('zahlart','Bezahlt mit',[['','Keine Angabe'],['Bar','Bar'],['Überweisung','Überweisung'],['PayPal','PayPal']]),feld('person',q?'Käufer, wenn bekannt':'Empfänger, voller Name'),feld('ort','Ort'),feld('adresse',q?'Anschrift vom Käufer, wenn bekannt':'Anschrift vom Empfänger','area'),feld('notiz','Notiz, steht auch auf dem Beleg','area'));
 rechne();
 return{I,knoten:[artwahl,produkt,daten].filter(Boolean),lies(){const n={...b,hinweis:''};for(const k in I)if(k!=='betrag')n[k]=I[k].value.trim();n.betrag=geld();if(!n.datum)throw Error('Bitte das Datum eintragen.');if(!n.betrag)throw Error('Bitte den Betrag eintragen.');if(!n.was)throw Error('Bitte eintragen, wofür der Beleg ist.');return n}}}

function karten(b,unterschreiben,ort){const q=b.art==='quittung',z=(k,v,muss)=>v||muss?el('div',{class:'r'},el('span',{},k),el('span',{class:v?null:'todo'},v||'noch eintragen')):null,n=netto(b.betrag,b.mwst),da=fertig(b);
 return[el('div',{class:'card'},el('h3',{},ART[b.art]),b.hinweis&&z('Bitte prüfen',b.hinweis),z('Nummer',b.nr||'vergibt dein PC beim nächsten Abgleich'),z('Datum',dat(b.datum)),z(q?'Verkauft wurde':'Aufwendung für',b.was),z(q?'Verkauft an':'Empfänger',[b.person,b.adresse].filter(Boolean).join('\n'),!q),!q&&z('Grund',b.grund,true),z('Bezahlt mit',b.zahlart),z('Notiz',b.notiz)),
  el('div',{class:'card'},el('h3',{},'Betrag'),b.mwst!=='0'&&z('Netto',eur(n)),z('Mehrwertsteuer',b.mwst==='0'?'ohne':`${b.mwst} %, ${eur(b.betrag-n)}`),z('Gesamt',eur(b.betrag))),
  el('div',{class:'card h-ab'},el('h3',{},'Unterschrift'),da?el('div',{class:'h-signiert'},bild(b.unterschrift)):el('p',{class:'todo'},'Der Beleg ist noch nicht unterschrieben.'),da&&el('p',{class:'h-mu'},`Unterschrieben am ${dat(b.unterschrieben_am)}. ${ort} Änderst du den Beleg, musst du neu unterschreiben.`),el('div',{class:'reihe'},el('button',{type:'button',class:'btn'+(da?'':' p pri'),onclick:unterschreiben},da?'Neu unterschreiben':'Unterschreiben')))]}

// ---------- Unterschrift: Liste von Strichen, jeder Strich ist [x, y, x, y, …], die Breite des Felds ist 1000 ----------
const NS='http://www.w3.org/2000/svg',weg=s=>`M${s[0]} ${s[1]}`+(s.length<4?'l.1 0':'L'+s.slice(2).join(' ')),strich=s=>{const p=document.createElementNS(NS,'path');p.setAttribute('d',weg(s));return p};
function bild(l){const x=l.flatMap(s=>s.filter((_,i)=>i%2===0)),y=l.flatMap(s=>s.filter((_,i)=>i%2)),a=Math.min(...x)-12,o=Math.min(...y)-12,s=document.createElementNS(NS,'svg');s.setAttribute('viewBox',[a,o,Math.max(...x)+12-a,Math.max(...y)+12-o].join(' '));s.setAttribute('preserveAspectRatio','xMinYMid meet');s.setAttribute('role','img');s.setAttribute('aria-label','Deine Unterschrift');s.append(...l.map(strich));return s}
function unterschreibe(b){return new Promise(ende=>{let l=[],s=null,finger=null,aus=null;const f=document.createElementNS(NS,'svg'),knopf=(t,k,g)=>el('button',{type:'button',class:'btn '+k,onclick:g},t),ok=knopf('Übernehmen','p pri',()=>{aus=l.map(s=>[...s]);d.close()}),leer=knopf('Noch einmal','',()=>{l=[];f.replaceChildren();zeig()}),zeig=()=>{ok.disabled=leer.disabled=!l.length},
  punkt=e=>{const r=f.getBoundingClientRect(),k=1000/r.width;return[Math.round(Math.min(Math.max(e.clientX-r.left,0),r.width)*k),Math.round(Math.min(Math.max(e.clientY-r.top,0),r.height)*k)]},
  d=el('dialog',{class:'h-unter','aria-label':'Unterschreiben',onclose:()=>{d.remove();ende(aus)}},el('b',{},'Hier unterschreiben'),el('p',{class:'h-mu'},`${name(b)}, ${eur(b.betrag)}`),el('div',{class:'h-blatt'},f),el('div',{class:'h-uk'},knopf('Abbrechen','',()=>d.close()),leer,ok));
 const mass=()=>{const r=f.getBoundingClientRect();if(r.width)f.setAttribute('viewBox',`0 0 1000 ${1000*r.height/r.width}`)};
 f.onpointerdown=e=>{if(finger!==null||e.button)return;e.preventDefault();mass();finger=e.pointerId;try{f.setPointerCapture(finger)}catch{}s=punkt(e);l.push(s);f.append(strich(s));zeig()};
 f.onpointermove=e=>{if(e.pointerId!==finger)return;const m=e.getCoalescedEvents?.();for(const x of m?.length?m:[e]){const[a,b]=punkt(x);if(Math.hypot(a-s.at(-2),b-s.at(-1))>=3)s.push(a,b)}f.lastChild.setAttribute('d',weg(s))};
 f.onpointerup=f.onpointercancel=e=>{if(e.pointerId===finger)finger=null};
 zeig();document.body.append(d);d.showModal();mass()})}
return{ART,art,zumProdukt,ausprodukt,name,fertig,kern,pruefe,status,offen,fehlkarte,produktkarte,felder,karten,unterschreibe}})();
