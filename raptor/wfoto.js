// Ein Foto je Wartungseintrag, zum Beispiel vom Öl. Im Eintrag stehen nur Prüfsumme, Ausschnitt [Mitte x, Mitte y, Breite] als Anteil vom Foto und Höhe durch Breite.
// Das Bild liegt im Gerätespeicher (wfoto-<Eintrag>), geht verschlüsselt durch den Abgleich und mit in die Sicherung
'use strict';
const WF=(()=>{
const url={},mini={},frisch=new Set(),name=id=>'wfoto-'+id,klemm=(n,a,b)=>Math.min(b,Math.max(a,n));
const marke=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
const da=e=>!!e?.foto?.m&&url[e.id]?.m===e.foto.m,quer=f=>f.v<1,lage=f=>({'--x':f.a[0],'--y':f.a[1],'--b':f.a[2],'--v':f.v});
const vergiss=id=>{for(const t of[url,mini])if(t[id]){URL.revokeObjectURL(t[id].u);delete t[id]}ABGLEICH.vergiss(name(id))};
async function hole(e){if(!e?.foto)return'';if(da(e))return url[e.id].u;const b=await DB.geraet(name(e.id));if(b?.marke!==e.foto.m)return'';vergiss(e.id);url[e.id]={m:b.marke,u:URL.createObjectURL(new Blob([b.daten],{type:'image/jpeg'}))};return url[e.id].u}
// Was zu keinem Eintrag mehr gehört, verschwindet vom Gerät und aus dem Datenspeicher
async function putz(){const lebt=new Set(DB.alle('eintrag').filter(e=>e.foto).map(e=>e.id)),weg=[];for(const k of await DB.schluessel()){const m=/^(wfoto|wklein)-(.+)$/.exec(k);if(!m||lebt.has(m[2])||frisch.has(m[2]))continue;if(m[1]==='wfoto'){weg.push(k);vergiss(m[2])}await DB.loesche(k)}await ABGLEICH.entferne(weg)}
// Die Fotos, die oben auf einer Wartung stehen, liegen schon bereit. Die anderen kommen erst beim Ansehen
async function lade(){await putz();for(const p of DB.alle('plan'))await hole(stand(p).e[0])}

const kopf=e=>da(e)?el('button',{type:'button',class:'wfoto wbild'+(quer(e.foto)?' q':''),'aria-label':'Foto groß ansehen',onclick:()=>voll(e),stil:{...lage(e.foto),'background-image':`url(${url[e.id].u})`}}):null;

// Kleine Bilder für die Liste, einmal gerechnet und dann gemerkt. Eins nach dem anderen, damit das Handy nicht stockt
let reihe=Promise.resolve();
async function klein(e){const f=e.foto,key=f.m+f.a.join();if(mini[e.id]?.m===key)return mini[e.id].u;let k=await DB.geraet('wklein-'+e.id);if(k?.marke!==key){const b=await DB.geraet(name(e.id));if(b?.marke!==f.m)return'';const i=new Image(),u=URL.createObjectURL(new Blob([b.daten],{type:'image/jpeg'}));i.src=u;try{await i.decode();const W=i.naturalWidth,H=i.naturalHeight,w=Math.min(W,H*150/132,f.a[2]*W*1.05),h=w*132/150,c=el('canvas');c.width=150;c.height=132;c.getContext('2d').drawImage(i,klemm(f.a[0]*W-w/2,0,W-w),klemm(f.a[1]*H-h/2,0,H-h),w,h,0,0,150,132);const x=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.85));k={marke:key,daten:await x.arrayBuffer()}}finally{URL.revokeObjectURL(u)}await DB.geraet('wklein-'+e.id,k)}
 if(mini[e.id])URL.revokeObjectURL(mini[e.id].u);mini[e.id]={m:key,u:URL.createObjectURL(new Blob([k.daten],{type:'image/jpeg'}))};return mini[e.id].u}
function kl(e){if(!e.foto)return null;const i=el('i',{class:'wmini',role:'img','aria-label':'Foto ansehen',onclick:x=>{x.stopPropagation();voll(e)}}),k=mini[e.id],setz=u=>{if(u)i.style.backgroundImage=`url(${u})`;else i.remove()};if(k?.m===e.foto.m+e.foto.a.join())setz(k.u);else reihe=reihe.then(()=>klein(e)).then(setz,()=>i.remove());return i}

