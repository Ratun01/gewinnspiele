// Label-Scanner: findet das Blatt auf dem Foto, zieht es gerade, hellt es auf und macht eine PDF daraus.
// Alles passiert auf dem Gerät. Dieselbe Datei liegt in Gewinnspiel-Archiv (PC) und Gewinnspiel-Handy/app, immer beide ändern.
'use strict';
const SCAN=(()=>{
const leinwand=(b,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(b));c.height=Math.max(1,Math.round(h));return c},weite=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),hell=(d,i)=>.299*d[i]+.587*d[i+1]+.114*d[i+2];
const flaeche=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0))/2;
// Helligkeitsgrenze, die helles Papier und dunklen Untergrund am besten trennt (Otsu)
function grenze(g){const h=new Array(256).fill(0);for(const v of g)h[v]++;let ges=0,s=0,n=0,best=-1,t=0,unten=0,oben=0;for(let i=0;i<256;i++)ges+=i*h[i];
 for(let i=0;i<256;i++){n+=h[i];if(!n)continue;const m=g.length-n;if(!m)break;s+=i*h[i];const a=s/n,b=(ges-s)/m,w=n*m*(a-b)**2;if(w>best){best=w;t=i;unten=a;oben=b}}return{t,abstand:oben-unten}}
function huelle(p){p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const halb=l=>{const r=[];for(const q of l){while(r.length>1){const[a,b]=r.slice(-2);if((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0])>0)break;r.pop()}r.push(q)}r.pop();return r};return[...halb(p),...halb([...p].reverse())]}
// Äußerste Punkte des Blatts je Zeile und Spalte
function umriss(marke,welche,b,h){const o=[];for(let y=0;y<h;y++){let l=-1,r=-1;for(let u=0;u<b;u++)if(marke[y*b+u]===welche){if(l<0)l=u;r=u}if(l>=0)o.push([l,y+.5],[r+1,y+.5])}for(let u=0;u<b;u++){let l=-1,r=-1;for(let y=0;y<h;y++)if(marke[y*b+u]===welche){if(l<0)l=y;r=y}if(l>=0)o.push([u+.5,l],[u+.5,r+1])}return o}
// Jede Blattkante als ausgleichende Gerade durch ihre Randpunkte, die Ecken sind die Schnittpunkte. null, wenn das nicht aufgeht
function kanten(p,punkte){const linien=[];for(let i=0;i<4;i++){let[ax,ay]=p[i],[bx,by]=p[(i+1)%4];const lang=weite(p[i],p[(i+1)%4]);let dx=(bx-ax)/lang,dy=(by-ay)/lang;
  for(const band of[.025*lang+1,2,1.2]){const nah=punkte.filter(([x,y])=>{const t=((x-ax)*dx+(y-ay)*dy)/lang;return t>.06&&t<.94&&Math.abs((x-ax)*dy-(y-ay)*dx)<band});if(nah.length<lang*.3)break;let mx=0,my=0,xx=0,xy=0,yy=0;for(const[x,y]of nah){mx+=x;my+=y}mx/=nah.length;my/=nah.length;for(const[x,y]of nah){xx+=(x-mx)**2;xy+=(x-mx)*(y-my);yy+=(y-my)**2}
   const w=Math.atan2(2*xy,xx-yy)/2;let ex=Math.cos(w),ey=Math.sin(w);if(ex*dx+ey*dy<0){ex=-ex;ey=-ey}dx=ex;dy=ey;const t=(p[i][0]-mx)*dx+(p[i][1]-my)*dy;ax=mx+t*dx;ay=my+t*dy}linien.push([ax,ay,dx,dy])}
 const q=[];for(let i=0;i<4;i++){const[ax,ay,ux,uy]=linien[(i+3)%4],[cx,cy,vx,vy]=linien[i],n=ux*vy-uy*vx;if(Math.abs(n)<.3)return null;const t=((cx-ax)*vy-(cy-ay)*vx)/n,z=[ax+t*ux,ay+t*uy];if(weite(z,p[i])>25)return null;q.push(z)}return q}
