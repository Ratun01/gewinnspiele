// Eintragen per Sprache: versteht feste Stichwörter, findet das passende Produkt oder Gewinnspiel und öffnet das ausgefüllte Formular.
// Alles rechnet auf dem Gerät. Dieselbe Datei liegt in Gewinnspiel-Archiv (PC) und Gewinnspiel-Handy/app, immer beide ändern.
// Benutzt aus der jeweiligen App: el, dat, anzahl, nummern, sicht und HUB
'use strict';
const SPRACHE=(()=>{
// ---------- Wörter vergleichen ----------
const schlicht=s=>s.toLowerCase().replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,''),ZAHL={zwei:'2',drei:'3',vier:'4',funf:'5',sechs:'6',sieben:'7',acht:'8',neun:'9',zehn:'10'};
const worte=t=>[...t.matchAll(/[\p{L}\p{N}\p{M}]+/gu)].map(m=>{const n=schlicht(m[0]);return{o:m[0],n:ZAHL[n]||n,von:m.index,bis:m.index+m[0].length}});
// „A 50“ und „A50“ sind dasselbe: bis zu vier Wörter hintereinander zählen auch zusammengeschrieben
const ketten=l=>{const s=new Set();for(let i=0;i<l.length;i++)for(let k=1,t='';k<=4&&i+k<=l.length;k++)s.add(t+=l[i+k-1]);return s};
function abstand(a,b){let z=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const n=[i];for(let j=1;j<=b.length;j++)n[j]=Math.min(z[j]+1,n[j-1]+1,z[j-1]+(a[i-1]!==b[j-1]));z=n}return z[b.length]}
// Kölner Phonetik: gleich klingende Wörter bekommen dieselbe Ziffernfolge, „Isgur“ und „Iskur“ zum Beispiel 0847
function klang(w){let o='';for(let i=0;i<w.length;i++){const c=w[i],v=w[i-1]||'',n=w[i+1]||'';let z='';if('aeiouy'.includes(c))z='0';else if(c==='b'||c==='p'&&n!=='h')z='1';else if('dt'.includes(c))z='csz'.includes(n)&&n?'8':'2';else if('fvwp'.includes(c))z='3';else if('gkq'.includes(c))z='4';else if(c==='c')z=(i?'ahkoqux'.includes(n)&&!'sz'.includes(v):'ahkloqrux'.includes(n))&&n?'4':'8';else if(c==='x')z='48';else if(c==='l')z='5';else if('mn'.includes(c))z='6';else if(c==='r')z='7';else if('sz'.includes(c))z='8';for(const y of z)if(o.at(-1)!==y)o+=y}return o[0]+o.slice(1).replace(/0/g,'')}
const nurText=w=>w.length>3&&!/\d/.test(w);
// Nur reine Wörter dürfen ungefähr passen. Alles mit Ziffer muss stimmen, sonst wird aus A50 ein A20
const aehnlich=(a,b)=>nurText(a)&&nurText(b)&&(abstand(a,b)<=(Math.min(a.length,b.length)>6?2:1)||Math.min(a.length,b.length)>4&&Math.abs(a.length-b.length)<3&&klang(a).length>2&&klang(a)===klang(b));
// Wie gut passt das Gesagte zu einem Eintrag? s: 0 bis 1, sicher: alle Wörter mit Ziffer stimmen
function bewerte(q,K,gewicht){let s=0,g=0,sicher=true;for(let i=0;i<q.length;){let k=Math.min(4,q.length-i);while(k&&!K.has(q.slice(i,i+k).join('')))k--;const w=gewicht(q[i]);
  if(k){for(let j=0;j<k;j++){s+=gewicht(q[i+j]);g+=gewicht(q[i+j])}i+=k;continue}
  g+=w;if([...K].some(x=>aehnlich(q[i],x)))s+=w*.75;else if(/\d/.test(q[i]))sicher=false;i++}
 return{s:g?s/g:0,sicher}}
