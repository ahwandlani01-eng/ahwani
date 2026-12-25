/* لابردنی پشتەوە لە پاشەکانە کار دەکات (Web Worker)، تا پەڕەکە نەوەستێت.
   Runs on the visitor's own device; no photo is uploaded anywhere. */
importScripts("ai/ort.wasm.min.js");
const mk=(w,h)=>new OffscreenCanvas(w,h);
let ses,wait;const model=()=>wait??=boot().catch(e=>{wait=null;throw e});
async function boot(){
  ort.env.wasm.numThreads=self.crossOriginIsolated?Math.max(1,Math.min(4,(navigator.hardwareConcurrency||2)-1)):1;ort.env.wasm.wasmPaths=new URL("ai/",location.href).href;
  let got=0;const parts=await Promise.all(["a","b"].map(async i=>{const r=await fetch("ai/model-"+i+".bin");if(!r.ok)throw Error("model "+r.status);
    const count=new TransformStream({transform(c,t){got+=c.length;postMessage({load:Math.min(99,Math.round(got/269769))});t.enqueue(c)}});
    return new Uint8Array(await new Response(r.body.pipeThrough(count).pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())}));
  const all=new Uint8Array(parts[0].length+parts[1].length);all.set(parts[0]);all.set(parts[1],parts[0].length);
  return ses=await ort.InferenceSession.create(all,{executionProviders:["wasm"]})}
async function aiMask(src){const s=await model(),Z=320,c=mk(Z,Z),x=c.getContext("2d");x.imageSmoothingQuality="high";x.fillStyle="#fff";x.fillRect(0,0,Z,Z);x.drawImage(src,0,0,Z,Z);
  const d=x.getImageData(0,0,Z,Z).data,f=new Float32Array(3*Z*Z);let mx=1;for(let i=0;i<d.length;i++)if(i%4<3&&d[i]>mx)mx=d[i];
  const M=[.485,.456,.406],D=[.229,.224,.225],run=async gm=>{for(let i=0;i<Z*Z;i++)for(let k=0;k<3;k++)f[k*Z*Z+i]=((d[i*4+k]/mx)**gm-M[k])/D[k];
    const o=(await s.run({[s.inputNames[0]]:new ort.Tensor("float32",f,[1,3,Z,Z])}))[s.outputNames[0]].data.slice(0,Z*Z);
    let lo=1e9,hi=-1e9;for(const v of o){if(v<lo)lo=v;if(v>hi)hi=v}return o.map(v=>(v-lo)/(hi-lo||1))};
  let o=await run(1);
  /* جاری دووەم بە تاریکتر، بۆ ئەوەی بەشە سپییەکان ون نەبن */
  const q2=await run(3);o=o.map((v,i)=>(v+q2[i])/2);
  const m=x.createImageData(Z,Z);for(let i=0;i<Z*Z;i++){m.data[i*4]=255*o[i];m.data[i*4+3]=255}x.putImageData(m,0,0);
  const w=src.width,h=src.height,b=mk(w,h),y=b.getContext("2d");y.imageSmoothingQuality="high";y.drawImage(c,0,0,w,h);
  const q=y.getImageData(0,0,w,h).data,p=new Float32Array(w*h);for(let i=0;i<p.length;i++)p[i]=q[i*4]/255;
  const g=guided(src,p,w,h),a=new Uint8ClampedArray(w*h);for(let i=0;i<a.length;i++)a[i]=255*(g[i]-.1)/.25;return biggest(fill(a,g,w,h),w,h)}
/* کونی ناو پێڵاوی سپی پڕ دەکاتەوە، بەڵام کونی ڕاستەقینە (وەک نێوان قەیتان) ناگرێت */
function fill(a,g,w,h){const n=w*h,seen=new Uint8Array(n),st=new Int32Array(n),low=i=>g[i]<.085;
  const walk=i0=>{const o=[];let k=0;st[k++]=i0;seen[i0]=1;while(k){const p=st[--k],x=p%w;o.push(p);for(const q of[x?p-1:-1,x<w-1?p+1:-1,p-w,p+w])if(q>=0&&q<n&&!seen[q]&&low(q)){seen[q]=1;st[k++]=q}}return o};
  for(let x=0;x<w;x++)for(const i of[x,n-w+x])if(!seen[i]&&low(i))walk(i);for(let y=0;y<h;y++)for(const i of[y*w,y*w+w-1])if(!seen[i]&&low(i))walk(i);
  const out=seen.slice();for(let i=0;i<n;i++)if(!seen[i]&&low(i)){const o=walk(i);let m=0;for(const p of o)m+=g[p];if(m/o.length<.03)for(const p of o)out[p]=1}
  /* ناوەوە = دوور لە پشتەوە */
  const R=Math.max(3,Math.round(w/200)),b=box(Float32Array.from(out),w,h,R);for(let i=0;i<n;i++)if(!out[i]&&b[i]<.02)a[i]=255;return a}
/* لێوارەکان بەپێی خودی وێنەکە ورد دەکاتەوە (guided filter) */
function box(a,w,h,r){const o=new Float32Array(a.length),t=new Float32Array(a.length);
  for(let y=0;y<h;y++){let s=0,n=0;for(let x=-r;x<w;x++){if(x+r<w){s+=a[y*w+x+r];n++}if(x-r-1>=0){s-=a[y*w+x-r-1];n--}if(x>=0)t[y*w+x]=s/n}}
  for(let x=0;x<w;x++){let s=0,n=0;for(let y=-r;y<h;y++){if(y+r<h){s+=t[(y+r)*w+x];n++}if(y-r-1>=0){s-=t[(y-r-1)*w+x];n--}if(y>=0)o[y*w+x]=s/n}}return o}
function guided(src,p,w,h){const d=src.getContext("2d").getImageData(0,0,w,h).data,n=w*h,I=new Float32Array(n),R=Math.max(3,Math.round(w/130));for(let i=0;i<n;i++)I[i]=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255;
  const mi=box(I,w,h,R),mp=box(p,w,h,R),ip=box(I.map((v,i)=>v*p[i]),w,h,R),ii=box(I.map(v=>v*v),w,h,R),A=new Float32Array(n),B=new Float32Array(n);
  for(let i=0;i<n;i++){A[i]=(ip[i]-mi[i]*mp[i])/(ii[i]-mi[i]*mi[i]+.0008);B[i]=mp[i]-A[i]*mi[i]}
  const a=box(A,w,h,R),b=box(B,w,h,R);return I.map((v,i)=>a[i]*v+b[i])}
/* تەنها پارچە گەورەکان دەهێڵێتەوە */
function biggest(a,w,h){const L=new Int32Array(w*h),st=new Int32Array(w*h),sz=[0];for(let i=0;i<a.length;i++){if(a[i]<60||L[i])continue;const id=sz.length;let n=0,c=0;st[n++]=i;L[i]=id;
  while(n){const p=st[--n],x=p%w;c++;for(const q of[x?p-1:-1,x<w-1?p+1:-1,p-w,p+w])if(q>=0&&q<a.length&&!L[q]&&a[q]>=60){L[q]=id;st[n++]=q}}sz.push(c)}
  const m=Math.max(...sz)*.12,R=2,keep=new Uint8Array(w*h);for(let i=0;i<a.length;i++)if(L[i]&&sz[L[i]]>=m)keep[i]=1;
  for(let i=0;i<a.length;i++)if(!keep[i]&&a[i]){let ok=0;const x=i%w,y=i/w|0;for(let v=-R;v<=R&&!ok;v++)for(let u=-R;u<=R;u++){const X=x+u,Y=y+v;if(X>=0&&Y>=0&&X<w&&Y<h&&keep[Y*w+X]){ok=1;break}}if(!ok)a[i]=0}return a}

let R=[];
onmessage=async e=>{const m=e.data;try{
  if(m.warm){await model();return}
  if(m.reset){R=[];return}
  if(m.blob){const b=await createImageBitmap(m.blob),w=b.width,h=b.height,c=mk(w,h),x=c.getContext("2d",{willReadFrequently:true});x.drawImage(b,0,0);b.close();
    const a=await aiMask(c),d=x.getImageData(0,0,w,h);let x0=w,x1=0,y0=h,y1=0,n=0;for(let i=0;i<a.length;i++){d.data[i*4+3]=a[i];if(a[i]>60){n++;const X=i%w,Y=i/w|0;if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y}}
    x.putImageData(d,0,0);const ok=n>w*h*.01;R[m.i]={ok,n,x0,y0,w:x1-x0+1,h:y1-y0+1,png:await c.convertToBlob({type:"image/png"}),W:w};postMessage({done:m.i,ok,job:m.job});return}
  if(m.finish){/* هەموو گۆشەکان بە یەک قەبارە و لە ناوەڕاست */
    /* گۆشەیەک کە زۆر لە دراوسێکانی جیاواز بێت هەڵەیە: جێی بە نزیکترین گۆشە پڕ دەکرێتەوە */
    const med=a=>a.sort((p,q)=>p-q)[a.length>>1]||0,g0=R.filter(r=>r&&r.ok),mx=med(g0.map(r=>r.x0+r.w/2)),my=med(g0.map(r=>r.y0+r.h/2)),L=R.length,bad=R.map((r,i)=>{if(!r||!r.ok)return true;const nb=[-2,-1,1,2].map(d=>R[(i+d+L)%L]).filter(q=>q&&q.ok).map(q=>q.n),a=med(nb);return a&&(r.n<a*.55||r.n>a*1.9)||Math.hypot(r.x0+r.w/2-mx,r.y0+r.h/2-my)>r.W*.3});bad.forEach((b,i)=>{if(b&&R[i])R[i].ok=false});
    const W=m.size,good=R.filter(r=>r&&r.ok),s=good.map(r=>Math.max(r.w,r.h)).sort((a,b)=>a-b),big=s[Math.floor(s.length*.95)]||1,k=W*.92/big,out=[];
    for(let i=0;i<R.length;i++){const r=R[i];if(!r||!r.ok){out.push(null);continue}const c=mk(W,W),x=c.getContext("2d"),b=await createImageBitmap(r.png),q=Math.min(k,W*.98/Math.max(r.w,r.h));x.imageSmoothingQuality="high";x.drawImage(b,r.x0,r.y0,r.w,r.h,(W-r.w*q)/2,(W-r.h*q)/2,r.w*q,r.h*q);b.close();out.push(await c.convertToBlob({type:"image/webp",quality:.9}))}
    postMessage({frames:out,job:m.job});R=[]}
 }catch(x){postMessage({error:String(x&&x.message||x),job:m.job})}};
