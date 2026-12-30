// Akzentfarbe aus dem eigenen Foto. Die Bilderkennung (MediaPipe mit DeepLab, Apache 2.0) läuft nur auf dem Gerät und wird erst geladen, wenn es ein Foto zu lesen gibt. Sie findet das Fahrzeug, Hintergrund, Personen und Autos zählen nicht mit
// Das Ergebnis bleibt auf dem Gerät (fotofarbe-<Fahrzeug>), jedes Gerät liest selbst: Beim Abgleich könnte es sonst eine Änderung vom anderen Gerät überschreiben. Eine Farbe, '' = keine gefunden, fehlt = noch nicht nachgesehen
'use strict';
const FOTOFARBE=(()=>{const NEON='#f3f960',V='?v=1';let werk=null;
const skript=u=>new Promise((ok,x)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{s.remove();x(Error('Bilderkennung nicht geladen'))};document.head.append(s)});
const lade=()=>werk||=(async()=>{if(!window.Vision)await skript('vision.js'+V);return Vision.ImageSegmenter.createFromOptions({wasmLoaderPath:'vision_wasm.js'+V,wasmBinaryPath:'vision_wasm.gz'+V},{baseOptions:{modelAssetPath:'deeplab.bin'+V,delegate:'CPU'},runningMode:'IMAGE',outputCategoryMask:true,outputConfidenceMasks:false})})().catch(e=>{werk=null;throw e});
// Fahrrad und Motorrad: Als eines von beiden erkennt das Modell auch Quads
const FAHRZEUG=new Set([2,14]);
async function maske(c){const g=await lade(),r=g.segment(c),m=r.categoryMask,a={w:m.width,h:m.height,m:m.getAsUint8Array().slice()};r.close();return a}
// Die kräftige Farbe, von der am Fahrzeug am meisten zu sehen ist. Schwarz, Weiß, Grau, Schmutz und Rost zählen nicht
function farbe(d,w,h,k){const T=Array.from({length:36},()=>[]);let n=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!FAHRZEUG.has(k.m[Math.floor(y*k.h/h)*k.w+Math.floor(x*k.w/w)]))continue;n++;const p=(y*w+x)*4,r=d[p],g=d[p+1],b=d[p+2],M=Math.max(r,g,b),c=M-Math.min(r,g,b);if(c<56||c/M<.45)continue;const ton=(M===r?((g-b)/c+6)%6:M===g?(b-r)/c+2:(r-g)/c+4)*60;if(ton>=12&&ton<58&&(M<165||c/M<.6))continue;T[Math.floor(ton/10)%36].push([c,r,g,b])}
 if(n<w*h*.03)return'';const um=i=>[...T[(i+35)%36],...T[i],...T[(i+1)%36]];let best=[];for(let i=0;i<36;i++){const u=um(i);if(u.length>best.length)best=u}if(best.length<n*.035)return'';
 best.sort((a,b)=>b[0]-a[0]);const o=best.slice(0,Math.max(1,Math.ceil(best.length*.35))),m=[1,2,3].map(i=>o.reduce((s,x)=>s+x[i],0)/o.length),M=Math.max(...m),K=Math.min(...m),s=Math.max(.72,1-K/M);
 // Im Schatten fotografierter Lack darf als Akzent leuchten: Ton bleibt, Helligkeit und Kraft werden angehoben
 return'#'+m.map(v=>Math.round(Math.max(M,225)*(1-s*(M-v)/(M-K))).toString(16).padStart(2,'0')).join('')}
async function lies(bild){const w=480,h=Math.round(480*(bild.naturalHeight||bild.height)/(bild.naturalWidth||bild.width)),c=document.createElement('canvas');c.width=w;c.height=h;const k=c.getContext('2d',{willReadFrequently:true});k.drawImage(bild,0,0,w,h);const m=await maske(c);return farbe(k.getImageData(0,0,w,h).data,w,h,m)}
return{NEON,lies,maske,farbe}})();