// ---------- Sätze verstehen ----------
const MONATE=['januar','februar','marz','april','mai','juni','juli','august','september','oktober','november','dezember'],iso=(j,m,t)=>{const d=new Date(j,m-1,t);return d.getMonth()===m-1?[j,m,t].map((x,i)=>String(x).padStart(i?2:4,'0')).join('-'):''},vorTagen=n=>{const d=new Date();d.setDate(d.getDate()-n);return iso(d.getFullYear(),d.getMonth()+1,d.getDate())};
const FUELL=new Set('der die das den dem des ein eine einen einem einer ist sind war wurde wurden worden wird werden hab habe haben hat ich wir mir mich du es sie er ihn und auch so ja yo jo hey hallo ok okay gerade grade eben jetzt heute heut gestern vorgestern schon endlich bitte mal noch halt von vom bei beim an am zum zur fur zu mit im in aus auf per produkt artikel teil neu neue neuer neues neuen paket stuck mein meine meinen dann also ahm ah nun wieder hersteller firma dhl ups hermes dpd gls post uhr euro ohne label foto trag trage ein eintragen'.split(' '));
// Art, woran sie erkannt wird, welche Wörter danach nicht mehr zum Namen gehören. Die Reihenfolge zählt: Was oben passt, ist unten verbraucht
const TATEN=[
 ['neuspiel',/ (neues? gewinnspiel|neue verlosung|gewinnspiel (anlegen|erstellen|starten|gestartet)) /,/ (neues? gewinnspiel|neue verlosung|gewinnspiel|anlegen|erstellen|starten|gestartet|lauft|startet)(?= )/g],
 ['bestaetigt',/ (bestatigt|bestatigung|zugesagt|geantwortet) /,/ (bestatigt|bestatigung|zugesagt|geantwortet|bekommen|erhalten)(?= )/g],
 ['angeschrieben',/ (angeschrieben|anschreiben|nachricht (geschickt|gesendet|geschrieben)) /,/ (angeschrieben|anschreiben|nachricht|geschickt|gesendet|geschrieben)(?= )/g],
 ['gezogen',/ (gezogen|ausgelost|ziehung|auslosen|ziehen) /],
 ['klaeren',/ ((darf|kann) .*behalten|muss .*zuruck|(fur|zur|zum) (die |eine |ne )?(verlosung|verlosen)|(wird|soll) .*verlost|ruckgabe|vereinbarung) /,/ (darf|kann|behalten|muss|zuruck|zuruckgehen|gehen|verlosung|verlosen|soll|verlost|ruckgabe|vereinbarung|vereinbart|klaren|geklart|frist)(?= )/g],
 ['label',/ (label|rucksendelabel|versandlabel|paketschein|versandschein|retourenschein|aufkleber) /,/ (label|rucksendelabel|versandlabel|paketschein|versandschein|retourenschein|aufkleber|fotografieren|fotografiert|nachreichen)(?= )/g],
 ['nummer',/ (rucksendenummer|rucksende nr|sendungsnummer|trackingnummer|paketnummer|nummer) /,/ (rucksendenummer|rucksende nr|sendungsnummer|trackingnummer|paketnummer|nummer|lautet)(?= )/g],
 ['da',/ (angekommen|rein ?gekommen|rein ?bekommen|eingetroffen|erhalten|bekommen|geliefert|eingegangen|gekommen|ist da|(neues|weiteres) produkt|(hat|haben) (mir|uns) .*(geschickt|gesendet|zugeschickt|zugesendet|gegeben)) /,/ (angekommen|rein|reingekommen|reinbekommen|eingetroffen|erhalten|bekommen|geliefert|eingegangen|gekommen|da|weiteres|geschickt|gesendet|zugeschickt|zugesendet|gegeben|uns)(?= )/g],
 ['zurueck',/ (zuruck ?(geschickt|gesendet|gegeben|gebracht|gegangen)|retourniert|retoure|zuruck) /,/ (zuruck|zuruck ?(geschickt|gesendet|gegeben|gebracht|gegangen)|geschickt|gesendet|gegeben|gebracht|gegangen|retourniert|retoure)(?= )/g],
 ['abgeholt',/ (abgeholt|ab ?geholt|abholung) /],
 ['entsorgt',/ (entsorgt|entsorgen|weggeworfen|weggeschmissen|verschrottet|mull|mulltonne|tonne|kaputt) /],
 ['verkauft',/ (verkauft|verkauf) /],
 ['privat',/ privat( behalten| entnommen| genommen)? /,/ (privat|entnommen|genommen|behalten)(?= )/g],
 ['betrieb',/ (behalten|behalte|bleibt im studio|furs studio|fur das studio) /,/ (behalten|behalte|bleibt|studio|furs|betrieblich)(?= )/g],
 ['verlost',/ verlost /],
 ['raus',/ (verschickt|versendet|versandt|abgeschickt|weggebracht|weggeschickt|losgeschickt|rausgeschickt|rausgegangen|abgegeben|aufgegeben|geschickt|gesendet|unterwegs|raus|weg) /,/ (verschickt|versendet|versandt|abgeschickt|weggebracht|weggeschickt|losgeschickt|rausgeschickt|rausgegangen|abgegeben|aufgegeben|geschickt|gesendet|unterwegs|raus|weg)(?= )/g],
 ['wert',/ (marktwert|warenwert|wert|kostet|preis) /,/ (marktwert|warenwert|wert|kostet|preis|betragt)(?= )/g]];