// Ein Fenster über den ganzen Bildschirm, oben rechts nur das X
function ganz(titel,zu,...k){const d=el('dialog',{class:'wvoll','aria-label':titel,tabindex:'-1',onclose:()=>{zu?.();ruhig.matches?d.remove():setTimeout(()=>d.remove(),220);auffrischen()}},k,el('button',{type:'button',class:'gzu','aria-label':'Schließen',onclick:()=>d.close()},'×'));document.body.append(d);d.showModal();d.focus();return d}
// Foto mit dem Finger schieben, mit zweien oder dem Mausrad zoomen. feld() sagt, welche Fläche es füllen soll, ganzes: nur hineinpassen statt füllen
function schieben(d,i,feld,ganzes){const W=i.naturalWidth,H=i.naturalHeight,F=new Map();let s=0,x=0,y=0;
 const zeig=()=>{const b=feld(),m=Math[ganzes?'min':'max'](b.w/W,b.h/H);if(!s){s=m;x=b.l+(b.w-W*s)/2;y=b.t+(b.h-H*s)/2}s=klemm(s,m,m*5);const w=W*s,h=H*s;x=w<=b.w+.5?b.l+(b.w-w)/2:klemm(x,b.l+b.w-w,b.l);y=h<=b.h+.5?b.t+(b.h-h)/2:klemm(y,b.t+b.h-h,b.t);i.style.transform=`translate(${x}px,${y}px) scale(${s})`};
 const zoom=(n,px,py)=>{const b=feld(),m=Math[ganzes?'min':'max'](b.w/W,b.h/H),t=klemm(n,m,m*5);x=px-(px-x)*t/s;y=py-(py-y)*t/s;s=t;zeig()},mitte=()=>{const l=[...F.values()];return[l.reduce((a,p)=>a+p.x,0)/l.length,l.reduce((a,p)=>a+p.y,0)/l.length,l.length>1?Math.hypot(l[0].x-l[1].x,l[0].y-l[1].y):0]};
 i.onpointerdown=e=>{e.preventDefault();try{i.setPointerCapture(e.pointerId)}catch{}if(F.size<2)F.set(e.pointerId,{x:e.clientX,y:e.clientY})};i.onpointermove=e=>{if(!F.has(e.pointerId))return;const a=mitte();F.set(e.pointerId,{x:e.clientX,y:e.clientY});const b=mitte();x+=b[0]-a[0];y+=b[1]-a[1];a[2]&&b[2]?zoom(s*b[2]/a[2],b[0],b[1]):zeig()};i.onpointerup=i.onpointercancel=e=>F.delete(e.pointerId);
 i.onwheel=e=>{e.preventDefault();zoom(s*Math.exp(-e.deltaY/500),e.clientX,e.clientY)};zeig();return{zeig,wo:()=>({s,x,y})}}
const voll=(...a)=>mach(async e=>{const u=await hole(e);if(!u)throw Error('Das Foto ist noch nicht auf diesem Gerät.');const i=el('img',{src:u,alt:'Foto zu '+titel(e),draggable:'false'});await i.decode();let g;const neu=()=>g?.zeig(),d=ganz('Foto',()=>removeEventListener('resize',neu),i);g=schieben(d,i,()=>({l:0,t:0,w:d.clientWidth,h:d.clientHeight}),true);addEventListener('resize',neu)})(...a);

