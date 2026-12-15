// Figma side: build an auto-layout frame from a __capAL() tree. Called as new Function('figma','tree','opts', SRC)
const M={n:'MIN',c:'CENTER',e:'MAX',b:'SPACE_BETWEEN'}, X={n:'MIN',c:'CENTER',e:'MAX'};
const W={3:'Light',4:'Regular',5:'Medium',6:'Semibold',7:'Bold'};
const paint=h=>{ if(!h) return []; const r=parseInt(h.slice(0,2),16)/255,g=parseInt(h.slice(2,4),16)/255,b=parseInt(h.slice(4,6),16)/255; const a=h.length>6?parseInt(h.slice(6,8),16)/255:1; return [{type:'SOLID',color:{r,g,b},opacity:+a.toFixed(3)}]; };
const icons=opts.icons; // key -> component
function style(f,st){
  f.fills=st.b?paint(st.b):[];
  if(st.r!=null){ if(typeof st.r==='string'){ const [a,b,c,d]=st.r.split(',').map(Number); f.topLeftRadius=a; f.topRightRadius=b; f.bottomRightRadius=c; f.bottomLeftRadius=d; } else f.cornerRadius=st.r; }
  if(st.s){ const [c,w]=st.s.split(' '); const [t,r,b,l]=w.split(',').map(Number); f.strokes=paint(c); f.strokeAlign='INSIDE'; if(t===r&&r===b&&b===l) f.strokeWeight=t; else { f.strokeTopWeight=t; f.strokeRightWeight=r; f.strokeBottomWeight=b; f.strokeLeftWeight=l; } }
  if(st.img&&opts.img&&opts.img[st.img]) f.fills=[{type:'IMAGE',imageHash:opts.img[st.img],scaleMode:'FILL'}];
  f.clipsContent=!!st.c; if(st.o!=null) f.opacity=st.o;
}
function sizing(n,sz){ if(!sz) return; const [h,v]=sz.split(' '); const S=x=>x==='F'?'FILL':x==='H'?'HUG':'FIXED'; if(h!=='F'&&v!=='F'&&!n.parent) return; try{ n.layoutSizingHorizontal=S(h); }catch(e){} try{ n.layoutSizingVertical=S(v); }catch(e){} }
function place(n,parent,abs){ parent.appendChild(n); if(abs){ n.layoutPositioning='ABSOLUTE'; n.x=abs[0]; n.y=abs[1]; } }
function text(d,parent){ const [_,w,h,font,color,flags,chars,sz,abs]=d; const [wt,size,lh,ls,fam]=font.split('/');
  const t=figma.createText(); t.fontName=fam==='M'?{family:'DM Mono',style:+wt<=3?'Light':+wt>=5?'Medium':'Regular'}:fam==='D'?{family:'DM Sans',style:+wt>=6?'SemiBold':+wt>=5?'Medium':'Regular'}:{family:'SF Pro',style:W[wt]||'Regular'}; t.fontSize=+size; if(lh) t.lineHeight={unit:'PIXELS',value:+lh}; t.letterSpacing={unit:'PIXELS',value:+ls||0};
  t.characters=chars; t.fills=paint(color||'ffffff'); t.name=chars.slice(0,30);
  if(flags.includes('c')) t.textAlignHorizontal='CENTER'; if(flags.includes('r')) t.textAlignHorizontal='RIGHT';
  place(t,parent,abs);
  const clamp=(flags.match(/L(\d)/)||[])[1];
  if(flags.includes('e')||clamp){ t.textAutoResize='HEIGHT'; t.resize(Math.max(1,w),t.height); t.textTruncation='ENDING'; t.maxLines=clamp?+clamp:(flags.includes('m')?3:1); }
  else if(flags.includes('m')){ t.textAutoResize='HEIGHT'; t.resize(Math.max(1,w+0.5),t.height); }
  else t.textAutoResize='WIDTH_AND_HEIGHT';
  if(sz&&sz.startsWith('F')&&(flags.includes('m')||flags.includes('e')||clamp)) sizing(t,sz);   // one-line labels hug: Figma SF Pro is a hair wider than the browser
  return t; }
