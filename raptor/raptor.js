// Setzt die Raptor aus Einzelteilen zusammen (Lack, Dekor, Felgen, Reifen, Nerfbars, Tieferlegung). Die Ebenen stecken gepackt in teile.bin, gebaut mit bau/teile.mjs
'use strict';
const RAPTOR=(()=>{
const FASSUNG='3',X0=326,Y0=210,B=784,H=526,LACK=['kvorn','khinten'],TEILE=[...LACK,'haube','deckel','sitz','rahmen','lenker'],CM=10/2.38,ZOLL=5.2;
// Beim Antippen einer Felge kommen Größe und Profil automatisch mit, danach frei umstellbar
const FELGE={serie:{groesse:'original',reifen:'gelaende'},dwt:{groesse:'original',reifen:'gelaende'},vbw:{groesse:'18',reifen:'strasse'},ss:{groesse:'18',reifen:'strasse'}};
// Größe: Reifen vorne und hinten außen in Zoll, dazu die Felgen
const GROESSE={original:[22,20,10,9],18:[18,18,10,10]};
const STD={haube:'#17181a',deckel:'#17181a',felge:'#0f1011',ring:'#0f1011',sitz:'#1f2022',rahmen:'#2a2b2d',rohr:'#17181a',netz:'#17181a',lenker:'#2e3034',naht:'#8a9096',grau_r700:'#303030',akzent_r700:'#494949',grau_mt07:'#303030',akzent_mt07:'#d4ec12'};
const DEKOR={ohne:'Ohne',streifen:'Streifen',splitter:'Splitter',riss:'Riss',linien:'Linien'};
// Ratuns zwei eigene Dekore. Sie sind privat: Ihre Bilder liegen verschlüsselt beim Handbuch und nie bei der App. Grund immer schwarz, einstellbar sind Grau und Akzent. Nur fürs Facelift geschnitten
const EIGENE={r700:'700R',mt07:'MT07'},eigene=()=>Object.keys(EIGENE).filter(k=>BUCH.dekore.includes(k)),eigen=k=>k.modell==='facelift'&&eigene().includes(k.dekor);
const LICHT={original:'Original',eigen:'LED lang',led:'LED kurz',dreieck:'LED Dreieck'},POLSTER={serie:'Serie',waben:'Waben',wabenlang:'Waben lang',karo:'Karo'};
// Yamaha-Zeichen und R auf dem Sitz. Für eine offizielle App hier auf false stellen und z-logo_naht aus teile.mjs nehmen
const LOGOS=true;
const voll=(b={},farbe)=>({modell:'facelift',felge:'serie',groesse:'original',reifen:'gelaende',tief:0,nerf:'original',licht:'eigen',polster:'serie',dekor:'ohne',d1:'#ffffff',d2:'#111214',...b,farben:{kvorn:b.farben?.seite||farbe,khinten:farbe,...STD,...b.farben}});

let V=null,holt=null;const M=new Map(),geholt={};
// Ein Paket ist Verzeichnis plus Bilder, siehe bau/teile.mjs
const lies=d=>{const n=new DataView(d).getUint32(0,true),v=JSON.parse(new TextDecoder().decode(new Uint8Array(d,4,n)));for(const k in v){v[k]=[d,4+n+v[k][0],...v[k].slice(1)];M.delete(k)}V={...V,...v}};
// Aus dem Netz, danach aus dem Gerätespeicher, damit der Baukasten auch in der Garage ohne Empfang geht
const lade=()=>holt||=(async()=>{let a=await DB.geraet('teile');if(a?.fassung!==FASSUNG){const r=await fetch('teile.bin?v='+FASSUNG);if(!r.ok)throw Error('Die Bilder der Raptor fehlen noch. Einmal kurz mit Internet öffnen.');a={fassung:FASSUNG,daten:await r.arrayBuffer()};DB.geraet('teile',a).catch(()=>{})}lies(a.daten)})().catch(e=>{holt=null;throw e instanceof TypeError?Error('Die Bilder der Raptor fehlen noch. Einmal kurz mit Internet öffnen.'):e});
async function ebene(n){if(!n||!V[n])return null;if(!M.has(n))M.set(n,(async()=>{const[D,a,l,x,y]=V[n],u=URL.createObjectURL(new Blob([D.slice(a,a+l)],{type:'image/webp'})),i=new Image();i.src=u;try{await i.decode();const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;c.getContext('2d').drawImage(i,0,0);return{c,x:X0+x/2,y:Y0+y/2}}finally{URL.revokeObjectURL(u)}})());return M.get(n)}

// Fehlt ein eigenes Dekor auf dem Gerät noch, steht die Raptor so lange ohne da
const ladeeigen=d=>geholt[d+BUCH.stand]||=(async()=>{const a=await BUCH.dekor(d);if(a)lies(a);return!!a})().catch(()=>false).then(ok=>{if(!ok)delete geholt[d+BUCH.stand];return ok});
// Dekore im Koordinatensystem der Zeichnung: [Pfad, Farbe 1 oder 2, Strichbreite oder 0 für Fläche, Versatz x, y, spitze Ecken]
const zuf=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const LINIE={facelift:{seite:'M596 412C640 404 672 372 700 354C735 334 800 334 870 350',heck:'M326 330C400 350 470 372 520 398C556 420 566 452 578 500',vorn:'M812 462C826 420 832 362 868 348C920 344 970 394 1024 428'},alt:{seite:'M516 398C590 404 640 392 690 350C730 322 780 318 850 366',heck:'M326 330C400 350 470 372 520 398C556 420 566 452 578 500',vorn:'M806 462C822 400 830 366 868 362C930 372 980 412 1036 446'}};
function muster(art,modell){const l=LINIE[modell],o=[],form=(P,x,y,w)=>{const c=Math.cos(w),s=Math.sin(w);return'M'+P.map(([a,b])=>`${(x+a*c-b*s).toFixed(1)} ${(y+a*s+b*c).toFixed(1)}`).join('L')+'Z'};
 if(art==='streifen')for(const k of['seite','heck','vorn']){const b=k==='seite'?15:k==='heck'?11:7;o.push([l[k],1,b],k==='vorn'?[l[k],2,b*.3,4,9]:[l[k],2,b*.3,2,14])}
 if(art==='splitter'){const r=zuf(77);for(let i=0;i<120;i++){const x=326+r()*720,y=300+r()*200,g=16+r()*44,w=(x<600?.42:x<760?-.62:.5)+(r()-.5)*.5;o.push([form([[-g,0],[g*.3,-g*(.18+r()*.2)],[g*.9,g*.05],[g*.1,g*(.12+r()*.2)]],x,y,w),i%3?1:2,0])}}
 if(art==='riss'){const r=zuf(modell==='alt'?41:12);for(const[x0,x1,y0,y1,w]of[[320,520,318,470,.36],[540,800,300,425,-.32],[800,1010,330,470,.55]])for(let i=0;i<70;i++){const x=x0+(x1-x0)*Math.pow(r(),1.5),y=y0+r()*(y1-y0),len=26+r()*70,h=1.2+r()*6,z=[];for(let k=0;k<=6;k++)z.push([len*k/6,-h*(.35+r()*.65)*Math.sin(Math.PI*(k+.4)/6.8)]);for(let k=6;k>=0;k--)z.push([len*k/6+r()*4,h*(.35+r()*.65)*Math.sin(Math.PI*(k+.4)/6.8)]);o.push([form(z,x,y,w),i%4?1:2,0])}}
 if(art==='linien')for(const[x,y,n]of[[330,372,14],[498,440,8],[570,366,26],[790,440,6],[862,400,14]])for(let i=0;i<n;i++)o.push([`M${x+i*12} ${y-60}l44 60l-44 60`,i%4===3?2:1,i%4===3?6:3.4,0,0,1]);
 return o}

// Zeichnet auf ein eigenes Bild. weite: Bildpunkte je Einheit, kasten: Ausschnitt [x,y,b,h]
// Akzentfarbe: die kräftige Farbe, von der auf der Zeichnung am meisten zu sehen ist. Schwarz, Weiß und Grau zählen nicht. Flächen in Promille des Bildes, gemessen mit bau/flaechen.mjs
const FLAECHE={facelift:{haube:6.3,deckel:6.4,sitz:27.2,rahmen:10.3,lenker:.6,ohne:[21.9,14.6,0,0],streifen:[12.7,8.2,12.5,3.2],splitter:[8.4,7.2,10.9,10.2],riss:[14.8,8.5,9.9,3.4],linien:[12.4,9,10.1,5.1]},alt:{haube:12.2,deckel:6,sitz:27.2,rahmen:11.2,lenker:.6,ohne:[29.2,14.5,0,0],streifen:[18.6,7.4,13.9,3.9],splitter:[10.9,7.2,14.4,11.5],riss:[19.3,10.2,10.1,4.2],linien:[16.6,8.9,12.3,6.1]},eigen:{r700:[12.3,5.5],mt07:[11.9,5.2]},naht:{serie:0,waben:1.6,wabenlang:1.4,karo:1.4},nerf:{original:[0,0],artrax:[11.7,5.2]},felge:{serie:[29.6,0],dwt:[14,14],vbw:[33.8,0],ss:[27.5,0]}};
function akzent(b,farbe){const k=voll(b,farbe),F=FLAECHE[k.modell]||FLAECHE.facelift,eig=eigen(k),[v,h,d1,d2]=eig?[0,0,0,0]:F[k.dekor]||F.ohne,[grau,ak]=eig?FLAECHE.eigen[k.dekor]:[0,0],[rohr,netz]=FLAECHE.nerf[k.nerf]||[0,0],[felge,ring]=FLAECHE.felge[k.felge]||[0,0],f=k.farben,G=[];
 for(const[x,n]of[[f.kvorn,v],[f.khinten,h],[k.d1,d1],[k.d2,d2],[f['akzent_'+k.dekor],ak],[f['grau_'+k.dekor],grau],[f.haube,eig?0:F.haube],[f.deckel,eig?0:F.deckel],[f.sitz,F.sitz],[f.rahmen,eig?2.6:F.rahmen],[f.lenker,F.lenker],[f.naht,FLAECHE.naht[k.polster]],[f.rohr,rohr],[f.netz,netz],[f.felge,felge],[f.ring,ring]]){if(!n||!/^#[0-9a-f]{6}$/i.test(x))continue;const a=rgb(x);if(Math.max(...a)-Math.min(...a)<56)continue;const[ton]=zuHsv(x),g=G.find(g=>Math.abs((g.ton-ton+540)%360-180)<16);if(!g)G.push({ton,n,x,best:n});else{g.n+=n;if(n>g.best){g.best=n;g.x=x}}}
 return G.sort((a,b)=>b.n-a.n)[0]?.x||f.kvorn}
async function male(b,farbe,weite=2,kasten=[X0,Y0,B,H]){await lade();const k=voll(b,farbe),eig=eigen(k)&&await ladeeigen(k.dekor),mo='r-'+k.modell,ko=eig?'d-'+k.dekor:mo,po=k.polster!=='serie'&&'z-'+k.polster,li=k.modell==='facelift'&&`l-${k.licht}_licht`,ne='n-'+k.nerf,fe='f-'+k.felge,[vorn,hinten,fv,fh]=GROESSE[k.groesse],rei=g=>`w-${k.reifen}${g}_licht`;
 const L={},alle=['s-schwinge_licht',ko+'_licht',li,...(po?[po+'_licht',po+'_naht','z-logo_naht']:[]),ne+'_licht',rei(vorn),rei(hinten),fe+'_licht',fe+'_text',...[...TEILE,'grau','hell','akzent'].map(t=>ko+'_'+t),ne+'_rohr',ne+'_netz',fe+'_felge',fe+'_ring'];await Promise.all(alle.map(async n=>L[n]=await ebene(n)));
 const neu=()=>{const c=document.createElement('canvas');c.width=Math.round(kasten[2]*weite);c.height=Math.round(kasten[3]*weite);return c.getContext('2d')},z=neu(),grund=c=>c.setTransform(weite,0,0,weite,-kasten[0]*weite,-kasten[1]*weite);
 // hilf ist so groß wie eine Ebene, damit das Einfärben unabhängig vom Ausschnitt bleibt
 const h=document.createElement('canvas'),hx=h.getContext('2d'),leg=(c,l)=>l&&c.drawImage(l.c,l.x,l.y,l.c.width/2,l.c.height/2);
 const teil=(n,f)=>{const l=L[n];if(!l)return;h.width=l.c.width;h.height=l.c.height;hx.drawImage(l.c,0,0);hx.globalCompositeOperation='source-in';hx.fillStyle=f;hx.fillRect(0,0,h.width,h.height);z.drawImage(h,l.x,l.y,h.width/2,h.height/2)};
 const dv=(22-vorn)*ZOLL,dh=(20-hinten)*ZOLL,yv=dv+k.tief*CM,yh=dh+k.tief*CM,s=(yv-yh)/538,sv=(yh+s*194-dh)/194;
 grund(z);z.transform(1,sv,0,1,0,dh-sv*446);leg(z,L['s-schwinge_licht']);
 grund(z);z.transform(1,s,0,1,0,yh-s*446);for(const t of TEILE)teil(ko+'_'+t,k.farben[t]);
 if(eig){const g=k.farben['grau_'+k.dekor];teil(ko+'_grau',g);teil(ko+'_hell',hex(rgb(g).map(v=>v*89/48)));teil(ko+'_akzent',k.farben['akzent_'+k.dekor])}
 else if(DEKOR[k.dekor]&&k.dekor!=='ohne'){const P=muster(k.dekor,k.modell);for(const t of LACK){const l=L[`${mo}_${t}`];h.width=l.c.width;h.height=l.c.height;for(const[p,f,w,x=0,y=0,spitz]of P){hx.setTransform(2,0,0,2,(x-l.x)*2,(y-l.y)*2);const q=new Path2D(p);if(w){hx.strokeStyle=k['d'+f];hx.lineWidth=w;hx.lineJoin='miter';hx.miterLimit=4;hx.stroke(q)}else{hx.fillStyle=k['d'+f];hx.fill(q)}}hx.setTransform(1,0,0,1,0,0);hx.globalCompositeOperation='destination-in';hx.drawImage(l.c,0,0);z.drawImage(h,l.x,l.y,h.width/2,h.height/2)}}
 leg(z,L[ko+'_licht']);if(li)leg(z,L[li]);if(po){leg(z,L[po+'_licht']);teil(po+'_naht',k.farben.naht);if(LOGOS)teil('z-logo_naht',k.farben.naht)}teil(ne+'_netz',k.farben.netz);teil(ne+'_rohr',k.farben.rohr);leg(z,L[ne+'_licht']);
 for(const[ab,gr,dy,x,y,ma,ra]of[[320,hinten,dh,446,621,fh/9,55],[720,vorn,dv,984,611,fv/10,62]]){z.save();grund(z);z.transform(1,0,0,1,0,dy);z.beginPath();z.rect(ab,Y0,400,540);z.clip();leg(z,L[rei(gr)]);z.beginPath();z.arc(x,y,ra*ma+1,0,7);z.strokeStyle='rgba(0,0,0,.45)';z.lineWidth=3;z.stroke();z.transform(ma,0,0,ma,x-ma*x,y-ma*y);teil(fe+'_felge',k.farben.felge);teil(fe+'_ring',k.farben.ring);leg(z,L[fe+'_licht']);leg(z,L[fe+'_text']);z.restore()}
 return z.canvas}

// Das fertige Bild der Startseite liegt im Gerätespeicher und steht beim nächsten Öffnen sofort da
const url={};async function bild(q){const x=quad(q),m=JSON.stringify([FASSUNG,2,x.farbe,x.bau||{},...(EIGENE[x.bau?.dekor]?[eigene().includes(x.bau.dekor)&&BUCH.stand]:[])]);if(url[q]?.m===m)return false;let a=await DB.geraet('raptorbild-'+q);if(a?.marke!==m){const c=await male(x.bau,x.farbe),l=await new Promise(ok=>c.toBlob(ok,'image/png'));a={marke:m,daten:await l.arrayBuffer()};DB.geraet('raptorbild-'+q,a).catch(()=>{})}
 const alt=url[q]?.u;url[q]={m,u:URL.createObjectURL(new Blob([a.daten],{type:'image/png'}))};if(alt)setTimeout(()=>URL.revokeObjectURL(alt),4000);return true}
return{male,bild,lade,voll,akzent,url:q=>url[q]?.u||'',FELGE,GROESSE,DEKOR,EIGENE,LICHT,POLSTER,eigene,eigen,STD}})();
