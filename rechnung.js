// Rechnungen an Firmen: Beträge, Stand, Formular und Karten für PC und Handy. Nummer und PDF macht rechnungen.py am PC.
// Dieselbe Datei liegt in Gewinnspiel-Archiv (PC) und Gewinnspiel-Handy/app, immer beide ändern. Braucht el, dat und eur aus der jeweiligen App.
'use strict';
const RECHNUNG=(()=>{
const STEUER=[['19','19 %, Firma in Deutschland'],['eu','Keine, Firma im EU-Ausland'],['welt','Keine, Firma außerhalb der EU']],SATZ={19:19,eu:0,welt:0},FIRMA=['name','kurz','adresse','ustid','email'];
// Alles in ganzen Cent, gleiche Regeln wie rund, cent und summe in rechnungen.py
const rund=x=>x<0?-Math.floor(-x+.5):Math.floor(x+.5),cent=p=>rund((p.anzahl||0)*rund((p.preis||0)*100)),geld=c=>eur(c/100);
function summe(r){const netto=(r.posten||[]).reduce((s,p)=>s+cent(p),0),steuer=rund(netto*(SATZ[r.steuer]||0)/100);return{netto,steuer,gesamt:netto+steuer}}
const tag=s=>new Date(s+'T12:00:00Z'),plus=(s,n)=>{const d=tag(s);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)},faellig=r=>r.datum&&Number.isInteger(r.tage)?plus(r.datum,r.tage):'',spaet=r=>{const f=faellig(r);return f?Math.round((tag(HUB.heute())-tag(f))/864e5):0};
const kurz=r=>r.firma.kurz||r.firma.name,titel=r=>r.nr?(r.art==='storno'?'Stornorechnung ':'Rechnung ')+r.nr:'Entwurf',wofuer=r=>(r.posten||[]).map(p=>p.titel).filter(Boolean).join(', ');
// Zählt als Geld, das noch kommt: erstellt, nicht storniert, nicht bezahlt
const zaehlt=r=>!!r.nr&&r.art!=='storno'&&!r.storniert,istOffen=r=>zaehlt(r)&&!r.bezahlt_am,istSpaet=r=>istOffen(r)&&spaet(r)>0;
// Erledigt, aber noch nicht über DATEV an den Steuerberater geschickt
const zumStb=r=>!!r.nr&&!r.beim_stb&&!!(r.bezahlt_am||r.storniert||r.art==='storno');
const zahltag=r=>dat(r.bezahlt_am)||r.bezahlt_am;
function status(r){const n=spaet(r);return!r.nr?HUB.chip('Entwurf',''):r.art==='storno'?HUB.chip('Storno','n1'):r.storniert?HUB.chip('Storniert','n1'):r.beim_stb?HUB.chip('Beim Steuerberater','g1'):r.bezahlt_am?HUB.chip('Bezahlt'+(r.bezahlt_am.length>4?', '+dat(r.bezahlt_am).slice(0,6):''),'g1'):n>0?HUB.chip(n===1?'1 Tag überfällig':n+' Tage überfällig','r1'):n===0&&faellig(r)?HUB.chip('Heute fällig',''):HUB.chip('Offen','b1')}
const reihen=(a,b)=>!!a.nr-!!b.nr||(b.nr||'').localeCompare(a.nr||'')||(b.datum||'').localeCompare(a.datum||'');
const suche=(r,q)=>JSON.stringify([titel(r),r.firma.name,r.firma.kurz,r.bestellnr,wofuer(r),r.notiz]).toLowerCase().includes(q);
const topf=l=>({n:l.length,summe:l.reduce((s,r)=>s+summe(r).gesamt,0)}),zahlen=(l,jahr)=>({offen:topf(l.filter(istOffen)),spaet:topf(l.filter(istSpaet)),bezahlt:topf(l.filter(r=>zaehlt(r)&&(r.bezahlt_am||'').startsWith(jahr)))});
const anzahltext=n=>n===1?'1 Rechnung':n+' Rechnungen';
const kacheln=(l,jahr)=>{const z=zahlen(l,jahr);return el('div',{class:'h-topf'},[['Noch offen',z.offen,''],['Überfällig',z.spaet,z.spaet.n?'rot':''],['Bezahlt im Jahr '+jahr,z.bezahlt,'gn']].map(([t,x,k])=>el('div',{class:'card '+k},el('span',{},t),el('b',{},geld(x.summe)),el('span',{},anzahltext(x.n)))))};

// ---------- Firma ----------
function firmenfelder(f){const I={},g={tage:14,steuer:'19',...f},feld=(k,t,area,a={})=>{I[k]=el(area?'textarea':'input',{rows:area?3:null,autocomplete:'off',...a});I[k].value=g[k]??'';return el('label',{},el('span',{},t),I[k])};I.steuer=HUB.liste(STEUER,g.steuer,false,()=>{},'Mehrwertsteuer');
 return{I,knoten:[feld('name','Name der Firma, wie er auf der Rechnung steht'),feld('kurz','Kurzname für den Dateinamen, zum Beispiel die Marke'),feld('adresse','Anschrift, Land in die letzte Zeile',true),el('div',{class:'feld'},el('span',{},'Mehrwertsteuer'),I.steuer),feld('ustid','USt-IdNr. der Firma, im EU-Ausland Pflicht'),feld('email','E-Mail für Rechnungen',false,{inputmode:'email'}),feld('tage','Zahlungsziel in Tagen',false,{inputmode:'numeric'})],
  lies(){const n={...f};for(const k in I)n[k]=I[k].value.trim();n.hinweis='';n.tage=ganz(n.tage);if(!n.name)throw Error('Bitte den Namen der Firma eintragen.');return n}}}
const ganz=v=>{if(!/^\d{1,3}$/.test(v)||+v>365)throw Error('Bitte das Zahlungsziel in Tagen eintragen, zum Beispiel 30.');return Number(v)},auszug=f=>Object.fromEntries(FIRMA.map(k=>[k,f[k]||'']));
const firmenbox=f=>el('div',{class:'h-hell'},el('b',{},f.name),el('span',{},f.adresse||'Anschrift fehlt noch'),f.ustid&&el('span',{},'USt-IdNr. '+f.ustid),f.email&&el('span',{},f.email));

// ---------- Formular ----------
// F: Firmen, R: Rechnungen. lies(true) prüft alles, was vor dem Erstellen da sein muss. Ist eine Firma neu oder geändert, steht sie in lies().neueFirma:
// Die App speichert sie zuerst und ruft dann gespeichert(firma), damit ein zweiter Versuch sie nicht doppelt anlegt
const zahl=(v,sonst)=>{if(!v)return sonst;const w={};HUB.setze(w,'wert',v);return w.wert},text=n=>n==null||n===''?'':String(n).replace('.',',');
function felder(r,{F,beim=()=>{}}){r={datum:HUB.heute(),leistung:'',tage:14,steuer:'19',bestellnr:'',notiz:'',posten:[{}],...r};const I={},Z=[],S=el('div',{class:'h-summe'}),sorte=[...F].sort((a,b)=>a.name.localeCompare(b.name));let ff=null,wahlF;
 const feld=(k,t,typ='text',a={})=>{I[k]=el(typ==='area'?'textarea':'input',{type:typ==='area'?null:typ,rows:typ==='area'?2:null,autocomplete:'off',...a});I[k].value=r[k]??'';return el('label',{},el('span',{},t),I[k])};
 I.steuer=HUB.liste(STEUER,r.steuer,false,()=>rechne(),'Mehrwertsteuer');
 // Firma: aus der Liste, neu oder gleich hier geändert
 const box=el('div',{class:'h-stapel'}),da=()=>F.find(f=>f.id===wahlF.value),zeigF=auf=>{const f=da();ff=auf||wahlF.value==='neu'?firmenfelder(f||{}):null;box.replaceChildren(...(ff?ff.knoten:f?[firmenbox(f),el('button',{type:'button',class:'btn',onclick:()=>zeigF(true)},'Angaben ändern')]:[]))},
  baueF=v=>{wahlF=HUB.liste([...sorte.map(f=>[f.id,f.kurz&&f.kurz!==f.name?`${f.name} (${f.kurz})`:f.name]),['neu','Neue Firma eintragen']],v,false,()=>{const f=da();if(f){I.tage.value=f.tage;I.steuer.value=f.steuer}zeigF();rechne()},'Rechnung an');return wahlF},platz=el('div',{class:'feld'},el('span',{},'Rechnung an'),baueF(F.some(f=>f.id===r.firma_id)?r.firma_id:F.length?'':'neu'));
 // Leistungen
 const P=el('div',{class:'h-stapel'}),dazu=(p={})=>{const f=(t,k,a={},area)=>{const i=x[k]=el(area?'textarea':'input',{rows:area?2:null,autocomplete:'off',...a,oninput:()=>rechne()});i.value=k==='preis'||k==='anzahl'?text(p[k]):p[k]||'';return el('label',{},el('span',{},t),i)},x={};
   x.weg=el('button',{type:'button',class:'btn',onclick:()=>{Z.splice(Z.indexOf(x),1);x.e.remove();knoepfe();rechne()}},'Leistung entfernen');x.e=el('div',{class:'h-posten'},f('Was hast du gemacht?','titel'),f('Anzahl','anzahl',{inputmode:'decimal'}),f('Preis netto in Euro','preis',{inputmode:'decimal',placeholder:'1.000,00'}),f('Beschreibung, wenn nötig','text',{},true),x.weg);if(!x.anzahl.value)x.anzahl.value='1';Z.push(x);P.append(x.e);knoepfe()},knoepfe=()=>Z.forEach(x=>x.weg.hidden=Z.length<2);
 const posten=streng=>Z.map(x=>{const p={titel:x.titel.value.trim(),text:x.text.value.trim(),anzahl:zahl(x.anzahl.value.trim(),0),preis:zahl(x.preis.value.trim(),0)};if(streng&&!p.titel)throw Error('Bitte bei jeder Leistung eintragen, was du gemacht hast.');if(streng&&(!p.anzahl||!p.preis))throw Error('Bitte bei jeder Leistung Anzahl und Preis eintragen.');return p});
 function rechne(){let s=null;try{s=summe({posten:posten(),steuer:I.steuer.value})}catch{}const t=/^\d{1,3}$/.test(I.tage.value)&&I.datum.value?plus(I.datum.value,Number(I.tage.value)):'',z=(k,v,c='')=>el('div',{class:c},el('span',{},k),el('span',{},v));
  S.replaceChildren(...(s?[z('Netto',geld(s.netto)),I.steuer.value==='19'?z('19 % Mehrwertsteuer',geld(s.steuer)):z('Mehrwertsteuer','keine'),z('Gesamt',geld(s.gesamt),'g')]:[z('Betrag','Bitte Zahlen prüfen')]),z('Fällig am',dat(t)||'offen'));beim()}
 const firma=el('div',{class:'card h-ab'},el('h3',{},'Firma'),platz,box),leistung=el('div',{class:'card h-ab'},el('h3',{},'Leistung'),P,el('button',{type:'button',class:'btn',onclick:()=>{dazu();rechne();Z.at(-1).titel.focus()}},'Weitere Leistung')),
  daten=el('div',{class:'card h-ab'},el('h3',{},'Rechnungsdaten'),el('div',{class:'h-drei'},feld('datum','Rechnungsdatum','date',{oninput:()=>rechne()}),feld('leistung','Leistung erbracht am','date'),feld('tage','Zahlungsziel in Tagen','text',{inputmode:'numeric',oninput:()=>rechne()}),feld('bestellnr','Bestellnummer der Firma, wenn vorhanden'),el('div',{class:'feld'},el('span',{},'Mehrwertsteuer'),I.steuer)),feld('notiz','Notiz nur für dich, steht nicht auf der Rechnung','area'));
 (r.posten?.length?r.posten:[{}]).forEach(dazu);zeigF();rechne();
 return{knoten:[firma,leistung,daten],summe:S,stand:()=>JSON.stringify([wahlF.value,ff&&Object.values(ff.I).map(i=>i.value),Object.values(I).map(i=>i.value),Z.map(x=>[x.titel.value,x.text.value,x.anzahl.value,x.preis.value])]),
  gespeichert(f){const i=F.findIndex(x=>x.id===f.id),j=sorte.findIndex(x=>x.id===f.id);i<0?F.push(f):F[i]=f;j<0?sorte.push(f):sorte[j]=f;platz.lastChild.replaceWith(baueF(f.id));zeigF()},
  lies(streng){const f=ff?ff.lies():da();if(!f)throw Error('Bitte die Firma auswählen.');const n={...r,firma_id:f.id||'',firma:auszug(f),hinweis:'',posten:posten(streng)};for(const k in I)n[k]=I[k].value.trim();if(!n.datum)throw Error('Bitte das Rechnungsdatum eintragen.');n.tage=ganz(n.tage);
   if(streng){if(!n.leistung)throw Error('Bitte eintragen, wann die Leistung erbracht wurde.');if(!f.adresse)throw Error('Bei der Firma fehlt die Anschrift.');if(n.steuer==='eu'&&!f.ustid)throw Error('Bei Firmen im EU-Ausland muss deren USt-IdNr. auf der Rechnung stehen. Bitte bei der Firma eintragen.')}
   return{r:n,neueFirma:ff?f:null}}}}

// ---------- Ansicht ----------
function karten(r){const z=(k,v,muss)=>v||muss?el('div',{class:'r'},el('span',{},k),el('span',{class:v?null:'todo'},v||'noch eintragen')):null,s=summe(r),f=r.firma;
 return[el('div',{class:'card'},el('h3',{},'Rechnung'),r.hinweis&&z('Bitte prüfen',r.hinweis),z('Nummer',r.nr||'vergibt dein PC beim Erstellen'),r.storno_zu&&z('Storno zu','Rechnung '+r.storno_zu),r.storniert&&z('Storniert mit','Rechnung '+r.storniert),z('Rechnungsdatum',dat(r.datum)),z('Leistung am',dat(r.leistung),!r.nr),r.art!=='storno'&&!r.storniert&&z('Fällig am',dat(faellig(r))),r.bezahlt_am&&z('Bezahlt',r.bezahlt_am.length>4?'am '+zahltag(r):'im Jahr '+r.bezahlt_am),r.beim_stb&&z('Beim Steuerberater',r.beim_stb.length>4?'seit '+dat(r.beim_stb):'ja'),z('Bestellnummer',r.bestellnr),z('Notiz',r.notiz)),
  el('div',{class:'card'},el('h3',{},'Firma'),z('Name',f.name),z('Anschrift',f.adresse,!r.nr),z('USt-IdNr.',f.ustid,!r.nr&&r.steuer==='eu'),z('E-Mail',f.email)),
  el('div',{class:'card'},el('h3',{},'Leistung und Betrag'),(r.posten||[]).map(p=>z(geld(cent(p)),[(p.anzahl===1?'':text(p.anzahl)+' x ')+(p.titel||'ohne Titel'),p.text].filter(Boolean).join('\n'))),r.steuer==='19'?[z('Netto',geld(s.netto)),z('Mehrwertsteuer','19 %, '+geld(s.steuer))]:z('Mehrwertsteuer',STEUER.find(x=>x[0]===r.steuer)?.[1]),z('Gesamt',geld(s.gesamt)))].map(k=>{k.replaceChildren(...[...k.childNodes].filter(x=>x.nodeType===1));return k})}
// Fragt nach dem Tag der Zahlung. Liefert das Datum oder null
function zahlung(r){return new Promise(ende=>{let aus=null;const i=el('input',{type:'date','aria-label':'Bezahlt am'}),d=el('dialog',{class:'sag h-zahl','aria-label':'Ist bezahlt',onclose:()=>{d.remove();ende(aus)}},el('b',{},titel(r)+' ist bezahlt'),el('p',{class:'h-mu'},`${kurz(r)}, ${geld(summe(r).gesamt)}`),el('label',{},el('span',{},'Geld angekommen am'),i),el('button',{type:'button',class:'btn p pri',onclick:()=>{if(!i.value)return i.focus();aus=i.value;d.close()}},'Ist bezahlt'),el('button',{type:'button',class:'btn',onclick:()=>d.close()},'Abbrechen'));i.value=HUB.heute();document.body.append(d);d.showModal()})}
return{zumStb,STEUER,summe,cent,rund,geld,faellig,spaet,plus,kurz,titel,wofuer,zaehlt,istOffen,istSpaet,status,reihen,suche,zahlen,kacheln,anzahltext,firmenfelder,firmenbox,auszug,felder,karten,zahlung}})();
