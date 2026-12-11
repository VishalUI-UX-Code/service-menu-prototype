// DOM → compact tree for Figma. Run in the prototype page (window.__cap()).
window.__cap = function(){
  const app=document.getElementById('app'), A=app.getBoundingClientRect();
  const R=v=>Math.round(v*10)/10;
  const col=c=>{ const m=c&&c.match(/rgba?\(([^)]+)\)/); if(!m) return null; const p=m[1].split(/[ ,/]+/).filter(Boolean).map(Number); const a=p.length>3?p[3]:1; if(a===0) return null;
    return p.slice(0,3).map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')+(a<1?Math.round(a*255).toString(16).padStart(2,'0'):''); };
  const fontKey=cs=>{ const f=cs.fontFamily; const w=+cs.fontWeight; return (/DM Mono/.test(f)?'M':/DM Sans/.test(f)?'D':'S')+Math.round(w/100); };
  const icons={};
  function inter(r,c){ const x=Math.max(r.left,c.left), y=Math.max(r.top,c.top), x2=Math.min(r.right,c.right), y2=Math.min(r.bottom,c.bottom); return x2>x&&y2>y; }
  function walk(el, origin, clip){
    const out=[];
    for(const n of el.childNodes){
      if(n.nodeType===3){
        const t=n.textContent; if(!t.trim()) continue;
        const rg=document.createRange(); rg.selectNodeContents(n); const rs=[...rg.getClientRects()]; if(!rs.length) continue;
        const b=rg.getBoundingClientRect(); if(!inter(b,clip)) continue;
        const cs=getComputedStyle(el); const lh=cs.lineHeight==='normal'?null:parseFloat(cs.lineHeight);
        const lines=rs.filter(r=>r.width>0).length;
        let txt=t.replace(/\s+/g,' '); if(cs.textTransform==='uppercase') txt=txt.toUpperCase();
        // keep leading/trailing spaces: the range rect includes them, so positions stay correct
        const h=lh&&lines<=1?lh:b.height; const y=lh&&lines<=1? b.top+(b.height-lh)/2 : b.top;
        const o={f:fontKey(cs),s:parseFloat(cs.fontSize),c:col(cs.color)}; if(lh) o.lh=lh; const ls=parseFloat(cs.letterSpacing); if(ls) o.ls=R(ls); if(cs.fontStyle==='italic') o.it=1;
        if(lines>1) o.w=1;
        out.push(['t',R(b.left-origin.x),R(y-origin.y),R(b.width),R(h),o,txt]);
        continue;
      }
      if(n.nodeType!==1) continue;
      const cs=getComputedStyle(n); if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0) continue;
      const r=n.getBoundingClientRect(); if(r.width===0&&r.height===0&&n.tagName!=='svg') continue;
      if(!inter(r,clip) && cs.position!=='absolute') { continue; }
      if(n.tagName==='svg'){
        const k=n.dataset.i||('svg'+Object.keys(icons).length); if(!icons[k]) icons[k]=n.outerHTML.replace(/ data-i="[^"]*"/,'');
        out.push(['i',R(r.left-origin.x),R(r.top-origin.y),R(r.width),R(r.height),{c:col(cs.color),k}]); continue;
      }
      if(n.tagName==='INPUT'){
        const ph=!n.value; const ps=ph?getComputedStyle(n,'::placeholder'):cs;
        const node=frameOf(n,cs,r,origin);
        const ch=[]; const txt=n.value||n.placeholder; 
        if(txt){ const pl=parseFloat(cs.paddingLeft)+parseFloat(cs.borderLeftWidth); const lh=parseFloat(cs.lineHeight)||Math.round(parseFloat(cs.fontSize)*1.3);
          const o={f:fontKey(cs),s:parseFloat(cs.fontSize),c:col(ps.color),lh};
          ch.push(['t',R(pl),R((r.height-lh)/2),0,R(lh),o,txt]); }
        if(node){ node[6]=ch; out.push(node);} else out.push(...ch.map(c=>{c[1]+=r.left-origin.x;c[2]+=r.top-origin.y;return c;}));
        continue;
      }
      const node=frameOf(n,cs,r,origin);
      const clipsSelf=/(hidden|auto|scroll|clip)/.test(cs.overflow+cs.overflowX+cs.overflowY);
      const nclip = clipsSelf ? {left:Math.max(clip.left,r.left),top:Math.max(clip.top,r.top),right:Math.min(clip.right,r.right),bottom:Math.min(clip.bottom,r.bottom)} : clip;
      if(node){ node[6]=walk(n,{x:r.left,y:r.top},nclip); out.push(node); }
      else out.push(...walk(n,origin,nclip));
    }
    return out;
  }
  function frameOf(n,cs,r,origin){
    const o={}; const bg=col(cs.backgroundColor); if(bg) o.b=bg;
    const sw=['Top','Right','Bottom','Left'].map(s=>parseFloat(cs['border'+s+'Width'])||0);
    const sc=['Top','Right','Bottom','Left'].map(s=>col(cs['border'+s+'Color']));
    if(sw.some((w,i)=>w&&sc[i])){ const i=sw.findIndex((w,j)=>w&&sc[j]); o.s=[sw.map((w,j)=>sc[j]?R(w):0),sc[i]]; }
    if(cs.outlineStyle!=='none' && parseFloat(cs.outlineWidth)>0 && col(cs.outlineColor) && parseFloat(cs.outlineOffset)<0) o.s=[[1,1,1,1].map(()=>parseFloat(cs.outlineWidth)),col(cs.outlineColor)];
    const bs=cs.boxShadow; if(bs&&bs!=='none'){ const m=bs.match(/inset 0px (-?1)px 0px 0px|rgba?\([^)]+\) 0px (-?1)px 0px 0px inset/); 
      if(/inset/.test(bs)){ const c=col(bs.match(/rgba?\([^)]+\)/)[0]); const neg=/ -1px 0px 0px inset| 0px -1px 0px 0px inset/.test(bs)||/0px -1px/.test(bs); o.s=[neg?[0,0,1,0]:[1,0,0,0],c]; }
      else o.sh=1; }
    const rad=['TopLeft','TopRight','BottomRight','BottomLeft'].map(s=>parseFloat(cs['border'+s+'Radius'])||0);
    if(rad.some(Boolean)) o.r=rad.every(v=>v===rad[0])?rad[0]:rad;
    const clipsSelf=/(hidden|auto|scroll|clip)/.test(cs.overflow+cs.overflowX+cs.overflowY);
    if(clipsSelf) o.c=1;
    if(+cs.opacity<1) o.o=+cs.opacity;
    if(!o.b && !o.s && !o.c && !o.sh) return null;
    const cls=(n.className&&typeof n.className==='string')?n.className.split(' ')[0]:n.tagName.toLowerCase();
    o.n=cls;
    return ['f',R(r.left-origin.x),R(r.top-origin.y),R(r.width),R(r.height),o,[]];
  }
  const tree=walk(app,{x:A.left,y:A.top},{left:A.left,top:A.top,right:A.right,bottom:A.bottom});
  return JSON.stringify({w:R(A.width),h:R(A.height),bg:col(getComputedStyle(app).backgroundColor),icons,tree});
};