// Die vier Ecken des Blatts in Bildpunkten des Originals, oder null, wenn kein klarer Blattrand zu sehen ist
function ecken(bild){const k=Math.min(1,480/Math.max(bild.width,bild.height)),c=leinwand(bild.width*k,bild.height*k),b=c.width,h=c.height,x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(bild,0,0,b,h);
 const d=x.getImageData(0,0,b,h).data,g=new Uint8Array(b*h);for(let i=0;i<g.length;i++)g[i]=hell(d,i*4);
 const{t,abstand}=grenze(g);if(abstand<45)return null;
 const marke=new Int32Array(b*h),stapel=[];let nr=0,gross=0,welche=0;
 for(let i=0;i<g.length;i++){if(marke[i]||g[i]<=t)continue;let n=0;marke[i]=++nr;stapel.push(i);while(stapel.length){const j=stapel.pop(),u=j%b;n++;for(const q of[u?j-1:-1,u<b-1?j+1:-1,j-b,j+b])if(q>=0&&q<g.length&&!marke[q]&&g[q]>t){marke[q]=nr;stapel.push(q)}}if(n>gross){gross=n;welche=nr}}
 if(gross<b*h*.08)return null;
 const rand=[];for(let y=0;y<h;y++){let l=-1,r=-1;for(let u=0;u<b;u++)if(marke[y*b+u]===welche){if(l<0)l=u;r=u}if(l>=0)rand.push([l,y],[r+1,y],[l,y+1],[r+1,y+1])}
 let p=huelle(rand);const voll=flaeche(p);if(gross/voll<.6||p.length<4)return null;
 // Das größte Viereck in der Hülle: je Diagonale die fernste Ecke auf beiden Seiten
 {let best=0,q=null;for(let i=0;i<p.length;i++)for(let j=i+2;j<p.length;j++){const a=p[i],c=p[j],f=z=>Math.abs((c[0]-a[0])*(z[1]-a[1])-(c[1]-a[1])*(z[0]-a[0]));let k=-1,l=-1;for(let n=i+1;n<j;n++)if(k<0||f(p[n])>f(p[k]))k=n;for(let n=j+1;n<p.length+i;n++){const m=n%p.length;if(l<0||f(p[m])>f(p[l]))l=m}if(k<0||l<0)continue;const w=f(p[k])+f(p[l]);if(w>best){best=w;q=[a,p[k],c,p[l]]}}if(!q)return null;p=q}
 if(flaeche(p)/voll<.9)return null;
 // Füllt das Blatt schon das ganze Bild (Bildschirmfoto, eingescanntes Blatt), gibt es nichts zu schneiden
 if(flaeche(p)>b*h*.97)return null;
 p=kanten(p,umriss(marke,welche,b,h))||p;
 const mx=p.reduce((s,q)=>s+q[0],0)/4,my=p.reduce((s,q)=>s+q[1],0)/4;p.sort((a,q)=>Math.atan2(a[1]-my,a[0]-mx)-Math.atan2(q[1]-my,q[0]-mx));const los=p.reduce((m,q,i)=>q[0]+q[1]<p[m][0]+p[m][1]?i:m,0);p=[...p.slice(los),...p.slice(0,los)];
 const lang=p.map((q,i)=>weite(q,p[(i+1)%4]));if(Math.min(...lang)<Math.max(b,h)*.12||Math.max(lang[0]/lang[2],lang[2]/lang[0],lang[1]/lang[3],lang[3]/lang[1])>1.8)return null;
 return p.map(q=>[q[0]/b*bild.width,q[1]/h*bild.height])}
// Abbildung vom geraden Blatt zurück ins Foto (8 Unbekannte, Gauß)
function abbildung(b,h,p){const z=[[0,0],[b,0],[b,h],[0,h]],m=[];z.forEach(([u,v],i)=>{const[x,y]=p[i];m.push([u,v,1,0,0,0,-u*x,-v*x,x],[0,0,0,u,v,1,-u*y,-v*y,y])});
 for(let i=0;i<8;i++){let s=i;for(let j=i+1;j<8;j++)if(Math.abs(m[j][i])>Math.abs(m[s][i]))s=j;[m[i],m[s]]=[m[s],m[i]];for(let j=0;j<8;j++)if(j!==i){const f=m[j][i]/m[i][i];for(let k=i;k<9;k++)m[j][k]-=f*m[i][k]}}return m.map((z,i)=>z[8]/z[i])}
