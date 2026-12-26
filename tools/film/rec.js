// the recorder: the game on a hand-pumped clock, one picture every 1/30 s, and its own sound made off line in step with it.
// const V=await require('./rec.js')(R,{dir,secs,fps}); await V.start(); await V.run(seconds, frame=>...); await V.end();
const fs=require('fs');
module.exports=async(R,{dir,secs=20,fps=30,q=93})=>{ fs.mkdirSync(dir,{recursive:true}); const {p,draw}=R; let n=0; const cdp=await p.context().newCDPSession(p);
 const V={ get n(){ return n; },
  async start({music}={}){
   await p.evaluate(({secs,music})=>{ const O=window.OfflineAudioContext, ac=new O(2,Math.ceil(44100*secs),44100), P=OfflineAudioContext.prototype, B=Object.getPrototypeOf(P); window.__ac=ac; window.__sus=t=>P.suspend.call(ac,t); window.__res=()=>P.resume.call(ac);
     Object.defineProperty(ac,'state',{get:()=>'running'}); ac.resume=async()=>{}; ac.suspend=async()=>{}; ac.close=async()=>{}; Object.defineProperty(ac,'onstatechange',{set(){},get(){return null;}}); window.AudioContext=window.webkitAudioContext=function(){ return ac; };
     // timers follow the pumped clock from here on
     const T=[]; let id=1e6; const st=window.setTimeout, si=window.setInterval, ct=window.clearTimeout, ci=window.clearInterval; window.__rst=st; window.setTimeout=(f,ms=0,...a)=>{ T.push({id:++id,t:__now+Math.max(0,ms||0),f,a}); return id; }; window.setInterval=(f,ms=0,...a)=>{ T.push({id:++id,t:__now+Math.max(1,ms),f,a,every:Math.max(1,ms)}); return id; }; window.clearTimeout=i=>{ const k=T.findIndex(q=>q.id===i); if(k>=0) T.splice(k,1); else ct(i); }; window.clearInterval=i=>{ const k=T.findIndex(q=>q.id===i); if(k>=0) T.splice(k,1); else ci(i); };
     const pm=window.__pump; window.__pump=(ms=1000/60)=>{ const r=pm(ms); for(const q of T.filter(q=>q.t<=__now)){ const k=T.indexOf(q); if(k<0) continue; if(q.every) q.t+=q.every; else T.splice(k,1); try{ typeof q.f==='function'&&q.f(...q.a); }catch(e){ console.error(e); } } return r; };
     __tennis.sfx.init(); },{secs:secs+0.5,music});
   for(let i=0;i<14;i++){ await p.waitForTimeout(250); await p.evaluate(()=>new Promise(ok=>__rst(ok,0))); }      // (the recordings are fetched and decoded)
   await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate',{playbackRate:0});
   await p.evaluate(()=>{ window.__done=0; const p0=__sus(0); window.__buf=__ac.startRendering(); return p0.then(()=>{}); }); await draw(false); },
  // one picture: two steps of 1/60 s, everything that is animated by the style sheet moved on by as much
  async frame(){ await p.evaluate(({n,fps})=>{ const k=60/fps; for(let i=0;i<k-1;i++) __pump(1000/60); window.__draw=true; __pump(1000/60); window.__draw=false; const g=document.querySelector('#gl').getContext('webgl2'); g&&g.finish(); for(const a of document.getAnimations()){ try{ const e=a.effect&&a.effect.getComputedTiming(), t=(+a.currentTime||0)+1000/fps; if(e&&e.endTime!==Infinity&&t>=e.endTime) a.finish(); else a.currentTime=t; }catch(e){} } },{n,fps});
   await p.screenshot({path:`${dir}/${String(n).padStart(4,'0')}.jpg`,type:'jpeg',quality:q,timeout:100000}); n++;
   await p.evaluate(({n,fps})=>{ const t=Math.floor(n/fps*44100/128)*128/44100; const s=__sus(t); __res(); return s.then(()=>{}); },{n,fps}); },
  async run(s,f){ const m=Math.round(s*fps); for(let i=0;i<m;i++){ if(f&&await f(i/fps,i)===false) break; await V.frame(); } },
  async end(){ await p.evaluate(()=>{ __res(); }); const d=await p.evaluate(async()=>{ const b=await __buf, a=b.getChannelData(0), c=b.getChannelData(1), I=new Int16Array(a.length*2); let pk=0; for(let i=0;i<a.length;i++){ pk=Math.max(pk,Math.abs(a[i])); I[2*i]=Math.max(-1,Math.min(1,a[i]))*32767; I[2*i+1]=Math.max(-1,Math.min(1,c[i]))*32767; } let s=''; const u=new Uint8Array(I.buffer); for(let i=0;i<u.length;i+=8192) s+=String.fromCharCode(...u.subarray(i,i+8192)); return {pk,w:btoa(s)}; });
   let D=Buffer.from(d.w,'base64'); D=D.subarray(0,Math.floor(n/fps*44100)*4); const h=Buffer.alloc(44); h.write('RIFF',0); h.writeUInt32LE(36+D.length,4); h.write('WAVEfmt ',8); h.writeUInt32LE(16,16); h.writeUInt16LE(1,20); h.writeUInt16LE(2,22); h.writeUInt32LE(44100,24); h.writeUInt32LE(176400,28); h.writeUInt16LE(4,32); h.writeUInt16LE(16,34); h.write('data',36); h.writeUInt32LE(D.length,40); fs.writeFileSync(`${dir}/sound.wav`,Buffer.concat([h,D])); return {frames:n,peak:+d.pk.toFixed(2)}; } };
 return V; };
