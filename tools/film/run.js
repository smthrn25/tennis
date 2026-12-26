// the game in the test browser with the usual tools (go, draw, shot, match, until, bare); usage: const R=await require('./run.js')({w,h,dpr,ls,q})
module.exports=async(o={})=>{ const L=await require('./pump.js')(Object.assign({w:852,h:393,dpr:1,goto:false,q:o.q||'',ls:Object.assign({light:'night',surface:'hard',cam:'behind',cine:'0',name:'',hl:'0'},o.ls||{})},o.o||{},o.dpr?{dpr:o.dpr}:{},o.w?{w:o.w,h:o.h}:{})); const {p,url}=L;
 const logs=[]; p.on('console',m=>{ if(['error','warning'].includes(m.type())) logs.push(m.text().slice(0,900)); });
 await p.goto(url,{waitUntil:'domcontentloaded'}); await L.ready();
 const go=(n=1)=>p.evaluate(n=>{ for(let i=0;i<n;i++) __pump(); },n), draw=v=>p.evaluate(v=>{ const T=__tennis; if(!window.__rd){ window.__rd=T.post.render; T.post.render=function(...a){ if(window.__draw) __rd.apply(T.post,a); }; } window.__draw=v; },v);
 const shot=async (f,ms)=>{ await draw(true); if(ms) await p.evaluate(ms=>{ __pump(ms); },ms); else await go(1); await p.evaluate(()=>{ const g=document.querySelector('#gl').getContext('webgl2'); g&&g.finish(); }); await draw(false); await p.screenshot({path:f,timeout:100000}); }; await draw(false);
 const match=async(id='zed',c={surface:'hard',format:'fast4'})=>{ await p.evaluate(([id,c])=>{ __tennis.rivalMatch(id,c); __tennis.enterGame(); },[id,c]); for(let i=0;i<24;i++){ await go(8); await p.waitForTimeout(60); if(await p.evaluate(()=>document.body.classList.contains('ingame'))&&i>8) break; } await p.evaluate(()=>{ if(__tennis.show3.on) __tennis.show3.stop(true); }); await go(150); };
 const until=(fn,max=9000)=>p.evaluate(([f,max])=>{ const T=__tennis,S=T.S,t=new Function('T','S','B','P','w','return ('+f+')'); for(let i=0;i<max;i++){ __pump(); const S=T.S,P=S.players[S.local]; if(t(T,S,S.ball,P,P.sw)) return i; } return -1; },[fn,max]);
 const bare=()=>p.addStyleTag({content:'body>*:not(#gl){opacity:0!important} #gl{opacity:1!important}'});
 return Object.assign(L,{go,draw,shot,match,bare,until,logs}); };