const HATNAME={da:'Ist angekommen',raus:'Verschickt',zurueck:'Zurückgeschickt',abgeholt:'Wurde abgeholt',entsorgt:'Entsorgt',verkauft:'Verkauft',betrieb:'Betrieblich behalten',privat:'Privat entnommen',verlost:'Verlost',klaeren:'Rückgabe klären',wert:'Marktwert eintragen',label:'Label fotografieren',nummer:'Nummer eintragen',angeschrieben:'Gewinner angeschrieben',bestaetigt:'Gewinner hat bestätigt',gezogen:'Gewinner gezogen'};
function verstehe(satz,spiele,produkte){const v={tat:'',satz,am:'',bis:'',geld:null,nr:'',stueck:1,wnr:0,mit:[]};let t=satz.trim();const weg=(re,f)=>{t=t.replace(re,(...a)=>f(...a)===false?a[0]:' '.repeat(a[0].length))},jetzt=new Date();
 // Datum, Betrag und Sendungsnummer zuerst, damit ihre Ziffern nicht zum Namen zählen
 weg(/(bis\s+(?:zum\s+|spätestens\s+)?|am\s+|vom\s+|seit\s+(?:dem\s+)?)?(?<![\d.])(\d{1,2})\.?\s?(?:(\d{1,2})\.(?:\s?(\d{4}|\d{2}))?|(januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember)(?:\s+(\d{4}))?)(?![\d\p{L}])/giu,(a,vor,tag,m,j,mon,j2)=>{if(!mon&&!/\d\.\s?\d/.test(a))return false;const bis=/^bis/i.test(vor||''),mo=mon?MONATE.indexOf(schlicht(mon))+1:+m,ja=j||j2;let d=iso(ja?+ja<100?2000+ +ja:+ja:jetzt.getFullYear(),mo,+tag);if(!d)return false;if(!ja){if(bis&&d<HUB.heute())d=iso(jetzt.getFullYear()+1,mo,+tag);else if(!bis&&d>HUB.heute())d=iso(jetzt.getFullYear()-1,mo,+tag)}v[bis?'bis':'am']=d});
 weg(/(?:für\s+)?(\d[\d.]*(?:,\d{1,2})?)\s*(?:€|euro\b|eur\b)(?:\s?(\d{2})(?!\d))?/i,(a,w,c)=>{v.geld=w.replace(/\.(?=\d{3})/g,'').replace('.',',')+(c&&!w.includes(',')?','+c:'')});
 weg(/\b(1Z[0-9A-Z]{16}|JJD\w{8,}|(?:\d[\s-]?){9,}\d)\b/i,a=>{v.nr=a.replace(/[\s-]/g,'')});
 const l=worte(t);if(l.some(x=>x.n==='vorgestern'))v.am||=vorTagen(2);else if(l.some(x=>x.n==='gestern'))v.am||=vorTagen(1);
 // Verbrauchte Wörter merken: frei sind danach nur noch Name und Füllwörter
 const frei=()=>{let s=' ',wo=[];for(const x of l)if(!x.zu){wo.push([s.length-1,x]);s+=x.n+' '}return{s,wo}},nimm=re=>{const{s,wo}=frei();re=new RegExp(re,'g');for(let m;m=re.exec(s);re.lastIndex=m.index+m[0].trimEnd().length)for(const[p,x]of wo)if(p>=m.index&&p<m.index+m[0].trimEnd().length)x.zu=true};
 {const m=/ gewinner (nummer )?(\d) /.exec(frei().s);if(m){v.wnr=+m[2];nimm(/ gewinner (nummer )?\d(?= )/g)}}
 for(const[k,re,n]of TATEN){const{s}=frei();if(!re.test(s))continue;v.mit.push(k);if(k==='klaeren')v.vereinbarung=/ (darf|kann) .*behalten/.test(s)?'behalten':/ muss .*zuruck| ruckgabe .*vereinbart/.test(s)?'rueckgabe':/ (verlos\w+) /.test(s)?'verlosung':'';nimm(n||re)}
 const hat=k=>v.mit.includes(k),ohne=(...k)=>v.mit=v.mit.filter(x=>!k.includes(x));v.spiel=l.some(x=>/^(gewinnspiele?|gewinne?|gewinner|verlosung)$/.test(x.n))||v.wnr>0;v.schickt=hat('raus');
 if(hat('label'))hat('raus')||hat('zurueck')?ohne('label'):ohne('da');if(hat('bestaetigt'))ohne('da','raus');if(hat('angeschrieben'))ohne('raus');if(hat('nummer')&&(hat('raus')||hat('zurueck')))ohne('nummer');if(hat('verkauft')){v.geholt=hat('abgeholt');ohne('raus','abgeholt','wert')}if(hat('abgeholt'))ohne('zurueck');if(hat('verlost'))ohne('raus');if(hat('da')){ohne('klaeren','wert');v.kam=true}if(hat('klaeren'))ohne('raus');
 if(v.mit.length===1)v.tat=v.mit[0];
 // „Noch nicht verschickt“ oder „muss ich noch wegbringen“ ist nicht passiert: lieber fragen
 if(l.some(x=>!x.zu&&/^(nicht|kein|keine|keinen|nie|muss|soll|sollte|will|mochte|morgen|ubermorgen|spater|bald|ob|wann|wo|warum)$/.test(x.n))&&!['klaeren','neuspiel'].includes(v.tat))v.tat='';
 for(const x of l)if(/^(nicht|kein|keine|keinen|muss|soll|sollte|will|mochte|morgen|spater|bald|ob|wann|wo|warum|gewinnspiele?|gewinne?|gewinner|verlosung)$/.test(x.n))x.zu=true;
 let n=l.filter(x=>!x.zu);while(n.length&&FUELL.has(n[0].n))n.shift();while(n.length&&FUELL.has(n.at(-1).n))n.pop();n=n.filter(x=>!/^(der|die|das|den|ein|eine|einen|hat|haben|mir|uns|gerade|grade|jetzt|heute|gestern|vorgestern|schon)$/.test(x.n));
 const m=/^([2-9]|1\d)x?$/.exec(n[0]?.n||'');if(m&&n.length>1&&!/^\d+$/.test(n[1].n)){v.stueck=+m[1];n.shift();if(/^(mal|x|stuck)$/.test(n[0].n))n.shift()}
 v.q=n.filter(x=>!FUELL.has(x.n)).map(x=>x.n);
 // Neuer Name: bekannte Firmen und Produktwörter richtig schreiben, falls sie nur ungefähr verstanden wurden
 const firmen=[...new Set([...produkte.map(p=>p.firma),...spiele.map(g=>g.gestellt)].filter(Boolean))],kennt=new Map();for(const s of[...firmen,...produkte.flatMap(p=>[p.name,...HUB.zeilen(p).map(z=>z.name)])])for(const w of worte(s))if(nurText(w.n)&&!kennt.has(w.n))kennt.set(w.n,w.o);
 for(const x of n)if(kennt.has(x.n))x.o=x.o===x.o.toLowerCase()?kennt.get(x.n):x.o;else if(nurText(x.n)&&x.n.length>4&&!FUELL.has(x.n)){const y=[...kennt.keys()].filter(k=>k.length>4&&aehnlich(x.n,k)).sort((a,b)=>abstand(x.n,a)-abstand(x.n,b))[0];if(y){x.n=y;x.o=kennt.get(y)}}
 const passtAb=(f,i)=>f.every((w,j)=>n[i+j]?.n===w),ort=f=>n.findIndex((_,i)=>passtAb(f,i));let F=firmen.map(f=>({f,w:worte(f).map(x=>x.n)})).map(x=>({...x,i:ort(x.w)})).filter(x=>x.i>=0).sort((a,b)=>b.w.length-a.w.length)[0];v.firma=F?.f||'';
 if(F){const r=n[F.w.length]?.n;if(F.i===0&&r&&produkte.some(p=>p.firma===F.f&&worte(p.name)[0]?.n===r))n=n.slice(F.w.length)}
 else{const f=new Set(produkte.filter(p=>n[0]&&nurText(n[0].n)&&worte(p.name)[0]?.n===n[0].n).map(p=>p.firma).filter(Boolean));if(f.size===1)v.firma=[...f][0]}
 v.name=n.map((x,i)=>{const y=n[i+1],z=y?t.slice(x.bis,y.von):t.slice(x.bis).match(/^\+/)?.[0]||'';return x.o+(y?/^[-+&./ ]+$/.test(z)&&!/^\s*\.?\s*$/.test(z)?z:' ':z)}).join('').trim();if(v.name)v.name=v.name[0].toUpperCase()+v.name.slice(1);return v}