const waehle=()=>new Promise(ok=>{const i=el('input',{type:'file',accept:'image/*',hidden:true,class:'wdatei'}),f=x=>{ok(x);i.remove()};i.onchange=()=>f(i.files[0]||null);i.oncancel=()=>f(null);document.body.append(i);i.click()});
async function fertig(q,W,H,a){const k=Math.min(1,1600/Math.max(W,H)),c=el('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);c.getContext('2d').drawImage(q,0,0,c.width,c.height);const daten=await SCHEIN.klein(c);return{daten,m:await marke(daten),a:a.map(n=>Math.round(n*1e4)/1e4),v:Math.round(c.height/c.width*1e4)/1e4}}
async function oeffne(f){const u=URL.createObjectURL(f),i=new Image();i.src=u;try{await i.decode();const k=Math.min(1,1600/Math.max(i.naturalWidth,i.naturalHeight)),c=el('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);const b=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.95)),z=el('img',{alt:'Dein Foto',draggable:'false'});z.src=URL.createObjectURL(b);await z.decode();return z}catch{throw Error('Dieses Bild lässt sich nicht öffnen.')}finally{URL.revokeObjectURL(u)}}

// Die Kamera mit dem Rahmen. Was darin liegt, steht später in der Wartung, gespeichert wird das ganze Foto. Liefert null, wenn abgebrochen wird
function aufnehmen(datei){return new Promise(ok=>{let erg=null,strom=null,aus=false,quer=false,bild=null,g=null;
 const v=el('video',{playsinline:true,muted:true,'aria-label':'Kamerabild'}),r=el('i',{class:'rahm'}),t=el('b',{class:'rtext'},'Hier positionieren'),los=el('button',{type:'button',class:'rlos','aria-label':'Foto machen',disabled:true}),gal=el('button',{type:'button',class:'rgal',onclick:mach(async()=>{const f=await waehle();if(f&&!aus)await einpassen(f)})},'Aus Fotos'),gut=knopf('Übernehmen',()=>{},{an:true});v.muted=true;gut.classList.add('rok');gut.hidden=true;
 const stopp=()=>{strom?.getTracks().forEach(x=>x.stop());strom=null},d=ganz('Foto machen',()=>{aus=true;stopp();removeEventListener('resize',neu);document.removeEventListener('visibilitychange',sicht);if(bild)URL.revokeObjectURL(bild.src);ok(erg)},v,r,t,los,gal,gut);
 const feld=()=>{const W=d.clientWidth,H=d.clientHeight,V=quer?4/3:172/150,l=W>H,w=Math.min(W*.86,480,(H-(l?230:330))*V),h=w/V,y=l?H/2+10:H*.47;return{l:(W-w)/2,t:y-h/2,w,h}};
 // Das Foto muss etwas über den Rahmen hinausreichen: In der Wartung läuft dieser Rand weich aus, und was im Rahmen liegt, bleibt ganz zu sehen
 const flaeche=()=>{const b=feld(),w=b.w/.86,h=b.h/.86;return{l:b.l-(w-b.w)/2,t:b.t-(h-b.h)/2,w,h}};
 const neu=()=>{const b=feld();for(const[k,n]of[['--fl',b.l],['--ft',b.t],['--fw',b.w],['--fh',b.h]])d.style.setProperty(k,n+'px');g?.zeig()};
 const start=async()=>{try{if(!navigator.mediaDevices)throw 0;const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1920},height:{ideal:1080}}});if(aus||bild)return s.getTracks().forEach(x=>x.stop());strom=s;v.srcObject=s;await v.play();quer=v.videoWidth>v.videoHeight;neu();los.disabled=false;t.textContent='Hier positionieren'}catch(e){if(aus||bild)return;stopp();los.hidden=r.hidden=true;t.textContent=e?.name==='NotAllowedError'?'Die Kamera ist nicht erlaubt':'Die Kamera geht gerade nicht'}};
 // Dreht sich das Handy, dreht sich auch das Kamerabild. Nach einer Unterbrechung startet die Kamera neu
 v.onresize=()=>{quer=v.videoWidth>v.videoHeight;neu()};const sicht=()=>{if(bild)return;if(document.hidden){stopp();los.disabled=true}else if(!strom)start()};
 los.onclick=mach(async()=>{if(los.disabled)return;los.disabled=true;try{const b=feld(),W=v.videoWidth,H=v.videoHeight,s=Math.max(d.clientWidth/W,d.clientHeight/H),l=(d.clientWidth-W*s)/2,o=(d.clientHeight-H*s)/2;erg=await fertig(v,W,H,[(b.l+b.w/2-l)/(W*s),(b.t+b.h/2-o)/(H*s),b.w/(W*s)]);d.close()}catch(e){los.disabled=false;throw e}});
 async function einpassen(f){const i=await oeffne(f);if(aus)return URL.revokeObjectURL(i.src);stopp();if(bild)URL.revokeObjectURL(bild.src);bild=i;quer=i.naturalWidth>i.naturalHeight;v.remove();los.remove();gal.remove();d.prepend(i);r.hidden=false;t.textContent='Foto in den Rahmen schieben';gut.hidden=false;neu();g=schieben(d,i,flaeche);
  gut.onclick=mach(async()=>{if(gut.disabled)return;gut.disabled=true;try{const b=feld(),{s,x,y}=g.wo(),W=i.naturalWidth,H=i.naturalHeight;erg=await fertig(i,W,H,[(b.l+b.w/2-x)/(W*s),(b.t+b.h/2-y)/(H*s),b.w/(W*s)]);d.close()}catch(e){gut.disabled=false;throw e}})}
 addEventListener('resize',neu);document.addEventListener('visibilitychange',sicht);neu();if(datei){los.hidden=gal.hidden=true;v.hidden=true;bild=null;einpassen(datei).catch(e=>{msg(e.message,true);d.close()})}else start()})}
// Am PC gleich die Dateiauswahl, dort hängt meist keine Kamera, mit der man ein Teil fotografiert
const machen=async()=>{if(!WF.nurdatei)return aufnehmen();const f=await waehle();return f?aufnehmen(f):null};

// Die Zeile im Formular. Ein Foto ist immer freiwillig
function feld(e,was='von der Packung'){let neu=null,weg=false,u='';const b=el('button',{type:'button',class:'li wfz'}),hat=()=>neu||!weg&&e?.foto,setz=x=>{if(u)URL.revokeObjectURL(u);u=x?URL.createObjectURL(new Blob([x.daten],{type:'image/jpeg'})):''};
 const zeig=()=>{const f=hat(),k=el('i',{class:'wbild'});if(f){for(const[n,w]of Object.entries(lage(f)))k.style.setProperty(n,w);if(neu)k.style.backgroundImage=`url(${u})`;else hole(e).then(x=>{if(x)k.style.backgroundImage=`url(${x})`})}else k.append(vomText('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13" r="3.500"/></svg>'));b.replaceChildren(k,el('span',{},el('b',{},f?'Foto ist dabei':'Foto hinzufügen'),el('small',{},f?'antippen zum Ändern':'freiwillig, zum Beispiel '+was)))};
 const nimm=mach(async()=>{const x=await machen();if(!x)return;neu=x;weg=false;setz(x);zeig()});
 b.onclick=()=>{if(!hat())return nimm();const d=fenster('Foto',el('div',{class:'kr voll'},knopf('Entfernen',()=>{neu=null;weg=true;setz();zeig();d.close()},{rot:true}),knopf('Neues Foto',()=>{d.close();nimm()},{an:true})))};zeig();return{b,stand:()=>({neu,weg})}}
// Erst das Bild, dann der Eintrag: So zeigt nie ein Eintrag auf ein Foto, das es nicht gibt
async function sichere(g,f){const{neu,weg}=f.stand(),alt=g.id&&DB.hol(g.id)?.foto;let x;if(neu){const id=g.id||`eintrag-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`;frisch.add(id);try{await DB.geraet(name(id),{marke:neu.m,daten:neu.daten});vergiss(id);x=await DB.sichere({...g,id,foto:{m:neu.m,a:neu.a,v:neu.v}})}finally{frisch.delete(id)}}else{const{foto,...r}=g;x=await DB.sichere(alt&&!weg?{...r,foto:alt}:r)}await lade();return x}

// Sicherung: Die Datei zum Mitnehmen enthält auch die Fotos. Beim Laden zählt nur, was zur Prüfsumme passt
const b64=b=>{b=new Uint8Array(b);let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)};
async function mitfotos(text){const j=JSON.parse(text),f={};for(const e of DB.alle('eintrag'))if(e.foto){const b=await DB.geraet(name(e.id));if(b?.marke===e.foto.m)f[e.id]=b64(b.daten)}if(Object.keys(f).length)j.fotos=f;return JSON.stringify(j)}
async function zurueck(j){for(const e of j.daten){const t=e.art==='eintrag'&&!e.geloescht&&e.foto&&j.fotos?.[e.id];if(typeof t!=='string')continue;const x=Uint8Array.from(atob(t),c=>c.charCodeAt(0));if(await marke(x)!==e.foto.m)continue;frisch.add(e.id);await DB.geraet(name(e.id),{marke:e.foto.m,daten:x.buffer});vergiss(e.id)}}
const zurueckfertig=()=>frisch.clear();
// Am PC liegt jedes Foto einmal neben den Sicherungen in OneDrive
async function ablegen(){const fort=new Set(await DB.geraet('wfotoab')||[]),n=fort.size;for(const e of DB.alle('eintrag')){if(!e.foto||fort.has(e.foto.m))continue;const b=await DB.geraet(name(e.id));if(b?.marke!==e.foto.m)continue;const r=await fetch('sicherung/'+b.marke,{method:'POST',headers:{'content-type':'image/jpeg'},body:b.daten});if(r.status!==204)break;fort.add(b.marke)}if(fort.size!==n)await DB.geraet('wfotoab',[...fort])}
return{lade,kopf,kl,voll,feld,sichere,mitfotos,zurueck,zurueckfertig,ablegen,aufnehmen,nurdatei:location.hostname==='127.0.0.1'}})();
