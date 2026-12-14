// Compare a Figma text census against localhost. Load in the page: eval(await (await fetch('/scripts/compare-figma.js')).text())
// Figma record: "x,y,w|Wsize/lh|ls|#color|U|text"   (W = L/R/M/S/B weight initial)
window.__hex=(c)=>{ const m=c.match(/[\d.]+/g); if(!m) return c; const h=v=>(+v).toString(16).padStart(2,'0'); let s='#'+h(m[0])+h(m[1])+h(m[2]); if(m[3]!=null&&+m[3]<1) s+='@'+(+m[3]).toFixed(2); return s; };
window.__load=async(sc,mode,w,h)=>{ document.querySelectorAll('iframe.__c').forEach(f=>f.remove()); const f=document.createElement('iframe'); f.className='__c'; f.style.cssText=`position:fixed;left:0;top:0;width:${w||1440}px;height:${h||934}px;border:0;z-index:-1;visibility:hidden`; f.src='/v5-pos-type.html?mode='+(mode||'qa')+'&embed&device=tablet&sc='+sc+'&t='+Date.now(); document.body.appendChild(f); await new Promise(r=>f.onload=r); await new Promise(r=>setTimeout(r,900)); f.contentDocument.querySelectorAll('*').forEach(e=>e.style.animation='none'); return f.contentDocument; };
window.__dom=(d)=>{ const app=d.getElementById('app'), A=app.getBoundingClientRect(); const out=[];
  const w=d.createTreeWalker(app,NodeFilter.SHOW_TEXT); let n; while(n=w.nextNode()){ const t=n.textContent.trim(); if(!t) continue; const el=n.parentElement; const s=d.defaultView.getComputedStyle(el); if(s.visibility==='hidden'||el.closest('[hidden]')||el.closest('.proto')) continue; const rg=d.createRange(); rg.selectNodeContents(n); const r=rg.getBoundingClientRect(); if(!r.width) continue;
    const lhpx=s.lineHeight==='normal'?r.height:parseFloat(s.lineHeight); const y=r.y+(r.height-lhpx)/2;
    out.push({t, x:Math.round(r.x-A.x), y:Math.round(y-A.y), w:Math.round(r.width), fw:+s.fontWeight, fs:parseFloat(s.fontSize), lh:s.lineHeight==='normal'?'n':+parseFloat(s.lineHeight).toFixed(1), ls:s.letterSpacing==='normal'?0:+parseFloat(s.letterSpacing).toFixed(2), c:__hex(s.color), op:+s.opacity, up:s.textTransform==='uppercase', cls:typeof el.className==='string'?el.className:el.tagName}); }
  for(const i of app.querySelectorAll('input')){ const s=d.defaultView.getComputedStyle(i); const ps=d.defaultView.getComputedStyle(i,'::placeholder'); const r=i.getBoundingClientRect(); if(!r.width) continue; const ph=!i.value; const st=ph?ps:s; const lh=parseFloat(s.lineHeight)||20;
    out.push({t:i.value||i.placeholder, x:Math.round(r.x-A.x+parseFloat(s.paddingLeft)+parseFloat(s.borderLeftWidth)), y:Math.round(r.y-A.y+(r.height-lh)/2), w:0, fw:+st.fontWeight, fs:parseFloat(s.fontSize), lh:+lh.toFixed(1), ls:0, c:__hex(st.color), op:1, up:false, cls:'input'}); }
  return out; };
window.__cmp=(fig,dom,tol=1)=>{ const W={L:300,R:400,M:500,S:600,B:700}; const used=new Set(); const rep=[];
  for(const line of fig){ const [pos,font,ls,col,up,...rest]=line.split('|'); const ch=rest.join('|'); const [x,y,w]=pos.split(',').map(Number); const fw=W[font[0]]; const [fs,lh]=font.slice(1).split('/');
    const key=ch.toLowerCase().slice(0,14);
    const cands=dom.map((d,i)=>[d,i]).filter(([d,i])=>!used.has(i)&&(d.t.toLowerCase().startsWith(key.slice(0,Math.min(key.length,d.t.length)))||key.startsWith(d.t.toLowerCase().slice(0,14))));
    if(!cands.length){ rep.push('MISSING in DOM: '+ch); continue; }
    cands.sort((a,b)=>Math.hypot(a[0].x-x,a[0].y-y)-Math.hypot(b[0].x-x,b[0].y-y)); const [d,i]=cands[0]; used.add(i);
    const diffs=[]; if(Math.abs(d.x-x)>4) diffs.push(`x ${d.x}→${x}`); if(Math.abs(d.y-y)>tol) diffs.push(`y ${d.y}→${y}`);
    if(d.fw!==fw) diffs.push(`weight ${d.fw}→${fw}`); if(Math.abs(d.fs-+fs)>.1) diffs.push(`size ${d.fs}→${fs}`); if(lh!=='a'&&lh!=='mix'&&d.lh!=='n'&&Math.abs(d.lh-+lh)>.2) diffs.push(`lh ${d.lh}→${lh}`); if(ls!=='mix'&&Math.abs(d.ls-+ls)>.05) diffs.push(`ls ${d.ls}→${ls}`);
    const dc=d.c+(d.op<1?' op'+d.op:''); if(dc!==col) diffs.push(`color ${dc}→${col}`); if(!!up!==d.up && ch!==ch.toUpperCase()) diffs.push(`case ${d.up?'UP':'none'}→${up?'UP':'none'}`);
    if(diffs.length) rep.push(`[${d.cls.slice(0,24)}] "${ch.slice(0,22)}": `+diffs.join(', ')); }
  return rep; };
'compare loaded';