// ---------- Was ist gemeint? ----------
const PRODUKTTAT=['raus','zurueck','abgeholt','entsorgt','verkauft','privat','betrieb','verlost','klaeren','wert','label','nummer'],PAKETTAT=['raus','zurueck','label','nummer','gezogen','angeschrieben','bestaetigt'];
function paketstand(g,n,produkte){const x=HUB.voll(g,n,produkte),her=g.versand_art==='hersteller',am=(her?x.zurueck:x.schritte?.Verschickt)||'';return{x,her,am,da:!!x.gewinner?.account,offen:g.versand_art!=='hersteller_direkt'&&(!am||!x.label&&!x.egal)}}
function geht(d,tat,spiele,produkte){if(d.art==='paket'){const s=paketstand(d.g,d.n,produkte),S=s.x.schritte||{};return{raus:s.offen,zurueck:s.offen&&s.her,label:HUB.mitPaket(d.g)&&!s.x.label&&!s.x.egal,nummer:HUB.mitPaket(d.g)&&!(s.her?s.x.zurueck_nr:s.x.sendungsnummer),gezogen:!s.da,angeschrieben:s.da&&!S.Angeschrieben,bestaetigt:s.da&&!S['Bestätigt']}[tat]??true}
 const{v,a}=HUB.stand(d.p,spiele);return tat==='wert'?true:tat==='label'?HUB.labelstand(d.p,spiele)==='fehlt':tat==='nummer'?!d.p.ausgang_nr:tat==='klaeren'?v==='studio':tat==='betrieb'?v==='studio':!tat||!a.art}