function gerade(bild,p){let b=Math.max(weite(p[0],p[1]),weite(p[3],p[2])),h=Math.max(weite(p[1],p[2]),weite(p[0],p[3]));const A=Math.SQRT2,v=Math.max(b,h)/Math.min(b,h);
 if(Math.abs(v/A-1)<.07)b>h?h=b/A:b=h/A; // fast DIN: dann ist es ein DIN-Blatt, das leicht schräg aufgenommen wurde
 const k=Math.min(1.5,2300/Math.max(b,h));b=Math.round(b*k);h=Math.round(h*k);
 const q=leinwand(bild.width,bild.height),qx=q.getContext('2d',{willReadFrequently:true});qx.drawImage(bild,0,0);const s=qx.getImageData(0,0,q.width,q.height).data,B=q.width,H=q.height,c=leinwand(b,h),x=c.getContext('2d'),aus=x.createImageData(b,h),d=aus.data,[a1,a2,a3,a4,a5,a6,a7,a8]=abbildung(b,h,p);
 for(let y=0,i=0;y<h;y++)for(let u=0;u<b;u++,i+=4){const n=a7*u+a8*y+1,fx=Math.min(B-1.001,Math.max(0,(a1*u+a2*y+a3)/n)),fy=Math.min(H-1.001,Math.max(0,(a4*u+a5*y+a6)/n)),ix=fx|0,iy=fy|0,r=fx-ix,t=fy-iy,j=(iy*B+ix)*4;
  for(let f=0;f<3;f++)d[i+f]=(s[j+f]*(1-r)+s[j+4+f]*r)*(1-t)+(s[j+B*4+f]*(1-r)+s[j+B*4+4+f]*r)*t;d[i+3]=255}
 q.width=q.height=1;klar(d,b,h);saum(d,b,h);x.putImageData(aus,0,0);return c}
// Schatten und Farbstich raus: Je Feld ist das Papier das Hellste, daran wird alles gemessen
function klar(d,b,h){const F=Math.max(24,Math.round(Math.max(b,h)/28)),nx=Math.ceil(b/F),ny=Math.ceil(h/F),feld=new Float32Array(nx*ny),farbe=[[],[],[]];
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const l=[];for(let v=y*F;v<Math.min(h,(y+1)*F);v+=3)for(let u=x*F;u<Math.min(b,(x+1)*F);u+=3){const i=(v*b+u)*4;l.push([hell(d,i),i])}l.sort((p,q)=>p[0]-q[0]);const[w,i]=l[Math.floor(l.length*.85)];feld[y*nx+x]=w;for(let f=0;f<3;f++)farbe[f].push(d[i+f])}
 const mitte=l=>[...l].sort((p,q)=>p-q)[l.length>>1],m=mitte(feld),rgb=farbe.map(mitte),grau=.299*rgb[0]+.587*rgb[1]+.114*rgb[2],stich=rgb.map(w=>grau/Math.max(1,w));for(let i=0;i<feld.length;i++)feld[i]=Math.max(feld[i],m*.7);
 for(let y=0,i=0;y<h;y++){const v=Math.min(ny-1,Math.max(0,y/F-.5)),v0=v|0,v1=Math.min(ny-1,v0+1),t=v-v0;for(let x=0;x<b;x++,i+=4){const u=Math.min(nx-1,Math.max(0,x/F-.5)),u0=u|0,u1=Math.min(nx-1,u0+1),r=u-u0,w=(feld[v0*nx+u0]*(1-r)+feld[v0*nx+u1]*r)*(1-t)+(feld[v1*nx+u0]*(1-r)+feld[v1*nx+u1]*r)*t;
  for(let f=0;f<3;f++)d[i+f]=Math.max(0,Math.min(255,(d[i+f]*stich[f]/w-.2)/.72*255))}}}
// Schmale dunkle Streifen vom Untergrund am Rand weiß machen, höchstens 2,5 % tief
function saum(d,b,h){const weg=(n,lang,stelle)=>{const tief=Math.round(lang*.025);for(let i=0;i<n;i++){let k=0;while(k<tief&&hell(d,stelle(i,k))<150)k++;if(k)for(let j=0;j<Math.min(tief,k+4);j++){const s=stelle(i,j);d[s]=d[s+1]=d[s+2]=255}}};
 weg(h,b,(i,k)=>(i*b+k)*4);weg(h,b,(i,k)=>(i*b+b-1-k)*4);weg(b,h,(i,k)=>(k*b+i)*4);weg(b,h,(i,k)=>((h-1-k)*b+i)*4)}