function icon(d,parent){ const [_,w,h,key,color]=d; const c=icons[key]; let n;
  if(c){ n=c.createInstance(); } else { n=figma.createFrame(); n.fills=[]; n.layoutMode='VERTICAL'; }
  place(n,parent); n.resize(Math.max(1,w),Math.max(1,h)); n.name=key.slice(0,24);
  if(c&&color&&c.getSharedPluginData('smm','mono')==='1'){ const p=paint(color); for(const v of n.findAll(x=>'fills' in x)){ if(v.fills&&v.fills.length&&v.fills[0].type==='SOLID') v.fills=p; if(v.strokes&&v.strokes.length) v.strokes=p; } }
  return n; }
function frame(d,parent,isRoot){ const [_,name,w,h,layout,sz,ch]=[d[0],d[1],d[2],d[3],d[4],d[5],d[7]]; let st=d[6]||{}; const f=figma.createFrame(); f.name=name;
  if(st.c&&ch&&ch.length&&ch.every(c=>c[0]==='t'||c[0]==='s')) st={...st,c:0};   // don't clip a box that only holds text
  let lm='VERTICAL', gap=0, pad=[0,0,0,0], main='n', cross='n';
  if(layout){ const [dg,p,m,c]=layout.split(' '); lm=dg[0]==='H'?'HORIZONTAL':'VERTICAL'; gap=parseFloat(dg.replace(/[HVw]/g,''))||0; pad=p.split(',').map(Number); main=m; cross=c; }
  f.layoutMode=lm; if(layout&&layout.split(' ')[0].includes('w')&&lm==='HORIZONTAL'){ f.layoutWrap='WRAP'; f.counterAxisSpacing=0; } f.itemSpacing=gap; [f.paddingTop,f.paddingRight,f.paddingBottom,f.paddingLeft]=pad; f.primaryAxisAlignItems=M[main]||'MIN'; f.counterAxisAlignItems=X[cross]||'MIN';
  style(f,st||{});
  if(parent) place(f,parent,st&&st.a);
  f.resize(Math.max(1,w),Math.max(1,h)); f.primaryAxisSizingMode='FIXED'; f.counterAxisSizingMode='FIXED';
  for(const c of ch||[]) build(c,f);
  if(parent&&!(st&&st.a)) sizing(f,sz);
  return f; }
function spacer(d,parent){ const f=figma.createFrame(); f.name='spacer'; f.fills=[]; f.layoutMode='VERTICAL'; parent.appendChild(f); f.resize(1,Math.max(.1,d[1])); try{ f.layoutSizingHorizontal='FILL'; }catch(e){} f.layoutSizingVertical='FIXED'; return f; }
function build(d,parent){ if(!d) return; if(d[0]==='t') return text(d,parent); if(d[0]==='i') return icon(d,parent); if(d[0]==='s') return spacer(d,parent); return frame(d,parent); }
// root: phone screen; replace the captured status-bar pseudo with a real one, centre the home indicator
const root=frame([...tree.slice(0,7),[]],null,true); root.name=opts.name; root.resize(390,844); root.clipsContent=true; root.cornerRadius=44;
let home=null; for(const c of tree[7]){ if(c[0]==='f'&&c[1]==='before') continue; if(c[0]==='f'&&c[1]==='after'){ c[6].a=[125.5,831]; home=c; continue; } build(c,root); }
// status bar (absolute, on top)
const sb=figma.createFrame(); sb.name='Status Bar'; sb.layoutMode='HORIZONTAL'; sb.primaryAxisAlignItems='SPACE_BETWEEN'; sb.counterAxisAlignItems='CENTER'; sb.paddingLeft=33; sb.paddingRight=26; sb.paddingTop=6; sb.fills=paint(opts.bar); root.appendChild(sb); sb.layoutPositioning='ABSOLUTE'; sb.x=0; sb.y=0; sb.resize(390,38); sb.primaryAxisSizingMode='FIXED'; sb.counterAxisSizingMode='FIXED';
const tm=figma.createText(); tm.fontName={family:'SF Pro',style:'Semibold'}; tm.fontSize=15; tm.characters='9:41'; tm.fills=paint('ffffff'); sb.appendChild(tm);
if(icons['status']){ const si=icons['status'].createInstance(); sb.appendChild(si); }
if(home){ const hi=build(home,root); hi.name='Home Indicator'; }
return root;