// Liefert {auto, liste}: auto nur, wenn genau ein Eintrag klar gemeint ist
function suche(v,spiele,produkte){const tat=v.tat,docs=[];
 if(!tat||PRODUKTTAT.includes(tat))if(!v.spiel)for(const p of produkte)docs.push({art:'produkt',p,text:[p.name,...HUB.zeilen(p).map(z=>z.name),p.firma]});
 if(!tat||PAKETTAT.includes(tat))for(const g of spiele)for(const n of nummern(g)){if(v.wnr&&v.wnr!==n)continue;const w=sicht(g,n).gewinner||{};docs.push({art:'paket',g,n,text:[g.name,g.gestellt,HUB.bekommt(g,n,produkte),...(anzahl(g)>1?[]:(g.preise||[]).map(x=>x[1])),w.account,w.vorname,w.nachname]})}
 const df=new Map();for(const d of docs){d.K=new Set(d.text.filter(Boolean).flatMap(t=>[...ketten(worte(t).map(x=>x.n))]));for(const k of d.K)df.set(k,(df.get(k)||0)+1)}const gewicht=w=>Math.log(1+docs.length/(df.get(w)||.5));
 for(const d of docs){Object.assign(d,bewerte(v.q,d.K,gewicht));d.geht=!!geht(d,tat,spiele,produkte);const z=d.art==='produkt'&&(!tat||['raus','zurueck','label','nummer'].includes(tat))?HUB.labelziel(d.p,spiele):null;d.ziel=d.art==='paket'?d.g.id+'/'+d.n:z&&tat?z.g.id+'/'+z.n:d.p.id}
 const rang=d=>d.art==='paket'?0:d.p.ausgang?1:HUB.mussweg(d.p,HUB.ausgang(d.p,spiele))?2:3;
 if(!v.q.length){const l=docs.filter(d=>d.geht).sort((a,b)=>rang(a)-rang(b)),e=l.filter((d,i)=>l.findIndex(x=>x.ziel===d.ziel)===i);{const k=e.filter(d=>rang(d)<3);if(k.length)e.splice(0,e.length,...k)}return{auto:e.length===1&&(v.spiel||PAKETTAT.slice(4).includes(tat))?e[0]:null,liste:tat||v.spiel?e.slice(0,12):[]}}
 const l=docs.filter(d=>d.s>=.3).sort((a,b)=>b.s-a.s||b.geht-a.geht||rang(a)-rang(b)),e=l.filter((d,i)=>l.findIndex(x=>x.ziel===d.ziel)===i),gut=e.filter(d=>d.geht),[a,b]=gut,vorbei=e.find(d=>!d.geht);
 return{auto:a&&a.sicher&&a.s>=.6&&(!b||b.s<=a.s-.2)&&(!vorbei||vorbei.s<(v.q.length>1?a.s+.001:a.s))?a:null,liste:e.filter(d=>d.s>=(e[0]?.s||0)-.45).slice(0,8)}}
// Kommt etwas Neues, das es schon gibt? Nur wenn der Name fast ganz übereinstimmt
function gibts(v,spiele,produkte){const q=worte(v.name).map(x=>x.n);if(!q.length)return[];return produkte.filter(p=>['studio','betrieb'].includes(HUB.stand(p,spiele).v)&&[p.name,...HUB.zeilen(p).map(z=>z.name)].some(t=>{const c=worte(t).map(x=>x.n),e=()=>1,x=bewerte(q,ketten([...worte(p.firma||'').map(x=>x.n),...c]),e),y=bewerte(c,ketten([...worte(v.firma).map(x=>x.n),...q]),e);return x.sicher&&x.s>=.75&&y.s>=.6}))}
// Womit das Produkt-Formular ausgefüllt wird. Liefert [Teil des Formulars, Felder]
function vorschlag(v,p,spiele){const tag=v.am||HUB.heute(),g=spiele.find(g=>g.produkte?.[p.id]),her=p.ausgang?.startsWith('hersteller')?p.ausgang:g?.versand_art==='hersteller'?'hersteller_gewinner':'hersteller',ziel=p.ausgang||(g?.versand_art==='hersteller'?her:g?.versand_art==='selbst'?'verlost':{rueckgabe:'hersteller',verlosung:'verlost'}[p.vereinbarung])||'',nr=v.nr?{ausgang_nr:v.nr}:{},raus=(ausgang,o)=>['ausgang',{...(ausgang?{ausgang}:{}),ausgang_am:tag,...o}];
 switch(v.tat){case'raus':return raus(ziel,{versand:'verschickt',...nr});case'zurueck':return raus(her,{versand:'verschickt',...nr});case'abgeholt':return raus(ziel,{versand:'abgeholt'});case'entsorgt':case'privat':return raus(v.tat);case'verlost':return raus('verlost',v.schickt?{versand:'verschickt',...nr}:{});
  case'verkauft':return raus('verkauft',{...(v.geld?{ausgang_wert:v.geld}:{}),...(v.geholt?{versand:'abgeholt'}:v.schickt?{versand:'verschickt',...nr}:{})});case'betrieb':return['ausgang',{ausgang:'betrieb',behalten_am:tag}];case'klaeren':return['klaeren',{...(v.vereinbarung||v.bis?{vereinbarung:v.vereinbarung||'rueckgabe'}:{}),...(v.bis?{frist:v.bis}:{})}];
  case'wert':{const a=HUB.ausgang(p,spiele),aus=HUB.MITWERT.includes(a.art);return[aus?'ausgang':'wert',v.geld&&!HUB.zeilen(p).length?{[aus?'ausgang_wert':'wert']:v.geld}:{}]}case'nummer':return[null,nr]}return[null,{}]}
