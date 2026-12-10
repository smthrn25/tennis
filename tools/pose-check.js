// Pose check (run with Playwright: node tools/pose-check.js <dir with pkgs/ for the three.js CDN files>) - sweeps every pose kind
// through its swing and reports anatomically impossible arms (hand behind the back, elbow folded too far, upper
// arm pushed back, arm crossing behind the body, elbow inside the chest) and limbs or the racket going through
// the torso, head or thighs. Expects the game served at http://localhost:8765/.
// Anatomical check of the procedural skeleton: sweep every pose kind over its whole swing and flag
//  - a hand behind the back (torso frame), an elbow folded past ~150 deg, the upper arm pushed back past the
//    shoulder's extension limit, and forearm / racket / hand passing through the torso, head or thighs.
const { chromium } = require('playwright'); const fs=require('fs');
const S=process.argv[2], P=S+'/pkgs';
(async () => {
  const b = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const ctx = await b.newContext({ viewport:{width:600,height:300} });
  await ctx.route('https://cdn.jsdelivr.net/**', r => { const u=r.request().url(); const f=u.includes('peerjs')?P+'/peerjs-1.5.5/package/dist/peerjs.min.js':P+'/three-0.187.0/package/'+(u.split('three@0.187.0/')[1]||('build/'+u.split('/').pop())); r.fulfill({body:fs.readFileSync(f),contentType:'application/javascript'}); });
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('PAGEERROR', e.message));
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1200);
  await p.evaluate(()=>{ document.querySelectorAll('.screen').forEach(x=>x.classList.remove('on')); document.getElementById('scAI').classList.add('on'); });
  await p.click('#goAI'); await p.waitForTimeout(2500);
  const res = await p.evaluate(()=>{
    const T=window.__tennis, S=T.S, me=S.players[0]; S.phase='inPlay'; S.ball.act=false; T.L.paused = true;
    const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y,d:a.d-b.d}), add=(a,b,k=1)=>({x:a.x+b.x*k,y:a.y+b.y*k,d:a.d+b.d*k}), dot=(a,b)=>a.x*b.x+a.y*b.y+a.d*b.d;
    const len=a=>Math.sqrt(dot(a,a)), nrm=a=>{const l=len(a)||1;return{x:a.x/l,y:a.y/l,d:a.d/l};}, cross=(a,b)=>({x:a.y*b.d-a.d*b.y,y:a.d*b.x-a.x*b.d,d:a.x*b.y-a.y*b.x});
    const segDist=(p,a,b)=>{const ab=sub(b,a);const t=Math.max(0,Math.min(1,dot(sub(p,a),ab)/(dot(ab,ab)||1)));return len(sub(p,add(a,ab,t)));};
    const segSeg=(a,b,c,d)=>{let m=1e9;for(let i=0;i<=10;i++){const q=add(a,sub(b,a),i/10);m=Math.min(m,segDist(q,c,d));}for(let i=0;i<=10;i++){const q=add(c,sub(d,c),i/10);m=Math.min(m,segDist(q,a,b));}return m;};
    const check=(sk)=>{
      const v=[]; const shC={x:(sk.shL.x+sk.shR.x)/2,y:(sk.shL.y+sk.shR.y)/2,d:(sk.shL.d+sk.shR.d)/2};
      const up=nrm(sub(sk.neck,sk.pel)), lat=nrm(sub(sk.shR,sk.shL)), fwd=nrm(cross(lat,up));   // fwd = body front (x right, y up, d forward)
      const f2 = fwd;   // cross(right, up) is the body's front, also when the body is turned round
      const chest=add(shC,up,-0.12), belly=add(sk.pel,up,0.06);
      for (const [s,sh,el,h] of [['L',sk.shL,sk.elL,sk.hL],['R',sk.shR,sk.elR,sk.hR]]) {
        const ua=sub(el,sh), fa=sub(h,el);
        const flex = 180 - Math.acos(Math.max(-1,Math.min(1,dot(nrm(ua),nrm(sub(sh,el))) * -1 * -1))) * 180/Math.PI;
        const elbowAngle = Math.acos(Math.max(-1,Math.min(1,dot(nrm(sub(sh,el)),nrm(sub(h,el))))))*180/Math.PI;   // 180 = straight
        if (elbowAngle < 32) v.push(`${s}肘折${Math.round(180-elbowAngle)}°`);
        const back = -dot(nrm(ua), f2);  // upper arm pointing behind the torso
        if (back > 0.82 && nrm(ua).y < 0.45) v.push(`${s}上臂後扳${Math.round(Math.asin(Math.min(1,back))*180/Math.PI)}°`);
        const hb = dot(sub(h,chest), f2);  // hand in front (+) / behind (-) the torso's middle
        const lim = s==='L' ? -0.06 : -0.3;
        if (hb < lim && Math.abs(dot(sub(h,chest),lat)) < 0.34 && h.y < sh.y - 0.12) v.push(`${s}手在背後${Math.round(-hb*100)}cm`);
        // forearm through the torso (capsule chest..belly r 0.12)
        const dFa = segSeg(el,h,chest,belly); if (dFa < 0.09) v.push(`${s}前臂穿身體${Math.round((0.12-dFa)*100)}cm`);
        const dUa = segSeg(add(sh,ua,0.35),el,chest,belly); if (dUa < 0.08) v.push(`${s}上臂穿身體`);
        if (segDist(sk.head,el,h) < 0.08) v.push(`${s}前臂穿頭`);
        { const re=sub(el,chest), ea=dot(re,lat), ef=dot(re,f2); if (Math.abs(ea) < 0.2 && ef < 0.13 && ef > -0.13 && Math.abs(dot(re,up)) < 0.3) v.push(`${s}肘埋進胸口`); }
        // an arm reaching to the other side must cross in front of the chest, never behind the back
        for (const q of [el, add(el,fa,0.5)]) { const rq=sub(q,chest), a=dot(rq,lat)*(s==='R'?-1:1), f=dot(rq,f2); if (a > 0.04 && f < 0.02 && q.y < sh.y + 0.05) { v.push(`${s}臂繞到背後`); break; } }
      }
      // racket: grip to the tip
      const tip=add(sk.grip,sk.dir,0.68), thr=add(sk.grip,sk.dir,0.25);
      const dr = segSeg(thr,tip,chest,belly); if (dr < 0.1) v.push(`拍穿身體${Math.round((0.13-dr)*100)}cm`);
      if (segDist(sk.head,thr,tip) < 0.1) v.push('拍穿頭');
      if (sk.ps.k !== 'tw') for (const [hp,kn] of [[sk.hipL,sk.knL],[sk.hipR,sk.knR]]) if (segSeg(thr,tip,hp,kn) < 0.07) { v.push('拍穿大腿'); break; }   // a tweener goes between the legs on purpose
      return v;
    };
    const kinds=['fh','bh','vfh','vbh','sv','oh','js','tw','tnt','tn2','tn3','brk','thr','pick'];
    const out={};
    const run=(label,setup)=>{ const agg={};
      for (let u=0; u<=2.6; u+=0.05) { setup(u); const sk=T.dbg.skel(me,1); for (const x of check(sk)) { const k=x.replace(/\d+/g,'#'); (agg[k]=agg[k]||{n:0,us:[],ex:x}); agg[k].n++; agg[k].us.push(+u.toFixed(2)); } }
      out[label]=Object.values(agg).map(a=>`${a.ex} @u ${a.us[0]}–${a.us[a.us.length-1]} (${a.n})`); };
    for (const oneH of [false,true]) for (const k of kinds) {
      if (oneH && !['bh','vbh'].includes(k)) continue;
      for (const t of (k==='fh'||k==='bh') ? ['drive','flat','slice','lob','drop'] : ['drive'])
        run(`${k}${oneH?'(1H)':''}${t!=='drive'?'/'+t:''}`, u=>{ me.oneH=oneH; me.emo=null; me.mv=0; me.prep=0;
          if (['tnt','tn2','tn3','brk','thr'].includes(k)) { me.sw=null; me.emo={k: k.startsWith('tn')?'tnt':k, v: k==='tn2'?1:k==='tn3'?2:0, t:u/2.6*({tnt:1.6,brk:1.9,thr:2.2}[k.startsWith('tn')?'tnt':k]), hit:true}; }
          else if (k==='pick') { me.sw=null; me.pick={t:u/1.3*0.55}; }
          else me.sw = u<=1 ? {kind:k,type:t,t:10*Math.pow(Math.max(u,1e-4),1/1.5),tc:10,hit:false,th:0,amp:1,noHit:true} : {kind:k,type:t,t:1+0.26*(1-Math.pow(1-Math.min(1,u-1),1/1.6)),tc:0.5,hit:true,th:1,amp:1,noHit:true}; });
    }
    me.pick=null; me.emo=null; me.sw=null; me.oneH=null;
    // running at several speeds, forward and sideways
    for (const [lab,vbx,vbd,mv] of [['run前3',0,1,3],['run前6',0,1,6],['run側3',1,0,3],['run後2',0,-1,2]]) run(lab, u=>{ me.sw=null; me.mv=mv; me.vbx=vbx; me.vbd=vbd; me.run=u*2.4; });
    me.mv=0;
    return out;
  });
  let total=0; for (const k in res) { if (res[k].length) { console.log(k.padEnd(14), res[k].join(' | ')); total+=res[k].length; } }
  console.log('kinds with problems:', Object.values(res).filter(x=>x.length).length, '/', Object.keys(res).length);
  await b.close();
})();