// Foto als Leinwand, höchstens 3200 Punkte lang
async function lies(datei){const b=await createImageBitmap(datei),k=Math.min(1,3200/Math.max(b.width,b.height)),c=leinwand(b.width*k,b.height*k),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(b,0,0,c.width,c.height);b.close();return c}
function kleiner(c,max){const k=max/Math.max(c.width,c.height);if(k>=1)return c;const z=leinwand(c.width*k,c.height*k),x=z.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,z.width,z.height);return z}
// Liefert {scan, ganz}: scan ist das gerade Blatt oder null, ganz das unveränderte Foto
async function scanne(datei){const foto=await lies(datei),p=ecken(foto);return{scan:p&&gerade(foto,p),ganz:kleiner(foto,2400),ecken:p}}
// Eine Seite, das Bild füllt sie aus, die lange Seite ist so lang wie bei A4
async function pdf(c){const jpg=new Uint8Array(await(await new Promise((ok,nein)=>c.toBlob(r=>r?ok(r):nein(new Error('Das Bild ließ sich nicht speichern.')),'image/jpeg',.85))).arrayBuffer()),k=841.89/Math.max(c.width,c.height),b=(c.width*k).toFixed(2),h=(c.height*k).toFixed(2),inhalt=`q ${b} 0 0 ${h} 0 0 cm /B Do Q`,teile=[],stellen=[];let n=0;
 const dazu=x=>{const u=typeof x==='string'?Uint8Array.from(x,z=>z.charCodeAt(0)):x;teile.push(u);n+=u.length},obj=(i,...x)=>{stellen[i]=n;dazu(`${i} 0 obj\n`);x.forEach(dazu);dazu('\nendobj\n')};
 dazu('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,'<</Type/Pages/Kids[3 0 R]/Count 1>>');obj(3,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${b} ${h}]/Resources<</XObject<</B 4 0 R>>>>/Contents 5 0 R>>`);
 obj(4,`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`,jpg,'\nendstream');obj(5,`<</Length ${inhalt.length}>>\nstream\n${inhalt}\nendstream`);
 const x=n;dazu('xref\n0 6\n0000000000 65535 f \n'+[1,2,3,4,5].map(i=>String(stellen[i]).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF\n`);return new Blob(teile,{type:'application/pdf'})}
// Zeigt den Scan vor dem Ablegen. Liefert das gewählte Bild oder null. neu: öffnet die Kamera noch einmal (nur am Handy)
function frage({scan,ganz},neu){return new Promise(fertig=>{let jetzt=scan||ganz,antwort=null;const c=leinwand(1,1),t=el('b',{}),u=el('p',{class:'h-mu'}),k=(t,f,art='')=>el('button',{type:'button',class:'btn '+art,onclick:f},t),
  zeig=()=>{const v=kleiner(jetzt,1400);c.width=v.width;c.height=v.height;c.getContext('2d').drawImage(v,0,0);t.textContent=jetzt===scan?'Passt der Scan?':scan?'Das ganze Foto':'Kein Blattrand erkannt';u.textContent=jetzt===scan?'Das Blatt ist ausgeschnitten und gerade gezogen.':scan?'Unverändert, nur als PDF.':'Das ganze Foto wird als PDF abgelegt. Auf dunklem Untergrund klappt das Ausschneiden am besten.';w&&(w.textContent=jetzt===scan?'Ganzes Foto nehmen':'Zugeschnitten nehmen')},
  w=scan&&k('',()=>{jetzt=jetzt===scan?ganz:scan;zeig()}),d=el('dialog',{class:'scan','aria-label':'Scan prüfen'},el('div',{class:'scanbild'},c),el('div',{class:'scanwahl'},t,u,k('Passt, ablegen',()=>{antwort=jetzt;d.close()},'p pri'),w,neu&&k('Neu fotografieren',()=>{d.close();neu()}),k('Abbrechen',()=>d.close())));
  d.onclose=()=>{d.remove();fertig(antwort)};zeig();document.body.append(d);d.showModal()})}
// Normales Foto ohne Scanner, nur kleiner gerechnet
const foto=async datei=>{const c=kleiner(await lies(datei),2000);return new Promise((ok,nein)=>c.toBlob(b=>b?ok(b):nein(new Error('Das Bild ließ sich nicht speichern.')),'image/jpeg',.85))};
return{scanne,frage,pdf,foto}})();