const neuesProdukt=v=>({name:v.name,...(v.firma?{firma:v.firma}:{}),...(v.stueck>1?{stueck:String(v.stueck)}:{}),eingang:v.am||HUB.heute(),...(v.vereinbarung?{vereinbarung:v.vereinbarung}:{}),...(v.bis?{vereinbarung:'rueckgabe',frist:v.bis}:{}),...(v.geld?{wert:v.geld}:{})});
// Paket eines Gewinners ist raus. Fehlende Schritte davor bekommen denselben Tag, wie _paket_raus in archiv.py
function paketRaus(g,n,am){g=structuredClone(g);let w=g;if(n>1){g.weitere={...g.weitere};w=g.weitere[n]={...g.weitere[n]}}if(g.versand_art==='hersteller')w.zurueck=am;else w.schritte={Gezogen:am,Angeschrieben:am,'Bestätigt':am,...Object.fromEntries(Object.entries(w.schritte||{}).filter(([,x])=>x)),Verschickt:am};return g}
// ---------- Fenster ----------
const fenster=(name,...k)=>{const d=el('dialog',{class:'sag','aria-label':name},...k);d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal();return d},knopf=(t,f,art='')=>el('button',{type:'button',class:'btn '+art,onclick:f},t),mu=t=>el('p',{class:'h-mu'},t);
// „Jetzt Foto machen“: inhalt(zu) liefert den Kameraknopf (Handy) oder das Feld zum Hineinziehen (PC)
function foto(titel,text,inhalt,spaeter='Später'){const d=fenster(titel,el('b',{},titel),mu(text));d.append(...[inhalt(()=>d.close())].flat(),knopf(spaeter,()=>d.close()));return d}
let aus=false;
// iPhone-Fehler (WebKit 321436): Wird eine Aufnahme abgebrochen, bleibt jede weitere taub, obwohl sie „läuft“. Darum endet jede von selbst, was danach noch kommt, wird verworfen. Vor jeder weiteren spricht die App kurz, das weckt das Mikrofon wieder
let lauf=null,satz=null;
const schon=()=>{try{return sessionStorage.getItem('ohr')==='1'}catch{return true}};
const wecke=()=>new Promise(gut=>{const s=window.speechSynthesis;if(!s||!window.SpeechSynthesisUtterance)return gut();satz=new SpeechSynthesisUtterance('Was ist passiert?');satz.lang='de-DE';satz.onend=satz.onerror=()=>setTimeout(gut,400);setTimeout(gut,4000);s.speak(satz)});
function horche(R,ziel){const o=new R(),l={ziel,text:'',an:false,taub:false};l.vorbei=new Promise(gut=>l.zu=()=>{if(l.fort)return;l.fort=true;clearTimeout(l.frist);if(lauf===l)lauf=null;const z=l.ziel;l.ziel=null;gut();z?.ende()});l.schnitt=()=>{try{o.abort()}catch{}l.zu()};
 o.lang='de-DE';o.interimResults=true;o.continuous=false;o.maxAlternatives=1;o.onstart=()=>{l.an=true;l.ziel?.start()};o.onresult=e=>{l.text=[...e.results].map(r=>r[0].transcript).join(' ').replace(/\s+/g,' ').trim();l.ziel?.text(l.text)};o.onerror=e=>{if(e.error!=='aborted')l.ziel?.fehler(e.error);setTimeout(l.zu,500)};o.onend=l.zu;o.start();lauf=l;try{sessionStorage.setItem('ohr','1')}catch{}}
