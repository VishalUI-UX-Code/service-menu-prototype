// DOM → compact AUTO-LAYOUT tree for Figma (phone frames). Run in the page: __capAL()
// node: frame ['f',name,w,h,layout,sizing,style,children]  text ['t',w,h,font,color,flags,text]  icon ['i',w,h,key,color]  spacer ['s',size]
// layout "V|H gap pt,pr,pb,pl main cross"   sizing "w:F|X h:F|X"   style {b,r,s,c,a:[x,y],o}
window.__capAL = function(root){
  const R=v=>Math.round(v*10)/10;
  const col=c=>{ const m=c&&c.match(/rgba?\(([^)]+)\)/); if(!m) return null; const p=m[1].split(/[ ,/]+/).filter(Boolean).map(Number); const a=p.length>3?p[3]:1; if(a===0) return null; return p.slice(0,3).map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')+(a<1?Math.round(a*255).toString(16).padStart(2,'0'):''); };
  const icons=window.__icons||(window.__icons={});
  const font=cs=>`${Math.round(+cs.fontWeight/100)}/${parseFloat(cs.fontSize)}/${cs.lineHeight==='normal'?'':R(parseFloat(cs.lineHeight))}/${R(parseFloat(cs.letterSpacing)||0)}`+(/^"?DM Mono/.test(cs.fontFamily)?'/M':/^"?DM Sans/.test(cs.fontFamily)?'/D':'');
  const isInline=e=>{ const d=getComputedStyle(e).display; return d==='inline'||d==='inline-block'&&!e.children.length; };
  const visible=e=>{ const cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0) return false; const r=e.getBoundingClientRect(); return r.width>0&&r.height>0; };
  const textOnly=e=>[...e.childNodes].every(n=>n.nodeType===3||(n.nodeType===1&&(isInline(n)||n.tagName==='MARK'||n.tagName==='BR')&&!n.querySelector('svg,input')&&![...n.children].some(c=>!isInline(c))));
  function txt(e,cs){ const r=e.getBoundingClientRect(); const rg=document.createRange(); rg.selectNodeContents(e); const rects=[...rg.getClientRects()].filter(x=>x.width>0); const lines=new Set(rects.map(x=>Math.round(x.top))).size;
    let t=e.textContent.replace(/\s+/g,' ').trim(); if(cs.textTransform==='uppercase') t=t.toUpperCase();
    const box=/-webkit-box/.test(cs.display); const cut1=cs.textOverflow==='ellipsis'&&cs.whiteSpace==='nowrap'&&e.scrollWidth>e.clientWidth+1; const cutN=box&&e.scrollHeight>e.clientHeight+1;
    const fl=(lines>1?'m':'')+(cut1?'e':'')+(cs.textAlign==='center'?'c':cs.textAlign==='right'||cs.textAlign==='end'?'r':'');
    const cl=cutN?+cs.webkitLineClamp:0;
    return ['t',R(r.width),R(r.height),font(cs),col(cs.color),fl+(cl?'L'+cl:''),t]; }
  function pseudo(e,which,er){ const ps=getComputedStyle(e,which); if(!ps.content||ps.content==='none'||ps.display==='none') return null; if(ps.position!=='absolute') return null;
    const w=parseFloat(ps.width), h=parseFloat(ps.height); const L=parseFloat(ps.left), T=parseFloat(ps.top); if(!(w>=0&&h>0)) return null;
    const st={a:[R(L),R(T)]}; const bg=col(ps.backgroundColor); if(bg) st.b=bg; if(parseFloat(ps.borderRadius)) st.r=R(parseFloat(ps.borderRadius));
    const bw=[ps.borderTopWidth,ps.borderRightWidth,ps.borderBottomWidth,ps.borderLeftWidth].map(parseFloat); if(bw.some(Boolean)){ const bc=[ps.borderTopColor,ps.borderRightColor,ps.borderBottomColor,ps.borderLeftColor][bw.findIndex(Boolean)]; st.s=col(bc)+' '+bw.join(','); }
    return ['f',which.slice(2),R(w||parseFloat(ps.borderLeftWidth)||1),R(h),null,'X X',st,[]]; }
  function node(e,parent,pcs){
    const cs=getComputedStyle(e); const r=e.getBoundingClientRect();
    const name=(typeof e.className==='string'&&e.className.split(' ')[0])||e.tagName.toLowerCase();
    if(e.tagName==='IMG'){ return ['f','photo',R(r.width),R(r.height),null,'X X',{img:String(e.src.length)},[]]; }   // product photo: filled from the Figma image by src key
    if(e.tagName==='svg'&&+cs.opacity===0) return null;   // hidden tick in an unchecked box
    if(e.tagName==='svg'){ const k=e.dataset.i||e.outerHTML.length+'_'+Math.round(r.width); if(!icons[k]) icons[k]=e.outerHTML.replace(/ data-i="[^"]*"/,'').replace(/currentColor/g,'#'+(col(cs.color)||'ffffff').slice(0,6)); return ['i',R(r.width),R(r.height),k,col(cs.color)]; }
    // style
    const st={}; const bg=col(cs.backgroundColor); if(bg) st.b=bg;
    const rad=[cs.borderTopLeftRadius,cs.borderTopRightRadius,cs.borderBottomRightRadius,cs.borderBottomLeftRadius].map(parseFloat); if(rad.some(Boolean)) st.r=rad.every(v=>v===rad[0])?R(rad[0]):rad.map(R).join(',');
    const bw=[cs.borderTopWidth,cs.borderRightWidth,cs.borderBottomWidth,cs.borderLeftWidth].map(parseFloat);
    if(bw.some(Boolean)){ const bc=[cs.borderTopColor,cs.borderRightColor,cs.borderBottomColor,cs.borderLeftColor][bw.findIndex(Boolean)]; const c=col(bc); if(c) st.s=c+' '+bw.join(','); }
    const sh=cs.boxShadow; if(sh&&sh!=='none'&&/inset/.test(sh)){ const m=sh.match(/rgba?\([^)]+\)\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+inset/)||sh.match(/rgba?\([^)]+\)/); const c=col(sh.match(/rgba?\([^)]+\)/)[0]); if(c){ const x=+(m[1]||0), y=+(m[2]||0), spread=+(m[4]||0); if(spread>0) st.s=c+' '+[spread,spread,spread,spread].join(','); else if(y>0) st.s=c+' '+[y,0,0,0].join(','); else if(y<0) st.s=c+' '+[0,0,-y,0].join(','); } }
    if(['hidden','auto','scroll','clip'].includes(cs.overflowY)||['hidden','clip'].includes(cs.overflowX)) st.c=1;
    if(+cs.opacity<1) st.o=+cs.opacity;
    if(cs.position==='absolute'&&parent){ const pr=parent.getBoundingClientRect(); st.a=[R(r.left-pr.left),R(r.top-pr.top)]; }
    // sizing relative to an auto-layout parent
    let sz='X X';
    if(parent&&!st.a){ const pr=parent.getBoundingClientRect(); const pw=pr.width-parseFloat(pcs.paddingLeft)-parseFloat(pcs.paddingRight)-parseFloat(pcs.borderLeftWidth)-parseFloat(pcs.borderRightWidth);
      const ph=pr.height-parseFloat(pcs.paddingTop)-parseFloat(pcs.paddingBottom); const pflex=/flex/.test(pcs.display); const prow=pflex&&pcs.flexDirection.startsWith('row');
      const fw = prow ? (+cs.flexGrow>0) : Math.abs(r.width-pw)<1.5;
      const fh = prow ? (Math.abs(r.height-ph)<1.5 && (pcs.alignItems==='stretch'||pcs.alignItems==='normal')) : (pflex && +cs.flexGrow>0);
      sz=(fw?'F':'X')+' '+(fh?'F':'X'); }
    // inputs
    if(e.tagName==='INPUT'){ const ph=!e.value; const ps=ph?getComputedStyle(e,'::placeholder'):cs; const t=['t',R(r.width-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)),R(parseFloat(cs.lineHeight)||20),font(cs).replace(/^\d+/,Math.round(+ps.fontWeight/100)),col(ps.color),'e',e.value||e.placeholder];
      return ['f',name,R(r.width),R(r.height),`H0 ${['paddingTop','paddingRight','paddingBottom','paddingLeft'].map(p=>R(parseFloat(cs[p]))).join(',')} n c`,sz,st,[t]]; }
    // pure text element
    if(e.children.length===0 || (textOnly(e) && e.textContent.trim())){ if(!e.textContent.trim()) return ['f',name,R(r.width),R(r.height),null,sz,st,[]];
      const t=txt(e,cs); const pad=['paddingTop','paddingRight','paddingBottom','paddingLeft'].map(p=>R(parseFloat(cs[p])));
      const needsFrame=Object.keys(st).some(k=>k!=='a')||pad.some(Boolean)||/flex/.test(cs.display);
      if(!needsFrame){ t.push(sz); if(st.a) t.push(st.a); return t; }
      const flex=/flex/.test(cs.display); const main=flex?({center:'c','flex-end':'e','space-between':'b'}[cs.justifyContent]||'n'):(cs.textAlign==='center'?'c':'n'); const cross=flex?({center:'c','flex-end':'e'}[cs.alignItems]||'n'):'c';
      return ['f',name,R(r.width),R(r.height),`H0 ${pad.join(',')} ${main} ${cross}`,hug(e,r,pad,sz,st),st,[t]]; }
    // container
    const CB=window.__clipB||1e9; const kids=[...e.childNodes].filter(n=>(n.nodeType===1&&(visible(n)||n.tagName==='svg'&&n.getBoundingClientRect().width>0)&&n.getBoundingClientRect().top<CB)||(n.nodeType===3&&n.textContent.trim()));
    const flex=/flex/.test(cs.display), grid=/grid/.test(cs.display);
    let dir='V', gap=0, main='n', cross='n';
    if(flex){ dir=(cs.flexDirection.startsWith('row')?'H':'V')+(cs.flexWrap==='wrap'?'w':''); gap=parseFloat(dir==='H'?cs.columnGap:cs.rowGap)||0; main={center:'c','flex-end':'e',end:'e','space-between':'b'}[cs.justifyContent]||'n'; cross={center:'c','flex-end':'e',end:'e',baseline:'c'}[cs.alignItems]||'n'; }
    const pad=['paddingTop','paddingRight','paddingBottom','paddingLeft'].map(p=>R(parseFloat(cs[p])+parseFloat(cs[p.replace('padding','border')+'Width']||0)));
    let ch=[];
    const els=kids.filter(n=>n.nodeType===1); 
    const build=(n)=>{ if(n.nodeType===3){ const s=document.createElement('span'); return null; } return node(n,e,cs); };
    // row dividers drawn as a background gradient (phone lists): inset 1px line at the bottom
    const gm=cs.backgroundImage.match(/linear-gradient\((rgba?\([^)]+\))/); if(gm){ const bs=cs.backgroundSize.match(/(\d+(?:\.\d+)?)px\)/); const N=bs?parseFloat(bs[1]):0; const w=r.width-N; const px=parseFloat(cs.backgroundPositionX)||0; ch.push(['f','divider',R(w),1,null,'X X',{a:[R((r.width-w)*px/100),R(r.height-1)],b:col(gm[1])},[]]); }
    // pseudo-elements (connectors etc.)
    for(const w of ['::before','::after']){ const p=pseudo(e,w,r); if(p) ch.push(p); }
    if(grid){ // rows = children whose vertical ranges overlap; one-row grids keep their column tracks
      const rows=[]; for(const n of els){ const nr=n.getBoundingClientRect(); let row=rows.find(x=>nr.top<x.b-2&&nr.bottom>x.t+2); if(!row){ row={t:nr.top,b:nr.bottom,els:[]}; rows.push(row);} row.els.push(n); row.t=Math.min(row.t,nr.top); row.b=Math.max(row.b,nr.bottom); }
      rows.sort((a,b)=>a.t-b.t); rows.forEach(rw=>rw.els.sort((a,b)=>a.getBoundingClientRect().left-b.getBoundingClientRect().left));
      const cg=parseFloat(cs.columnGap)||0, rgp=parseFloat(cs.rowGap)||0; const tracks=cs.gridTemplateColumns.split(' ').map(parseFloat).filter(v=>!isNaN(v));
      const cellRow=(row,H)=>{ const er=e.getBoundingClientRect(); let x=er.left+pad[3]; const out=[]; let ti=0;
        for(const n of row.els){ const nr=n.getBoundingClientRect(); while(ti<tracks.length-1 && nr.left>=x+tracks[ti]+cg/2){ x+=tracks[ti]+cg; ti++; }
          const tw=tracks[ti]||nr.width; const k=node(n,e,cs); if(k[0]==='f') k[5]='X X'; else k[7]='X X';
          const off=nr.left-x, right=x+tw-nr.right; const al=Math.abs(off-right)<2&&off>1?'c':(off>right+1?'e':'n');
          const cross=Math.abs((nr.top+nr.bottom)/2-(row.t+row.b)/2)<2?'c':'n';
          out.push(['f','cell',R(tw),R(H),`H0 0,0,0,0 ${al} ${cross}`,'X X',{},[k]]); x+=tw+cg; ti++; }
        return out; };
      if(rows.length===1){ dir='H'; gap=cg; cross='c'; ch=ch.concat(cellRow(rows[0],R(rows[0].b-rows[0].t))); }
      else { dir='V'; gap=rgp; for(const row of rows){ if(row.els.length===1){ const k=node(row.els[0],e,cs); if(k[0]==='f') k[5]='F X'; ch.push(k); } else { const W=e.getBoundingClientRect().width-pad[1]-pad[3]; ch.push(['f','row',R(W),R(row.b-row.t),`H${cg} 0,0,0,0 n n`,'F X',{},cellRow(row,R(row.b-row.t)).map(c=>{ const k=c[7][0]; if(k[0]==='f'){ k[2]=c[2]; k[3]=c[3]; } return k; })]); } } }
    } else if(flex){ for(const n of kids){ if(n.nodeType===3){ const s=n.textContent.trim(); const rg=document.createRange(); rg.selectNodeContents(n); const b=rg.getBoundingClientRect(); ch.push(['t',R(b.width),R(b.height),font(cs),col(cs.color),'',cs.textTransform==='uppercase'?s.toUpperCase():s,'X X']); } else ch.push(node(n,e,cs)); } }
    else { // block flow: stack vertically, keep real spacing with spacers
      let prevBottom=r.top+pad[0]; const stack=[];
      for(const n of kids){ if(n.nodeType===3){ const rg=document.createRange(); rg.selectNodeContents(n); const b=rg.getBoundingClientRect(); const lines=new Set([...rg.getClientRects()].map(x=>Math.round(x.top))).size; const gapY=R(b.top-prevBottom); if(gapY>0.5) stack.push(['s',gapY]); stack.push(['t',R(r.width-pad[1]-pad[3]),R(b.height),font(cs),col(cs.color),(lines>1?'m':'')+(cs.textAlign==='center'?'c':''),n.textContent.replace(/\s+/g,' ').trim(),'F X']); prevBottom=b.bottom; continue; } const nr=n.getBoundingClientRect(); const ncs=getComputedStyle(n); if(ncs.position==='absolute'){ stack.push(node(n,e,cs)); continue; } const gapY=R(nr.top-prevBottom); if(gapY>0.5) stack.push(['s',gapY]); stack.push(node(n,e,cs)); prevBottom=nr.bottom; }
      ch=ch.concat(stack); }
    sz=hug(e,r,pad,sz,st);
    return ['f',name,R(r.width),R(r.height),`${dir}${R(gap)} ${pad.join(',')} ${main} ${cross}`,sz,st,ch];
  }
  function hug(e,r,pad,sz,st){ if(st&&st.a) return sz; let L=1e9,Rr=-1e9,T=1e9,B=-1e9; let any=false;
    for(const n of e.childNodes){ let b; if(n.nodeType===1){ const c=getComputedStyle(n); if(c.display==='none'||c.position==='absolute') continue; b=n.getBoundingClientRect(); } else if(n.nodeType===3&&n.textContent.trim()){ const rg=document.createRange(); rg.selectNodeContents(n); b=rg.getBoundingClientRect(); } else continue; if(!b.width&&!b.height) continue; any=true; L=Math.min(L,b.left); Rr=Math.max(Rr,b.right); T=Math.min(T,b.top); B=Math.max(B,b.bottom); }
    if(!any) return sz; const cw=Rr-L+pad[1]+pad[3], ch=B-T+pad[0]+pad[2]; let [h,v]=sz.split(' ');
    if(h!=='F'&&Math.abs(cw-r.width)<1.5) h='H'; if(v!=='F'&&Math.abs(ch-r.height)<1.5) v='H'; return h+' '+v; }
  root=root||document.getElementById('app');
  return node(root,null,null);
};