// Fenster zu oder Satz fertig: nicht abbrechen, nur nicht mehr zuhören. Endet sie nie, ist nach 10 Sekunden Schluss, damit das Mikrofon nicht anbleibt
function lassen(){const l=lauf;if(l){l.ziel=null;clearTimeout(l.frist);l.frist=setTimeout(l.schnitt,10000)}}
// auf: {pc, spiele(), produkte(), neuProdukt(felder), neuSpiel(felder), produkt(id,teil,felder), spiel(id,nr), nummer(id,nr,text), schreibe(id,g=>g), schritt(id,nr,name), label(eintrag,art,nr,zu), msg(text,schlecht)}
function oeffne(auf){const R=!auf.pc&&(window.SpeechRecognition||window.webkitSpeechRecognition);let ohr=null,uhr,wache;const lage=el('p',{class:'h-mu','aria-live':'polite'}),feld=el('textarea',{rows:'2','aria-label':'Was ist passiert?',placeholder:'Astro A50 angekommen',enterkeyhint:'go'}),mik=el('button',{type:'button',class:'btn sag-mik',onclick:()=>hoere()},HUB.bild('mikro'),'Noch mal sprechen'),box=el('div',{class:'sag-box'}),d=fenster('Per Sprache eintragen',box);
 d.addEventListener('close',()=>stopp());feld.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();weiter()}};
 const tasten=auf.pc?'Tipp es ein. Zum Sprechen drückst du die Windows-Taste und H.':'Tipp ins Feld und nimm das Mikrofon auf der Tastatur.';
 function stopp(){clearTimeout(uhr);clearTimeout(wache);if(ohr)lassen();ohr=null;d.classList.remove('hoert');mik.hidden=!R}
 // Klappt das Zuhören nicht, bleibt immer das Mikrofon der Tastatur
 function hoere(){stopp();feld.value='';let text='';const dran=ohr={},meins=()=>ohr===dran,ende=(t,fest)=>{if(!meins())return;stopp();if(fest)aus=true;lage.textContent=t},warte=ms=>{clearTimeout(wache);wache=setTimeout(()=>{if(!meins()||text)return;if(lauf)lauf.taub=true;ende('Ich habe nichts gehört. '+tasten)},ms)};
  const ziel={start(){if(meins()){lage.textContent='Ich höre zu …';warte(9000)}},text(t){if(!meins())return;aus=false;text=t;feld.value=t;clearTimeout(uhr);uhr=setTimeout(weiter,1700)},ende(){if(meins())text?weiter():ende('Ich habe nichts gehört. '+tasten)},fehler(e){if(meins()&&!text)ende(e==='no-speech'?'Ich habe nichts gehört. '+tasten:'Das Mikrofon geht hier gerade nicht. '+tasten,e!=='no-speech')}};
  const los=()=>{if(!meins())return;try{horche(R,ziel);warte(12000)}catch{ende('Das Mikrofon geht hier nicht. '+tasten,true)}};d.classList.add('hoert');mik.hidden=true;lage.textContent='Einen Moment …';
  const l=lauf;if(l&&!l.text&&!l.taub){l.ziel=ziel;clearTimeout(l.frist);warte(12000);if(l.an)ziel.start();return}
  if(l?.taub)l.schnitt();if(!schon())return los();Promise.all([l?.vorbei,wecke()]).then(los)}
 function eingabe(t){stopp();lage.textContent=t||tasten;box.replaceChildren(el('div',{class:'sag-kopf'},HUB.bild('mikro','sag-licht'),el('b',{},'Was ist passiert?')),lage,feld,el('p',{class:'h-mu sag-bsp'},'Zum Beispiel: „Razer Iskur zurückgeschickt“, „Gewinnspiel verschickt“ oder „Tastatur entsorgt“.'),knopf('Weiter',weiter,'p pri'),mik,knopf('Abbrechen',()=>d.close()));mik.hidden=!R}
 const zu=f=>{d.close();f()};
 function weiter(){stopp();const s=feld.value.trim();if(!s){lage.textContent='Sag oder tipp zuerst, was passiert ist.';return feld.focus()}tu(verstehe(s,auf.spiele(),auf.produkte()))}
 const zeile=o=>el('button',{type:'button',onclick:o.f},el('b',{},o.t),o.u&&el('span',{class:'h-mu'},o.u));
 function frage(titel,text,l){box.replaceChildren(el('b',{},titel),mu(text),el('div',{class:'h-pliste sag-liste'},l.map(zeile)),knopf('Anders sagen',()=>{eingabe();if(R&&!aus)hoere();else feld.focus()}),knopf('Abbrechen',()=>d.close()))}
 const name=x=>x.art==='paket'?x.g.name+(anzahl(x.g)>1?`, Gewinner ${x.n}`:''):HUB.titel(x.p);
 function unter(x){const S=auf.spiele(),P=auf.produkte();if(x.art==='paket'){const s=paketstand(x.g,x.n,P),b=HUB.bekommt(x.g,x.n,P);return['Gewinnspiel',b,s.offen?'':'ist schon raus'].filter(Boolean).join(', ')}return[x.p.firma,x.p.eingang&&'da seit '+dat(x.p.eingang),HUB.stand(x.p,S).text].filter(Boolean).join(', ')}
 const gehört=v=>`Verstanden: „${v.satz}“`,neu=v=>({t:'Als neues Produkt eintragen',u:v.name,f:()=>zu(()=>auf.neuProdukt(neuesProdukt(v)))}),ansehen=x=>zu(()=>x.art==='paket'?auf.spiel(x.g.id,x.n):auf.produkt(x.p.id));
 function tu(v){const S=auf.spiele(),P=auf.produkte();
  if(v.tat==='neuspiel')return zu(()=>auf.neuSpiel({name:v.name,...(v.bis||v.am?{bis:v.bis||v.am}:{})}));
  if(v.tat==='da'&&!v.spiel){const l=gibts(v,S,P);if(!l.length)return zu(()=>auf.neuProdukt(neuesProdukt(v)));return frage('Ist das ein neues Stück?',`${gehört(v)}. So etwas hast du schon.`,[neu(v),...l.slice(0,5).map(p=>({t:HUB.titel(p)+' ansehen',u:unter({art:'produkt',p}),f:()=>ansehen({art:'produkt',p})}))])}
  if(v.tat==='da')v.tat='';const{auto,liste}=suche(v,S,P);
  if(!v.tat){if(auto)return was(auto,v);if(liste.length)return frage('Was meinst du?',gehört(v)+'.',liste.map(x=>({t:name(x),u:unter(x),f:()=>was(x,v)})));return frage('Das habe ich nicht verstanden',gehört(v)+'. Sag am besten den Namen und was passiert ist.',[...(v.name?[neu(v)]:[]),{t:'Neues Gewinnspiel',f:()=>zu(()=>auf.neuSpiel({name:''}))}])}
  if(auto)return los(auto,v);
  const alle=liste.length?liste:suche({...v,q:[]},S,P).liste;
  frage(liste.length?v.q.length||v.spiel?'Welches meinst du?':'Was genau?':v.q.length?'Das finde ich nicht':'Dazu ist nichts offen',gehört(v)+(liste.length||!alle.length?'.':'. Ist es eins davon?'),[...alle.map(x=>({t:name(x),u:unter(x),f:()=>geht(x,v.tat,S,P)?los(x,v):ansehen(x)})),...(!liste.length&&v.name&&PRODUKTTAT.includes(v.tat)&&!v.spiel?[neu(v)]:[])])}
 // Eintrag ist klar, aber nicht, was damit ist
 function was(x,v){const S=auf.spiele(),P=auf.produkte(),l=(x.art==='paket'?PAKETTAT:PRODUKTTAT).filter(t=>geht(x,t,S,P)&&(t!=='zurueck'||x.art==='produkt')&&(t!=='nummer'||x.art==='paket'));frage(name(x),'Was ist damit?',[...l.map(t=>({t:HATNAME[t],f:()=>los(x,{...v,tat:t})})),{t:'Nur ansehen',f:()=>ansehen(x)}])}
 function los(x,v){const S=auf.spiele(),P=auf.produkte();
  if(x.art==='produkt'){const z=HUB.labelziel(x.p,S);if(z&&(['raus','label','nummer'].includes(v.tat)||v.tat==='zurueck'&&z.g.versand_art==='hersteller'))return los({art:'paket',...z},v);if(v.tat==='label')return zu(()=>foto('Jetzt Foto vom Label machen',HUB.titel(x.p),c=>auf.label(x.p,HUB.labelart(x.p),1,c)));
   const[teil,felder]=vorschlag(v,x.p,S);return zu(()=>auf.produkt(x.p.id,teil,felder))}
  const{g,n}=x,s=paketstand(g,n,P),wer=name(x);
  if(v.tat==='label')return zu(()=>foto('Jetzt Foto vom Label machen',wer,c=>auf.label(s.x.vonP||g,HUB.labelart2(g),s.x.vonP?1:n,c)));
  if(v.tat==='nummer')return zu(()=>auf.nummer(g.id,n,v.nr));
  if(v.tat==='gezogen')return zu(()=>{auf.spiel(g.id,n);auf.msg(auf.pc?'Trag den Gewinner unter „Bearbeiten“ ein.':'Den Gewinner trägst du am PC ein.')});
  if(['angeschrieben','bestaetigt'].includes(v.tat)){const k=v.tat==='bestaetigt'?'Bestätigt':'Angeschrieben';return karte(wer,`${s.x.gewinner.account||'Gewinner'}: „${k}“ mit heutigem Datum eintragen?`,null,'Eintragen',async()=>{await auf.schritt(g.id,n,k);auf.spiel(g.id,n);auf.msg(`„${k}“ eingetragen`)})}
  if(!g.versand_art)return zu(()=>{auf.spiel(g.id,n);auf.msg('Trag zuerst unter „Bearbeiten“ ein, wer verschickt.',true)});if(!s.her&&!s.da)return zu(()=>{auf.spiel(g.id,n);auf.msg('Hier gibt es noch keinen Gewinner.',true)});
  // Bei „Bestätigt“ trägt sich das Rückgabedatum schon von selbst ein. Ohne Label ist das nur eine Annahme, dann gilt der Tag, den er jetzt nennt
  const nurAnnahme=s.her&&!s.x.label&&s.am===s.x.schritte?.['Bestätigt'],tag=el('input',{type:'date','aria-label':'Datum'});tag.value=v.am||(nurAnnahme?'':s.am.slice(0,10))||HUB.heute();
  karte(wer,[HUB.bekommt(g,n,P)&&'Preis: '+HUB.bekommt(g,n,P),s.her?'Geht zurück an '+(g.gestellt||'den Hersteller'):'Geht an '+(s.x.gewinner.account||'den Gewinner')].filter(Boolean).join('. ')+'.',el('label',{},s.her?'Ware zurück am':'Verschickt am',tag),'Eintragen',async()=>{if(!tag.value)throw new Error('Bitte ein Datum eintragen.');await auf.schreibe(g.id,x=>paketRaus(x,n,tag.value));auf.spiel(g.id,n);
   const f=auf.spiele().find(y=>y.id===g.id),y=paketstand(f,n,auf.produkte()).x;if(!y.label&&!y.egal&&!auf.unterwegs?.(f,n))foto('Jetzt Foto vom Label machen','Eingetragen. Fehlt nur noch das Label für '+wer+'.',c=>auf.label(f,HUB.labelart2(f),n,c));else auf.msg('Eingetragen')})}
 function karte(titel,text,mehr,ja,f){const k=knopf(ja,async()=>{k.disabled=true;try{await f();d.close()}catch(e){k.disabled=false;auf.fehler(e)}},'p pri');box.replaceChildren(el('b',{},titel),mu(text),...(mehr?[mehr]:[]),k,knopf('Anders sagen',()=>eingabe()),knopf('Abbrechen',()=>d.close()))}
 eingabe();if(R&&!aus)hoere();else feld.focus();return{tu,verstehe}}
return{verstehe,suche,gibts,vorschlag,neuesProdukt,paketRaus,foto,oeffne}})();
