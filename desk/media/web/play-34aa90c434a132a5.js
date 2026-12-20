/* Stable, lossless wire tuples; rendering still uses the full command model. */
const UrSketchWire={
  kinds:['stroke','brush','eraser','spray','rectangle','ellipse','fill','clear'],
  pack(l){return [this.kinds.indexOf(l.kind||'stroke'),parseInt(l.color.slice(1),16),l.width,l.x1,l.y1,l.x2,l.y2,l.opacity??100,!!l.filled,l.seed||0,l.id||''];},
  unpack(l){
    if(!Array.isArray(l))return l;
    if(l.length!==11||!this.kinds[l[0]])throw new Error('Unsupported drawing command.');
    return {kind:this.kinds[l[0]],color:'#'+l[1].toString(16).padStart(6,'0'),width:l[2],x1:l[3],y1:l[4],x2:l[5],y2:l[6],opacity:l[7],filled:l[8],seed:l[9],id:l[10]};
  }
};
/* Shared replay/export renderer. Flood fills export as vector scanline paths. */
const UrSketchArt=(()=>{
  function flood(target,x,y,hex,trace=null,width=1000,height=700){
    x=Math.max(0,Math.min(width-1,Math.floor(x)));y=Math.max(0,Math.min(height-1,Math.floor(y)));
    const image=target.getImageData(0,0,width,height),d=image.data,start=(y*width+x)*4,total=width*height;
    const old=[d[start],d[start+1],d[start+2],d[start+3]],rgb=hex.slice(1).match(/../g).map(v=>parseInt(v,16));
    if(old[0]===rgb[0]&&old[1]===rgb[1]&&old[2]===rgb[2]&&old[3]===255)return;
    const seen=new Uint8Array(total),edge=new Set();
    const match=p=>p>=0&&p<total&&!seen[p]&&Math.abs(d[p*4]-old[0])+Math.abs(d[p*4+1]-old[1])+Math.abs(d[p*4+2]-old[2])+Math.abs(d[p*4+3]-old[3])<=24;
    const fringe=p=>{if(p>=0&&p<total&&!seen[p]&&!match(p))edge.add(p);};
    const stack=[y*width+x];
    while(stack.length){let p=stack.pop();if(!match(p))continue;const row=Math.floor(p/width),left=row*width,right=left+width;while(p>left&&match(p-1))p--;const runStart=p-left;fringe(p>left?p-1:-1);let above=false,below=false;
      for(;p<right&&match(p);p++){const i=p*4;seen[p]=1;d[i]=rgb[0];d[i+1]=rgb[1];d[i+2]=rgb[2];d[i+3]=255;const a=row>0&&match(p-width),b=row<height-1&&match(p+width);if(a&&!above)stack.push(p-width);if(b&&!below)stack.push(p+width);if(row>0&&!a)fringe(p-width);if(row<height-1&&!b)fringe(p+width);above=a;below=b;}
      fringe(p<right?p:-1);if(trace){const n=p-left-runStart;trace.push(`M${runStart} ${row}h${n}v1h${-n}z`);}
    }
    // Replace only the old background contribution in adjacent antialiased
    // pixels. Solid outlines remain intact; this never expands flood traversal.
    const edits=[];
    for(const p of edge){if(seen[p])continue;const px=p%width,py=Math.floor(p/width),i=p*4;let pigment=null,distance=0;
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const xx=px+dx,yy=py+dy;if(xx<0||xx>=width||yy<0||yy>=height)continue;const q=yy*width+xx;if(seen[q])continue;const j=q*4,dist=(d[j]-old[0])**2+(d[j+1]-old[1])**2+(d[j+2]-old[2])**2;if(dist>distance){distance=dist;pigment=[d[j],d[j+1],d[j+2]];}}
      if(!pigment||distance<64)continue;const axis=old.slice(0,3).map((v,k)=>v-pigment[k]);const coverage=axis.reduce((v,n,k)=>v+(d[i+k]-pigment[k])*n,0)/distance;
      if(coverage<=0.02||coverage>=1)continue;const residual=axis.reduce((v,n,k)=>v+Math.abs(d[i+k]-(pigment[k]+coverage*n)),0);if(residual>18)continue;
      edits.push([p,rgb.map((v,k)=>Math.max(0,Math.min(255,Math.round(d[i+k]+coverage*(v-old[k])))))]);
    }
    if(trace)trace.edges=[];
    for(const [p,color]of edits){const i=p*4;d[i]=color[0];d[i+1]=color[1];d[i+2]=color[2];if(trace)trace.edges.push({path:`M${p%width} ${Math.floor(p/width)}h1v1h-1z`,color:'#'+color.map(v=>v.toString(16).padStart(2,'0')).join('')});}
    target.putImageData(image,0,0);
  }
  function paint(target,l){
    const kind=l.kind||'stroke';
    if(kind==='fill'){flood(target,Math.min(999,l.x2),Math.min(699,l.y2),l.color);return;}
    target.save();target.globalAlpha=(l.opacity??100)/100;target.strokeStyle=l.color;target.fillStyle=l.color;target.lineWidth=l.width;target.lineCap=kind==='eraser'?'square':'round';target.lineJoin='round';
    const x=Math.min(l.x1,l.x2),y=Math.min(l.y1,l.y2),w=Math.max(1,Math.abs(l.x2-l.x1)),h=Math.max(1,Math.abs(l.y2-l.y1));
    if(kind==='clear'){target.globalAlpha=1;target.fillRect(0,0,1000,700);}
    else if(kind==='rectangle'){if(l.filled)target.fillRect(x,y,w,h);else target.strokeRect(x,y,w,h);}
    else if(kind==='ellipse'){target.beginPath();target.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);l.filled?target.fill():target.stroke();}
    else if(kind==='spray'){let seed=l.seed>>>0;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<Math.max(12,l.width*3);i++){const angle=random()*Math.PI*2,r=Math.sqrt(random())*l.width/2;target.fillRect(Math.round(l.x2+Math.cos(angle)*r),Math.round(l.y2+Math.sin(angle)*r),1,1);}}
    else {target.beginPath();target.moveTo(l.x1,l.y1);target.lineTo(l.x2,l.y2);target.stroke();}
    target.restore();
  }

  const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  function svg(lines){
    const c=document.createElement('canvas');c.width=1000;c.height=700;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.fillRect(0,0,1000,700);
    let parts=['<rect width="1000" height="700" fill="#fff"/>'];
    for(const raw of lines){const l=UrSketchWire.unpack(raw),kind=l.kind||'stroke',colour=escape(l.color),opacity=(l.opacity??100)/100,x=Math.min(l.x1,l.x2),y=Math.min(l.y1,l.y2),w=Math.max(1,Math.abs(l.x2-l.x1)),h=Math.max(1,Math.abs(l.y2-l.y1));
      if(!/^#[0-9a-f]{6}$/i.test(l.color))throw new Error('Invalid drawing colour');
      if(kind==='fill'){const runs=[];flood(ctx,Math.min(999,l.x2),Math.min(699,l.y2),l.color,runs);if(runs.length)parts.push(`<path d="${runs.join('')}" fill="${colour}"/>`);for(const edge of runs.edges||[])parts.push(`<path d="${edge.path}" fill="${edge.color}"/>`);continue;}
      paint(ctx,l);
      if(kind==='clear'){parts=[`<rect width="1000" height="700" fill="${colour}"/>`];continue;}
      const style=`stroke="${colour}" stroke-width="${l.width}" fill="none" stroke-linecap="${kind==='eraser'?'square':'round'}" stroke-linejoin="round" opacity="${opacity}"`;
      if(kind==='rectangle')parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${l.filled?`fill="${colour}" opacity="${opacity}"`:style}/>`);
      else if(kind==='ellipse')parts.push(`<ellipse cx="${x+w/2}" cy="${y+h/2}" rx="${w/2}" ry="${h/2}" ${l.filled?`fill="${colour}" opacity="${opacity}"`:style}/>`);
      else if(kind==='spray'){let seed=l.seed>>>0;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};let dots='';for(let i=0;i<Math.max(12,l.width*3);i++){const angle=random()*Math.PI*2,r=Math.sqrt(random())*l.width/2;dots+=`M${Math.round(l.x2+Math.cos(angle)*r)} ${Math.round(l.y2+Math.sin(angle)*r)}h1v1h-1z`;}parts.push(`<path d="${dots}" fill="${colour}" opacity="${opacity}"/>`);}
      else parts.push(`<path d="M${l.x1} ${l.y1}L${l.x2} ${l.y2}" ${style}/>`);
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 700" width="1000" height="700">${parts.join('')}</svg>`;
  }
  return{paint,svg,escape,flood};
})();
/* Replayable drawing tools. The host stores commands; every viewer renders them. */
function createDrawing({canvas, colors, canDraw, canSend=canDraw, send, error, storageKey,onDraw,retryFailedDraw=()=>false,batchLimit=()=>80,drainOnAck=()=>false,isShared=()=>false,canTargetUndo=()=>true,onSwitchChat=()=>{},getPrefs=()=>({rememberTools:true,defaultWidth:3,toolArrangement:'default'}),onArrangementChange=()=>{}}) {
  const ctx=canvas.getContext('2d'), board=document.createElement('canvas');
  board.width=1000;board.height=700;
  const base=board.getContext('2d',{willReadFrequently:true});
  let displayBoard=board,displayBase=base,obscuredColors=null;
  let restoring=true,toolPrefs=getPrefs(),arrangement=null;
  function rememberTools(){if(restoring)return;try{if(toolPrefs.rememberTools)UrSketchStore.setItem(storageKey+'.tools',JSON.stringify({revision:toolPrefs.toolsRevision||0,selected,color,shadeOrigin,shadeStep,width:Number($('width').value),filled}));else UrSketchStore.removeItem(storageKey+'.tools');}catch{}}
  let shadeOrigin='#000000',shadeStep=0;
  let selected='pen', color='#000000', filled=true, gesture=null, space=false;
  let retryAt=0,retryWarning=false,pending=[],optimistic=new Map(),sending=null,sendingBatch=[],canonical=[],ownActions=null,hiddenActions=new Set(),undoQueue=Promise.resolve(),sequence=0,action=0,serverCount=0,serverLast='',serverToken=null;
  let zoom=1,panX=0,panY=0,surfaceDirty=true;
  const uid=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join(''), sizes=[1,2,3,4,5,6,7,8,16,32];
  const $=id=>document.getElementById(id);
  const paths={
    undo:'<path d="M8 6 3 11l5 5M3 11h10a7 7 0 0 1 7 7" fill="none" stroke-width="2"/>',
    eraser:'<path d="m4 15 8-10 8 7-8 9H9z" fill="#e99b9b"/><path d="m4 15 5 6h5l3-4-8-7z" fill="#fff"/>',
    rectangle:'<rect x="4" y="5" width="16" height="14" fill="currentColor"/>',
    fill:'<path d="m5 10 7-7 8 8-8 8-9-7z"/><path d="m5 10 8 1 7 0"/><path d="M20 14q5 6 0 6-3-1 0-6" fill="currentColor"/>',
    spray:'<path d="m6 13 7-4 5 9-7 4zM11 5l4-2 2 3-4 2"/><path d="m9 8-3-1M8 10H4M8 6 6 3"/><circle cx="3" cy="4" r=".5"/><circle cx="3" cy="9" r=".5"/>',
    pen:'<path d="m5 20 3-8L18 2l4 4-10 10z" fill="#e9bd7e"/><path d="m5 20 6-3-3-4z" fill="currentColor"/><path d="m16 4 4 4"/>',
    clear:'<path d="M6 3h9l4 5v13H6z" fill="#fff"/><path d="M15 3v5h4M9 12h7M9 16h7"/>',
    circle:'<circle cx="12" cy="12" r="8" fill="currentColor"/>',
    zoom:'<circle cx="10" cy="10" r="7" fill="#fff"/><path d="m15 15 7 7M6 10h8M10 6v8"/>',
    line:'<path d="M3 21 21 3" stroke-width="2.5"/>',
    brush:'<path d="m10 14 8-11 4 3-9 10z" fill="#a9bdd3"/><path d="M12 14Q5 13 5 19q0 3-3 3 10 1 12-6" fill="currentColor"/>'
  };
  const definitions=[['eraser','Eraser','E'],['rectangle','Rectangle','S'],['fill','Fill',''],['spray','Spray','Y'],['pen','Pen','P'],['clear','Clear','Shift: current color'],['circle','Circle','C'],['zoom','Zoom','Z'],['line','Line','L'],['brush','Brush','B'],['undo','Undo last action','Ctrl/⌘+Z'],['reset-tools','RESET TOOLS','']];
  function select(next,{toggle=true}={}) {
    if(next==='clear'||next==='undo'||next==='reset-tools')return;
    if(toggle&&next===selected&&['rectangle','circle'].includes(next))filled=!filled;
    if(next==='eraser'&&selected!=='eraser')setColor('#ffffff');
    gesture=null;space=false;
    selected=next;
    document.querySelectorAll('#tool-grid button').forEach(b=>{const active=b.dataset.tool===selected;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));});
    const name=definitions.find(d=>d[0]===next)?.[1]||next;
    $('tool-status').textContent=name+(['rectangle','circle'].includes(next)?(filled?' — filled':' — outline'):'');
    for(const name of ['rectangle','circle']){const svg=$(name)?.querySelector('svg');if(svg)svg.classList.toggle('outline',!filled);}
    canvas.dataset.tool=selected;preview();repaint();rememberTools();
    if(document.activeElement?.closest('#tool-grid'))$(next)?.focus({preventScroll:true});
  }
  for(const [id,name,key] of definitions){
    const b=document.createElement('button');b.id=id;b.type='button';b.className='tool';b.dataset.tool=id;b.title=id==='zoom'?'Zoom (Z, +/-)':name+(key?` (${key})`:'');b.setAttribute('aria-label',name);b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${paths[id]}</svg>`;
    if(id==='reset-tools'){b.classList.add('reset-tools');b.textContent='RESET TOOLS';}
    b.onclick=e=>id==='undo'?undo().catch(error):id==='reset-tools'?resetPen():id==='clear'?clear(e.shiftKey).catch(error):select(id);
    if(id==='zoom')b.ondblclick=()=>setZoom(1);
    $('tool-grid').append(b);
  }
  for(const [value,name] of colors){const b=document.createElement('button');b.type='button';b.className='swatch';b.style.background=value;b.title=name;b.dataset.color=value;b.setAttribute('aria-label',name);b.onclick=()=>setColor(value);$('palette').append(b);}
  function setColor(next,resetShade=true){color=next.toLowerCase();if(resetShade){shadeOrigin=color;shadeStep=0;}for(const b of $('palette').children){const active=b.dataset.color===color;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));}$('custom-color').value=color;$('color-preview').firstElementChild.style.background=color;preview();rememberTools();}
  // Keep the unclipped shade offset, so inverse clicks recover the exact colour.
  function brighten(step){shadeStep+=step;const rgb=shadeOrigin.slice(1).match(/../g).map(v=>Math.max(0,Math.min(255,parseInt(v,16)+shadeStep)));setColor('#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join(''),false);}
  function setWidth(value){$('width').value=Math.max(1,Math.min(40,value));preview();rememberTools();}
  function preview(){const size=Number($('width').value);$('width-value').value=String(size);const dot=$('brush-preview').firstElementChild;dot.style.width=`${Math.min(26,size)}px`;dot.style.height=`${Math.min(26,size)}px`;dot.style.borderRadius=selected==='eraser'?'0':'50%';dot.style.background=color;dot.style.opacity=selected==='brush'?'.35':'1';}
  $('width').oninput=()=>{preview();rememberTools();};$('lighter').onclick=()=>brighten(16);$('darker').onclick=()=>brighten(-16);
  $('color-preview').onclick=()=>{$('advanced-palette').hidden=!$('advanced-palette').hidden;};
  $('custom-color').oninput=e=>setColor(e.target.value);
  const paint=UrSketchArt.paint;
  function resetBase(){surfaceDirty=true;base.globalAlpha=1;base.fillStyle='#ffffff';base.fillRect(0,0,1000,700);if(displayBase!==base){displayBase.globalAlpha=1;displayBase.fillStyle='#ffffff';displayBase.fillRect(0,0,1000,700);}serverCount=0;serverLast='';}
  // Fill at presentation density too, preserving the vector outline's smooth
  // edge rather than enlarging a coarse scanline mask over it.
  function paintPair(target,logical,l){if((l.kind||'stroke')==='fill'){UrSketchArt.flood(logical,l.x2,l.y2,l.color);const w=target.canvas.width,h=target.canvas.height;UrSketchArt.flood(target,l.x2*w/1000,l.y2*h/700,l.color,null,w,h);}else{paint(logical,l);paint(target,l);}}
  function resolution(width,height,dpr=1){
    let w=Math.max(1,Math.ceil(width*dpr)),h=Math.max(1,Math.ceil(height*dpr));const limit=Math.min(1,8192/w,8192/h,Math.sqrt(16000000/(w*h)));w=Math.max(1,Math.floor(w*limit));h=Math.max(1,Math.floor(h*limit));
    if(canvas.width===w&&canvas.height===h)return;
    canvas.width=w;canvas.height=h;
    if(w===1000&&h===700){displayBoard=board;displayBase=base;}else{displayBoard=document.createElement('canvas');displayBoard.width=w;displayBoard.height=h;displayBase=displayBoard.getContext('2d');displayBase.setTransform(w/1000,0,0,h/700,0,0);}
    resetBase();render(canonical,serverToken,ownActions?[...ownActions]:undefined,obscuredColors);
  }
  const actionKey=l=>String(l.id||'').split(':')[0];
  function repaint(){
    if(obscuredColors){paintObscured();surfaceDirty=false;return;}
    ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(displayBoard,0,0);
    ctx.save();ctx.setTransform(canvas.width/1000,0,0,canvas.height/700,0,0);
    const visible=[...optimistic.values()].filter(l=>!hiddenActions.has(actionKey(l)));
    let scratch=null;if(displayBase!==base&&visible.some(l=>l.kind==='fill')){const c=document.createElement('canvas');c.width=1000;c.height=700;scratch=c.getContext('2d',{willReadFrequently:true});scratch.drawImage(board,0,0);}
    for(const l of visible)if(scratch)paintPair(ctx,scratch,l);else paint(ctx,l);
    if(gesture?.shape)paint(ctx,gesture.shape);ctx.restore();surfaceDirty=false;
  }
  function syncControls(){
    const disabled=!canDraw();
    for(const control of $('tools')?.querySelectorAll('button,input')||[]){
      // Free Draw owns its Save button's in-flight state separately.
      if(control.id!=='solo-save'&&control.disabled!==disabled)control.disabled=disabled;
    }
  }
  // Score/chat snapshots share this path; copy the board only when pixels changed.
  function render(lines,token,authors=undefined,mask=null){
    syncControls();
    const nextMask=Array.isArray(mask)?mask.slice():null;if(JSON.stringify(nextMask)!==JSON.stringify(obscuredColors))surfaceDirty=true;obscuredColors=nextMask;
    if(token!==serverToken){retryAt=0;retryWarning=false;pending=[];optimistic.clear();hiddenActions.clear();sending=null;sendingBatch=[];undoQueue=Promise.resolve();gesture=null;serverToken=token;resetBase();setZoom(1);}
    canonical=lines;ownActions=Array.isArray(authors)?new Set(authors):null;
    for(const l of lines)if(l.id&&optimistic.delete(l.id))surfaceDirty=true;
    const visible=lines.filter(l=>!hiddenActions.has(actionKey(l)));
    if(visible.length<serverCount||(serverCount&&JSON.stringify(visible[serverCount-1])!==serverLast))resetBase();
    for(let i=serverCount;i<visible.length;i++){if(displayBase===base)paint(base,visible[i]);else paintPair(displayBase,base,visible[i]);surfaceDirty=true;}
    serverCount=visible.length;serverLast=visible.length?JSON.stringify(visible.at(-1)):'';if(surfaceDirty)repaint();
  }
  function command(kind,a,b){return {kind,color,width:Number($('width').value),x1:a.x,y1:a.y,x2:b.x,y2:b.y,opacity:kind==='brush'?25:100,filled,seed:kind==='spray'?crypto.getRandomValues(new Uint32Array(1))[0]:0,id:`${uid}-${action}:${++sequence}`};}
  function queue(l){if(l.kind!=='clear')onDraw?.();optimistic.set(l.id,l);pending.push(l);repaint();}
  function point(event){const r=canvas.getBoundingClientRect();return{x:Math.max(0,Math.min(1000,Math.round((event.clientX-r.left)*1000/r.width))),y:Math.max(0,Math.min(700,Math.round((event.clientY-r.top)*700/r.height)))};}
  function clampedEnd(a,b,event){if(event.shiftKey&&['rectangle','circle'].includes(selected)){const n=Math.max(Math.abs(b.x-a.x),Math.abs(b.y-a.y));return{x:Math.max(0,Math.min(1000,a.x+Math.sign(b.x-a.x||1)*n)),y:Math.max(0,Math.min(700,a.y+Math.sign(b.y-a.y||1)*n))};}return b;}
  function transform(){const wrap=canvas.parentElement;const mx=Math.max(0,(canvas.clientWidth*zoom-wrap.clientWidth)/2),my=Math.max(0,(canvas.clientHeight*zoom-wrap.clientHeight)/2);panX=Math.max(-mx,Math.min(mx,panX));panY=Math.max(-my,Math.min(my,panY));canvas.style.transform=`translate(${panX}px,${panY}px) scale(${zoom})`;canvas.dataset.zoom=String(zoom);}
  function setZoom(value,event){const next=Math.max(1,Math.min(16,value)),r=canvas.parentElement.getBoundingClientRect(),ax=event?event.clientX-r.left-r.width/2:0,ay=event?event.clientY-r.top-r.height/2:0;panX=ax-(ax-panX)*next/zoom;panY=ay-(ay-panY)*next/zoom;zoom=next;if(zoom===1){panX=0;panY=0;}transform();}
  canvas.onpointerdown=event=>{
    if(!canDraw())return;event.preventDefault();canvas.focus({preventScroll:true});
    if(space&&event.metaKey){setZoom(zoom/2,event);return;}
    if(space&&event.altKey){setZoom(zoom*2,event);return;}
    if(space){gesture={pan:true,startX:event.clientX,startY:event.clientY,panX,panY};canvas.setPointerCapture(event.pointerId);return;}
    if(event.altKey){const p=point(event),v=ctx.getImageData(Math.min(canvas.width-1,Math.floor(p.x*canvas.width/1000)),Math.min(canvas.height-1,Math.floor(p.y*canvas.height/700)),1,1).data;setColor('#'+Array.from(v).slice(0,3).map(n=>n.toString(16).padStart(2,'0')).join(''));return;}
    if(selected==='zoom'){setZoom(event.shiftKey?zoom/2:zoom*2,event);return;}
    action++;const p=point(event);if(selected==='fill'){queue(command('fill',p,p));return;}
    canvas.setPointerCapture(event.pointerId);gesture={start:p,last:p,tool:selected,token:serverToken};
    if(['rectangle','circle','line'].includes(selected)){gesture.shape=command(selected==='circle'?'ellipse':selected==='line'?'stroke':'rectangle',p,p);repaint();}
    else queue(command(selected==='pen'?'stroke':selected,p,{x:Math.min(1000,p.x+1),y:p.y}));
  };
  canvas.onpointermove=event=>{if(!gesture||!canDraw())return;if(gesture.pan){panX=gesture.panX+event.clientX-gesture.startX;panY=gesture.panY+event.clientY-gesture.startY;transform();return;}const p=point(event);if(gesture.shape){const end=clampedEnd(gesture.start,p,event);gesture.shape={...gesture.shape,x2:end.x,y2:end.y};repaint();}else {queue(command(gesture.tool==='pen'?'stroke':gesture.tool,gesture.last,p));gesture.last=p;}};
  function finish(event){if(!gesture)return;const ended=gesture;gesture=null;if(event.type==='pointerup'&&ended.shape&&canDraw()&&ended.token===serverToken)queue(ended.shape);repaint();}
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,finish);
  window.addEventListener('blur',()=>{gesture=null;space=false;repaint();});
  canvas.ondblclick=()=>{if(selected==='zoom')setZoom(1);};
  setInterval(()=>{if(gesture?.tool==='spray'&&canDraw())queue(command('spray',gesture.last,gesture.last));},80);
  function flush(){
    if(sending)return sending;if(!pending.length)return Promise.resolve();
    if(retryAt>Date.now())return new Promise(resolve=>setTimeout(resolve,retryAt-Date.now()));
    if(!canSend()){if(retryFailedDraw())return new Promise(resolve=>setTimeout(resolve,250));pending=[];optimistic.clear();repaint();return Promise.resolve();}
    const batch=pending.splice(0,Math.max(1,Math.min(256,batchLimit()))),batchToken=serverToken;sendingBatch=batch;
    const request=send('draw',{lines:batch}).then(()=>{if(serverToken===batchToken){retryAt=0;retryWarning=false;}}).catch(e=>{if(serverToken===batchToken){if(retryFailedDraw()){const received=new Set(canonical.map(l=>l.id));pending=batch.filter(l=>!received.has(l.id)&&!hiddenActions.has(actionKey(l))).concat(pending);retryAt=Date.now()+1500;if(!retryWarning){retryWarning=true;error(e);}}else{pending=[];optimistic.clear();repaint();error(e);}}}).finally(()=>{if(sending===request){sending=null;sendingBatch=[];if(drainOnAck()&&pending.length&&canSend()&&Date.now()>=retryAt)queueMicrotask(()=>void flush());}});
    sending=request;return request;
  }
  async function flushAll(){while(pending.length||sending)await flush();}
  async function clear(useColor){if(!canDraw())return;action++;await flushAll();const l=command('clear',{x:0,y:0},{x:1000,y:700});l.color=useColor?color:'#ffffff';queue(l);await flushAll();}
  function undo(){
    if(!canDraw())return Promise.resolve();gesture=null;
    if(!canTargetUndo())return flushAll().then(()=>send('undo',{}));
    const candidates=[...canonical,...optimistic.values()].filter(l=>!hiddenActions.has(actionKey(l)));
    const last=[...candidates].reverse().find(l=>actionKey(l)&&(!isShared()||ownActions?.has(actionKey(l))||String(l.id).startsWith(uid+'-')));
    if(!last)return Promise.resolve();
    const key=actionKey(last),token=serverToken,remote=canonical.some(l=>actionKey(l)===key)||sendingBatch.some(l=>actionKey(l)===key),inflight=sending;
    hiddenActions.add(key);pending=pending.filter(l=>actionKey(l)!==key);for(const [id,l] of optimistic)if(actionKey(l)===key)optimistic.delete(id);
    resetBase();render(canonical,token,ownActions?[...ownActions]:undefined);
    if(!remote)return Promise.resolve();
    const work=undoQueue.catch(()=>{}).then(async()=>{
      await inflight;if(serverToken!==token)return;
      try{if(!canDraw())throw new Error('Drawing connection changed. Undo was not sent.');await send('undo',{undoAction:key});}catch(e){if(serverToken===token){hiddenActions.delete(key);resetBase();render(canonical,token,ownActions?[...ownActions]:undefined);}throw e;}
    });undoQueue=work;return work;
  }
  function resetPen(){gesture=null;space=false;restoring=true;filled=true;setColor('#000000');select('pen',{toggle:false});setWidth(toolPrefs.defaultWidth||3);restoring=false;rememberTools();}
  setInterval(()=>{void flush();},100);
  function keydown(event){
    if(event.key==='Tab'&&!event.ctrlKey&&!event.metaKey&&document.body.classList.contains('playing')&&document.activeElement?.id==='guess'){event.preventDefault();if(document.body.dataset.mobile!=='true')onSwitchChat();return;}
    if(event.target.closest('input,textarea,select,[contenteditable=true]')||document.querySelector('dialog[open]')||!canDraw())return;
    if(event.code==='Space'){space=true;event.preventDefault();return;}
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'&&!event.shiftKey){event.preventDefault();void undo().catch(error);return;}
    if(event.ctrlKey||event.metaKey)return;
    const key=event.key.toLowerCase(),map={s:'rectangle',c:'circle',b:'brush',p:'pen',y:'spray',e:'eraser',l:'line',z:'zoom'};
    if(map[key]){event.preventDefault();if(!event.repeat)select(map[key]);return;}
    if(key==='+'||key==='='){event.preventDefault();setZoom(zoom*2);}
    else if(key==='-'){event.preventDefault();setZoom(zoom/2);}
    else if(key==='d'){event.preventDefault();setColor(color==='#000000'?'#ffffff':'#000000');}
    else if(key==='arrowup'||key==='arrowdown'){event.preventDefault();brighten(key==='arrowup'?-16:16);}
    else if(key==='arrowleft'||key==='arrowright'){event.preventDefault();setWidth(Number($('width').value)+(key==='arrowright'?1:-1));}
    else if(/^[0-9]$/.test(key)){event.preventDefault();setWidth(key==='0'?32:key==='9'?16:Number(key));}
    else if(key==='alt')event.preventDefault();
  }
  document.addEventListener('keydown',keydown);document.addEventListener('keyup',e=>{if(e.code==='Space')space=false;});window.addEventListener('blur',()=>{space=false;gesture=null;repaint();});
  let classicLayout={},moving=null,zIndex=1000;
  const palettes=$('drawing-palettes');
  try{if(toolPrefs.rememberTools)classicLayout=JSON.parse(UrSketchStore.getItem(storageKey+'.classic')||'{}')||{};}catch{}
  // Keep pre-preset arrangements when upgrading from the old draggable palettes.
  try{const saved=JSON.parse(UrSketchStore.getItem('ursketch.settings.v1')||'{}');if(toolPrefs.rememberTools&&!Object.hasOwn(saved,'toolArrangement')&&Object.keys(classicLayout).length){toolPrefs={...toolPrefs,toolArrangement:'custom'};onArrangementChange('custom');}}catch{}
  function placeClassic(panel,x,y){
    panel.classList.add('classic-positioned');const box=panel.getBoundingClientRect();
    x=Math.max(0,Math.min(Math.max(0,innerWidth-box.width),x));y=Math.max(0,Math.min(Math.max(0,innerHeight-box.height),y));
    panel.classList.add('classic-positioned');panel.style.setProperty('--classic-x',x+'px');panel.style.setProperty('--classic-y',y+'px');
    return {x:x/innerWidth,y:y/innerHeight,rotated:panel.classList.contains('classic-rotated')};
  }
  function saveClassic(){try{if(toolPrefs.rememberTools)UrSketchStore.setItem(storageKey+'.classic',JSON.stringify(classicLayout));else UrSketchStore.removeItem(storageKey+'.classic');}catch{}}
  function custom(panel,x,y){
    for(const other of palettes.children){if(arrangement!=='custom'||!classicLayout[other.dataset.palette]){const box=other.getBoundingClientRect();classicLayout[other.dataset.palette]=placeClassic(other,box.x,box.y);}}
    classicLayout[panel.dataset.palette]=placeClassic(panel,x,y);arrangement='custom';document.body.dataset.toolArrangement='custom';
    document.body.style.removeProperty('--tool-info-right');saveClassic();onArrangementChange('custom');
  }
  function resetPositions(){for(const panel of palettes.children){panel.classList.remove('classic-positioned','classic-rotated','rotated');panel.style.removeProperty('--classic-x');panel.style.removeProperty('--classic-y');}document.body.style.removeProperty('--tool-info-right');}
  function fitClassic(){
    if(!document.body.classList.contains('playing')||!canDraw())return;
    if(arrangement==='custom'){
      for(const panel of palettes.children){const saved=classicLayout[panel.dataset.palette];if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)){panel.classList.toggle('classic-rotated',saved.rotated===true);placeClassic(panel,saved.x*innerWidth,saved.y*innerHeight);}}
      return;
    }
    if(!['top','bottom'].includes(arrangement))return;
    const drawingPanel=palettes.querySelector('.drawing-panel'),strokePanel=palettes.querySelector('.stroke-panel'),colorPanel=palettes.querySelector('.color-panel');
    drawingPanel.classList.add('classic-rotated');
    if(arrangement==='top'&&document.body.dataset.mobile!=='true'){
      const stroke=strokePanel.getBoundingClientRect(),drawingBox=drawingPanel.getBoundingClientRect();
      const pos=placeClassic(drawingPanel,stroke.left-drawingBox.width-10,6);
      document.body.style.setProperty('--tool-info-right',(innerWidth-pos.x*innerWidth+8)+'px');
    }else{
      const board=canvas.parentElement.getBoundingClientRect(),panels=[drawingPanel,strokePanel,colorPanel],gap=8;
      for(const panel of panels)panel.classList.add('classic-positioned');
      const rows=[{panels:[],width:0,height:0}],available=Math.max(1,board.width-16);
      for(const panel of panels){const box=panel.getBoundingClientRect();let row=rows.at(-1);if(row.panels.length&&row.width+gap+box.width>available){row={panels:[],width:0,height:0};rows.push(row);}row.width+=(row.panels.length?gap:0)+box.width;row.height=Math.max(row.height,box.height);row.panels.push(panel);}
      const height=rows.reduce((n,r)=>n+r.height,0)+gap*(rows.length-1);
      let y=arrangement==='bottom'?board.bottom-height-10:board.top+8;
      for(const row of rows){let x=board.left+Math.max(0,(board.width-row.width)/2);for(const panel of row.panels){placeClassic(panel,x,y);x+=panel.getBoundingClientRect().width+gap;}y+=row.height+gap;}
    }
  }
  function configure(prefs){
    const previous=toolPrefs;toolPrefs={...prefs};
    if(!previous.rememberTools&&prefs.rememberTools)rememberTools();
    if(previous.rememberTools&&!prefs.rememberTools){try{UrSketchStore.removeItem(storageKey+'.tools');UrSketchStore.removeItem(storageKey+'.classic');}catch{}}
    if(arrangement!==prefs.toolArrangement){arrangement=prefs.toolArrangement;document.body.dataset.toolArrangement=arrangement;if(arrangement!=='custom'){resetPositions();classicLayout={};saveClassic();}requestAnimationFrame(fitClassic);}
  }
  function resetTools(){
    restoring=true;filled=true;setColor('#000000');select('pen',{toggle:false});setWidth(toolPrefs.defaultWidth||3);setZoom(1);restoring=false;
    classicLayout={};resetPositions();arrangement='default';document.body.dataset.toolArrangement='default';saveClassic();rememberTools();onArrangementChange('default');
  }
  function beginTurn(){setZoom(1);if(toolPrefs.resetTurnTools!==false||!toolPrefs.rememberTools){restoring=true;filled=true;setColor('#000000');select('pen',{toggle:false});if(!toolPrefs.rememberTools)setWidth(toolPrefs.defaultWidth||3);restoring=false;rememberTools();}}
  for(const panel of palettes.children){
    const grip=panel.querySelector('.palette-grip');grip.draggable=false;
    grip.ondblclick=()=>{const box=panel.getBoundingClientRect();panel.classList.toggle('classic-rotated');custom(panel,box.x,box.y);};
    panel.addEventListener('pointerdown',()=>panel.style.zIndex=String(++zIndex));
    grip.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();const box=panel.getBoundingClientRect();moving={panel,x:e.clientX-box.left,y:e.clientY-box.top,startX:e.clientX,startY:e.clientY,moved:false};grip.setPointerCapture(e.pointerId);};
    grip.onpointermove=e=>{if(!moving||moving.panel!==panel)return;if(!moving.moved&&Math.hypot(e.clientX-moving.startX,e.clientY-moving.startY)<3)return;moving.moved=true;custom(panel,e.clientX-moving.x,e.clientY-moving.y);};
    const finish=e=>{if(moving?.panel===panel){moving=null;if(grip.hasPointerCapture(e.pointerId))grip.releasePointerCapture(e.pointerId);}};
    grip.onpointerup=finish;grip.onpointercancel=finish;
  }
  canvas.tabIndex=0;resetBase();repaint();setColor(color);select('pen',{toggle:false});setWidth(toolPrefs.defaultWidth||3);
  try{const saved=toolPrefs.rememberTools&&JSON.parse(UrSketchStore.getItem(storageKey+'.tools')||'null');if(saved&&(saved.revision||0)===(toolPrefs.toolsRevision||0)){filled=saved.filled!==false;if(/^#[0-9a-f]{6}$/i.test(saved.color))setColor(saved.color);if(/^#[0-9a-f]{6}$/i.test(saved.shadeOrigin)&&Number.isSafeInteger(saved.shadeStep)){shadeOrigin=saved.shadeOrigin.toLowerCase();shadeStep=saved.shadeStep;brighten(0);}if(Number.isFinite(saved.width))setWidth(saved.width);if(definitions.some(d=>d[0]===saved.selected&&!['clear','undo','reset-tools'].includes(d[0])))select(saved.selected,{toggle:false});}}catch{}
  restoring=false;configure(toolPrefs);
  function mosaic(){const sample=document.createElement('canvas');sample.width=1000;sample.height=700;const c=sample.getContext('2d',{willReadFrequently:true});c.drawImage(canvas,0,0,1000,700);const pixels=c.getImageData(0,0,1000,700).data,colors=[];for(let gy=0;gy<5;gy++)for(let gx=0;gx<5;gx++){let r=0,g=0,b=0;for(let y=gy*140;y<(gy+1)*140;y++)for(let x=gx*200;x<(gx+1)*200;x++){const i=(y*1000+x)*4;r+=pixels[i];g+=pixels[i+1];b+=pixels[i+2];}colors.push((Math.round(r/28000)<<16)|(Math.round(g/28000)<<8)|Math.round(b/28000));}return colors;}
  function paintObscured(){const colors=obscuredColors;ctx.save();ctx.setTransform(canvas.width/5,0,0,canvas.height/5,0,0);ctx.globalAlpha=1;for(let i=0;i<25;i++){ctx.fillStyle='#'+(colors?.[i]??0xffffff).toString(16).padStart(6,'0');ctx.fillRect(i%5,Math.floor(i/5),1,1);}ctx.restore();}
  function obscure(colors){obscuredColors=Array.isArray(colors)?colors.slice():null;repaint();}
  function interrupt(){gesture=null;space=false;repaint();}
  return {snapshot(){const all=new Map();for(const l of [...canonical,...optimistic.values()])if(!hiddenActions.has(actionKey(l)))all.set(l.id,l);return [...all.values()];},restorePending(lines){for(const l of lines){if(canonical.some(c=>c.id===l.id)||optimistic.has(l.id))continue;optimistic.set(l.id,l);pending.push(l);}repaint();},render,syncControls,resolution,mosaic,obscure,flushAll,clear,resetView(){setZoom(1);},configure,resetTools,resetPen,beginTurn,fit(){transform();fitClassic();},interrupt,cancel(){gesture=null;pending=[];optimistic.clear();hiddenActions.clear();resetBase();render(canonical,serverToken,ownActions?[...ownActions]:undefined,obscuredColors);setZoom(1);},undo,get selected(){return selected;},get color(){return color;},get zoom(){return zoom;},select,setColor,setWidth};
}

/* Saved characters use stable part IDs, never positions in a menu. */
const CHARACTER_CATALOG={"viewBox":[0,0,471.34,435],"defaults":{"body":"calico","face":"sad","hat":"propellor-hat"},"parts":{"body":[{"id":"black","label":"Black","asset":"characters/body/black.svg","x":0,"y":35,"width":471.34,"height":364.92,"url":"/apps/ursketch/media/4bc821b6cf31155f/characters/body/black.svg"},{"id":"calico","label":"Calico","asset":"characters/body/calico.svg","x":0,"y":35,"width":471.34,"height":364.92,"url":"/apps/ursketch/media/cfacb7ec5795d734/characters/body/calico.svg"},{"id":"green","label":"Green","asset":"characters/body/green.svg","x":0,"y":35,"width":471.34,"height":364.92,"url":"/apps/ursketch/media/0de5cd7cc13e9261/characters/body/green.svg"},{"id":"grey","label":"Grey","asset":"characters/body/grey.svg","x":0,"y":35,"width":471.34,"height":364.92,"url":"/apps/ursketch/media/1821246b9d522251/characters/body/grey.svg"},{"id":"orange","label":"Orange","asset":"characters/body/orange.svg","x":0,"y":35,"width":471.34,"height":364.92,"url":"/apps/ursketch/media/ccdbff6cf1e0f479/characters/body/orange.svg"},{"id":"white","label":"White","asset":"characters/body/white.svg","x":0,"y":35,"width":471.34,"height":364.92,"url":"/apps/ursketch/media/9e158edf65370425/characters/body/white.svg"},{"id":"pink","label":"Pink","asset":"characters/body/pink.svg","x":0,"y":35,"width":471.34,"height":364.92,"url":"/apps/ursketch/media/1d174097fe51d45e/characters/body/pink.svg"},{"id":"siamese","label":"Siamese","asset":"characters/body/siamese.svg","x":0,"y":35,"width":471.34,"height":364.92,"url":"/apps/ursketch/media/a939e2ebf38a3557/characters/body/siamese.svg"},{"id":"pumpkin","label":"Pumpkin","asset":"characters/body/pumpkin.svg","x":0,"y":35,"width":471.34,"height":364.92,"url":"/apps/ursketch/media/d5b0aaa719d9f025/characters/body/pumpkin.svg"},{"id":"tortie","label":"Tortie","asset":"characters/body/tortie.svg","x":0,"y":35,"width":471.34,"height":364.92,"url":"/apps/ursketch/media/bf8e095c457884b9/characters/body/tortie.svg"},{"id":"tuxedo","label":"Tuxedo","asset":"characters/body/tuxedo.svg","x":0,"y":35,"width":471.34,"height":364.92,"url":"/apps/ursketch/media/fb61cd8de213b109/characters/body/tuxedo.svg"}],"face":[{"id":"alien","label":"Alien","asset":"characters/face/alien.svg","x":92.695,"y":228.47,"width":254.61,"height":92.72,"url":"/apps/ursketch/media/3956118106603b65/characters/face/alien.svg"},{"id":"excited","label":"Excited","asset":"characters/face/excited.svg","x":98.48,"y":220,"width":243.04,"height":129.9,"url":"/apps/ursketch/media/40e2e7105eb6bf0b/characters/face/excited.svg"},{"id":"garfield","label":"Garfield","asset":"characters/face/garfield.svg","x":92.695,"y":180,"width":254.61,"height":204.52934,"url":"/apps/ursketch/media/5ca143ca6428cd7d/characters/face/garfield.svg"},{"id":"mischief","label":"Mischief","asset":"characters/face/mischief.svg","x":92.695,"y":210.17,"width":254.61,"height":113.96,"url":"/apps/ursketch/media/ee1c727eb5b88ebf/characters/face/mischief.svg"},{"id":"neutral","label":"Neutral","asset":"characters/face/neutral.svg","x":92.695,"y":211.38,"width":254.61,"height":111.18,"url":"/apps/ursketch/media/3e2169ab9970d634/characters/face/neutral.svg"},{"id":"raspberry","label":"Raspberry","asset":"characters/face/raspberry.svg","x":98.48,"y":240,"width":243.04,"height":172.23,"url":"/apps/ursketch/media/28c63531e79b43f3/characters/face/raspberry.svg"},{"id":"sad","label":"Sad","asset":"characters/face/sad.svg","x":64.175,"y":222.28,"width":312.14,"height":145.12,"url":"/apps/ursketch/media/823816305fbc12e6/characters/face/sad.svg"},{"id":"scared","label":"Scared","asset":"characters/face/scared.svg","x":92.695,"y":223.22,"width":254.61,"height":90.39,"url":"/apps/ursketch/media/bf195c687427f5e0/characters/face/scared.svg"},{"id":"shocked","label":"Shocked","asset":"characters/face/shocked.svg","x":92.695,"y":226.19,"width":254.61,"height":168.99,"url":"/apps/ursketch/media/491ad85d1e16e335/characters/face/shocked.svg"},{"id":"sleepy","label":"Sleepy","asset":"characters/face/sleepy.svg","x":47.22,"y":157,"width":294.49,"height":209.2,"url":"/apps/ursketch/media/d8d7affbe6a06301/characters/face/sleepy.svg"},{"id":"arlene","label":"Arlene","asset":"characters/face/arlene.svg","x":109.3,"y":180,"width":221.40307,"height":247.92396,"url":"/apps/ursketch/media/6c7b73e51002e384/characters/face/arlene.svg"},{"id":"nermal","label":"Nermal","asset":"characters/face/nermal.svg","x":93.8113,"y":180,"width":252.3774,"height":204.52934,"url":"/apps/ursketch/media/9bcba38caa8d665f/characters/face/nermal.svg"}],"hat":[{"id":"none","label":"None"},{"id":"alien-ears","label":"Alien Ears","asset":"characters/hat/alien-ears.svg","x":154.785,"y":112.55,"width":130.43,"height":87.45,"url":"/apps/ursketch/media/956d15218df5f816/characters/hat/alien-ears.svg"},{"id":"baseball-cap","label":"Baseball Cap","asset":"characters/hat/baseball-cap.svg","x":134.27,"y":119.58,"width":171.46,"height":80.42,"url":"/apps/ursketch/media/9d4fc763d064e125/characters/hat/baseball-cap.svg"},{"id":"beret","label":"Beret","asset":"characters/hat/beret.svg","x":106.375,"y":109.84,"width":227.25,"height":90.16,"url":"/apps/ursketch/media/b08f01539866d758/characters/hat/beret.svg"},{"id":"bow","label":"Bow","asset":"characters/hat/bow.svg","x":158.985,"y":100.62,"width":122.03,"height":99.38,"url":"/apps/ursketch/media/53255780c42b5fd9/characters/hat/bow.svg"},{"id":"crown","label":"Crown","asset":"characters/hat/crown.svg","x":158.83,"y":116.1,"width":122.34,"height":83.9,"url":"/apps/ursketch/media/c114d4fc96f10827/characters/hat/crown.svg"},{"id":"curly-thing","label":"Curly Thing","asset":"characters/hat/curly-thing.svg","x":193.09,"y":92.45,"width":53.82,"height":107.55,"url":"/apps/ursketch/media/7620416c5ddee280/characters/hat/curly-thing.svg"},{"id":"halo-wings","label":"Halo Wings","asset":"characters/hat/halo-wings.svg","x":98.92,"y":60.68,"width":242.16,"height":94.32,"url":"/apps/ursketch/media/78bcc8ea5c851986/characters/hat/halo-wings.svg"},{"id":"party-hat","label":"Party Hat","asset":"characters/hat/party-hat.svg","x":171.0,"y":40.69,"width":98.0,"height":159.31,"url":"/apps/ursketch/media/f2529c4cbb7f0181/characters/hat/party-hat.svg"},{"id":"propellor-hat","label":"Propellor Hat","asset":"characters/hat/propellor-hat.svg","x":143.4,"y":93.21,"width":153.2,"height":106.79,"url":"/apps/ursketch/media/7bca90b98223ecfa/characters/hat/propellor-hat.svg"},{"id":"wizard-hat","label":"Wizard Hat","asset":"characters/hat/wizard-hat.svg","x":149.475,"y":23.2,"width":141.05,"height":176.8,"url":"/apps/ursketch/media/1ca10671ec6cbdc8/characters/hat/wizard-hat.svg"},{"id":"nerd-glasses","label":"Nerd Glasses","asset":"characters/hat/nerd-glasses.svg","x":90,"y":210,"width":260,"height":124.61188,"url":"/apps/ursketch/media/a46feccff3a3e56a/characters/hat/nerd-glasses.svg"},{"id":"fedora","label":"Fedora","asset":"characters/hat/fedora.svg","x":124.305,"y":100.86,"width":191.39,"height":99.14,"url":"/apps/ursketch/media/4a751cda79752522/characters/hat/fedora.svg"},{"id":"cake-hat","label":"Cake Hat","asset":"characters/hat/cake-hat.svg","x":158.01,"y":79.39,"width":123.98,"height":120.61,"url":"/apps/ursketch/media/178100f5f95a3104/characters/hat/cake-hat.svg"},{"id":"daisy","label":"Daisy","asset":"characters/hat/daisy.svg","x":173.525,"y":78.01,"width":92.95,"height":121.99,"url":"/apps/ursketch/media/2bac87bbfac4246a/characters/hat/daisy.svg"}]}};
const characterParts=['body','face','hat'];
function normalizeCharacter(value){
  return Object.fromEntries(characterParts.map(part=>[part,typeof value?.[part]==='string'&&/^[a-z0-9-]{1,40}$/.test(value[part])?value[part]:CHARACTER_CATALOG.defaults[part]]));
}
function createCharacter(value,{className='',label='Player character'}={}){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox',CHARACTER_CATALOG.viewBox.join(' '));svg.setAttribute('preserveAspectRatio','xMidYMid meet');svg.classList.add('cat-character');if(className)svg.classList.add(className);svg.setAttribute('role','img');svg.setAttribute('aria-label',label);
  const selected=normalizeCharacter(value);
  for(const part of characterParts){
    const choices=CHARACTER_CATALOG.parts[part],entry=choices.find(v=>v.id===selected[part])||choices.find(v=>v.id===CHARACTER_CATALOG.defaults[part]);
    if(!entry?.url)continue;
    const image=document.createElementNS('http://www.w3.org/2000/svg','image');
    for(const name of ['x','y','width','height'])image.setAttribute(name,String(entry[name]));image.setAttribute('href',entry.url);image.dataset.part=part;image.dataset.partId=entry.id;svg.append(image);
  }
  return svg;
}
function createCharacterBuilder({initial,onChange}){
  let value=normalizeCharacter(initial),dirty=false;
  const stage=document.getElementById('character-preview'),status=document.getElementById('character-status');
  function render(){
    stage.replaceChildren(createCharacter(value,{label:'Your character preview'}));
    for(const part of characterParts){const entry=CHARACTER_CATALOG.parts[part].find(p=>p.id===value[part]);document.getElementById('character-'+part+'-value').textContent=entry?.label||'Saved option (unavailable)';}
  }
  for(const button of document.querySelectorAll('[data-character-part]'))button.onclick=()=>{
    const part=button.dataset.characterPart,choices=CHARACTER_CATALOG.parts[part],i=choices.findIndex(p=>p.id===value[part]),step=Number(button.dataset.step);
    const next=i<0?(step>0?0:choices.length-1):(i+step+choices.length)%choices.length;
    value={...value,[part]:choices[next].id};dirty=true;render();status.textContent=`${part}: ${choices.find(p=>p.id===value[part]).label}`;onChange?.({...value});
  };
  render();return{get value(){return{...value};},get dirty(){return dirty;},restore(next){if(dirty)return;value=normalizeCharacter(next);render();}};
}

/* Shared Groups composer flow for friends and support. */
async function openGroupsDm(ship){
  if(window.UrSketchChat)return window.UrSketchChat.open({ship});
  if(!/^~[a-z-]+$/.test(ship))throw new Error('This player does not have a valid Urbit ID.');
  const path='/apps/groups/dm/'+encodeURIComponent(ship),tab=window.open('/apps/groups/','_blank');
  if(!tab)throw new Error('Allow pop-ups for your ship to open a Groups DM.');
  // Keep the same-origin handle while preparing the composer, without giving
  // the Groups tab access to its opener. Never click a message Send control.
  tab.opener=null;
  const deadline=Date.now()+90000;
  const visible=e=>e&&e.getClientRects().length&&!e.disabled;
  const wait=async find=>{
    while(Date.now()<deadline){
      if(tab.closed)throw new Error('The Groups tab was closed before the DM opened.');
      if(tab.location.href==='about:blank'){await new Promise(resolve=>setTimeout(resolve,350));continue;}
      if(tab.location.origin!==location.origin)throw new Error('Log into Groups on your ship, then try DM again.');
      if(tab.location.pathname.includes('/group/')||tab.location.pathname.includes('/dm/')&&tab.location.pathname!==path)throw new Error('The Groups tab moved to another conversation. Click DM to try again.');
      const value=find(tab.document);if(value)return value;
      await new Promise(resolve=>setTimeout(resolve,350));
    }
    throw new Error('Groups did not finish opening the DM. Try again after Groups has loaded.');
  };
  const exact=(root,text)=>[...root.querySelectorAll('button,[role=button],span')].find(e=>visible(e)&&e.textContent.trim()===text);
  const composer=doc=>visible(doc.querySelector('[data-testid="MessageInput"]'));
  const trigger=await wait(doc=>visible(doc.querySelector('[data-testid="CreateChatSheetTrigger"]'))&&doc.querySelector('[data-testid="CreateChatSheetTrigger"]'));
  trigger.click();
  (await wait(doc=>exact(doc,'New Message'))).click();
  // A bare DM URL does not create Groups' local pending conversation. Use its
  // own New Message flow so both existing and first-time recipients work.
  const field=await wait(doc=>[...doc.querySelectorAll('input')].find(e=>visible(e)&&e.placeholder==='Filter by nickname or id'));
  Object.getOwnPropertyDescriptor(tab.HTMLInputElement.prototype,'value').set.call(field,ship);
  field.dispatchEvent(new tab.Event('input',{bubbles:true}));
  field.dispatchEvent(new tab.Event('change',{bubbles:true}));
  (await wait(doc=>{
    const input=[...doc.querySelectorAll('input')].find(e=>visible(e)&&e.placeholder==='Filter by nickname or id');
    return input&&input.value===ship&&exact(input.closest('[role=dialog]')||doc,ship);
  })).click();
  return tab;
}

/* Disclosed words and their original room routes live on the player's ship. */
const UrSketchFeedback=(()=>{
  const key='ursketch.feedback.records.v2',legacy='ursketch.feedback.words.v1',$=id=>document.getElementById(id);
  const labels={hard:'This word is too hard',misspelled:'Misspelled',other:'Other'};
  const plain=value=>String(value??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g,'');
  const response=value=>Array.from(plain(value)).slice(0,500).join('');
  const validWord=word=>typeof word==='string'&&word.length>0&&word.length<=64&&!/[\x00-\x1f\x7f]/.test(word);
  const route=r=>r&&/^~[a-z-]+$/.test(r.host)&&/^[a-z0-9-]{1,40}$/.test(r.room);
  let busy=false,attempt=null;
  function records(){
    try{
      const saved=JSON.parse(UrSketchStore.getItem(key)||'null');
      if(Array.isArray(saved))return saved.filter(r=>r&&validWord(r.word)).slice(0,10);
      const old=JSON.parse(UrSketchStore.getItem(legacy)||'[]');return Array.isArray(old)?old.filter(validWord).slice(0,10).map(word=>({word})):[];
    }catch{return[];}
  }
  function remember(word,context){
    if(!validWord(word))return;const before=records(),old=before.find(r=>r.word===word);
    const next=route(context)?{word,host:context.host,room:context.room,title:context.title||context.room}:old||{word};
    if(before[0]?.word===word&&JSON.stringify(before[0])===JSON.stringify(next))return;
    UrSketchStore.setItem(key,JSON.stringify([next,...before.filter(r=>r.word!==word)].slice(0,10)));render();
  }
  function observe(view,messages=[],context={}){
    for(const m of messages){
      let match;
      if(m.kind==='round-result')match=m.text?.match(/word: "([^\r\n]+)"$/);
      else if(m.kind==='found-word')match=m.text?.match(/^You found the word: (.+)!$/);
      else if(m.kind==='artist-word')match=m.text?.match(/^You're up next to draw! Your word is: (.+)$/);
      if(match)remember(match[1],context);
    }
    const self=UrSketchStore.ship||window.URSKETCH_SHIP;
    if(['reveal','finished'].includes(view.phase)||view.phase==='drawing'&&view.players?.[0]?.ship===self)remember(view.answer,context);
  }
  function selected(){return records().find(r=>r.word===$('feedback-word')?.value);}
  function update(){
    if(!$('feedback-word'))return;
    const other=$('feedback-reason').value==='other';$('feedback-custom').hidden=!other;
    const text=response($('feedback-text').value);if(text!==$('feedback-text').value)$('feedback-text').value=text;
    $('feedback-count').value=String(Array.from(text).length);
    const r=selected(),ready=route(r)&&Object.hasOwn(labels,$('feedback-reason').value)&&(!other||!!text.trim());
    $('feedback-draft').disabled=busy||!ready;$('feedback-draft').setAttribute('aria-disabled',String(busy||!ready));
    $('feedback-draft').textContent=busy?'Sending feedback…':'Submit word feedback';
    $('feedback-route').textContent=route(r)?`Sent by ${r.host} to ~sarhut through Groups.`:r?'Room information is unavailable for this older entry. Words seen in new rounds will include their host.':'';
  }
  function render(){
    const select=$('feedback-word');if(!select)return;
    const previous=select.value,list=records();select.replaceChildren(...list.map(r=>new Option(r.word,r.word)));
    if(list.some(r=>r.word===previous))select.value=previous;
    select.disabled=$('feedback-reason').disabled=busy||!list.length;$('feedback-text').disabled=busy;$('feedback-empty').hidden=!!list.length;update();
  }
  // This one-request channel also works from the intro, after leaving a room,
  // and for words from a different host. No Groups browser tab is needed.
  async function deliver(r,reason,note,nonce){
    const self=UrSketchStore.ship||window.URSKETCH_SHIP;if(!self)throw new Error('Open urSketch on your ship to submit feedback.');
    const path='/~/channel/ursketch-feedback-'+crypto.randomUUID(),request='feedback-'+crypto.randomUUID();let events,timer;
    const send=async actions=>{const result=await fetch(path,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(actions),signal:AbortSignal.timeout(30000)});if(!result.ok)throw new Error('Your ship could not open the feedback request.');};
    try{
      const watch=`/word-feedback/${nonce}/${self}`;
      await send([{id:1,action:'subscribe',ship:self.slice(1),app:'ursketch',path:r.host===self?watch:`/proxy/${r.host}${watch}`},{id:2,action:'subscribe',ship:self.slice(1),app:'ursketch',path:'/relay'}]);
      const receipt=new Promise((resolve,reject)=>{
        timer=setTimeout(()=>reject(new Error('The host has not confirmed feedback yet. Retry to check the same submission.')),120000);
        events=new EventSource(path);
        events.onmessage=event=>{
          let message;try{message=JSON.parse(event.data);}catch{return;}
          void send([{id:100+Number(event.lastEventId),action:'ack','event-id':Number(event.lastEventId)}]).catch(()=>{});
          if(message.err){reject(new Error('The room host could not accept feedback. The room may be closed or unavailable.'));return;}
          const data=message.json;if(data?.kind==='ack'&&data.request===request&&data.ok===false){reject(new Error('The room host could not accept feedback. Rejoin its room or retry later.'));return;}if(message.response!=='diff'||data?.kind!=='word-feedback'||data.nonce!==nonce||data.host!==r.host)return;
          if(data.status==='queued')resolve();else if(data.status==='failed')reject(new Error(data.error||'The room host could not send feedback.'));
        };
      });
      // Attach the rejection handler before starting another network operation.
      receipt.catch(()=>{});
      await send([{id:3,action:'poke',ship:self.slice(1),app:'ursketch',mark:'json',json:{action:'word-feedback',host:r.host,room:r.room,request,nonce,word:r.word,reason,note}}]);
      await receipt;
    }finally{
      clearTimeout(timer);events?.close();await send([{id:999999,action:'delete'}]).catch(()=>{});
    }
  }
  function setup(){
    $('feedback-word').onchange=update;$('feedback-reason').onchange=update;$('feedback-text').oninput=update;
    $('feedback-draft').onclick=async()=>{
      if(busy)return;update();if($('feedback-draft').disabled)return;
      const r=selected(),reason=$('feedback-reason').value,note=reason==='other'?response($('feedback-text').value).trim():'';
      const signature=JSON.stringify([r.host,r.room,r.word,reason,note]);if(attempt?.signature!==signature)attempt={signature,nonce:crypto.randomUUID()};
      busy=true;render();$('feedback-status').textContent=`Waiting for ${r.host}…`;
      try{await deliver(r,reason,note,attempt.nonce);$('feedback-status').textContent=`Feedback queued by ${r.host} for ~sarhut.`;attempt=null;$('feedback-text').value='';}
      catch(error){$('feedback-status').textContent=error.message||'Could not submit feedback. Retry the same submission.';}
      finally{busy=false;render();}
    };
    let opening=false;
    $('feedback-dm').onclick=()=>{if(opening)return;opening=true;$('feedback-dm-status').textContent='';void openGroupsDm('~sarhut').catch(error=>{$('feedback-dm-status').textContent=error.message||'Could not open Groups.';}).finally(()=>{opening=false;});};
    window.addEventListener('ursketch:ship-sync',render);render();
  }
  return{observe,render,setup};
})();

/* A bounded declarative theme format. No imported CSS, scripts or remote URLs. */
window.UrSketchThemes=(()=>{
  const key='ursketch.themes.v1',limit=12,fields={background:'Background',backgroundEnd:'Gradient end',surface:'Panels',text:'Interface text',heading:'Headings',border:'Borders',accent:'Accent',button:'Button top',buttonEnd:'Button bottom',buttonText:'Button text',log:'Unselected chat',selected:'Selected chat',logText:'Chat text'};
  const defaults={background:'#bfbfbf',backgroundEnd:'#eeeeee',surface:'#c0c0c0',text:'#000000',heading:'#000000',border:'#eeeeee',accent:'#728496',button:'#ffffff',buttonEnd:'#d5d5d5',buttonText:'#444444',log:'#ffffff',selected:'#ffffdc',logText:'#000000'};
  const fonts={verdana:'Verdana,Arial,sans-serif',system:'system-ui,sans-serif',serif:'Georgia,serif',mono:'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'};
  const enumValue=(v,allowed,fallback)=>allowed.includes(v)?v:fallback;
  function normalize(raw,strict=false){
    if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Choose an urSketch theme JSON file.');
    if(strict&&(raw.format!=='ursketch-theme'||raw.version!==1))throw Error('This is not a supported urSketch theme file.');
    if(strict&&raw.base!=null&&raw.base!=='classic')throw Error('This editor uses Classic as its base theme.');
    const name=String(raw.name||'My theme').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,40)||'My theme',colors={};
    for(const [k,fallback]of Object.entries(defaults)){const value=raw.colors?.[k];if(strict&&!/^#[0-9a-f]{6}$/i.test(value||''))throw Error('Invalid color for '+fields[k]+'. Use six-digit hex colors.');colors[k]=/^#[0-9a-f]{6}$/i.test(value||'')?value.toLowerCase():fallback;}
    const number=(v,min,max,fallback)=>Number.isFinite(v)?Math.max(min,Math.min(max,Math.round(v))):fallback;
    return{format:'ursketch-theme',version:1,base:'classic',id:typeof raw.id==='string'&&/^[a-z0-9-]{1,48}$/.test(raw.id)?raw.id:'',name,colors,background:enumValue(raw.background,['classic','solid','gradient','dots','grid','frost'],'classic'),angle:number(raw.angle,0,360,135),imageStrength:number(raw.imageStrength,0,100,80),font:enumValue(raw.font,Object.keys(fonts),'verdana'),radius:number(raw.radius,0,16,0),borderWidth:number(raw.borderWidth,0,3,2),buttons:enumValue(raw.buttons,['classic','bevel','flat','glass'],'classic')};
  }
  function read(){try{const data=JSON.parse(UrSketchStore.getItem(key)||'[]');if(!Array.isArray(data))return[];const ids=new Set();return data.slice(0,limit).flatMap(raw=>{try{const t=normalize(raw);if(!t.id||ids.has(t.id))return[];ids.add(t.id);return[t];}catch{return[];}});}catch{return[];}}
  function write(list){const data=JSON.stringify(list);if(new TextEncoder().encode(data).length>24000)throw Error('The theme collection is too large. Export and remove an older theme.');UrSketchStore.setItem(key,data);}
  function background(t){const c=t.colors;if(t.background==='classic')return(c.background===defaults.background?'':`linear-gradient(${c.background}88,${c.background}88),`)+`var(--editor-classic-metal) center/100% 100% no-repeat`;if(t.background==='solid')return c.background;if(t.background==='dots')return`radial-gradient(${c.accent}44 1px,transparent 1px) 0 0/18px 18px,${c.background}`;if(t.background==='grid')return`linear-gradient(${c.border}44 1px,transparent 1px) 0 0/24px 24px,linear-gradient(90deg,${c.border}44 1px,transparent 1px) 0 0/24px 24px,${c.background}`;if(t.background==='frost'){const rgb=c.background.match(/[0-9a-f]{2}/g).map(n=>parseInt(n,16)).join(',');return`linear-gradient(rgba(${rgb},${1-t.imageStrength/100}),rgba(${rgb},${1-t.imageStrength/100})),var(--editor-frost) center/cover no-repeat`;}return`linear-gradient(${t.angle}deg,${c.background},${c.backgroundEnd})`;}
  const properties=['--theme-bg','--theme-pattern','--theme-badge','--theme-surface','--theme-sheet','--theme-text','--theme-heading','--theme-border','--theme-accent','--theme-soft','--theme-button','--theme-radius','--theme-shadow','--theme-bar','--theme-font','--custom-log','--custom-selected','--custom-log-text','--custom-button-text','--custom-border-width','--custom-button-radius','--custom-button-border','--custom-tool-button'];
  function paint(target,t){const c=t.colors,button=t.buttons==='classic'&&c.button===defaults.button&&c.buttonEnd===defaults.buttonEnd?'linear-gradient(#fff 0%,#f8f8f8 45%,#d5d5d5 53%,#f7f7f7 100%)':t.buttons==='classic'?`linear-gradient(${c.button} 0%,${c.button} 45%,${c.buttonEnd} 53%,${c.button} 100%)`:t.buttons==='flat'?c.button:t.buttons==='glass'?`linear-gradient(${c.button} 0%,${c.button} 46%,${c.buttonEnd} 50%,${c.button} 100%)`:`linear-gradient(${c.button},${c.buttonEnd})`;
    const values=[background(t),'none','none',c.surface,c.surface,c.text,c.heading,c.border,c.accent,c.selected,button,t.radius+'px',t.buttons==='classic'?'inset 1px 1px 0 #fff,inset -1px -1px 0 #aaa,0 1px 1px #0004':t.buttons==='flat'?'none':'inset 0 1px #ffffff88,0 1px 2px #00000022','transparent',fonts[t.font],c.log,c.selected,c.logText,c.buttonText,t.borderWidth+'px',t.buttons==='classic'?'4px':t.radius+'px',t.buttons==='classic'&&c.border===defaults.border?'#858585':c.border,t.buttons==='classic'&&c.surface===defaults.surface?'#d5d5d5':button];properties.forEach((p,i)=>target.style.setProperty(p,values[i]));}
  function apply(id){properties.forEach(p=>document.body.style.removeProperty(p));if(id){const t=read().find(t=>t.id===id);if(t)paint(document.body,t);}}
  function options(select){for(const option of select.querySelectorAll('[data-custom-theme]'))option.remove();for(const theme of read()){const option=new Option(theme.name+' · Custom','custom/'+theme.id);option.dataset.customTheme='true';select.add(option);}}
  function seed(){return normalize({name:'My theme',base:'classic',colors:{...defaults},background:'classic',buttons:'classic',font:'verdana',radius:0,borderWidth:2});}
  function mount({commit,removed,current}){
    const $=id=>document.getElementById(id),root=$('theme-editor');if(!root)return{close(){},refresh(){}};
    let draft=null,editing='',opened=false;const node=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
    root.innerHTML='<div class="theme-editor-heading"><div><h3>Theme editor <small>(experimental)</small></h3><p>Base theme: Classic. Edit its colors and styling. Your drawing canvas and player-status colors stay unchanged.</p></div><button id="theme-editor-back" type="button">Back to Themes</button></div><div class="theme-editor-library"><label>Saved themes<select id="theme-editor-library"></select></label><button id="theme-editor-new" type="button">New theme</button><button id="theme-editor-copy" type="button">Duplicate</button><button id="theme-editor-delete" type="button">Delete theme</button></div><form id="theme-editor-form"><div class="theme-editor-grid"><div class="theme-editor-fields"><label for="theme-editor-name">Theme name</label><input id="theme-editor-name" maxlength="40" required><label for="theme-editor-seed">Color preset</label><select id="theme-editor-seed"><option value="classic">Classic silver</option><option value="winter">Winter ice</option><option value="terminal">Terminal</option><option value="paper">Warm paper</option><option value="custom" disabled>Custom colors</option></select><div id="theme-editor-colors" class="theme-editor-colors"></div><label>Background<select id="theme-editor-background"><option value="classic">Classic metal</option><option value="solid">Solid color</option><option value="gradient">Gradient</option><option value="dots">Dots</option><option value="grid">Grid</option><option value="frost">Winter frost artwork</option></select></label><label id="theme-editor-angle-row">Gradient angle <output id="theme-editor-angle-value"></output><input id="theme-editor-angle" type="range" min="0" max="360" step="15"></label><label id="theme-editor-image-row">Artwork strength <output id="theme-editor-image-value"></output><input id="theme-editor-image" type="range" min="0" max="100" step="5"></label><label>Font<select id="theme-editor-font"><option value="verdana">Verdana (classic)</option><option value="system">System sans serif</option><option value="serif">Serif</option><option value="mono">Monospaced</option></select></label><label>Buttons<select id="theme-editor-buttons"><option value="classic">Classic silver</option><option value="bevel">Soft bevel</option><option value="flat">Flat</option><option value="glass">Glossy</option></select></label><label>Rounded corners <output id="theme-editor-radius-value"></output><input id="theme-editor-radius" type="range" min="0" max="16"></label><label>Border width <output id="theme-editor-border-value"></output><input id="theme-editor-border" type="range" min="0" max="3"></label></div><div class="theme-editor-preview-column"><h4>Live preview</h4><div id="theme-editor-preview"><div class="te-header"><span class="te-logo" role="img" aria-label="urSketch"></span><div><span class="te-button">Leave</span><span class="te-button">Settings</span><span class="te-button">How to Play</span><span class="te-button">Friends</span></div><small>Round 2 of 10<br>Your room<br><b>Word: cat</b></small><span class="te-dial" aria-hidden="true"></span></div><div class="te-game"><div class="te-left"><div class="te-top"><div class="te-roster"><b>Users (3)</b><p class="te-self">You <span>12</span></p><p>Snowcat <span>9</span></p><p>Meep <span>5</span></p></div><div class="te-log"><b>Game</b><p>Snowcat: a sleepy cat?</p><p class="te-notice">You found the word!</p><p>The selected chat uses your chosen highlight.</p></div></div><div class="te-input">Type your guess…</div><div class="te-chat"><b>Chat</b><p>Meep: Nice drawing!</p><p>Your friends are here.</p></div></div><div class="te-canvas"><div class="te-classic-tools" aria-hidden="true"></div><svg viewBox="0 0 180 180" role="img" aria-label="A cat drawn on the protected white canvas"><path d="M35 88 27 37 66 57Q93 41 119 58l36-21-7 58q13 53-56 53Q24 145 35 88Z M58 91h1m57 0h1M83 109l10 8 10-8m-10 8v9m-34-14-32-6m34 17-36 3m103-15 30-6m-31 18 32 4" stroke="#222" stroke-width="4" fill="none" stroke-linecap="round"/></svg><span>White drawing canvas</span></div></div><div class="te-tools"><span class="te-button">Give Hint</span><span class="te-button">Skip</span><i style="background:#000"></i><i style="background:#f50808"></i><i style="background:#0b02f1"></i></div></div><p id="theme-editor-contrast" class="theme-editor-note" role="status"></p><p class="theme-editor-note">Edits stay in this preview until you choose Save &amp; use theme.</p><p id="theme-editor-status" role="status"></p></div></div><div class="theme-editor-actions"><button id="theme-editor-save" type="submit">Save &amp; use theme</button><button id="theme-editor-export" type="button">Export theme</button><label class="theme-editor-import">Import theme<input id="theme-editor-import" type="file" accept=".json,application/json"></label></div></form>';
    const actionBar=root.querySelector('.theme-editor-actions');$('theme-editor-form').prepend(actionBar);actionBar.append($('theme-editor-status'));
    for(const [k,label]of Object.entries(fields)){const row=node('label',label);row.htmlFor='te-color-'+k;const input=node('input');input.type='color';input.id='te-color-'+k;input.dataset.themeColor=k;row.append(input);$('theme-editor-colors').append(row);}
    function message(text){$('theme-editor-status').textContent=text;}
    function refresh(){const select=$('theme-editor-library');select.replaceChildren(new Option('New theme',''));for(const t of read())select.add(new Option(t.name,t.id));select.value=editing;$('theme-editor-delete').disabled=!editing;}
    function contrast(a,b){const luminance=h=>{const c=h.match(/[a-f0-9]{2}/gi).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];},x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
    function preview(){paint($('theme-editor-preview'),draft);$('theme-editor-angle-row').hidden=draft.background!=='gradient';$('theme-editor-image-row').hidden=draft.background!=='frost';for(const [id,value]of [['angle',draft.angle+'°'],['image',draft.imageStrength+'%'],['radius',draft.radius+'px'],['border',draft.borderWidth+'px']])$('theme-editor-'+id+'-value').value=value;const c=draft.colors;const ratios=[contrast(c.logText,c.log),contrast(c.logText,c.selected),contrast(c.buttonText,c.button),contrast(c.text,c.surface),contrast(c.heading,c.background)];if(draft.buttons!=='flat')ratios.push(contrast(c.buttonText,c.buttonEnd));if(draft.background==='gradient')ratios.push(contrast(c.heading,c.backgroundEnd));const low=Math.min(...ratios)<4.5;$('theme-editor-contrast').textContent=low?'Some text/background choices have low contrast. Check readability in the preview.':'Text contrast looks good.';}
    function populate(t){draft=normalize(t);$('theme-editor-seed').value=JSON.stringify(draft.colors)===JSON.stringify(defaults)?'classic':'custom';$('theme-editor-name').value=draft.name;for(const k of Object.keys(fields))$('te-color-'+k).value=draft.colors[k];for(const [id,k]of [['background','background'],['font','font'],['buttons','buttons'],['angle','angle'],['image','imageStrength'],['radius','radius'],['border','borderWidth']])$('theme-editor-'+id).value=draft[k];refresh();preview();}
    function close(){opened=false;root.hidden=true;$('theme-picker').hidden=false;}
    function open(){const tools=root.querySelector('.te-classic-tools');tools.replaceChildren();const actual=document.querySelectorAll('#tool-grid button');for(const source of actual.length?actual:['✎','◇','●','□','⌕','↶']){const item=node('span');item.className='te-tool-icon';if(typeof source==='string')item.textContent=source;else{item.innerHTML=source.innerHTML;item.title=source.title;if(source.id==='reset-tools')item.classList.add('te-tool-reset');}tools.append(item);}opened=true;editing=current()||'';populate(read().find(t=>t.id===editing)||seed());if(!editing)$('theme-editor-seed').value='classic';message('');root.hidden=false;$('theme-picker').hidden=true;$('theme-editor-name').focus();}
    $('theme-editor-open').onclick=open;$('theme-editor-back').onclick=()=>{close();$('theme-editor-open').focus();};
    $('theme-editor-library').onchange=e=>{editing=e.target.value;populate(read().find(t=>t.id===editing)||seed());message('');};
    $('theme-editor-new').onclick=()=>{editing='';populate(seed());$('theme-editor-seed').value='classic';message('New theme based on Classic. Your existing themes are unchanged.');};
    $('theme-editor-copy').onclick=()=>{editing='';populate({...draft,id:'',name:(draft.name.slice(0,34)+' copy')});message('Copy created in the preview. Save to add it to your themes.');};
    $('theme-editor-delete').onclick=()=>{if(!editing)return;const id=editing;write(read().filter(t=>t.id!==id));removed(id);editing='';populate(seed());message('Theme deleted.');};
    $('theme-editor-seed').onchange=e=>{const chosen=e.target.value,name=draft.name,colors={...defaults};switch(e.target.value){case'winter':Object.assign(colors,{background:'#bee6ef',backgroundEnd:'#e7f5fb',surface:'#e7f5fb',text:'#244455',heading:'#173f52',border:'#9fcbdc',accent:'#39839c',button:'#f6fcff',buttonEnd:'#c4e1ef',buttonText:'#244455',log:'#f6fcff',selected:'#e7f5fb'});break;case'terminal':Object.assign(colors,{background:'#071109',backgroundEnd:'#102519',surface:'#0b1c0f',text:'#c1e9b5',heading:'#d2ffc7',border:'#54805a',accent:'#8ad17a',button:'#14301b',buttonEnd:'#0c1d10',buttonText:'#c1e9b5',log:'#071109',selected:'#193522',logText:'#c1e9b5'});break;case'paper':Object.assign(colors,{background:'#e9dfc9',backgroundEnd:'#fff8e8',surface:'#fff7e8',text:'#4a3b2c',heading:'#38251e',border:'#af9778',button:'#fff9ec',buttonEnd:'#e4d1ad',buttonText:'#4a3b2c',log:'#fffdf5',selected:'#f6e7bf'});break;}
      populate({...draft,name,colors,font:e.target.value==='terminal'?'mono':'verdana'});$('theme-editor-seed').value=chosen;message('Color preset loaded. The base theme remains Classic.');};
    $('theme-editor-form').oninput=e=>{const input=e.target;if(input.dataset.themeColor){draft.colors[input.dataset.themeColor]=input.value;$('theme-editor-seed').value='custom';}else if(input.id==='theme-editor-name')draft.name=input.value;else{const map={background:'background',font:'font',buttons:'buttons',angle:'angle',image:'imageStrength',radius:'radius',border:'borderWidth'},k=map[input.id.replace('theme-editor-','')];if(k)draft[k]=input.type==='range'?Number(input.value):input.value;}preview();};
    $('theme-editor-form').onsubmit=async e=>{e.preventDefault();const save=$('theme-editor-save');save.disabled=true;try{draft=normalize(draft);draft.id=editing||crypto.randomUUID();const list=read(),index=list.findIndex(t=>t.id===draft.id);if(index<0&&list.length>=limit)throw Error('You can save up to 12 themes. Export or remove one before adding another.');if(index<0)list.push(draft);else list[index]=draft;write(list);editing=draft.id;commit(draft.id);refresh();message('Saving theme to your ship…');await UrSketchStore.flush();message('Theme saved on your ship and applied.');}catch(error){message(error.message||'Your ship could not save the theme yet.');}finally{save.disabled=false;}};
    $('theme-editor-export').onclick=()=>{const t=normalize(draft);delete t.id;const url=URL.createObjectURL(new Blob([JSON.stringify(t,null,2)+'\n'],{type:'application/json'})),a=node('a');a.href=url;a.download=(t.name.replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').slice(0,40)||'ursketch-theme')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);message('Theme exported.');};
    $('theme-editor-import').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>24000)throw Error('Choose a theme JSON file smaller than 24 KB.');const t=normalize(JSON.parse(await file.text()),true);editing='';populate({...t,id:''});message('Imported into the preview. Choose Save & use theme to keep it.');}catch(error){message(error instanceof SyntaxError?'This file is not valid JSON.':error.message);}finally{e.target.value='';}};
    return{close,refresh(){if(!opened)refresh();},get open(){return opened;}};
  }
  return{read,normalize,apply,options,mount};
})();

/* Ship-backed preferences and the audio output used by game sounds. */
function createSettings({notify,onChange,onResetDrawing=()=>{},onStrokeWidth=()=>{},onNameChange=name=>UrSketchStore.rename(name),onSocialOpen=null}) {
  const $=id=>document.getElementById(id),key='ursketch.settings.v1';
  const extraThemes=['aero','milady','terminal','dark-souls','kitty-cat','pikachu','garfield','snoopy-woodstock','mountain-dew','m1a1-abrams','spider-man','winter'];
  const defaults={theme:'classic',customThemeId:'',winterSnow:true,notifyFriendStart:false,notifyFriendDm:false,volume:70,muted:false,output:'',disableFireworks:false,largeChat:false,showLoungeFeed:true,showPreviousDrawings:true,eventsVolume:100,fireworksVolume:100,socialVolume:100,themeVolume:100,resetTurnTools:true,layout:'auto',skipConnect:false,skipIntro:false,rememberTools:true,toolsRevision:0,defaultWidth:3,toolArrangement:'default'};
  function readPrefs(){
    const next={...defaults};
    try{const saved=JSON.parse(UrSketchStore.getItem(key)||'null');if(saved){
      next.theme=['classic','blingee','custom',...extraThemes].includes(saved.theme)?saved.theme:'classic';
      next.customThemeId=typeof saved.customThemeId==='string'?saved.customThemeId:'';
      if(next.theme==='custom'&&!window.UrSketchThemes?.read().some(t=>t.id===next.customThemeId)){next.theme='classic';next.customThemeId='';}
      next.volume=Number.isFinite(saved.volume)?Math.max(0,Math.min(100,saved.volume)):70;
      for(const name of ['muted','largeChat','skipConnect','skipIntro','notifyFriendStart','notifyFriendDm'])next[name]=saved[name]===true;
      next.winterSnow=saved.winterSnow!==false;next.showLoungeFeed=saved.showLoungeFeed!==false;next.showPreviousDrawings=saved.showPreviousDrawings!==false;
      next.disableFireworks=(saved.disableFireworks??saved.reduceMotion)===true;next.resetTurnTools=saved.resetTurnTools!==false;
      for(const name of ['eventsVolume','fireworksVolume','socialVolume','themeVolume'])next[name]=Number.isFinite(saved[name])?Math.max(0,Math.min(100,saved[name])):name==='themeVolume'?(saved.themeDisabled?0:saved.themeQuiet?25:100):100;
      next.layout=['auto','desktop','mobile'].includes(saved.layout)?saved.layout:'auto';
      next.rememberTools=saved.rememberTools!==false;
      next.toolsRevision=Number.isFinite(saved.toolsRevision)?saved.toolsRevision:0;
      next.defaultWidth=Number.isFinite(saved.defaultWidth)?Math.max(1,Math.min(40,Math.round(saved.defaultWidth))):3;
      next.toolArrangement=['default','top','bottom','custom'].includes(saved.toolArrangement)?saved.toolArrangement:'default';
      if(!next.rememberTools&&next.toolArrangement==='custom')next.toolArrangement='default';
      next.output=typeof saved.output==='string'?saved.output:'';
    }}catch{}
    return next;
  }
  let prefs=readPrefs();
  const audio=new Audio();audio.preload='auto';
  let toneUrl=null;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  function syncSnow(){
    const active=prefs.theme==='winter'&&prefs.winterSnow&&!document.hidden&&!reducedMotion.matches;
    for(const layer of document.querySelectorAll('.winter-snow'))layer.hidden=!active;
  }
  document.addEventListener('visibilitychange',syncSnow);
  reducedMotion.addEventListener('change',syncSnow);
  function apply(){
    document.body.dataset.theme=prefs.theme;document.body.dataset.layout='classic';document.body.classList.toggle('extra-theme',extraThemes.includes(prefs.theme));
    window.UrSketchThemes?.apply(prefs.theme==='custom'?prefs.customThemeId:null);
    document.body.classList.remove('reduce-motion');
    document.body.classList.toggle('large-chat',prefs.largeChat);
    document.body.classList.toggle('hide-lounge-feed',!prefs.showLoungeFeed);$('show-lounge-feed').checked=prefs.showLoungeFeed;
    $('notify-friend-start').checked=prefs.notifyFriendStart;$('notify-friend-dm').checked=prefs.notifyFriendDm;
    $('show-previous-drawings').checked=prefs.showPreviousDrawings;$('previous-drawings-library').hidden=!prefs.showPreviousDrawings;
    const mobile=navigator.userAgentData?.mobile||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&matchMedia('(pointer:coarse)').matches&&screen.width<=1024);
    document.body.dataset.mobile=String(prefs.layout==='mobile'||prefs.layout==='auto'&&mobile);
    $('mobile-layout').value=prefs.layout;$('skip-connect').checked=prefs.skipConnect;$('skip-intro').checked=prefs.skipIntro;
    $('remember-tools').checked=prefs.rememberTools;$('reset-turn-tools').checked=prefs.resetTurnTools;$('default-stroke-width').value=prefs.defaultWidth;$('default-stroke-value').value=prefs.defaultWidth;
    $('default-stroke-preview').style.setProperty('--stroke-size',Math.min(28,prefs.defaultWidth)+'px');
    for(const button of document.querySelectorAll('[data-arrangement]')){button.setAttribute('aria-pressed',String(button.dataset.arrangement===prefs.toolArrangement));button.disabled=button.dataset.arrangement==='custom';}
    audio.volume=prefs.volume/100;audio.muted=prefs.muted;
    if($('spider-man-preview'))$('spider-man-preview').hidden=prefs.theme!=='spider-man'||!$('lobby');
    if($('winter-options')){$('winter-options').hidden=prefs.theme!=='winter';$('winter-snow').checked=prefs.winterSnow;}
    // Two compositor-animated tiles per header; no frame loop or per-flake nodes.
    if(prefs.theme==='winter')for(const target of document.querySelectorAll('header,.browser-masthead'))if(!target.querySelector('.winter-snow')){
      const layer=document.createElement('div');layer.className='winter-snow';layer.setAttribute('aria-hidden','true');
      layer.append(document.createElement('span'),document.createElement('span'));target.append(layer);
    }
    syncSnow();
    window.UrSketchThemes?.options($('theme-select'));$('theme-select').value=prefs.theme==='custom'?'custom/'+prefs.customThemeId:prefs.theme;$('sound-volume').value=Math.round(prefs.volume/10)*10;$('sound-volume-custom').value=prefs.volume;$('volume-value').value=prefs.volume+'%';
    $('sound-muted').checked=prefs.muted;$('reduce-motion').checked=prefs.disableFireworks;$('large-chat').checked=prefs.largeChat;
    for(const [id,name] of [['events','eventsVolume'],['fireworks','fireworksVolume'],['social','socialVolume'],['theme','themeVolume']]){$(id+'-volume').value=Math.round(prefs[name]/10)*10;$(id+'-volume-custom').value=prefs[name];$(id+'-volume-value').value=prefs[name]+'%';}
    onChange?.({...prefs});
  }
  function save(){try{UrSketchStore.setItem(key,JSON.stringify(prefs));}catch{}apply();}
  function message(text){$('audio-status').textContent=text;}
  async function outputs(){
    const select=$('audio-output');select.replaceChildren(new Option('System default',''));
    if(!audio.setSinkId||!navigator.mediaDevices?.enumerateDevices){select.disabled=true;$('choose-output').disabled=true;message('This browser uses your system audio output. Change the device in your browser or system settings.');return;}
    select.disabled=false;$('choose-output').disabled=false;
    try{
      const devices=await navigator.mediaDevices.enumerateDevices();
      for(const device of devices.filter(d=>d.kind==='audiooutput'&&d.deviceId&&d.deviceId!=='default'))select.append(new Option(device.label||`Audio output ${select.options.length}`,device.deviceId));
      if(prefs.output&&[...select.options].some(o=>o.value===prefs.output))select.value=prefs.output;
      else if(prefs.output)message('Your saved output is unavailable. Choose a device or use system default.');
      else message(navigator.mediaDevices.selectAudioOutput?'Choose an output device, or use the system default.':'Showing permitted audio outputs. Use system settings if your device is not listed.');
      $('choose-output').textContent=navigator.mediaDevices.selectAudioOutput?'Choose output…':'Refresh devices';
    }catch{message('Audio outputs could not be listed. System default is available.');}
  }
  async function setOutput(id){
    if(!audio.setSinkId){prefs.output='';save();return;}
    await audio.setSinkId(id);prefs.output=id;save();$('audio-output').value=id;message('Audio output selected. Use Test sound to check it.');
  }
  $('settings-open').onclick=()=>{$('settings-dialog').showModal();void outputs();};
  let playerName=window.URSKETCH_SAVED_DATA?.name||UrSketchStore.ship||'';
  $('settings-player-name').value=playerName;
  async function changeName(name){const saveButton=$('save-player-name'),resetButton=$('reset-player-name');saveButton.disabled=resetButton.disabled=true;$('name-settings-status').textContent='Saving name…';try{await onNameChange(name.trim());playerName=name.trim();$('settings-player-name').value=playerName;$('name-settings-status').textContent='Name saved on your ship.';}catch(error){$('name-settings-status').textContent=error.message||'Could not save your name.';}finally{saveButton.disabled=resetButton.disabled=false;}}
  $('save-player-name').onclick=()=>void changeName($('settings-player-name').value);$('reset-player-name').onclick=()=>void changeName(UrSketchStore.ship||window.URSKETCH_SHIP);
  if(!onSocialOpen){$('my-sketches-refresh').textContent='View saved drawings';$('my-sketches-refresh').onclick=()=>location.assign('/apps/ursketch/play?settings=drawings');}
  const dialog=$('settings-dialog');
  async function flushOnClose(){
    for(const [id,name] of [['sound','volume'],['events','eventsVolume'],['fireworks','fireworksVolume'],['social','socialVolume'],['theme','themeVolume']]){const field=$(id+'-volume-custom'),value=Number(field.value);if(field.value!==''&&Number.isFinite(value)&&value>=0&&value<=100)prefs[name]=value;}
    save();
    const draft=$('settings-player-name').value.trim();
    if(draft&&draft!==playerName)await changeName(draft);
    // Changes already update ship-backed preferences; closing also forces a flush.
    try{await UrSketchStore.flush();}catch{notify?.('Settings will retry saving to your ship.');}
  }
  dialog.addEventListener('close',()=>{themeEditor?.close();void flushOnClose();});
  const savedMessage='All settings saved on your Urbit. Settings synced across browsers automatically.';
  function saveStatus(text){$('settings-save-status').textContent=text==='Saved on your ship.'?savedMessage:text;}
  window.addEventListener('ursketch:save-status',e=>saveStatus(e.detail));
  saveStatus(UrSketchStore.status);
  window.addEventListener('ursketch:ship-sync',e=>{prefs=readPrefs();apply();if(document.activeElement!==$('settings-player-name'))$('settings-player-name').value=e.detail.name||playerName;});
  UrSketchFeedback.setup();
  const tabs=[...document.querySelectorAll('.settings-tabs [role=tab]')];
  function selectTab(tab){if(tab.id==='tab-feedback')UrSketchFeedback.render();if(tab.id==='tab-drawings')onSocialOpen?.();for(const button of tabs){const active=button===tab;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;$(button.getAttribute('aria-controls')).hidden=!active;}}
  for(const tab of tabs){tab.onclick=()=>{if(!tab.hidden)selectTab(tab);};tab.onkeydown=e=>{const visible=tabs.filter(t=>!t.hidden),i=visible.indexOf(tab);let index;if(e.key==='ArrowRight')index=(i+1)%visible.length;else if(e.key==='ArrowLeft')index=(i+visible.length-1)%visible.length;else if(e.key==='Home')index=0;else if(e.key==='End')index=visible.length-1;else return;e.preventDefault();selectTab(visible[index]);visible[index].focus();};}
  $('reset-turn-tools').onchange=e=>{prefs.resetTurnTools=e.target.checked;save();};
  for(const [id,name] of [['events','eventsVolume'],['fireworks','fireworksVolume'],['social','socialVolume'],['theme','themeVolume']])$(id+'-volume').oninput=e=>{prefs[name]=Number(e.target.value);save();};
  for(const [id,name] of [['sound','volume'],['events','eventsVolume'],['fireworks','fireworksVolume'],['social','socialVolume'],['theme','themeVolume']]){
    $(id+'-volume-custom').addEventListener('change',event=>{const value=Number(event.target.value);if(event.target.value===''||!Number.isFinite(value)||value<0||value>100){apply();return;}prefs[name]=value;save();});
  }
  $('remember-tools').onchange=e=>{prefs.rememberTools=e.target.checked;save();};
  $('default-stroke-width').oninput=e=>{prefs.defaultWidth=Number(e.target.value);save();onStrokeWidth(prefs.defaultWidth);};
  $('reset-stroke-width').onclick=()=>{prefs.defaultWidth=3;save();onStrokeWidth(3);};
  $('reset-drawing-tools').onclick=()=>{prefs.toolsRevision=Date.now();prefs.defaultWidth=3;prefs.toolArrangement='default';save();onResetDrawing();$('drawing-settings-status').textContent='Drawing tools reset: black pen, stroke width 3, default arrangement.';};
  for(const button of document.querySelectorAll('[data-arrangement]'))button.onclick=()=>{if(button.dataset.arrangement==='custom')return;prefs.toolArrangement=button.dataset.arrangement;save();};
  $('settings-close').onclick=()=>$('settings-dialog').close();
  $('mobile-layout').onchange=e=>{prefs.layout=e.target.value;save();};
  $('theme-select').onchange=e=>{if(e.target.value.startsWith('custom/')){prefs.theme='custom';prefs.customThemeId=e.target.value.slice(7);}else{prefs.theme=e.target.value;prefs.customThemeId='';}save();};
  $('sound-volume').oninput=e=>{prefs.volume=Number(e.target.value);save();};
  for(const [id,name] of [['notify-friend-start','notifyFriendStart'],['notify-friend-dm','notifyFriendDm'],['winter-snow','winterSnow'],['sound-muted','muted'],['reduce-motion','disableFireworks'],['large-chat','largeChat'],['skip-connect','skipConnect'],['skip-intro','skipIntro'],['show-lounge-feed','showLoungeFeed'],['show-previous-drawings','showPreviousDrawings']])$(id).onchange=e=>{prefs[name]=e.target.checked;save();};
  $('audio-output').onchange=e=>{const id=e.target.value;setOutput(id).catch(()=>{$('audio-output').value=prefs.output;message('Could not switch to that output. Choose another device or system default.');});};
  $('choose-output').onclick=async()=>{
    try{
      if(navigator.mediaDevices?.selectAudioOutput){const device=await navigator.mediaDevices.selectAudioOutput(prefs.output?{deviceId:prefs.output}:{});await setOutput(device.deviceId);await outputs();}
      else await outputs();
    }catch(e){message(e.name==='NotAllowedError'?'Output selection was cancelled or not permitted. System default is available.':'The device could not be selected. Try again or use system default.');}
  };
  function tone(){
    if(toneUrl)return toneUrl;
    const rate=22050,count=Math.floor(rate*.24),buffer=new ArrayBuffer(44+count*2),v=new DataView(buffer);
    const text=(at,s)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i));};
    text(0,'RIFF');v.setUint32(4,36+count*2,true);text(8,'WAVE');text(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);text(36,'data');v.setUint32(40,count*2,true);
    for(let i=0;i<count;i++){const envelope=Math.min(1,i/200,(count-i)/800);v.setInt16(44+i*2,Math.sin(i/rate*Math.PI*2*523.25)*envelope*9000,true);}
    toneUrl=URL.createObjectURL(new Blob([buffer],{type:'audio/wav'}));return toneUrl;
  }
  async function play(url){
    if(audio.setSinkId&&audio.sinkId!==prefs.output){try{await audio.setSinkId(prefs.output);}catch{await audio.setSinkId('');message('Saved output unavailable; using system default.');}}
    audio.src=url;await audio.play();
  }
  $('test-sound').onclick=()=>{if(prefs.muted||prefs.volume===0){message('Unmute and raise the volume to hear the test sound.');return;}play(tone()).catch(()=>message('Sound could not play. Check your browser audio permissions.'));};
  $('settings-reset').onclick=()=>{themeEditor?.close();prefs={...defaults,toolsRevision:Date.now()};save();onResetDrawing();void setOutput('').catch(()=>{});void outputs();};
  navigator.mediaDevices?.addEventListener?.('devicechange',()=>{if($('settings-dialog').open)void outputs();});

  const themeEditor=window.UrSketchThemes?.mount({current:()=>prefs.theme==='custom'?prefs.customThemeId:'',commit:id=>{prefs.theme='custom';prefs.customThemeId=id;save();},removed:id=>{if(prefs.customThemeId===id){prefs.theme='classic';prefs.customThemeId='';}save();}});
  apply();
  return {play,setToolArrangement(value){if(!['default','top','bottom','custom'].includes(value)||prefs.toolArrangement===value)return;prefs.toolArrangement=value;save();},refresh(){prefs=readPrefs();apply();},get values(){return {...prefs};},get audio(){return audio;}};
}

/* Game cues use decoded buffers: overlapping voices and an audio-clock ticker. */
function createGameAudio({urls,getPrefs,notify}) {
  let context=null,master=null,bridge=null,output=null,loading=null,disposed=false;
  let resting=false,restPromise=null,wakePromise=null,parked=false,generation=0;
  let deadline=0,ticker=null,outputRevision=0,tickKey=null,tickOrigin=0,tickLimit=0,tickDone=false;
  const tickVoices=new Map(),tickFinished=new Set();
  const buffers=new Map(),voices=new Set();
  let fireworksState=null,fireworksVoice=null,finaleQuiet=false;
  const fireworksFinished=new Set();
  const category=cue=>cue==='Fireworks'?'fireworksVolume':cue==='RemindsRules'?'socialVolume':'eventsVolume';
  const categoryGain=cue=>Math.max(0,Math.min(100,getPrefs()[category(cue)]??100))/100;
  const audible=()=>!disposed&&!parked&&!getPrefs().muted&&getPrefs().volume>0&&context?.state==='running';
  const releaseIdleDevice=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  function restOutput(){
    if(!context||disposed||voices.size||resting)return;
    // Release the idle output during the silent half of the finale. In
    // particular, do not leave a mobile audio destination playing stale PCM.
    if(releaseIdleDevice()){
      // A suspended iOS output may retain the last PCM fragment. Release the
      // device entirely for the silent finale, retaining decoded cue buffers.
      generation++;outputRevision++;const target=context,media=output,destination=bridge;
      for(const voice of [...voices])stopVoice(voice);
      try{master.gain.setValueAtTime(0,target.currentTime);master.disconnect();destination?.disconnect();}catch{}
      media?.pause();if(media)media.srcObject=null;for(const track of destination?.stream?.getTracks?.()||[])track.stop();
      context=master=bridge=output=null;loading=null;resting=false;restPromise=wakePromise=null;
      void target.close().catch(()=>{});return;
    }
    resting=true;output?.pause();
    const target=context;restPromise=target.suspend().catch(()=>{if(context===target)resting=false;});
  }
  function wakeOutput(){
    if(wakePromise)return wakePromise;
    if(!resting)return Promise.resolve();
    const target=context,revision=generation,media=output;
    const promise=(async()=>{await restPromise;if(disposed||parked||context!==target||generation!==revision)return;resting=false;await target.resume();if(media&&context===target&&!parked&&!resting)await media.play();})().catch(()=>{}).finally(()=>{if(wakePromise===promise)wakePromise=null;});
    wakePromise=promise;
    return wakePromise;
  }
  function stopVoice(voice){voice.cancelled=true;if(tickVoices.get(voice.urSketchTickIndex)===voice)tickVoices.delete(voice.urSketchTickIndex);if(voice.urSketchTickIndex!=null&&performance.now()>=tickOrigin+voice.urSketchTickIndex*250-5)tickFinished.add(voice.urSketchTickIndex);try{voice.urSketchGainNode.gain.cancelScheduledValues(context.currentTime);voice.urSketchGainNode.gain.setValueAtTime(0,context.currentTime);}catch{}try{voice.stop();}catch{}try{voice.disconnect();voice.urSketchGainNode?.disconnect();}catch{}voices.delete(voice);}
  function stopTicks(){for(const voice of tickVoices.values())stopVoice(voice);tickVoices.clear();}
  function source(cue,when=context?.currentTime,index=null,buffer=buffers.get(cue),options={}){
    if(!audible()||!buffer||cue==='TickingNoise'&&fireworksState)return;
    const voice=context.createBufferSource();voice.buffer=buffer;voice.urSketchCue=cue;
    voice.loop=false;voice.urSketchGain=options.gain??1;const gain=context.createGain();voice.urSketchGainNode=gain;gain.gain.value=voice.urSketchGain*categoryGain(cue);voice.connect(gain);gain.connect(master);voices.add(voice);voice.urSketchTickIndex=index;const sourceKey=tickKey;voice.onended=()=>{voices.delete(voice);if(index!==null&&!voice.cancelled&&sourceKey===tickKey)tickFinished.add(index);if(index!==null&&tickVoices.get(index)===voice)tickVoices.delete(index);voice.disconnect();gain.disconnect();if(!voice.cancelled)options.onEnded?.(voice);if(finaleQuiet)restOutput();};voice.start(when,options.offset||0);if(options.duration){gain.gain.setValueAtTime(0,when+options.duration);voice.stop(when+options.duration);}
    if(index!==null)tickVoices.set(index,voice);
    window.dispatchEvent(new CustomEvent('ursketch:sound',{detail:{cue,when,index,key:tickKey,loop:voice.loop,offset:options.offset||0}}));
    return voice;
  }
  async function routeOutput(){
    if(!context)return;
    const revision=++outputRevision,id=getPrefs().output||'',target=context,media=output;
    try{
      if(target.setSinkId)await target.setSinkId(id);
      else if(media?.setSinkId){await media.setSinkId(id);if(revision===outputRevision&&context===target&&!parked)await media.play();}
    }catch{
      if(revision!==outputRevision||context!==target||parked)return;
      try{if(target.setSinkId)await target.setSinkId('');else if(media?.setSinkId){await media.setSinkId('');await media.play();}}catch{}
      notify?.('Saved audio output unavailable; using system default.');
    }
  }

  function settings(){
    if(!master)return;
    for(const voice of voices)voice.urSketchGainNode.gain.setValueAtTime(voice.urSketchGain*categoryGain(voice.urSketchCue),context.currentTime);
    master.gain.setValueAtTime(getPrefs().muted?0:getPrefs().volume/100,context.currentTime);
    if(!audible())for(const voice of [...voices])stopVoice(voice);
    if(context.urSketchOutput!==getPrefs().output){context.urSketchOutput=getPrefs().output;void routeOutput();}
    schedule();syncFireworks();
  }
  async function unlock(event,force=false){
    if(disposed||parked||event&&!event.isTrusted)return;
    if(finaleQuiet&&!force)return;
    if(!context){
      const AudioContextClass=window.AudioContext||window.webkitAudioContext;if(!AudioContextClass)return;
      context=new AudioContextClass();master=context.createGain();
      // Firefox supports output selection on HTMLAudioElement, but not AudioContext.
      if(!context.setSinkId&&HTMLMediaElement.prototype.setSinkId){
        bridge=context.createMediaStreamDestination();output=new Audio();output.srcObject=bridge.stream;master.connect(bridge);void output.play().catch(()=>{});
      }else master.connect(context.destination);
      const target=context;context.addEventListener('statechange',()=>{if(context!==target||parked)return;if(context.state!=='running'){stopTicks();if(fireworksVoice)stopVoice(fireworksVoice);fireworksVoice=null;}else{schedule();syncFireworks();}});
      settings();
    }
    const target=context,revision=generation,media=output;
    try{await wakeOutput();if(context!==target||generation!==revision||parked)return;await target.resume();if(media&&context===target&&!parked)await media.play();}catch{return;}
    if(context!==target||generation!==revision||parked)return;
    if(!loading)loading=Promise.all(Object.entries(urls).map(async([cue,url])=>{
      if(buffers.has(cue))return;
      try{const response=await fetch(url);if(!response.ok)throw new Error('Audio unavailable');const bytes=await response.arrayBuffer();let decoded=await target.decodeAudioData(bytes);if(context!==target||generation!==revision||parked)return;
        // A tick is a short transient, not overlapping copies of a long MP3.
        if(cue==='TickingNoise'){
          const samples=decoded.getChannelData(0);let peak=0;for(let i=1;i<samples.length;i++)if(Math.abs(samples[i])>Math.abs(samples[peak]))peak=i;
          const start=Math.max(0,peak-Math.round(decoded.sampleRate*.02)),length=Math.min(decoded.length-start,Math.round(decoded.sampleRate*.2));
          const clipped=target.createBuffer(decoded.numberOfChannels,length,decoded.sampleRate);
          for(let c=0;c<decoded.numberOfChannels;c++){const out=clipped.getChannelData(c),input=decoded.getChannelData(c);for(let i=0;i<length;i++)out[i]=input[start+i]*Math.min(1,i/(decoded.sampleRate*.001),(length-1-i)/(decoded.sampleRate*.005));}
          decoded=clipped;
        }
        if(cue==='Fireworks'){
          // Use finite PCM so an interrupted device never needs to resume
          // a native looping source. The audio ends independently of JS timers.
          const finite=target.createBuffer(decoded.numberOfChannels,Math.ceil(decoded.sampleRate*20),decoded.sampleRate);
          for(let c=0;c<decoded.numberOfChannels;c++){
            const input=decoded.getChannelData(c),out=finite.getChannelData(c);
            for(let i=0;i<out.length;i++)out[i]=input[i%input.length];
            const fade=Math.round(decoded.sampleRate*.01);
            for(let i=0;i<fade;i++)out[out.length-1-i]*=i/fade;
          }
          decoded=finite;
        }
        buffers.set(cue,decoded);}
      catch{if(context===target&&generation===revision&&!parked)notify?.(`Could not load ${cue}. Reopen the app to retry.`);}
    })).then(()=>{if(context===target&&generation===revision&&!parked)schedule();});
    await loading;if(context===target&&generation===revision&&!parked)settings();
  }
  async function play(cue){
    if(cue==='NewRound')finaleQuiet=false;
    const received=performance.now(),revision=generation;if(disposed||parked||getPrefs().muted||getPrefs().volume<=0)return;
    if(!context)await unlock(null,true);await wakeOutput();if(generation!==revision||!audible())return;
    await loading;if(disposed||parked||generation!==revision||performance.now()-received>1500)return;source(cue);
  }
  function schedule(){
    if(tickKey===null||tickDone||!deadline)return;
    const now=performance.now();
    if(now>=deadline){tickDone=true;stopTicks();return;}
    if(!audible()||!buffers.has('TickingNoise')){stopTicks();return;}
    // Each slot belongs to one round and one wall-clock instant. Never reset a
    // cursor when its queued ticks finish, and never play an overdue slot.
    for(const [index,voice] of tickVoices){if(tickOrigin+index*250>=deadline){stopVoice(voice);tickVoices.delete(index);}}
    const first=Math.max(0,Math.ceil((now+5-tickOrigin)/250)),clockBase=context.currentTime-now/1000;
    for(let index=first;index<tickLimit;index++){
      const time=tickOrigin+index*250;if(time>=deadline)break;
      if(tickVoices.has(index)||tickFinished.has(index))continue;
      const delay=(time-performance.now())/1000;if(delay<.003)continue;
      const when=clockBase+time/1000;if(when<context.currentTime+.003)continue;
      source('TickingNoise',when,index);
    }
  }
  function countdown(ms,key='round'){
    if(parked)return;
    if(key!==tickKey){stopTicks();tickKey=key;tickFinished.clear();tickDone=false;deadline=0;tickLimit=0;}
    if(fireworksState&&ms>0)return;
    if(ms==null||ms<=0){if(deadline){tickDone=true;stopTicks();}return;}
    if(tickDone)return;
    if(!deadline){tickOrigin=performance.now()+15;deadline=performance.now()+Math.min(20000,ms);tickLimit=Math.min(80,Math.ceil(ms/250));}
    else deadline=Math.min(deadline,performance.now()+ms);
    if(resting)void wakeOutput().then(schedule);else schedule();
  }
  function syncFireworks(){
    if(!fireworksState)return;
    const now=performance.now(),wall=Date.now();
    const remaining=Math.min(fireworksState.end-now,fireworksState.wallEnd-wall)/1000;
    if(remaining<=0){finishFireworks();return;}
    if(!audible()||!buffers.has('Fireworks'))return;
    // A naturally ended voice must not restart just because the clocks disagree.
    if(fireworksVoice&&!fireworksVoice.cancelled)return;
    const buffer=buffers.get('Fireworks'),offset=Math.max(0,(now-fireworksState.start)/1000,(wall-fireworksState.wallStart)/1000);
    if(offset>=buffer.duration){finishFireworks();return;}
    const key=fireworksState.key;
    fireworksVoice=source('Fireworks',context.currentTime,null,buffer,{offset,duration:Math.min(remaining,buffer.duration-offset),gain:.5,onEnded:()=>{if(fireworksState?.key===key)finishFireworks();}});
  }
  function fireworks({key,elapsed,remaining}){
    if(parked)return;
    stopTicks();tickDone=true;deadline=0;
    if(fireworksFinished.has(key))return;
    finaleQuiet=false;
    const now=performance.now(),wall=Date.now();
    if(fireworksState?.key!==key){stopFireworks();fireworksState={key,start:now-elapsed*1000,wallStart:wall-elapsed*1000,end:Math.min(now+remaining,now-elapsed*1000+20000),wallEnd:Math.min(wall+remaining,wall-elapsed*1000+20000)};}
    else{fireworksState.end=Math.min(fireworksState.end,now+remaining);fireworksState.wallEnd=Math.min(fireworksState.wallEnd,wall+remaining,wall-elapsed*1000+20000);}
    if(fireworksState.end<=now||fireworksState.wallEnd<=wall){finishFireworks();return;}
    if(resting)void wakeOutput().then(syncFireworks);else syncFireworks();
  }
  function finishFireworks(){if(fireworksState){fireworksFinished.add(fireworksState.key);if(fireworksFinished.size>64)fireworksFinished.delete(fireworksFinished.values().next().value);}stopFireworks();finaleQuiet=true;restOutput();}
  function stopFireworks(){fireworksState=null;if(fireworksVoice)stopVoice(fireworksVoice);fireworksVoice=null;}
  function stop(){generation++;finaleQuiet=false;stopFireworks();deadline=0;tickKey=null;tickDone=true;stopTicks();for(const voice of [...voices])stopVoice(voice);}
  function park(){
    stop();parked=true;outputRevision++;
    const target=context,media=output,destination=bridge;
    try{master?.gain.cancelScheduledValues(target.currentTime);master?.gain.setValueAtTime(0,target.currentTime);master?.disconnect();destination?.disconnect();}catch{}
    media?.pause();if(media)media.srcObject=null;
    for(const track of destination?.stream?.getTracks?.()||[])track.stop();
    context=master=bridge=output=null;loading=null;resting=false;restPromise=wakePromise=null;
    void target?.close().catch(()=>{});
  }
  function activate(){if(disposed)return;parked=false;void unlock();}
  document.addEventListener('pointerdown',unlock,{passive:true});document.addEventListener('keydown',unlock);
  window.addEventListener('pagehide',()=>{park();disposed=true;clearInterval(ticker);});
  ticker=setInterval(()=>{schedule();syncFireworks();},25);
  return {play,countdown,settings,stop,park,activate,fireworks,stopFireworks,get context(){return context;},get master(){return master;},get ready(){return loading;},get loaded(){return [...buffers.keys()];}};
}

/* Short, user-triggered UI feedback; independent of round clocks and tickers. */
function createButtonClick({url,getPrefs}){
 const sound=new Audio(url);sound.preload='auto';sound.loop=false;let output='';
 function play(){
  const prefs=getPrefs();if(prefs.muted||prefs.volume<=0||(prefs.eventsVolume??100)<=0)return Promise.resolve();
  sound.volume=Math.max(0,Math.min(1,(prefs.volume??100)*(prefs.eventsVolume??100)/10000));
  const device=prefs.output||'';if(sound.setSinkId&&output!==device){output=device;void sound.setSinkId(device).catch(()=>{output='';});}
  sound.currentTime=0;const playing=sound.play();window.dispatchEvent(new CustomEvent('ursketch:button-click'));
  return new Promise(resolve=>{const done=()=>{clearTimeout(timer);sound.removeEventListener('ended',done);resolve();},timer=setTimeout(done,450);sound.addEventListener('ended',done,{once:true});playing?.catch(done);});
 }
 window.addEventListener('pagehide',()=>{sound.pause();sound.currentTime=0;});return{play};
}

/* The host owns the 40-second deadline; local particles never travel over Ames. */
function createFinale({surface,layer,getAudio,getPrefs,onEnd}){
  const sky=layer.querySelector('canvas'),ctx=sky.getContext('2d',{alpha:false});
  let key=null,start=0,end=0,frame=null,live=false,bursts=[];
  const completed=new Set();
  const colours=['#fff7d1','#ffffff','#e7d5ff','#ffcb68','#adceff','#ffb9cc'];
  function random(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
  function stop(){live=false;key=null;cancelAnimationFrame(frame);frame=null;layer.hidden=true;getAudio()?.stopFireworks();}
  function paint(now){
    frame=null;if(!live)return;if(now>=end){completed.add(key);if(completed.size>64)completed.delete(completed.values().next().value);stop();onEnd?.();return;}
    const box=surface.getBoundingClientRect(),ratio=Math.min(2,devicePixelRatio||1),w=Math.max(1,Math.round(box.width*ratio)),h=Math.max(1,Math.round(box.height*ratio));
    if(sky.width!==w||sky.height!==h){sky.width=w;sky.height=h;}
    ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
    const seconds=(now-start)/1000,reduced=getPrefs().disableFireworks??getPrefs().reduceMotion;
    for(const burst of bursts){
      const age=seconds-burst.time;if(age<0||age>3.5)continue;
      if(reduced)continue;
      for(const particle of burst.particles){
        const life=Math.max(0,1-age/particle.life);if(!life)continue;
        const drag=(1-Math.exp(-age*1.15))/1.15;
        const x=(burst.x+particle.vx*drag)*w,y=(burst.y+particle.vy*drag+age*age*.026)*h;
        ctx.globalAlpha=Math.pow(life,1.3)*(.8+.2*Math.sin(age*31+particle.twinkle));ctx.strokeStyle=particle.colour;ctx.lineWidth=Math.max(.8,ratio*.9);
        ctx.beginPath();ctx.moveTo(x-particle.vx*w*.025*life,y-(particle.vy+age*.052)*h*.025*life);ctx.lineTo(x,y);ctx.stroke();ctx.fillStyle=particle.colour;ctx.fillRect(x,y,Math.max(1,ratio*.8),Math.max(1,ratio*.8));
      }
    }
    ctx.globalAlpha=1;frame=requestAnimationFrame(paint);
  }
  function update(data,identity){
    if(completed.has(identity))return;
    if(!data?.celebrating||!data.winner){if(live)stop();return;}
    const remaining=Math.min(40000,Math.max(0,data.remainingMs??data.seconds*1000));
    if(!remaining){if(live)stop();return;}
    if(identity!==key){
      stop();key=identity;live=true;end=performance.now()+remaining;start=end-40000;
      const rand=random(0x63757273);bursts=[];
      for(let i=0;i<32;i++){
        const time=.15+i*1.22+(i%5===3?.2:0),x=.13+rand()*.74,y=.16+rand()*.47,colour=colours[i%colours.length];
        const particles=Array.from({length:200},()=>{const angle=rand()*Math.PI*2,speed=.07+rand()*.19;return{vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:1.9+rand()*1.6,twinkle:rand()*Math.PI*2,colour:rand()<.7?'#fff8e9':colour};});
        bursts.push({id:i,time,x,y,particles});
      }
    }else end=Math.min(end,performance.now()+remaining);
    getAudio()?.fireworks({key:identity,elapsed:(performance.now()-start)/1000,remaining:Math.max(0,end-performance.now())});
    layer.hidden=false;layer.querySelector('.finale-winner').textContent=data.winner.name;
    layer.querySelector('.finale-score').textContent=`with ${data.winner.score} points!`;
    const team=layer.querySelector('.finale-team'),teams=data.teamWinners||[];if(team){team.hidden=!teams.length;team.textContent=teams.length===1?`Team ${teams[0].name} wins with ${teams[0].score} points!`:teams.length?`Teams ${teams.map(t=>t.name).join(' & ')} tie with ${teams[0].score} points!`:'';}
    layer.querySelector('.finale-winner').classList.toggle('long-name',data.winner.name.length>20);
    if(frame===null)frame=requestAnimationFrame(paint);
  }
  document.addEventListener('visibilitychange',()=>{if(live&&frame===null)frame=requestAnimationFrame(paint);});
  window.addEventListener('pagehide',stop);
  return{update,stop,get active(){return live;}};
}

/* Room-admin actions are validated again by the hosting ship. */
function createRoomAdmin({getState,perform,notify,hasCreatedRooms=()=>false,externalAdmin=()=>false}){
  const $=id=>document.getElementById(id);let signature='',busy=false;
  const connectionKey='ursketch.connection-log.v1';let connectionEvents=[];
  try{const saved=JSON.parse(UrSketchStore.getItem(connectionKey)||'[]');if(Array.isArray(saved))connectionEvents=saved.filter(e=>Number.isFinite(e.at)&&typeof e.event==='string').slice(-50);}catch{}
  function connectionLog(){const list=$('admin-connection-log');if(!list)return;list.replaceChildren(...connectionEvents.slice().reverse().map(e=>{const li=document.createElement('li');li.textContent=new Date(e.at).toLocaleString()+' — '+e.event+(e.host?' · '+e.host:'')+(e.room?' / '+e.room:'')+(e.detail?' · '+e.detail:'');return li;}));$('admin-connection-empty').hidden=!!connectionEvents.length;}
  function recordConnection(entry){connectionEvents.push({at:Date.now(),event:String(entry.event).slice(0,80),host:String(entry.host||'').slice(0,100),room:String(entry.room||'').slice(0,80),detail:String(entry.detail||'').slice(0,180)});connectionEvents=connectionEvents.slice(-50);try{UrSketchStore.setItem(connectionKey,JSON.stringify(connectionEvents));}catch{}connectionLog();}
  if($('admin-connection-clear'))$('admin-connection-clear').onclick=()=>{connectionEvents=[];try{UrSketchStore.removeItem(connectionKey);}catch{}connectionLog();};connectionLog();
  const choices=[['default','Default'],['easy','Easy'],['hard','Hard'],['urbit','Urbit Words'],['milady','Milady Words']];
  const lorem='Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer vitae erat at neque interdum facilisis. Sed posuere, arcu quis commodo tincidunt, justo urna consequat velit, vitae aliquet nisl augue quis ipsum.';
  function row(id,label,disabled=false){const item=document.createElement('div');item.className='word-list-row';const check=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=id;input.disabled=disabled;check.append(input,document.createTextNode(label+(disabled?' (unavailable)':'')));const info=document.createElement('details'),summary=document.createElement('summary'),text=document.createElement('p');summary.textContent='i';summary.setAttribute('aria-label','About '+label);text.textContent=lorem;info.append(summary,text);item.append(check,info);return item;}
  for(const [id,label] of choices)$('admin-word-lists').append(row(id,label,id!=='default'));
  $('admin-word-lists').append(row('custom','Custom word list'));
  $('admin-grant-player').onchange=()=>{$('admin-ship').value=$('admin-grant-player').value;};
  $('admin-grant').onclick=()=>{const player=$('admin-ship').value.trim();if(!/^~[a-z]+(?:-+[a-z]+)*$/.test(player)){$('admin-status').textContent='Enter a valid Urbit ID, including ~.';return;}void act('admin-access',{player,revoked:false});};
  $('admin-length').onchange=()=>{const value=$('admin-length').value;$('admin-custom-length').hidden=value!=='custom';if(getState()?.mode==='unveil')void act('unveil-length',{seconds:Number(value)});};
  $('admin-reset-timer').onclick=()=>act('reset-timer');
  $('admin-extend-rounds').onclick=()=>{const state=getState(),rounds=Number($('admin-round-count').value);if(!Number.isInteger(rounds)||rounds<Math.max(10,state?.rounds||10,(state?.turn||0)+1)||rounds>1000){$('admin-status').textContent='Choose a whole number at least as large as the current game, up to 1,000 rounds.';return;}void act('round-count',{rounds,reset:false});};
  $('admin-reset-rounds').onclick=()=>act('round-count',{rounds:10,reset:true});
  let resetTarget=null;
  $('admin-end-game').onclick=()=>{const state=getState();if(!state?.admin||busy)return;resetTarget=JSON.stringify([state.host,state.id,state.title,state.token]);$('admin-reset-confirm').showModal();};
  $('admin-reset-no').onclick=()=>{$('admin-reset-confirm').close();resetTarget=null;};
  $('admin-reset-yes').onclick=()=>{const state=getState();$('admin-reset-confirm').close();if(state?.admin&&resetTarget===JSON.stringify([state.host,state.id,state.title,state.token]))void act('end-game');resetTarget=null;};
  async function act(action,data={}){if(busy)return;busy=true;$('admin-length').disabled=true;$('admin-status').textContent='Applying…';try{await perform(action,data);$('admin-status').textContent=action==='end-game'?'Game ended. Free Draw is open.':action==='round-count'?'Current game round count updated.':action==='unveil-length'?'Unveil time limit updated.':action==='reset-timer'?'Timer reset to the full round length.':action==='admin-access'?'Room-admin access updated.':'Room settings saved.';}catch(e){$('admin-status').textContent=e.message;}finally{busy=false;$('admin-length').disabled=false;render(getState());}}
  $('admin-form').onsubmit=event=>{
    event.preventDefault();const state=getState();if(!state?.admin||busy)return;
    const seconds=Number($('admin-length').value==='custom'?$('admin-seconds').value:$('admin-length').value);
    if(!Number.isInteger(seconds)||seconds<10||seconds>600){$('admin-status').textContent='Choose a round length from 10 to 600 seconds.';return;}
    const enabled=[...$('admin-word-lists').querySelectorAll('input:checked:not(:disabled)')].map(e=>e.value==='custom'?$('admin-custom-list').value:e.value).filter(Boolean);
    if(!enabled.length){$('admin-status').textContent='Select at least one available word list.';return;}
    act('admin',{seconds,enabled});
  };
  $('admin-word-file').onchange=async event=>{
    const file=event.target.files[0];if(!file||busy)return;
    try{
      if(!/\.md$/i.test(file.name)||file.size>256*1024)throw new Error('Choose a Markdown (.md) file up to 256 KB.');
      const words=parseWordList(await file.text());if(words.length<101||words.length>5000)throw new Error('Use 101–5,000 unique words so the last 100 words can stay excluded.');
      const id='custom-'+(file.name.replace(/\.md$/i,'').toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,30)||'words');
      await act('custom-words',{list:id,words});
    }catch(e){$('admin-status').textContent=e.message;}finally{event.target.value='';}
  };
  function render(state){
    const allowed=!!state?.admin;const visible=allowed||hasCreatedRooms()||externalAdmin();$('tab-admin').hidden=!visible;if(!visible&&$('tab-admin').getAttribute('aria-selected')==='true')$('tab-general').click();$('admin-controls').hidden=!allowed;$('admin-unavailable').hidden=allowed;document.body.classList.toggle('room-owner',allowed);
    if(!allowed){signature='';return;}
    $('admin-access-section').hidden=!state.gameAdmin;
    $('admin-end-game').disabled=busy||state.phase==='waiting'&&!state.started;$('admin-reset-timer').disabled=state.phase!=='drawing'||busy;
    const roundControls=['waiting','drawing','reveal'].includes(state.phase);$('admin-extend-rounds').disabled=$('admin-reset-rounds').disabled=busy||!roundControls;$('admin-round-count').min=Math.max(10,state.rounds||10,(state.turn||0)+1);if(document.activeElement!==$('admin-round-count'))$('admin-round-count').value=Math.max(10,state.rounds||10,(state.turn||0)+1);
    const next=JSON.stringify([state.admin,state.gameAdmin,state.phase,busy,state.players.map(p=>[p.ship,p.name])]);if(next===signature)return;signature=next;
    $('admin-access-list').replaceChildren(...(state.admin.access||[]).map(p=>{const row=document.createElement('div');row.className='admin-access-row';const name=document.createElement('span');name.textContent=p.name||p.ship;name.title=p.ship;const button=document.createElement('button');button.type='button';button.textContent=p.protected?'Game admin (permanent)':p.revoked?'Restore room admin':'Revoke room admin';button.disabled=busy||p.protected;button.onclick=()=>act('admin-access',{player:p.ship,revoked:!p.revoked});row.append(name,button);return row;}));
    const unveil=state.mode==='unveil';$('admin-length').replaceChildren(...(unveil?[[30,'30 seconds'],[60,'1 minute'],[120,'2 minutes (default)'],[180,'3 minutes']]:[[120,'120 seconds (default)'],[150,'150 seconds'],[180,'180 seconds'],['custom','Custom length']]).map(([v,label])=>new Option(label,String(v))));$('admin-length-label').textContent=unveil?'Unveil timer':'Round length';$('admin-timer-note').textContent=unveil?'Selecting a time limit saves it immediately and restarts the current round timer. Everyone then has a fixed 20 seconds to guess after the unveil.':'Round length applies to new rounds. Reset timer applies it to the current round.';
    const a=state.admin,standard=(unveil?[30,60,120,180]:[120,150,180]).includes(a.seconds);$('admin-length').value=standard?String(a.seconds):'custom';$('admin-seconds').value=a.seconds;$('admin-custom-length').hidden=standard;
    for(const input of $('admin-word-lists').querySelectorAll('input'))input.checked=!input.disabled&&(a.enabled.includes(input.value)||input.value==='custom'&&a.enabled.some(id=>id.startsWith('custom-')));
    const playerSelect=$('admin-grant-player'),prior=playerSelect.value;playerSelect.replaceChildren(new Option('Select a player…',''),...state.players.map(p=>new Option(`${p.name||p.ship} (${p.ship})`,p.ship)));if(state.players.some(p=>p.ship===prior))playerSelect.value=prior;$('admin-grant').disabled=playerSelect.disabled=busy;
    const select=$('admin-custom-list');select.replaceChildren(...(a.custom||[]).map(list=>new Option(`${list.id.slice(7)} (${list.count} words)`,list.id)));select.disabled=!select.options.length;
    const selected=a.enabled.find(id=>id.startsWith('custom-'));if(selected)select.value=selected;
    const customCheck=document.querySelector('#admin-word-lists input[value=custom]');customCheck.disabled=!select.options.length;customCheck.checked=!!select.options.length&&a.enabled.some(id=>id.startsWith('custom-'));

  }
  return {render,recordConnection};
}
function parseWordList(markdown){
  const words=[];let fenced=false;
  for(let line of markdown.replace(/^\uFEFF/,'').split(/\r?\n/)){
    if(/^\s*```/.test(line)){fenced=!fenced;continue;}if(fenced||/^\s*(#|>|<!--|---|\|)/.test(line)||!line.trim())continue;
    line=line.trim().replace(/^(?:[-*+]\s+(?:\[[ xX]\]\s*)?|\d+[.)]\s+)/,'').replace(/^`(.+)`$/,'$1').toLowerCase();
    if(line.length>64||/[^\x20-\x7e]/.test(line))throw new Error('Each word must be 1–64 plain-text characters, one word or phrase per line.');
    if(line)words.push(line);
  }
  return [...new Set(words)];
}

/* Tlon %chat conversations: ship-backed history, one shared live subscription.
   Wire shapes follow Talon's TlonChatRepo/WireShapes; no room-host relay. */
function createSocialChat({self,nativePoke,subscribe=null,unsubscribe=async()=>{},peers=()=>[],voice=()=>null,onJoinInvite=null,onUnreadChange=()=>{},notify}){
 const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;},rooms=new Map(),dock=node('div','social-chat-dock');document.body.append(dock);
 const normalize=id=>String(id).replaceAll('.',''),dot=id=>String(id).replace(/\B(?=(\d{3})+(?!\d))/g,'.');let lastStamp=0n,selected=null,draftTimer=null,top=1200;
 let inviteSub=null,inviteWork=null,inviteRetry=null,pendingInvites=[];
 const draftKey='ursketch.dm-drafts.v1';let drafts={};try{drafts=JSON.parse(UrSketchStore.getItem(draftKey)||'{}');}catch{}
 const inline=value=>typeof value==='string'?value:Array.isArray(value)?value.map(inline).join(''):value&&typeof value==='object'?inline(value.inline||value.bold||value.italics||value.strike||value.code||value.link?.content||value.content||value.ship||''):'';
 function content(essay){return (essay?.content||[]).map(v=>v.inline?inline(v.inline):v.block?.image?'[Image]':v.block?.file?'[File]':'').filter(Boolean).join('\n');}
 const author=e=>typeof e?.author==='string'?e.author:e?.author?.ship;
 function appendText(holder,text){for(const part of text.split(/(https?:\/\/[^\s]+)/g)){let url;try{url=new URL(part);}catch{}if(!url||!['https:','http:'].includes(url.protocol)){holder.append(document.createTextNode(part));continue;}const host=url.searchParams.get('ship'),room=url.searchParams.get('room');if(onJoinInvite&&url.pathname==='/apps/ursketch/play'&&/^~[a-z-]+$/.test(host||'')&&/^[a-z0-9-]{1,80}$/.test(room||'')){const join=node('button','chat-room-invite','Join room');join.type='button';join.onclick=()=>void onJoinInvite({host,room,mode:url.searchParams.get('mode')}).catch(e=>notify(e.message));holder.append(join);}else{const a=node('a','',part);a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';holder.append(a);}}}
 function render(r){
  const scroll=r.log.scrollTop,near=r.log.scrollHeight-scroll-r.log.clientHeight<60;r.log.replaceChildren();
  for(const m of [...r.messages.values()].sort((a,b)=>a.at-b.at)){
   const line=node('div','social-chat-message'),name=node('b','',m.author===self?'You':r.peer.name||m.author);line.append(name);appendText(line,m.text);
   if(m.state){line.append(node('span','chat-message-status',' · '+m.state));if(m.state==='Not sent'){const retry=node('button','','Retry');retry.type='button';retry.onclick=()=>void send(r,m);line.append(retry);}}
   r.log.append(line);
  }
  r.log.scrollTop=near?r.log.scrollHeight:scroll;markRead(r);r.tab.textContent=(r.peer.name||r.peer.ship)+(r.unread?' ('+r.unread+')':'');r.tab.setAttribute('aria-pressed',String(selected===r.peer.ship&&!r.panel.hidden));emitUnread(r);
 }
 function emitUnread(r){if(r.notifiedUnread===r.unread)return;r.notifiedUnread=r.unread;onUnreadChange(r.peer.ship,r.unread);}
 function ingest(r,id,essay,historical=false){if(!essay)return;const key=normalize(id),existing=r.messages.get(key);r.messages.set(key,{id:String(id),author:author(essay),at:essay.sent||0,text:content(essay)});if(!historical&&!existing&&author(essay)!==self&&(r.panel.hidden||document.hidden||!!document.querySelector('dialog[open]')||r.log.scrollHeight-r.log.scrollTop-r.log.clientHeight>60))r.unread++;if(r.messages.size>300)r.messages.delete([...r.messages.entries()].sort((a,b)=>a[1].at-b[1].at)[0][0]);}
 async function history(r,older=false){
  if(r.loading)return;r.loading=true;r.status.textContent='Loading messages…';const generation=r.generation;
  try{let value=null;const cursor=[...r.messages.values()].sort((a,b)=>a.at-b.at)[0]?.id?.split('/').at(-1);for(const version of ['v4','v3']){const path=older&&cursor?'older/'+dot(cursor)+'/30':'newest/30';const response=await fetch('/~/scry/chat/'+version+'/dm/'+encodeURIComponent(r.peer.ship)+'/writs/'+path+'/heavy.json',{signal:AbortSignal.timeout(12000),cache:'no-store'});if(response.ok){value=await response.json();break;}if(![400,404].includes(response.status))throw Error('Messages are unavailable. Open Groups on your ship or retry.');}
   if(!rooms.has(r.peer.ship)||generation!==r.generation)return;
   for(const [id,post] of Object.entries(value?.writs||{}))ingest(r,post?.seal?.id||id,post?.essay||post?.memo,true);
   if(!r.panel.hidden)r.unread=0;r.status.textContent='';render(r);
  }catch(e){r.status.textContent=e.message||'Could not load messages.';}finally{r.loading=false;}
 }
 function markRead(r){if(r.panel.hidden||document.hidden||!!document.querySelector('dialog[open]')||r.log.scrollHeight-r.log.scrollTop-r.log.clientHeight>60)return;const upto=Math.max(0,...[...r.messages.values()].filter(m=>!m.state).map(m=>m.at));if(!upto||upto<=r.readAt)return;clearTimeout(r.readTimer);r.readTimer=setTimeout(()=>{if(r.panel.hidden||document.hidden||document.querySelector('dialog[open]'))return;const time=dot(170141184475152167957503069145530368000n+BigInt(upto)*(1n<<64n)/1000n);void nativePoke('activity','activity-action-2',{read:{source:{dm:{ship:r.peer.ship}},action:{all:{time,deep:false}}}}).then(()=>r.readAt=upto).catch(()=>{});},500);}
 function show(r){r.panel.style.zIndex=String(++top);r.panel.hidden=false;selected=r.peer.ship;r.unread=0;for(const other of rooms.values())render(other);r.input.focus();}
 function remember(r){delete drafts[r.peer.ship];if(r.input.value)drafts[r.peer.ship]=r.input.value;while(JSON.stringify(drafts).length>24000||Object.keys(drafts).length>12)delete drafts[Object.keys(drafts)[0]];clearTimeout(draftTimer);draftTimer=setTimeout(()=>{try{UrSketchStore.setItem(draftKey,JSON.stringify(drafts));}catch{}},500);}
 async function send(r,m){
  if(m.sending)return;m.sending=true;m.state='Sending';r.messages.set(normalize(m.id),m);render(r);
  const essay={content:[{inline:[m.text]}],author:self,sent:m.at,kind:'/chat',meta:null,blob:null};
  try{await nativePoke('chat','chat-dm-action-2',{ship:r.peer.ship,diff:{id:m.id,delta:{add:{essay,time:null}}}});const row=r.messages.get(normalize(m.id));if(row===m)m.state='';}
  catch(e){if(r.messages.get(normalize(m.id))===m){m.state='Not sent';r.status.textContent=e.message||'Your ship did not confirm this message.';}}
  finally{m.sending=false;render(r);}
 }
 async function open(peer,{background=false,forCall=false}={}){
  if(!/^~[a-z-]+$/.test(peer.ship)||peer.ship===self)return;void start();
  let r=rooms.get(peer.ship);if(r){r.peer={...r.peer,...peer};if(!background)show(r);return;}
  if(rooms.size>=8&&!forCall){if(!background)notify('Close a chat before opening another.');return;}
  const panel=node('section','social-chat');panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Chat with '+(peer.name||peer.ship));
  panel.style.right=(16+rooms.size%3*24)+'px';
  const heading=node('header'),name=node('strong','',peer.name||peer.ship),call=node('button','chat-call','Call'),min=node('button','','−'),close=node('button','','×');min.setAttribute('aria-label','Minimize chat');close.setAttribute('aria-label','Close chat');heading.append(name,call,min,close);
  const log=node('div','social-chat-log'),status=node('p','social-chat-status'),form=node('form','social-chat-form'),input=node('textarea'),submit=node('button','','Send');input.rows=2;input.maxLength=2000;input.setAttribute('aria-label','Message '+(peer.name||peer.ship));log.setAttribute('role','log');submit.type='submit';form.append(input,submit);
  const invite=node('div','chat-invite'),accept=node('button','','Accept DM request'),deny=node('button','','Decline');invite.hidden=true;invite.append(accept,deny);const callArea=node('div','chat-call-area');panel.append(heading,callArea,log,status,invite,form);document.body.append(panel);
  const dockItem=node('div','chat-dock-item'),tab=node('button','',peer.name||peer.ship),dockMute=node('button','chat-dock-mute');tab.type=dockMute.type='button';dockMute.hidden=true;dockItem.append(tab,dockMute);dock.append(dockItem);r={peer,panel,log,status,input,invite,tab,dockItem,dockMute,callArea,messages:new Map(),unread:0,generation:0,loading:false,readAt:0};rooms.set(peer.ship,r);input.value=drafts[peer.ship]||'';
  let dragging=null;heading.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button'))return;const b=panel.getBoundingClientRect();dragging={x:e.clientX,y:e.clientY,left:b.left,top:b.top};heading.setPointerCapture(e.pointerId);panel.style.zIndex=String(++top);});heading.addEventListener('pointermove',e=>{if(!dragging)return;panel.style.right='auto';panel.style.bottom='auto';panel.style.left=Math.max(0,Math.min(innerWidth-panel.offsetWidth,dragging.left+e.clientX-dragging.x))+'px';panel.style.top=Math.max(0,Math.min(innerHeight-panel.offsetHeight,dragging.top+e.clientY-dragging.y))+'px';});for(const event of ['pointerup','pointercancel','lostpointercapture'])heading.addEventListener(event,()=>dragging=null);
  call.onclick=()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();void voice()?.call(r.peer);};min.onclick=()=>{panel.hidden=true;selected=null;render(r);};close.onclick=()=>{if(voice()?.isCalling?.(r.peer.ship)){min.click();return;}voice()?.detach?.(r.callArea);clearTimeout(r.readTimer);r.generation++;r.unread=0;emitUnread(r);remember(r);rooms.delete(peer.ship);panel.remove();dockItem.remove();};tab.onclick=()=>show(r);log.addEventListener('scroll',()=>{if(!panel.hidden&&log.scrollHeight-log.scrollTop-log.clientHeight<60){r.unread=0;tab.textContent=r.peer.name||r.peer.ship;markRead(r);emitUnread(r);}});input.oninput=()=>remember(r);
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit();}};
  form.onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(!text)return;const raw=170141184475152167957503069145530368000n+BigInt(Date.now())*(1n<<64n)/1000n;lastStamp=raw>lastStamp?raw:lastStamp+1n;const m={id:self+'/'+dot(lastStamp),author:self,at:Date.now(),text,state:'Sending'};input.value='';remember(r);void send(r,m);};
  for(const [button,ok] of [[accept,true],[deny,false]])button.onclick=async()=>{button.disabled=true;try{await nativePoke('chat','chat-dm-rsvp',{ship:peer.ship,ok});invite.hidden=true;if(ok)await history(r);else close.click();}catch(e){status.textContent=e.message;}finally{button.disabled=false;}};
  if(background){panel.hidden=true;r.notifiedUnread=0;render(r);}else{for(const d of document.querySelectorAll('dialog[open]'))d.close();show(r);}await history(r);
  try{const response=await fetch('/~/scry/chat/dm/invited.json',{signal:AbortSignal.timeout(8000),cache:'no-store'});if(response.ok)invite.hidden=!(await response.json()).includes(peer.ship);}catch{}
 }
 function receive(packet){
  const ship=packet?.whom;if(!/^~[a-z-]+$/.test(ship||'')||!packet.response)return;
  let r=rooms.get(ship);const add=packet.response.add,del=Object.hasOwn(packet.response,'del');if(!r){if(!add?.essay||author(add.essay)===self)return;const p=peers().find(p=>p.ship===ship);if(!p)return;void open(p,{background:true});r=rooms.get(ship);}
  if(!r)return;if(add?.essay)ingest(r,packet.id,add.essay);if(del)r.messages.delete(normalize(packet.id));render(r);
 }
 function fitWindows(){for(const r of rooms.values())if(r.panel.style.left){const b=r.panel.getBoundingClientRect();r.panel.style.left=Math.max(0,Math.min(innerWidth-r.panel.offsetWidth,b.left))+'px';r.panel.style.top=Math.max(0,Math.min(innerHeight-r.panel.offsetHeight,b.top))+'px';}}
 window.addEventListener('resize',fitWindows);
 async function requests(ships){if(!Array.isArray(ships))return;pendingInvites=ships.filter(s=>typeof s==='string');for(const ship of pendingInvites){const friend=peers().find(p=>p.ship===ship&&p.stage==='friend');if(!friend)continue;if(!rooms.has(ship))await open(friend,{background:true});const r=rooms.get(ship);if(r){r.invite.hidden=false;if(r.panel.hidden)r.unread=Math.max(1,r.unread);render(r);}}}
 async function start(){if(!subscribe||inviteSub!==null||inviteWork)return inviteWork;inviteWork=subscribe(ships=>{void requests(ships);},()=>{inviteSub=null;clearTimeout(inviteRetry);inviteRetry=setTimeout(()=>void start(),60000);}).then(id=>inviteSub=id).catch(()=>{clearTimeout(inviteRetry);inviteRetry=setTimeout(()=>void start(),60000);}).finally(()=>inviteWork=null);return inviteWork;}

 const unwatchVoice=voice()?.watch?.(info=>{
  if(!info.peer)return;let r=rooms.get(info.peer);
  if(!r){void open(peers().find(p=>p.ship===info.peer)||{ship:info.peer,name:info.name||info.peer},{forCall:true});r=rooms.get(info.peer);}
  if(!r)return;if(info.id&&r.callId!==info.id){r.callId=info.id;for(const d of document.querySelectorAll('dialog[open]'))d.close();show(r);}
  voice()?.attach(info.peer,r.callArea);r.dockMute.hidden=!info.active;
  if(info.active)voice()?.muteButton(r.dockMute,true);
 });

 return{open,receive,requests,start,unread:ship=>rooms.get(ship)?.unread||0,viewing(ship){const r=rooms.get(ship);return !!r&&!r.panel.hidden&&!document.hidden&&!document.querySelector('dialog[open]')&&r.log.scrollHeight-r.log.scrollTop-r.log.clientHeight<60;},peersChanged(){void requests(pendingInvites);},async sendText(peer,text){await open(peer);const r=rooms.get(peer.ship);if(!r)throw Error('Close a chat before inviting another friend.');const raw=170141184475152167957503069145530368000n+BigInt(Date.now())*(1n<<64n)/1000n;lastStamp=raw>lastStamp?raw:lastStamp+1n;return send(r,{id:self+'/'+dot(lastStamp),author:self,at:Date.now(),text,state:'Sending'});},get size(){return rooms.size;},reconnect(){const old=inviteSub;inviteSub=null;if(old!==null)void unsubscribe(old).catch(()=>{});void start();for(const r of rooms.values())void history(r);},stop(){unwatchVoice?.();clearTimeout(inviteRetry);if(inviteSub!==null)void unsubscribe(inviteSub).catch(()=>{});window.removeEventListener('resize',fitWindows);clearTimeout(draftTimer);for(const r of rooms.values()){clearTimeout(r.readTimer);voice()?.detach?.(r.callArea);r.panel.remove();}rooms.clear();dock.remove();}};
}

/* One-to-one WebRTC audio/video over the same %trunk protocol as Telurphone/Talon. */
function createVoiceChat({self,subscribe,unsubscribe,nativePoke,notify,getPrefs=()=>({})}){
 const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;},panel=node('section'),status=node('p'),answer=node('button','Answer'),hang=node('button','End call'),mute=node('button'),audio=node('audio');
 const listeners=new Set();let host=null;
 status.className='voice-call-status';status.setAttribute('role','status');panel.className='voice-panel';panel.hidden=true;panel.setAttribute('role','region');panel.setAttribute('aria-label','Call controls');audio.autoplay=true;audio.setAttribute('playsinline','');panel.append(audio);document.body.append(panel);
 const options=node('details'),menu=node('summary'),inputLabel=node('label','Microphone'),input=node('select'),retry=node('button','Retry call');options.className='voice-options';menu.setAttribute('aria-label','Call settings');menu.title='Call settings';input.id='voice-microphone';inputLabel.htmlFor=input.id;input.setAttribute('aria-label','Microphone');options.append(menu,inputLabel,input);let lastPeer=null;retry.hidden=true;
 const camera=node('button','Share webcam'),screen=node('button','Share screen'),mediaStatus=node('p');
 camera.className='voice-camera';screen.className='voice-screen';mute.className='voice-mute';mediaStatus.className='voice-media-status';mediaStatus.setAttribute('role','status');
 // Google's Material Icons, as used by Talon (Apache-2.0); see NOTICE.md.
 const callIcons={"CallEnd":"M12.0 9.0 c-1.6 0.0 -3.15 0.25 -4.6 0.72 v3.1 c0.0 0.39 -0.23 0.74 -0.56 0.9 c-0.98 0.49 -1.87 1.12 -2.66 1.85 c-0.18 0.18 -0.43 0.28 -0.7 0.28 c-0.28 0.0 -0.53 -0.11 -0.71 -0.29 L0.29 13.08 c-0.18 -0.17 -0.29 -0.42 -0.29 -0.7 c0.0 -0.28 0.11 -0.53 0.29 -0.71 C3.34 8.78 7.46 7.0 12.0 7.0 s8.66 1.78 11.71 4.67 c0.18 0.18 0.29 0.43 0.29 0.71 c0.0 0.28 -0.11 0.53 -0.29 0.71 l-2.48 2.48 c-0.18 0.18 -0.43 0.29 -0.71 0.29 c-0.27 0.0 -0.52 -0.11 -0.7 -0.28 c-0.79 -0.74 -1.69 -1.36 -2.67 -1.85 c-0.33 -0.16 -0.56 -0.5 -0.56 -0.9 v-3.1 C15.15 9.25 13.6 9.0 12.0 9.0 Z","Mic":"M12.0 14.0 c1.66 0.0 2.99 -1.34 2.99 -3.0 L15.0 5.0 c0.0 -1.66 -1.34 -3.0 -3.0 -3.0 S9.0 3.34 9.0 5.0 v6.0 c0.0 1.66 1.34 3.0 3.0 3.0 Z M17.3 11.0 c0.0 3.0 -2.54 5.1 -5.3 5.1 S6.7 14.0 6.7 11.0 L5.0 11.0 c0.0 3.41 2.72 6.23 6.0 6.72 L11.0 21.0 h2.0 v-3.28 c3.28 -0.48 6.0 -3.3 6.0 -6.72 h-1.7 Z","MicOff":"M19.0 11.0 h-1.7 c0.0 0.74 -0.16 1.43 -0.43 2.05 l1.23 1.23 c0.56 -0.98 0.9 -2.09 0.9 -3.28 Z M14.98 11.17 c0.0 -0.06 0.02 -0.11 0.02 -0.17 L15.0 5.0 c0.0 -1.66 -1.34 -3.0 -3.0 -3.0 S9.0 3.34 9.0 5.0 v0.18 l5.98 5.99 Z M4.27 3.0 L3.0 4.27 l6.01 6.01 L9.01 11.0 c0.0 1.66 1.33 3.0 2.99 3.0 c0.22 0.0 0.44 -0.03 0.65 -0.08 l1.66 1.66 c-0.71 0.33 -1.5 0.52 -2.31 0.52 c-2.76 0.0 -5.3 -2.1 -5.3 -5.1 L5.0 11.0 c0.0 3.41 2.72 6.23 6.0 6.72 L11.0 21.0 h2.0 v-3.28 c0.91 -0.13 1.77 -0.45 2.54 -0.9 L19.73 21.0 L21.0 19.73 L4.27 3.0 Z","Videocam":"M17.0 10.5 V7.0 c0.0 -0.55 -0.45 -1.0 -1.0 -1.0 H4.0 c-0.55 0.0 -1.0 0.45 -1.0 1.0 v10.0 c0.0 0.55 0.45 1.0 1.0 1.0 h12.0 c0.55 0.0 1.0 -0.45 1.0 -1.0 v-3.5 l4.0 4.0 v-11.0 l-4.0 4.0 Z","VideocamOff":"M21.0 6.5 l-4.0 4.0 V7.0 c0.0 -0.55 -0.45 -1.0 -1.0 -1.0 H9.82 L21.0 17.18 V6.5 Z M3.27 2.0 L2.0 3.27 L4.73 6.0 H4.0 c-0.55 0.0 -1.0 0.45 -1.0 1.0 v10.0 c0.0 0.55 0.45 1.0 1.0 1.0 h12.0 c0.21 0.0 0.39 -0.08 0.54 -0.18 L19.73 21.0 L21.0 19.73 L3.27 2.0 Z","ScreenShare":"M20.0 18.0 c1.1 0.0 1.99 -0.9 1.99 -2.0 L22.0 6.0 c0.0 -1.11 -0.9 -2.0 -2.0 -2.0 L4.0 4.0 c-1.11 0.0 -2.0 0.89 -2.0 2.0 v10.0 c0.0 1.1 0.89 2.0 2.0 2.0 L0.0 18.0 v2.0 h24.0 v-2.0 h-4.0 Z M13.0 14.47 v-2.19 c-2.78 0.0 -4.61 0.85 -6.0 2.72 c0.56 -2.67 2.11 -5.33 6.0 -5.87 L13.0 7.0 l4.0 3.73 l-4.0 3.74 Z","StopScreenShare":"M21.22 18.02 l2.0 2.0 L24.0 20.02 v-2.0 h-2.78 Z M21.99 16.02 l0.01 -10.0 c0.0 -1.11 -0.9 -2.0 -2.0 -2.0 L7.22 4.02 l5.23 5.23 c0.18 -0.04 0.36 -0.07 0.55 -0.1 L13.0 7.02 l4.0 3.73 l-1.58 1.47 l5.54 5.54 c0.61 -0.33 1.03 -0.99 1.03 -1.74 Z M2.39 1.73 L1.11 3.0 l1.54 1.54 c-0.4 0.36 -0.65 0.89 -0.65 1.48 v10.0 c0.0 1.1 0.89 2.0 2.0 2.0 L0.0 18.02 v2.0 h18.13 l2.71 2.71 l1.27 -1.27 L2.39 1.73 Z M7.0 15.02 c0.31 -1.48 0.92 -2.95 2.07 -4.06 l1.59 1.59 c-1.54 0.38 -2.7 1.18 -3.66 2.47 Z","Call":"M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1C10.61 21 3 13.39 3 4c0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z","Refresh":"M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8S7.58 20 12 20c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"};
 callIcons.Menu='M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z';
 function callButton(button,icon,text){
  button.classList.add('call-control');button.setAttribute('aria-label',text);button.title=text;
  if(button.dataset.icon===icon&&button.dataset.label===text)return;button.dataset.icon=icon;button.dataset.label=text;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS('http://www.w3.org/2000/svg','path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');path.setAttribute('d',callIcons[icon]);svg.append(path);button.replaceChildren(svg);
 }
 callButton(hang,'CallEnd','End call');callButton(camera,'VideocamOff','Share webcam');callButton(screen,'ScreenShare','Share screen');
 callButton(answer,'Call','Answer');callButton(retry,'Refresh','Retry call');callButton(menu,'Menu','Call settings');
 const actions=node('div');actions.className='call-actions';actions.setAttribute('role','group');actions.setAttribute('aria-label','Call controls');actions.append(answer,hang,mute,camera,screen,retry,options,status);panel.append(actions,mediaStatus);
 function videoWindow(){
  const box=node('section'),header=node('header'),title=node('strong','Their video'),fold=node('button','−'),video=node('video'),size=node('button','◢');
  box.className='call-video-window call-video-remote';box.hidden=true;box.setAttribute('aria-label','Shared video');video.autoplay=true;video.muted=true;video.playsInline=true;fold.setAttribute('aria-label','Minimize video');size.className='call-video-resize';size.setAttribute('aria-label','Resize video (arrow keys)');header.append(title,fold);box.append(header,video,size);document.body.append(box);
  let placed=false;
  function clamp(){if(box.hidden)return;const r=box.getBoundingClientRect();box.style.width=Math.min(r.width,innerWidth-16)+'px';box.style.height=Math.min(r.height,innerHeight-16)+'px';box.style.left=Math.max(8,Math.min(r.left,innerWidth-box.offsetWidth-8))+'px';box.style.top=Math.max(8,Math.min(r.top,innerHeight-box.offsetHeight-8))+'px';}
  function gesture(e,resizing){if(e.button!==0||(!resizing&&e.target.closest('button')))return;e.preventDefault();const r=box.getBoundingClientRect(),x=e.clientX,y=e.clientY,target=e.currentTarget;target.setPointerCapture(e.pointerId);const move=ev=>{if(resizing){box.style.width=Math.max(Math.min(200,innerWidth-16),r.width+ev.clientX-x)+'px';box.style.height=Math.max(140,r.height+ev.clientY-y)+'px';}else{box.style.left=r.left+ev.clientX-x+'px';box.style.top=r.top+ev.clientY-y+'px';}clamp();};const end=()=>{target.removeEventListener('pointermove',move);target.removeEventListener('lostpointercapture',end);};target.addEventListener('pointermove',move);target.addEventListener('lostpointercapture',end);}
  header.onpointerdown=e=>gesture(e,false);size.onpointerdown=e=>gesture(e,true);size.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const r=box.getBoundingClientRect();box.style.width=Math.max(200,r.width+({ArrowRight:20,ArrowLeft:-20}[e.key]||0))+'px';box.style.height=Math.max(140,r.height+({ArrowDown:20,ArrowUp:-20}[e.key]||0))+'px';clamp();};
  fold.onclick=()=>{const collapsed=box.classList.toggle('collapsed');fold.textContent=collapsed?'+':'−';fold.setAttribute('aria-label',collapsed?'Expand video':'Minimize video');};window.addEventListener('resize',clamp);
  function lift(){if(box.hidden)return;const modal=[...document.querySelectorAll('dialog[open]')].at(-1);if(box.parentElement!==(modal||document.body)){(modal||document.body).append(box);if(modal)modal.addEventListener('close',()=>document.body.append(box),{once:true});}}
  return{lift,show(stream,text){show(status.textContent);title.textContent=text;video.srcObject=stream;box.hidden=false;lift();if(!placed){const r=(host?.closest('.social-chat')||panel).getBoundingClientRect(),left=r.left-box.offsetWidth-12;box.style.left=Math.max(8,left>=8?left:innerWidth-box.offsetWidth-8)+'px';box.style.top=(left>=8?Math.max(8,r.top):Math.max(8,innerHeight-box.offsetHeight-8))+'px';placed=true;}clamp();void video.play().catch(()=>{});},hide(){box.hidden=true;video.srcObject=null;},destroy(){window.removeEventListener('resize',clamp);box.remove();}};
 }
 const remoteVideo=videoWindow();
 function videoControls(){const c=current,ready=c?.phase==='live'&&!!c.videoSender?.replaceTrack;camera.hidden=screen.hidden=!c;camera.disabled=!ready||!!c.videoBusy;screen.disabled=!ready||!!c.videoBusy||!navigator.mediaDevices?.getDisplayMedia;callButton(camera,c?.videoKind==='camera'?'Videocam':'VideocamOff',c?.videoKind==='camera'?'Stop sharing webcam':'Share webcam');camera.setAttribute('aria-pressed',String(c?.videoKind==='camera'));callButton(screen,'ScreenShare',c?.videoKind==='screen'?'Stop sharing screen':'Share screen');screen.setAttribute('aria-pressed',String(c?.videoKind==='screen'));}
 function sendVideoState(c){if(c?.mediaChannel?.readyState==='open')c.mediaChannel.send(JSON.stringify({video:c.videoKind||null}));}
 function mediaChannel(c,channel){if(channel.label!=='ursketch-media')return;c.mediaChannel=channel;channel.onopen=()=>{if(active(c))sendVideoState(c);};channel.onmessage=e=>{if(!active(c))return;try{if(typeof e.data!=='string'||e.data.length>128)return;const state=JSON.parse(e.data);if(!['camera','screen',null].includes(state.video))return;c.remoteVideoKind=state.video;if(!state.video)remoteVideo.hide();else if(c.remoteVideoTrack)remoteVideo.show(new MediaStream([c.remoteVideoTrack]),c.name+(state.video==='screen'?' — Screen':' — Webcam'));}catch{}};}
 async function share(kind){const c=current;if(!active(c)||c.phase!=='live'||c.videoBusy||!c.videoSender?.replaceTrack)return;c.videoBusy=true;videoControls();let stream;
  try{
   if(kind){stream=await(kind==='screen'?navigator.mediaDevices.getDisplayMedia({video:{width:{ideal:1280},height:{ideal:720},frameRate:{ideal:15,max:30}},audio:false}):navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720},frameRate:{ideal:24,max:30}},audio:false}));}
   if(!active(c)){stream?.getTracks().forEach(t=>t.stop());return;}
   const track=stream?.getVideoTracks()[0]||null;if(kind&&(!track||track.readyState!=='live'))throw Error('No video source was selected.');await c.videoSender.replaceTrack(track);
   if(!active(c)){stream?.getTracks().forEach(t=>t.stop());return;}
   const old=c.videoStream;c.videoStream=stream||null;c.videoKind=kind;old?.getTracks().forEach(t=>t.stop());
   if(track)track.addEventListener('ended',()=>{if(active(c)&&c.videoStream===stream)void share(null);},{once:true});sendVideoState(c);mediaStatus.textContent='';
  }catch(e){stream?.getTracks().forEach(t=>t.stop());if(active(c))mediaStatus.textContent=e.name==='NotAllowedError'?'Video permission was declined or sharing was cancelled.':e.name==='InvalidModificationError'?'This video source cannot be switched in this call. Try a new call.':'Could not share video. '+(e.message||'Try another source.');}
  finally{if(active(c)){c.videoBusy=false;videoControls();}}
 }
 camera.onclick=()=>void share(current?.videoKind==='camera'?null:'camera');screen.onclick=()=>void share(current?.videoKind==='screen'?null:'screen');
 let sub=null,opening=null,current=null,stopped=false;
 const active=c=>c&&current===c;
 const modalObserver=new MutationObserver(records=>{if(current&&records.some(r=>r.target.tagName==='DIALOG')){show(status.textContent);remoteVideo.lift();}});modalObserver.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 function snapshot(){return{peer:current?.peer||lastPeer?.ship,name:current?.name||lastPeer?.name,id:current?.id||null,active:!!current,phase:current?.phase||'idle',muted:!!current?.muted};}
 function muteButton(button,compact=false){callButton(button,current?.muted?'MicOff':'Mic',current?.muted?'Unmute microphone':'Mute microphone');button.setAttribute('aria-pressed',String(!!current?.muted));button.classList.toggle('is-muted',!!current?.muted);button.disabled=!current?.mic;button.onclick=toggleMute;if(!compact){let caption=button.querySelector('small');if(!caption){caption=node('small');button.append(caption);}caption.textContent=current?.muted?'Muted':'Active';}}
 function toggleMute(){if(!current?.mic)return;current.muted=!current.muted;current.mic.getAudioTracks().forEach(t=>t.enabled=!current.muted);show(status.textContent);}
 function show(message){
  if(!host){const modal=document.activeElement?.closest?.('dialog[open]')||[...document.querySelectorAll('dialog[open]')].at(-1);if(modal&&panel.parentElement!==modal){modal.append(panel);modal.addEventListener('close',()=>{if(panel.parentElement===modal)document.body.append(panel);if(current&&audio.srcObject)void audio.play().catch(()=>{});},{once:true});}else if(!modal&&panel.parentElement!==document.body)document.body.append(panel);}
  panel.hidden=false;status.textContent=message;status.hidden=!!current;retry.hidden=!!current||!lastPeer;input.disabled=!!current?.mic;panel.dataset.phase=current?.phase||'idle';answer.hidden=current?.phase!=='incoming';answer.disabled=!current?.offer;hang.hidden=!current;mute.hidden=!current;muteButton(mute);videoControls();for(const listener of listeners)listener(snapshot());
 }
 function cleanup(c,message){if(!active(c))return;current=null;clearTimeout(c.timer);clearTimeout(c.disconnect);c.pc?.close();c.videoStream?.getTracks().forEach(t=>t.stop());remoteVideo.hide();mediaStatus.textContent='';c.mic?.getTracks().forEach(t=>t.stop());audio.srcObject=null;show(message);if(message==='Call ended.')panel.hidden=true;}
 function signal(c,type,extra={}){return nativePoke('trunk','trunk-action',{send:{ship:c.peer,sig:{[type]:{id:c.id,...extra}}}});}
 async function end(message='Call ended.',type='hangup',reason='declined'){const c=current;if(!c)return;const sending=c.signaled?signal(c,type,type==='reject'?{reason}:{}):null;cleanup(c,message);await sending?.catch(()=>{});}
 function phase(c,value,message,seconds=0){if(!active(c))return;c.phase=value;clearTimeout(c.timer);if(seconds)c.timer=setTimeout(()=>void end('The call timed out.'),seconds*1000);show(message);}
 const fingerprint=sdp=>sdp?.match(/^a=fingerprint:(.+)$/m)?.[1].trim()||'';
 function verified(type,desc){if(typeof desc?.sdp!=='string'||!desc.fpr||fingerprint(desc.sdp)!==desc.fpr)throw Error('The call fingerprint did not match.');return{type,sdp:desc.sdp};}
 async function local(pc,desc){await pc.setLocalDescription(desc);if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{const done=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',changed);resolve();},changed=()=>{if(pc.iceGatheringState==='complete')done();},timer=setTimeout(done,7500);pc.addEventListener('icegatheringstatechange',changed);});const sdp=pc.localDescription?.sdp,fpr=fingerprint(sdp);if(!fpr)throw Error('Could not prepare secure call audio.');return{sdp,fpr};}
 async function microphones(){
  const selected=input.value;let devices=[];try{devices=(await navigator.mediaDevices?.enumerateDevices?.()||[]).filter(d=>d.kind==='audioinput');}catch{}
  input.replaceChildren();const system=node('option','System default');system.value='';input.append(system);for(const [i,d]of devices.entries()){if(!d.deviceId||d.deviceId==='default')continue;const option=node('option',d.label||'Microphone '+(i+1));option.value=d.deviceId;input.append(option);}input.value=[...input.options].some(o=>o.value===selected)?selected:'';return devices;
 }
 function mediaError(e){
  if(['NotFoundError','OverconstrainedError','DevicesNotFoundError'].includes(e.name))return Error('No microphone was found for that selection. Connect or select a microphone below, then retry the call.');
  if(['NotAllowedError','PermissionDeniedError','SecurityError'].includes(e.name))return Error('Microphone access is blocked. Allow microphone access for this ship in your browser, then retry the call.');
  if(['NotReadableError','TrackStartError'].includes(e.name))return Error('The microphone could not be opened. Close other apps using it or select another microphone, then retry.');
  return Error('Could not open the microphone. '+(e.message||'Try another microphone.'));
 }
 async function microphone(c){
  c.step='microphone';panel.dataset.stage='microphone';const selected=input.value;
  try{return await navigator.mediaDevices.getUserMedia({audio:selected?{deviceId:{exact:selected}}:true});}
  catch(e){panel.dataset.errorName=e.name||'Error';if(!['NotFoundError','OverconstrainedError','DevicesNotFoundError'].includes(e.name))throw mediaError(e);
   const devices=await microphones();if(!active(c))return null;
   const alternatives=[...(selected?['']:[]),...devices.map(d=>d.deviceId).filter(id=>id&&id!==selected&&!['default','communications'].includes(id))].slice(0,3);
   for(const id of alternatives){if(!active(c))return null;try{const mic=await navigator.mediaDevices.getUserMedia({audio:id?{deviceId:{exact:id}}:true});input.value=id;return mic;}catch(next){e=next;if(!['NotFoundError','OverconstrainedError','DevicesNotFoundError'].includes(next.name))break;}}
   throw mediaError(e);
  }
 }
 async function connection(c){
  if(!isSecureContext||!navigator.mediaDevices?.getUserMedia)throw Error('Voice chat needs HTTPS or localhost and microphone access.');
  const mic=await microphone(c);if(!mic)return null;if(!active(c)){mic.getTracks().forEach(t=>t.stop());return null;}c.mic=mic;void microphones();c.step='connection';panel.dataset.stage='connection';let iceServers=[];c.iceLoaded=false;
  try{const r=await fetch('/~/scry/trunk/ice.json',{signal:AbortSignal.timeout(3000)});if(r.ok){c.iceLoaded=true;iceServers=(await r.json()).flatMap(({url,user,cred})=>typeof url==='string'&&/^(stun|stuns|turn|turns):/i.test(url)?[{urls:url,...(user&&cred?{username:user,credential:cred}:{})}]:[]);}}catch{}
  c.iceServers=iceServers.length;panel.dataset.iceServers=String(iceServers.length);if(!active(c))return null;const pc=c.pc=new RTCPeerConnection({iceServers});mic.getTracks().forEach(t=>pc.addTrack(t,mic));if(c.outgoing&&pc.addTransceiver)c.videoSender=pc.addTransceiver('video',{direction:'sendrecv'}).sender;if(c.outgoing&&pc.createDataChannel)mediaChannel(c,pc.createDataChannel('ursketch-media'));pc.ondatachannel=e=>mediaChannel(c,e.channel);
  pc.ontrack=e=>{if(!active(c))return;if(e.track.kind==='video'){c.remoteVideoTrack=e.track;const display=()=>{if(active(c)&&c.remoteVideoKind)remoteVideo.show(new MediaStream([e.track]),c.name+' — Video');};e.track.onunmute=display;e.track.onmute=()=>{if(active(c))remoteVideo.hide();};e.track.onended=()=>{if(active(c))remoteVideo.hide();};if(!e.track.muted)display();return;}audio.srcObject=new MediaStream([e.track]);const output=getPrefs().output;if(output&&audio.setSinkId)void audio.setSinkId(output).catch(()=>{});void audio.play().catch(()=>show('Audio is ready. Click Answer to enable playback.'));};
  pc.onconnectionstatechange=()=>{if(!active(c))return;clearTimeout(c.disconnect);if(pc.connectionState==='connected')phase(c,'live','Talking with '+c.name);if(pc.connectionState==='failed')void end(c.iceLoaded&&!c.iceServers?'The audio connection failed. Trunk has no STUN/TURN servers configured on this ship. Check its network settings.':'Audio connection failed. Check your network and Trunk relay settings.');if(pc.connectionState==='disconnected')c.disconnect=setTimeout(()=>void end('Audio connection lost.'),12000);};show('Opening audio for '+c.name);return pc;
 }
 async function acceptOffer(c){const pc=c.pc;if(!pc||!c.offer||!active(c))return;await pc.setRemoteDescription(verified('offer',c.offer));const lane=pc.getTransceivers?.().find(t=>t.receiver?.track?.kind==='video');if(lane){lane.direction='sendrecv';c.videoSender=lane.sender;}const desc=await local(pc,await pc.createAnswer());if(active(c))await signal(c,'accept',desc);}
 async function receive(packet){
  const c=current;if(c?.phase==='incoming'&&packet?.handled===c.id){cleanup(c,'Call answered on another device.');return;}
  const recv=packet?.recv;if(typeof recv?.from!=='string'||!recv.sig)return;const peer='~'+recv.from.replace(/^~/,''),{ring,offer,accept,reject,hangup}=recv.sig;
  if(ring?.id&&peer!==self){if(current){if(current.peer!==peer||current.phase!=='dialing'||self>=peer)return;await end('');}lastPeer={ship:peer,name:peer};void microphones();const incoming=current={peer,name:peer,id:ring.id,signaled:true};phase(incoming,'incoming','Incoming call from '+peer,45);return;}
  const call=current;if(!call||call.peer!==peer)return;
  try{if(hangup?.id===call.id)cleanup(call,'Call ended.');else if(reject?.id===call.id||reject?.id==='unknown')cleanup(call,'Call declined or unavailable.');else if(offer?.id===call.id&&!call.outgoing){call.offer=offer;show('Incoming call from '+call.name);if(call.pc)await acceptOffer(call);}else if(accept?.id===call.id&&call.outgoing){phase(call,'connecting','Connecting audio…',35);await call.pc.setRemoteDescription(verified('answer',accept));}}catch(e){if(active(call))await end(e.message);}
 }
 async function start(){if(sub!==null||stopped)return;if(opening)return opening;opening=(async()=>{const r=await fetch('/~/scry/trunk/version.json',{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Install %trunk on your ship to use voice chat: |install ~ricsul-bilwyt %trunk');sub=await subscribe(packet=>{void receive(packet);},()=>{sub=null;if(current)cleanup(current,'The voice connection closed. Retry the call.');});})().finally(()=>opening=null);return opening;}
 async function call(peer){
  if(current){show('A call is already open with '+current.name);return;}if(peer.ship===self||!/^~[a-z-]+$/.test(peer.ship))return;
  for(const d of document.querySelectorAll('#friends-dialog[open],#player-profile-dialog[open]'))d.close();
  lastPeer={...peer};retry.hidden=true;delete panel.dataset.errorName;void microphones();
  try{await start();const c=current={peer:peer.ship,name:peer.name||peer.ship,id:crypto.randomUUID(),outgoing:true};phase(c,'preparing','Opening microphone for '+c.name,35);const pc=await connection(c);if(!pc||!active(c))return;phase(c,'dialing','Calling '+c.name+'…',35);c.signaled=true;c.step='ring';panel.dataset.stage='ring';await signal(c,'ring');if(!active(c))return;c.step='offer';panel.dataset.stage='offer';const offer=await local(pc,await pc.createOffer());if(active(c))await signal(c,'offer',offer);}catch(e){if(current)await end(e.message);else show(e.message);}
 }
 answer.onclick=async()=>{const c=current;if(c?.phase!=='incoming'){void audio.play().catch(()=>{});return;}phase(c,'connecting','Connecting audio…',35);try{await connection(c);await acceptOffer(c);}catch(e){if(active(c))await end(e.message,'reject','media error');}};
 retry.onclick=()=>{if(lastPeer)void call(lastPeer);};
 hang.onclick=()=>void end('Call ended.',current?.phase==='incoming'?'reject':'hangup');
 window.addEventListener('pagehide',()=>{if(current)cleanup(current,'Call ended.');});
 return{call,watch(listener){listeners.add(listener);return()=>listeners.delete(listener);},attach(peer,container){if((current?.peer||lastPeer?.ship)!==peer)return;host=container;if(panel.parentElement!==container)container.append(panel);panel.classList.add('voice-inline');},detach(container){if(host!==container)return;host=null;document.body.append(panel);panel.classList.remove('voice-inline');panel.hidden=true;},isCalling(peer){return current?.peer===peer;},muteButton,toggleMute,start:()=>start().catch(()=>{}),reconnect(){const old=sub;sub=null;if(old!==null)void unsubscribe(old).catch(()=>{});if(current)cleanup(current,'Reconnecting. Start a new call.');return start().catch(()=>{});},stop(){stopped=true;if(current)void end();if(sub!==null)void unsubscribe(sub).catch(()=>{});modalObserver.disconnect();listeners.clear();remoteVideo.destroy();panel.remove();host=null;}};
}

/* Friend requests survive closed tabs; native urSketch/Pals own their state. */
const URSKETCH_LOUNGE_GROUP='~sarhut/v1ptuanl';
const URSKETCH_LOUNGE_ROUTE='/apps/groups/group/'+encodeURIComponent(URSKETCH_LOUNGE_GROUP);
async function openGroupsLounge(join){
  const tab=window.open('/apps/groups/','_blank');if(!tab)throw new Error('Allow pop-ups for your ship to open the Lounge.');tab.opener=null;
  const deadline=Date.now()+120000;
  async function member(){
    const r=await fetch('/~/scry/groups/v3/groups.json',{cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw new Error('Open Groups on your ship, then try the Lounge again.');
    return Object.hasOwn(await r.json(),URSKETCH_LOUNGE_GROUP);
  }
  if(!await member()){
    await join();
    while(!await member()){
      if(tab.closed)throw new Error('The Groups tab closed before the Lounge opened.');
      if(Date.now()>deadline)throw new Error('The Lounge is still joining. Check Groups before retrying.');
      await new Promise(resolve=>setTimeout(resolve,1000));
    }
  }
  if(tab.closed)throw new Error('The Groups tab was closed. Open the Lounge again.');
  tab.location.replace(URSKETCH_LOUNGE_ROUTE);return tab;
}
function createSocial({self,perform,subscribe,unsubscribe,profile,inspect,notify,join,getPrefs=()=>({}),watchDms=null,onFriendsChange=()=>{},chat=null,voice=null,inviteRoom=null,studio=()=>null,currentRoom=()=>null,joinLounge=async()=>{throw new Error('Lounge joining is unavailable.');}}){
  const $=id=>document.getElementById(id);
  let data={peers:[]},sub=null,opening=null,inspected=null,signature='',presenceAt=0,presenceKey='';
  const alertKey='ursketch.social-alerts.v1';
  let alerts=[],seenDms=[],presenceBaseline=false,dmSub=null,dmOpening=null,dmEpoch=0,dmRetry=null,dmRetryAt=0;
  function loadAlerts(){try{const saved=JSON.parse(UrSketchStore.getItem(alertKey)||'null');alerts=(saved?.alerts||[]).filter(a=>a&&['start','dm'].includes(a.kind)&&typeof a.ship==='string').slice(-50);seenDms=(saved?.seen||[]).filter(x=>typeof x==='string').slice(-128);}catch{alerts=[];seenDms=[];}}
  function saveAlerts(){try{UrSketchStore.setItem(alertKey,JSON.stringify({alerts,seen:seenDms}));}catch{}}
  function tagged(p){return p?.stage==='friend'&&p.tags?.includes('urSketch');}
  function enabled(kind){return getPrefs()[kind==='start'?'notifyFriendStart':'notifyFriendDm']===true;}
  function visibleAlerts(){return alerts.filter(a=>enabled(a.kind)&&tagged(peer(a.ship)));}
  function addAlert(kind,p){
    if(!enabled(kind)||!tagged(p)||kind==='dm'&&chat?.viewing?.(p.ship))return;
    const prior=alerts.find(a=>a.kind===kind&&a.ship===p.ship);alerts=alerts.filter(a=>a.kind!==kind||a.ship!==p.ship);alerts.push({count:kind==='dm'?(prior?.unread?(prior.count||1)+1:1):1,kind,ship:p.ship,name:p.name||p.ship,at:Date.now(),unread:kind==='dm'||!$('friends-dialog').open});alerts=alerts.slice(-50);saveAlerts();
  }
  function receiveDm(packet){
    chat?.receive(packet);
    const p=peer(packet?.whom),reply=packet?.response?.reply,add=packet?.response?.add||reply?.delta?.add,essay=add?.essay||add?.['reply-essay'],author=typeof essay?.author==='string'?essay.author:essay?.author?.ship;
    if(!enabled('dm')||!tagged(p)||author!==p.ship||packet.id==null||!add)return;
    const id=p.ship+'/'+String(packet.id).replaceAll('.','')+(reply?.id!=null?'/'+String(reply.id).replaceAll('.',''):'');if(seenDms.includes(id))return;
    seenDms.push(id);seenDms=seenDms.slice(-128);addAlert('dm',p);render();
  }
  function syncDmWatch(){
    const wanted=!!watchDms&&(!!chat||enabled('dm')&&data.peers.some(tagged));
    if(!wanted){dmEpoch++;clearTimeout(dmRetry);dmRetry=null;dmRetryAt=0;if(dmSub!==null)void unsubscribe(dmSub).catch(()=>{});dmSub=null;if($('social-notification-status'))$('social-notification-status').textContent='';return;}
    if(dmSub!==null||dmOpening||Date.now()<dmRetryAt)return;
    const generation=dmEpoch;dmOpening=Promise.resolve().then(()=>watchDms(receiveDm,id=>{if(generation!==dmEpoch)return;dmEpoch++;void unsubscribe(id).catch(()=>{});retryDm();})).then(id=>{if(generation!==dmEpoch){void unsubscribe(id).catch(()=>{});return;}dmSub=id;if($('social-notification-status'))$('social-notification-status').textContent='';}).catch(()=>{if(generation===dmEpoch)retryDm();}).finally(()=>{dmOpening=null;if(generation!==dmEpoch)syncDmWatch();});
  }
  function retryDm(){
    dmSub=null;dmRetryAt=Date.now()+60000;clearTimeout(dmRetry);dmRetry=setTimeout(()=>{dmRetry=null;syncDmWatch();},60000);
    if($('social-notification-status'))$('social-notification-status').textContent='DM notifications are unavailable. Open Groups on your ship; urSketch will retry quietly.';
  }
  loadAlerts();
  window.addEventListener('ursketch:ship-sync',()=>{loadAlerts();render();});
  const busy=p=>['checking','installing','pals','delivering','confirming'].includes(p?.stage);
  const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
  const peer=ship=>data.peers.find(p=>p.ship===ship);
  let friendsFilter='ursketch';
  const openingDms=new Set(),joiningFriends=new Set(),invitingFriends=new Set();
  const arrow=()=>{const el=node('span','external-arrow');el.setAttribute('aria-hidden','true');el.innerHTML='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 11 11 1M2 1h9v9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="miter"/></svg>';return el;};
  function dmButton(p){
    const b=node('button','friend-dm','DM');b.type='button';if(!chat)b.append(' ',arrow());b.setAttribute('aria-label',`DM ${p.name||p.ship}${chat?'':' in Groups'}`);
    b.onclick=()=>{clearDm(p.ship);if(openingDms.has(p.ship))return;openingDms.add(p.ship);void (chat?chat.open(p):openGroupsDm(p.ship)).catch(error=>notify(error.message)).finally(()=>openingDms.delete(p.ship));};
    return b;
  }
  function portrait(p){const wrap=node('span','friend-avatar');if(typeof createCharacter==='function')wrap.append(createCharacter(p.avatar));else wrap.textContent=(p.name||p.ship).slice(0,1);return wrap;}
  function profileButton(p){const b=node('button','friend-name');b.append(portrait(p),node('span','friend-display-name',p.name||p.ship));b.type='button';b.title='View profile: '+(p.name||p.ship);b.setAttribute('aria-label','View profile: '+(p.name||p.ship));b.onclick=()=>{$('friends-dialog').close();inspect(p);};return b;}
  function actionButton(text,action,p){const b=node('button','',text);b.type='button';b.disabled=busy(p);if(busy(p)){b.classList.add('friend-pulse');b.setAttribute('aria-busy','true');}b.onclick=()=>act(action,p);return b;}
  async function act(action,p){
    if(busy(peer(p.ship)))return;
    const optimistic={...p,stage:'checking',outgoing:action!=='deny',mode:action==='accept'?'accept':'request',error:''};data.peers=data.peers.filter(v=>v.ship!==p.ship).concat(optimistic);render();
    try{await perform(action,{ship:p.ship,peerName:p.name||p.ship,peerAvatar:p.avatar||null,...profile()});}
    catch(error){optimistic.stage='error';optimistic.error=error.message;render();notify(error.message);}
  }
  async function cancelRequest(p,button){button.disabled=true;try{await perform('cancel',{ship:p.ship});data.peers=data.peers.filter(q=>q.ship!==p.ship);signature='';render();}catch(error){button.disabled=false;notify(error.message);}}
  const shipInput=$('friend-add-ship'),shipSubmit=$('friend-add-submit'),shipStatus=$('friend-add-status');
  function enteredShip(){const value=shipInput.value.trim().toLowerCase();return value.startsWith('~')?value:'~'+value;}
  function renderAddFriend(){
    const p=peer(enteredShip()),working=busy(p);
    shipSubmit.disabled=working||p?.stage==='pending'||p?.stage==='friend';
    shipSubmit.classList.toggle('friend-pulse',working);shipSubmit.setAttribute('aria-busy',String(working));
    shipSubmit.textContent=working?'Requesting friendship…':p?.stage==='friend'?'Friends':p?.stage==='pending'?'Friendship requested. Pending their approval':'Request friendship';
    shipStatus.textContent=p?.error||'';
  }
  shipInput.addEventListener('input',()=>{shipInput.setCustomValidity('');renderAddFriend();});
  $('friend-add-form').onsubmit=event=>{
    event.preventDefault();const ship=enteredShip();
    if(!/^~(?:[a-z]{3}|[a-z]{6}(?:-{1,2}[a-z]{6}){0,7})$/.test(ship)||ship.length>57){
      shipInput.setCustomValidity('Enter an Urbit ID such as ~sampel-palnet.');shipInput.reportValidity();return;
    }
    if(ship===self){shipInput.setCustomValidity('Enter another player’s Urbit ID.');shipInput.reportValidity();return;}
    const p=peer(ship);if(busy(p)||p?.stage==='pending'||p?.stage==='friend')return;
    shipInput.value=ship;void act('request',p||{ship,name:ship});
  };
  function renderProfile(){
    const dm=$('player-profile-dm');dm.replaceChildren();if(inspected&&inspected.ship!==self)dm.append(dmButton(inspected));
    const b=$('request-friendship');b.hidden=!inspected||inspected.ship===self;if(b.hidden)return;
    const p=peer(inspected.ship);b.disabled=busy(p)||p?.stage==='pending'||p?.stage==='friend';
    b.classList.toggle('friend-pulse',busy(p));b.setAttribute('aria-busy',String(busy(p)));
    b.textContent=busy(p)?'Requesting friendship…':p?.stage==='friend'?'Friends':p?.stage==='pending'?'Friendship requested. Pending their approval':'Request friendship';
    b.title=p?.error||'';b.onclick=()=>act('request',inspected);
  }
  const context=node('div','friend-context');context.setAttribute('role','menu');context.hidden=true;$('friends-dialog').append(context);
  function hideContext(){context.hidden=true;}
  function roomLabel(p){const room=p?.room||'',mode=p?.mode==='voicemail'||room.startsWith('vm-')?'Voicemail':p?.mode==='telurphone'||room.startsWith('phone-')?'telurphone':p?.mode==='free-draw'||room.startsWith('free-draw-')?'Free Draw':p?.mode==='unveil'?'Unveil':'urSketch';return mode===p.title?mode:mode+' - '+p.title;}
  function group(p){return livePresence(p.presence)?0:p.presence?.expires>Date.now()?1:2;}
  async function invite(p){if(studio()?.canInvite)return studio().invite(p.ship);if(inviteRoom&&currentRoom())return inviteRoom(p);throw Error('Join a room before inviting a friend.');}
  function openContext(p,anchor,event){
    event?.preventDefault();context.replaceChildren();
    for(const [label,run,disabled] of [['DM',()=>{clearDm(p.ship);return chat?chat.open(p):openGroupsDm(p.ship);},false],['Start voice chat',()=>voice?voice.call(p):Promise.reject(Error('Voice chat is unavailable.')),!voice],['View profile',()=>{$('friends-dialog').close();inspect(p);},false],['Invite to my room',()=>invite(p),!currentRoom()]]){
      const b=node('button','',label);b.type='button';b.setAttribute('role','menuitem');b.disabled=disabled;b.onclick=()=>{hideContext();void Promise.resolve().then(run).catch(e=>notify(e.message));};context.append(b);
    }
    context.hidden=false;const r=anchor.getBoundingClientRect(),x=event?.clientX||r.right,y=event?.clientY||r.bottom;context.style.left=Math.max(8,Math.min(x,innerWidth-context.offsetWidth-8))+'px';context.style.top=Math.max(8,Math.min(y,innerHeight-context.offsetHeight-8))+'px';context.querySelector('button').focus();
  }
  $('friends-dialog').addEventListener('click',e=>{if(!context.contains(e.target)&&!e.target.closest('.friend-more'))hideContext();});
  $('friends-dialog').addEventListener('keydown',e=>{if(e.key==='Escape'&&!context.hidden){e.preventDefault();hideContext();}if(!context.hidden&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const buttons=[...context.querySelectorAll('button:not(:disabled)')],at=buttons.indexOf(document.activeElement);buttons[(at+(e.key==='ArrowDown'?1:buttons.length-1))%buttons.length].focus();}});
  $('friends-dialog').addEventListener('close',hideContext);
  let selfSignature='';
  function renderSelf(){const me=profile(),room=currentRoom(),signature=JSON.stringify(me);if(signature!==selfSignature){selfSignature=signature;$('friends-self-name').textContent=me.name||self;$('friends-self-avatar').replaceChildren(portrait(me));}$('friends-self-status').textContent=room?roomLabel(room):'Online - browsing rooms';}
  function clearDm(ship){for(const a of alerts)if(a.kind==='dm'&&a.ship===ship){a.unread=false;a.count=0;}saveAlerts();}
  let offlineExpanded=true;
  function render(){
    renderProfile();renderAddFriend();renderSelf();const pending=data.peers.filter(p=>p.incoming&&p.stage!=='friend'&&p.stage!=='denied');
    for(const link of document.querySelectorAll('.pals-open'))link.parentElement.hidden=data.palsReady!==true;
    for(const note of document.querySelectorAll('.pals-install-note'))note.hidden=data.palsReady===true;
    const unseen=visibleAlerts().filter(a=>a.unread);
    for(const dot of document.querySelectorAll('.friend-dot'))dot.hidden=!pending.length&&!unseen.length;
    for(const id of ['friends-open','browser-friends'])$(id).setAttribute('aria-label',pending.length||unseen.length?`Friends — ${pending.length} friend requests, ${unseen.length} new notifications`:'Friends');
    if(!$('friends-dialog').open)return;
    const noticeList=$('friend-alerts');if(noticeList){const notices=visibleAlerts().filter(a=>a.kind==='start');$('friend-alerts-section').hidden=!notices.length;noticeList.replaceChildren();for(const a of notices.slice().reverse()){const row=node('div','friend-alert'),p=peer(a.ship);row.append(node('span','',`${p.name||a.name} opened urSketch.`));noticeList.append(row);}}

    const next=JSON.stringify([friendsFilter,data.peers.map(p=>group(p)),currentRoom()?.room,studio()?.canInvite,studio()?.room?.session,data.peers.map(p=>({...p,presence:undefined}))]);if(signature!==next){
      signature=next;$('incoming-section').hidden=!pending.length;const requests=$('friend-requests');requests.replaceChildren();
      for(const p of pending){const row=node('div','friend-request');row.append(profileButton(p));const controls=node('div','friend-request-actions');controls.append(actionButton(busy(p)?'Friendship…':'Become Friends','accept',p),actionButton('Deny Friendship','deny',p));row.append(controls);if(p.error)row.append(node('p','friend-error',p.error));requests.append(row);}
      if(!pending.length)requests.append(node('p','friends-empty','No friend requests.'));
      const list=$('friend-list');list.replaceChildren();
      let lastGroup=-1,groupList=list;
      for(const p of data.peers.filter(p=>p.stage==='friend'&&(friendsFilter==='all'||p.tags?.includes('urSketch'))).sort((a,b)=>group(a)-group(b)||(a.name||a.ship).localeCompare(b.name||b.ship))){
        const section=group(p);if(section!==lastGroup){lastGroup=section;const count=data.peers.filter(q=>q.stage==='friend'&&(friendsFilter==='all'||q.tags?.includes('urSketch'))&&group(q)===section).length;groupList=list;if(section===2){const offline=node('details','offline-friends'),summary=node('summary','friend-group-heading','Offline friends ('+count+')');offline.open=offlineExpanded;offline.ontoggle=()=>offlineExpanded=offline.open;offline.append(summary);list.append(offline);groupList=offline;}else list.append(node('h3','friend-group-heading',['In rooms','Online friends'][section]+' ('+count+')'));}
        const row=node('div','friend-row');row.dataset.ship=p.ship;row.dataset.presence=['room','online','offline'][section];const status=node('span','friend-presence');status.dataset.peer=p.ship;
        const enter=node('button','friend-join','Join game');enter.type='button';enter.dataset.joinPeer=p.ship;
        enter.onclick=async()=>{
          const current=peer(p.ship)?.presence;if(sameRoom(p.ship,current)||!livePresence(current)||joiningFriends.has(p.ship))return;
          joiningFriends.add(p.ship);enter.disabled=true;enter.textContent='Joining…';enter.classList.add('friend-pulse');
          try{await join({host:current.host,room:current.room,title:current.title});$('friends-dialog').close();}catch(error){notify(error.message);}finally{joiningFriends.delete(p.ship);enter.textContent='Join game';enter.disabled=false;enter.classList.remove('friend-pulse');render();}
        };
        const invite=node('button','friend-invite','Invite');invite.type='button';invite.hidden=!studio()?.canInvite;invite.disabled=invitingFriends.has(p.ship)||studio()?.isInvited(p.ship);invite.textContent=studio()?.isInvited(p.ship)?'Invited':'Invite';invite.onclick=async()=>{if(invitingFriends.has(p.ship))return;invitingFriends.add(p.ship);invite.disabled=true;invite.textContent='Inviting…';invite.classList.add('friend-pulse');try{await studio().invite(p.ship);invite.textContent='Invited';}catch(e){notify(e.message);invite.textContent='Invite';invite.disabled=false;}finally{invitingFriends.delete(p.ship);invite.classList.remove('friend-pulse');}};
        const person=node('div','friend-person');const heading=node('div','friend-heading'),badge=node('button','friend-unread');badge.type='button';badge.dataset.unreadPeer=p.ship;badge.hidden=true;badge.onclick=()=>{clearDm(p.ship);void (chat?chat.open(p):openGroupsDm(p.ship)).catch(e=>notify(e.message));};heading.append(profileButton(p),badge);person.append(heading,status);const more=node('button','friend-more','⋯');more.type='button';more.setAttribute('aria-label','Actions for '+(p.name||p.ship));more.onclick=e=>{e.stopPropagation();openContext(p,more);};row.oncontextmenu=e=>openContext(p,row,e);row.append(person,enter,invite,dmButton(p),more);groupList.append(row);
      }
      if(!list.children.length)list.append(node('p','friends-empty',friendsFilter==='ursketch'?'No urSketch friends yet. Select All Friends to see your other pals.':'Your friends will appear here.'));
      const outgoing=data.peers.filter(p=>p.outgoing&&p.stage!=='friend'&&!p.incoming&&p.stage!=='denied'&&p.stage!=='cancelled');$('outgoing-section').hidden=!outgoing.length;$('friend-outgoing').replaceChildren(...outgoing.map(p=>{const row=node('div','friend-request');row.append(profileButton(p),node('span',busy(p)?'friend-pulse':'',p.stage==='pending'?'Friendship requested. Pending their approval':busy(p)?'Requesting friendship…':p.error||'Request not completed.'));if(p.stage==='error')row.append(actionButton('Retry','request',p));const cancel=node('button','friend-cancel','Cancel');cancel.type='button';cancel.disabled=p.stage==='canceling';cancel.onclick=()=>cancelRequest(p,cancel);row.append(cancel);return row;}));
    }
    for(const badge of $('friend-list').querySelectorAll('[data-unread-peer]')){const ship=badge.dataset.unreadPeer,a=visibleAlerts().find(a=>a.kind==='dm'&&a.ship===ship&&a.unread),count=Math.max(chat?.unread?.(ship)||0,a?.count||Number(!!a));badge.hidden=!count;badge.textContent=count>99?'99+':String(count);badge.setAttribute('aria-label',`${count} unread DM${count===1?'':'s'} from ${peer(ship)?.name||ship}`);}
    for(const e of $('friend-list').querySelectorAll('[data-peer]')){const present=peer(e.dataset.peer)?.presence;e.textContent=present?.expires>Date.now()?livePresence(present)?roomLabel(present):'Online':'Offline';e.title=e.textContent;}
    for(const e of $('friend-list').querySelectorAll('[data-join-peer]')){const ship=e.dataset.joinPeer,present=peer(ship)?.presence,same=sameRoom(ship,present);e.hidden=!same&&(!livePresence(present)||present.room.startsWith('free-draw-private-'));e.disabled=same||joiningFriends.has(ship);e.textContent=joiningFriends.has(ship)?'Joining…':same?'In your room':'Join game';}
  }
  function sameRoom(ship,present){const current=currentRoom();return !!current&&(current.players?.includes(ship)||livePresence(present)&&current.host===present.host&&current.room===present.room);}
  function livePresence(p){return p?.title&&p?.host&&p?.room&&p.expires>Date.now();}
  for(const [id,filter] of [['friends-ursketch','ursketch'],['friends-all','all']])$(id).onclick=()=>{
    friendsFilter=filter;for(const [id,value] of [['friends-ursketch','ursketch'],['friends-all','all']])$(id).setAttribute('aria-pressed',String(filter===value));render();
  };
  async function receive(next){
    if(next.kind!=='friends')return;
    const before=new Map(data.peers.map(p=>[p.ship,p]));data={...next,peers:next.peers||[]};
    if(presenceBaseline)for(const p of data.peers){const old=before.get(p.ship)?.presence;if(tagged(p)&&p.presence?.expires>Date.now()&&!(old?.expires>Date.now()))addAlert('start',p);}
    presenceBaseline=true;syncDmWatch();chat?.peersChanged();onFriendsChange(data.peers);render();

  }
  async function start(){
    if(sub!==null)return;if(opening)return opening;
    opening=(async()=>{try{sub=await subscribe(next=>{void receive(next);});$('friends-status').textContent='';await perform('profile',profile());}catch(error){$('friends-status').textContent='Friends are unavailable. Close and reopen this menu to retry.';throw error;}finally{opening=null;}})();return opening;
  }
  async function reconnect(){chat?.reconnect();void voice?.reconnect();dmEpoch++;if(dmSub!==null)void unsubscribe(dmSub).catch(()=>{});dmSub=null;dmRetryAt=0;presenceBaseline=false;const old=sub;sub=null;if(old!==null)void unsubscribe(old).catch(()=>{});try{await start();}catch{}}
  async function open(){signature='';$('friends-dialog').showModal();for(const a of alerts)if(a.kind!=='dm')a.unread=false;saveAlerts();render();try{await start();}catch{}}
  for(const id of ['friends-open','browser-friends'])$(id).onclick=open;
  let loungeOpening=false;
  $('ursketch-lounge').onclick=async event=>{
    event.preventDefault();if(loungeOpening)return;loungeOpening=true;const b=$('ursketch-lounge'),content=[...b.childNodes];b.textContent='Joining Lounge…';b.setAttribute('aria-busy','true');b.setAttribute('aria-disabled','true');b.classList.add('friend-pulse');
    try{await openGroupsLounge(joinLounge);}catch(error){notify(error.message);}finally{loungeOpening=false;b.replaceChildren(...content);b.removeAttribute('aria-busy');b.removeAttribute('aria-disabled');b.classList.remove('friend-pulse');}
  };
  $('friends-close').onclick=()=>$('friends-dialog').close();
  $('player-profile-close').onclick=()=>$('player-profile-dialog').close();

  setInterval(()=>{if($('friends-dialog').open)render();},10000);
  return{unreadChanged(ship,count){if(!count)clearDm(ship);render();},settings(){syncDmWatch();render();},subscriptionLost(id){if(id===dmSub){dmSub=null;retryDm();}},start:()=>start().catch(()=>{}),reconnect,inspect:p=>{inspected=p;renderProfile();},presence:async room=>{render();const key=JSON.stringify([room,profile()]);if(key===presenceKey&&Date.now()-presenceAt<30000)return;presenceKey=key;presenceAt=Date.now();try{await perform('presence',{...profile(),...(room||{title:'Playing urSketch, not in a room.',room:'',host:self})});}catch{presenceAt=0;}},joinRoom:target=>join(target),get state(){return data;}};
}

/* Render native drawing commands only when viewed or explicitly exported. */
const UrSketchArchive=(()=>{
  async function snapshot(entry){const source=UrSketchArt.svg(entry.lines||[]);const width=Number(entry.width),height=Number(entry.height);return width>0&&height>0?source.replace('width="1000" height="700"',`width="${Math.round(width)}" height="${Math.round(height)}" preserveAspectRatio="none"`):source;}
  async function raster(source){if(source.startsWith('data:image/png;'))return(await fetch(source)).blob();const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));try{const image=new Image();image.src=url;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.naturalWidth||1000;canvas.height=image.naturalHeight||700;canvas.getContext('2d').drawImage(image,0,0);return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Could not export PNG')),'image/png'));}finally{URL.revokeObjectURL(url);}}
  function download(blob,name){const link=document.createElement('a'),url=URL.createObjectURL(blob);link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  return{snapshot,raster,download};
})();

/* Artist-local vector archives and explicitly shared Lounge Gallery posts. */
const URSKETCH_GALLERY_CHANNEL='heap/~sarhut/v11s4925';
function createSketchbook({self,subscribe,unsubscribe,nativePoke,connectLounge,currentRoom,getPrefs=()=>({showPreviousDrawings:true}),continueDrawing=null,notify}){
  const $=id=>document.getElementById(id),node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
  // Portal help into the browser's top layer, outside clipped feed/pill stacks.
  const tip=node('div','feed-tooltip');tip.id='feed-tooltip';tip.setAttribute('role','tooltip');tip.setAttribute('popover','manual');tip.hidden=true;document.body.append(tip);
  const tipEvents=new AbortController();let tipAnchor=null;
  function hideTip(){if(tip.hidePopover&&tip.matches(':popover-open'))tip.hidePopover();tip.hidden=true;tipAnchor=null;}
  function positionTip(){
    if(!tipAnchor)return;const r=tipAnchor.getBoundingClientRect();
    if(!tipAnchor.isConnected||r.bottom<0||r.top>innerHeight){hideTip();return;}
    const box=tip.getBoundingClientRect(),left=Math.max(8,Math.min(r.left-100,innerWidth-box.width-8));
    const top=r.bottom+8+box.height<=innerHeight-8?r.bottom+8:Math.max(8,r.top-box.height-8);
    tip.style.left=left+'px';tip.style.top=top+'px';
  }
  for(const anchor of document.querySelectorAll('.feed-info')){
    anchor.setAttribute('aria-describedby',tip.id);
    const show=()=>{tipAnchor=anchor;tip.textContent=anchor.querySelector('span').textContent;tip.hidden=false;if(tip.showPopover&&!tip.matches(':popover-open'))tip.showPopover();positionTip();};
    anchor.addEventListener('pointerenter',show,{signal:tipEvents.signal});anchor.addEventListener('focus',show,{signal:tipEvents.signal});
    anchor.addEventListener('pointerleave',()=>{if(document.activeElement!==anchor)hideTip();},{signal:tipEvents.signal});anchor.addEventListener('blur',hideTip,{signal:tipEvents.signal});
    anchor.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();hideTip();}},{signal:tipEvents.signal});
  }
  window.addEventListener('resize',positionTip,{signal:tipEvents.signal});document.addEventListener('scroll',positionTip,{capture:true,signal:tipEvents.signal});
  const galleryBase='/~/scry/channels/v1/heap/~sarhut/v11s4925/posts/',groupRoute='/apps/groups/group/~sarhut%2Fv1ptuanl/channel/';
  let mode='chat',mineSub=null,postGeneration=0,loadingGallery=null,mineOpening=null,mineGeneration=0,stopped=false;
  let galleryReadAt=0;let galleryPosts=[];const captured=new Set();
  const centralId=(host,id)=>`${host}-${id}`;
  const entries=new Map(),localLines=new Map(),svgCache=new Map(),pending=new Map();let viewerUrl=null,currentPost=null,openedArtifact=null;
  const dialog=document.createElement('dialog');dialog.id='sketch-dialog';dialog.setAttribute('aria-labelledby','sketch-heading');dialog.innerHTML='<div class="sketch-dialog-heading"><h2 id="sketch-heading"></h2><button id="sketch-close" type="button" aria-label="Close drawing">×</button></div><p id="sketch-author"></p><p id="sketch-status" role="status" aria-live="polite"></p><img id="sketch-image" alt=""><div id="sketch-downloads"><button id="sketch-continue" type="button" hidden>Free Draw with this</button><button id="sketch-svg" type="button">Save drawing SVG</button><button id="sketch-png" type="button">Save PNG</button><button id="sketch-publish" type="button">Post to Sketch Gallury</button><p id="sketch-publish-status" role="status" aria-live="polite"></p></div><section id="sketch-guesses"><h3>Public guesses</h3><div></div></section><section id="sketch-thread"><h3>Comments</h3><div id="sketch-comments"></div><form id="sketch-comment-form"><label for="sketch-comment">Leave a comment</label><textarea id="sketch-comment" maxlength="1000" rows="3" required></textarea><button type="submit">Comment</button></form></section>';document.body.append(dialog);
  const key=m=>`${m.host}/${m.id}`;
  async function get(path){const r=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('Gallery unavailable. Please retry.');return r.json();}
  function text(content){function inline(v){if(typeof v==='string')return v;if(Array.isArray(v))return v.map(inline).join('');if(!v||typeof v!=='object')return '';for(const k of ['bold','italics','strike','code','inline','content'])if(v[k])return inline(v[k]);return v.ship||v.link?.content&&inline(v.link.content)||'';}return(content||[]).map(v=>v.inline?inline(v.inline):'').filter(Boolean).join('\n');}
  function safeImage(value){try{const u=new URL(value,location.origin);return ['http:','https:'].includes(u.protocol)?u.href:null;}catch{return null;}}
  const formatId=id=>String(id).replace(/\./g,'').replace(/\B(?=(\d{3})+(?!\d))/g,'.');
  function post(id,p){if(!p?.essay)return null;const images=(p.essay?.content||[]).flatMap(v=>v.block?.image?[v.block.image]:[]).map(i=>({...i,src:safeImage(i.src)})).filter(i=>i.src);return{id:String(p.seal?.id||id),title:text(p.essay?.content)||'Drawing',artist:typeof p.essay?.author==='string'?p.essay.author:p.essay?.author?.ship,at:p.essay?.sent||0,images,replies:p.seal?.replies||{},count:p.seal?.meta?.replyCount??Object.keys(p.seal?.replies||{}).length};}
  function choose(next){hideTip();mode=next==='gallery'?'gallery':'chat';$('feed-toggle').dataset.selected=mode;$('feed-chat').setAttribute('aria-pressed',String(mode==='chat'));$('feed-gallery').setAttribute('aria-pressed',String(mode==='gallery'));$('browser-gallery').hidden=mode!=='gallery';$('global-messages').hidden=mode!=='chat';$('global-chat-form').classList.toggle('feed-inactive',mode!=='chat');$('global-chat-status').hidden=mode!=='chat';$('global-chat-retry').classList.toggle('feed-inactive',mode!=='chat');const arrow=$('lounge-feed-open');arrow.href=groupRoute+(mode==='gallery'?'heap%2F~sarhut%2Fv11s4925':'chat%2F~sarhut%2Fvjf1fsu');arrow.title=mode==='gallery'?'Open Sketch Gallury in Groups':'Open In-Game Chat Box in Groups';arrow.setAttribute('aria-label',arrow.title+' (new tab)');if(mode==='gallery')void refreshGallery().catch(e=>galleryStatus(e.message));}
  function galleryStatus(message){const status=$('gallery-status');status.textContent=message;status.hidden=!message;}
  async function refreshGallery({force=false}={}){if(loadingGallery)return loadingGallery;if(!force&&galleryReadAt&&Date.now()-galleryReadAt<15000){renderGallery();return;}loadingGallery=(async()=>{let data;try{data=await get(galleryBase+'newest/40/post.json');}catch{await connectLounge();await nativePoke('channels','channel-action',{channel:{nest:URSKETCH_GALLERY_CHANNEL,action:{join:URSKETCH_LOUNGE_GROUP}}});data=await get(galleryBase+'newest/40/post.json');}const posts=Object.entries(data.posts||{}).map(([id,p])=>post(id,p)).filter(p=>p?.images.length).sort((a,b)=>b.at-a.at);galleryPosts=posts;galleryReadAt=Date.now();renderGallery();galleryStatus(posts.length?'':'No drawings have been posted yet.');})().finally(()=>{loadingGallery=null;});return loadingGallery;}
  function renderGallery(){const holder=$('gallery-posts'),signature=JSON.stringify(galleryPosts.map(p=>[p.id,p.title,p.images[0].src,p.count]));if(holder.dataset.signature===signature)return;holder.dataset.signature=signature;holder.replaceChildren(...galleryPosts.map(galleryCard));}
  const isArtist=entry=>entry.artist===self||entry.artists?.some(p=>p.ship===self);
  const showPrevious=()=>getPrefs().showPreviousDrawings!==false;
  function galleryCard(p){const card=node('article','gallery-post'),caption=p.title.replace(/ \(~[a-z-]+\)$/, ''),title=node('p','gallery-caption',caption),button=node('button','gallery-image-open');title.title=p.title;button.type='button';button.setAttribute('aria-label','Expand '+p.title);const img=node('img');img.loading='lazy';img.src=p.images[0].src;img.alt=p.title;button.append(img);button.onclick=()=>void openPost(p);const comments=node('button','gallery-comment-count',String(p.count));comments.title=`${p.count} comment${p.count===1?'':'s'}`;comments.setAttribute('aria-label',comments.title);comments.type='button';comments.onclick=()=>void openPost(p,true);const footer=node('div','gallery-card-footer');footer.append(title,comments);card.append(button,footer);return card;}
  function closeViewer(){postGeneration++;currentPost=openedArtifact=null;if(viewerUrl)URL.revokeObjectURL(viewerUrl);viewerUrl=null;$('sketch-image').removeAttribute('src');}
  $('sketch-close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{if(!dialog.open)closeViewer();});
  function beginView(title,artist){closeViewer();$('sketch-heading').textContent=title;$('sketch-author').textContent=artist;$('sketch-status').textContent='Loading…';$('sketch-comment').value='';$('sketch-publish-status').textContent='';$('sketch-publish-status').classList.remove('is-error');$('sketch-image').alt=title;if(!dialog.open)dialog.showModal();return postGeneration;}
  function renderReplies(p){const rows=Object.entries(p.replies||{}).map(([id,r])=>({id,memo:r?.memo||r?.['reply-essay']})).filter(r=>r.memo).sort((a,b)=>a.memo.sent-b.memo.sent);$('sketch-comments').replaceChildren(...(rows.length?rows.map(r=>{const line=node('p','gallery-comment'),name=node('b','',typeof r.memo.author==='string'?r.memo.author:r.memo.author?.ship);line.append(name,document.createTextNode(': '+text(r.memo.content)));return line;}):[node('p','','No comments yet.')]));}
  function updatePost(id,raw){
    const next=post(id,raw);
    if(!next){currentPost=null;$('sketch-image').removeAttribute('src');$('sketch-thread').hidden=true;$('sketch-status').textContent='This Gallery post has been deleted.';galleryPosts=galleryPosts.filter(p=>p.id!==id);renderGallery();return false;}
    currentPost=next;renderReplies(next);return true;
  }
  async function openPost(p,focus=false){const generation=beginView(p.title,p.artist);currentPost=p;$('sketch-downloads').hidden=$('sketch-guesses').hidden=true;$('sketch-thread').hidden=false;$('sketch-image').src=p.images[0].src;renderReplies(p);$('sketch-status').textContent='';try{const raw=await get(galleryBase+'post/'+encodeURIComponent(formatId(p.id))+'.json');if(generation!==postGeneration)return;updatePost(p.id,raw);}catch(e){if(generation===postGeneration)$('sketch-status').textContent='Showing the last loaded comments. '+e.message;}if(focus&&generation===postGeneration)$('sketch-comment').focus();}
  $('sketch-comment-form').onsubmit=async e=>{e.preventDefault();const p=currentPost,draft=$('sketch-comment').value.trim(),generation=postGeneration,button=e.submitter;if(!p||!draft)return;if(new TextEncoder().encode(draft).length>4000)return notify('Please shorten your comment.');button.disabled=true;try{await nativePoke('channels','channel-action',{channel:{nest:URSKETCH_GALLERY_CHANNEL,action:{post:{reply:{id:formatId(p.id),action:{add:{content:[{inline:[draft]}],author:self,sent:Date.now(),blob:null}}}}}}});if(generation!==postGeneration)return;$('sketch-comment').value='';$('sketch-status').textContent='Comment sent. Waiting for the Gallery to sync…';setTimeout(()=>{if(currentPost?.id===p.id)void get(galleryBase+'post/'+encodeURIComponent(formatId(p.id))+'.json').then(raw=>{if(generation!==postGeneration||currentPost?.id!==p.id)return;if(updatePost(p.id,raw))$('sketch-status').textContent='';}).catch(()=>{});void refreshGallery({force:true}).catch(()=>{});},1500);}catch(error){if(generation===postGeneration)$('sketch-status').textContent=error.message;}finally{button.disabled=false;}};
  async function load(meta){const id=key(meta),cached=entries.get(id);if(cached)return cached;if(pending.has(id))return pending.get(id);const work=(async()=>{let value;const sub=await subscribe('/entry/'+meta.id+'/'+self,data=>{if(data.kind==='archive')value=data.entry;return Boolean(value);},true,meta.host,'ursketch-gallery');await unsubscribe(sub).catch(()=>{});if(!value)throw Error('Your ship has not returned this drawing yet.');entries.set(id,value);if(entries.size>64)entries.delete(entries.keys().next().value);return value;})();pending.set(id,work);try{return await work;}finally{pending.delete(id);}}

  async function svg(meta){const id=key(meta);if(svgCache.size>16&&!svgCache.has(id))svgCache.delete(svgCache.keys().next().value);if(!svgCache.has(id))svgCache.set(id,(async()=>UrSketchArchive.snapshot(await load(meta)))().catch(e=>{svgCache.delete(id);throw e;}));return svgCache.get(id);}
  function captureSeen(data,host,room){if(data.phase==='reveal'&&data.lines?.length>=0)localLines.set(`${host}/${room}-${data.token}`,data.lines.map(l=>UrSketchWire.pack(UrSketchWire.unpack(l))));if(localLines.size>50)localLines.delete(localLines.keys().next().value);}
  async function openArchive(meta){const generation=beginView(`${meta.answer} by ${meta.name}`,meta.artist);openedArtifact=meta;$('sketch-continue').hidden=!continueDrawing;$('sketch-continue').disabled=true;$('sketch-downloads').hidden=$('sketch-guesses').hidden=false;$('sketch-thread').hidden=true;$('sketch-publish').hidden=!isArtist(meta);$('sketch-publish').disabled=true;$('sketch-png').disabled=true;$('sketch-publish').removeAttribute('aria-busy');$('sketch-publish').textContent='Post to Sketch Gallury';try{const entry=await load(meta),source=await svg(meta);if(generation!==postGeneration)return;$('sketch-continue').disabled=!Array.isArray(entry.lines);$('sketch-continue').onclick=async()=>{try{const saved=structuredClone(entry);dialog.close();await continueDrawing?.(saved);}catch(e){notify(e.message);}};$('sketch-publish').hidden=!isArtist(entry);$('sketch-publish').disabled=false;$('sketch-png').disabled=false;viewerUrl=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));$('sketch-image').src=viewerUrl;$('sketch-guesses').querySelector('div').replaceChildren(...(entry.guesses||[]).map(g=>node('p','',g.name+': '+g.text)));$('sketch-status').textContent='Saved on '+entry.host+' · Vector drawing';}catch(e){if(generation===postGeneration)$('sketch-status').textContent=e.message;}}
  async function exportCurrent(png){const meta=openedArtifact;if(!meta)return;try{const entry=await load(meta),source=await svg(meta);UrSketchArchive.download(png?await UrSketchArchive.raster(source):new Blob([source],{type:'image/svg+xml'}),`${meta.answer.replace(/[^a-z0-9-]+/gi,'-')}-${meta.id}.${png?'png':'svg'}`);}catch(e){notify(e.message);}}
  $('sketch-svg').onclick=()=>void exportCurrent(false);$('sketch-png').onclick=()=>void exportCurrent(true);
  $('sketch-publish').onclick=async()=>{const meta=openedArtifact;if(!meta||!isArtist(meta))return;const button=$('sketch-publish'),generation=postGeneration,status=$('sketch-publish-status');button.disabled=true;button.textContent='Posting…';button.setAttribute('aria-busy','true');status.classList.remove('is-error');status.textContent='Preparing image…';status.scrollIntoView({block:'nearest'});try{status.textContent='Connecting to Sketch Gallury…';await refreshGallery();status.textContent='Preparing image…';const entry=await load(meta);if(!isArtist(entry))throw Error('Only the artist can publish this drawing.');const blob=await UrSketchArchive.raster(await svg(meta)),id=crypto.randomUUID();status.textContent='Sending image to the Lounge host…';const response=await fetch('/apps/ursketch-gallery/share',{method:'POST',headers:{'Content-Type':'image/png','X-UrSketch-Gallery':'1','X-UrSketch-Image':id},body:blob,signal:AbortSignal.timeout(240000)});const result=await response.json().catch(()=>null);if(!response.ok)throw Error(result?.error||'Your ship could not send the image to the Lounge host.');if(!result?.url)throw Error('The Lounge image host did not return an image address.');const imageUrl=new URL(result.url);if(!['https:','http:'].includes(imageUrl.protocol))throw Error('The Lounge image address is invalid.');const src=imageUrl.href;status.textContent='Posting to Sketch Gallury…';const title=`${entry.answer} by ${entry.name} (${self})`;await nativePoke('channels','channel-action',{channel:{nest:URSKETCH_GALLERY_CHANNEL,action:{post:{add:{content:[{inline:[title]},{block:{image:{src,width:entry.width||1000,height:entry.height||700,alt:title}}}],author:self,sent:Date.now(),'kind-data':{heap:''}}}}}});if(generation===postGeneration){status.textContent='Sent to Sketch Gallury as '+self;status.scrollIntoView({block:'nearest'});button.textContent='Sent to Sketch Gallury';}void refreshGallery({force:true}).catch(()=>{});}catch(e){if(generation===postGeneration){status.textContent=e.message;status.classList.add('is-error');status.scrollIntoView({block:'nearest'});button.disabled=false;button.textContent='Post to Sketch Gallury';}}finally{if(generation===postGeneration)button.removeAttribute('aria-busy');}};
  const thumbQueue=[];let thumbJobs=0;
  async function loadPreview(meta){return load(meta);}
  function pumpThumbs(){while(thumbJobs<2&&thumbQueue.length){const [card,meta]=thumbQueue.shift();if(!card.isConnected)continue;thumbJobs++;void loadPreview(meta).then(async entry=>{if(!card.isConnected)return;const image=node('img');image.alt=meta.answer;image.src=URL.createObjectURL(new Blob([await UrSketchArchive.snapshot(entry)],{type:'image/svg+xml'}));image.onload=()=>{if(image.src.startsWith('blob:'))URL.revokeObjectURL(image.src);};card.querySelector('.archive-placeholder')?.replaceWith(image);}).catch(()=>{}).finally(()=>{thumbJobs--;pumpThumbs();});}}
  const thumbObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(items=>{for(const item of items){if(!item.isIntersecting)continue;thumbObserver.unobserve(item.target);thumbQueue.push([item.target,item.target.archiveMeta]);}pumpThumbs();}):null;
  function archiveCard(meta,{compact=false}={}){const card=node('button','archive-card'+(compact?' compact':''));card.type='button';card.append(node('strong','',meta.answer),node('span','',meta.name),node('small','',compact?`Round ${meta.round}`:new Date(meta.at).toLocaleDateString()));card.onclick=()=>void openArchive(meta);const lines=meta.captureVersion?null:localLines.get(key(meta));if(lines){const image=node('img');image.alt=meta.answer;const source=UrSketchArt.svg(lines);image.src=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));image.onload=()=>URL.revokeObjectURL(image.src);card.prepend(image);}else{const preview=node('span','archive-placeholder','✎');preview.setAttribute('aria-hidden','true');card.prepend(preview);card.archiveMeta=meta;thumbObserver?.observe(card);}return card;}
  async function refreshMine(){if(mineOpening)return mineOpening;mineOpening=loadMine().finally(()=>{mineOpening=null;});return mineOpening;}
  const mineCards=new Map();
  async function loadMine(){
    const status=$('my-sketches-status');if(!showPrevious()||mineSub!==null)return;const generation=++mineGeneration;
    status.textContent='Loading your drawings…';
    try{const sub=await subscribe('/mine',packet=>{if(packet.kind!=='archive-list'||!showPrevious()||generation!==mineGeneration)return;
      const list=packet.entries.filter(m=>m.host===self).sort((a,b)=>b.at-a.at),holder=$('my-sketches');
      const keys=new Set(list.map(key));for(const [id,card] of mineCards)if(!keys.has(id)){thumbObserver?.unobserve(card);card.remove();mineCards.delete(id);}
      for(const meta of list){const id=key(meta),signature=JSON.stringify([meta.width,meta.height,meta.theme,meta.captureVersion,meta.localRevision]),old=mineCards.get(id);if(old&&old.archiveSignature!==signature){thumbObserver?.unobserve(old);old.remove();mineCards.delete(id);entries.delete(id);svgCache.delete(id);}if(!mineCards.has(id)){const card=archiveCard(meta);card.archiveSignature=signature;mineCards.set(id,card);}holder.append(mineCards.get(id));}
      status.textContent=list.length?`${list.length} drawing${list.length===1?'':'s'} saved on your Urbit. Select one to view, download, or share.`:'Save a Free Draw or finish a drawing round to see your artwork here.';
    },true,self,'ursketch-gallery');if(generation!==mineGeneration||!showPrevious())void unsubscribe(sub).catch(()=>{});else mineSub=sub;
    }catch{status.textContent='Your drawings are unavailable. Retry when your ship is connected.';}
  }
  // One explicit, read-only retrieval of old central archives. Saving or viewing
  // new drawings never contacts the Lounge image host.
  const importButton=node('button','','Import older drawings');importButton.type='button';importButton.title='Copy older drawings from ~sarhut onto your ship. Existing shared copies are preserved.';$('my-sketches-refresh').after(importButton);
  importButton.onclick=async()=>{if(importButton.disabled)return;importButton.disabled=true;const status=$('my-sketches-status');status.textContent='Importing older drawings from the former archive…';try{let old=[];const sub=await subscribe('/mine/'+self,packet=>{old=packet.entries||[];return packet.kind==='archive-list';},true,'~sarhut','ursketch-gallery');await unsubscribe(sub).catch(()=>{});for(const meta of old){const entry=await load(meta);if(isArtist(entry)&&Array.isArray(entry.lines))await nativePoke('ursketch-gallery','json',{action:'import',entry});}status.textContent='Older drawings copied to your Urbit.';}catch(e){status.textContent='Could not import older drawings: '+e.message;}finally{importButton.disabled=false;}};
  function followRoom(data,host,room){captureSeen(data,host,room);const mine=data.freeDraw?(data.freeDrawArtists||[]).includes(self):data.phase==='drawing'&&(data.artist||data.players?.[0]?.ship)===self;if(mine)captured.delete(centralId(host,`${room}-${data.freeDraw?'free-':''}${data.token}`));if(mode!=='chat')choose('chat');}
  $('feed-chat').onclick=()=>choose('chat');$('feed-gallery').onclick=()=>choose('gallery');$('my-sketches-refresh').onclick=()=>void refreshMine();choose(mode);
  // Save the artist's existing local vector commands to their own ship only.
  // No archive subscriptions, requests, receipts or transfers involve the host.
  function beforeUpdate(before,after,host,room){
    if(!before||!Array.isArray(before.lines))return;
    const free=before.freeDraw&&(!after.freeDraw||after.players?.length===0),round=before.phase==='drawing'&&(after.phase!=='drawing'||after.token!==before.token);
    if(!free&&!round)return;
    const contributors=before.freeDrawArtists||[];if(free&&(!contributors.length||!before.lines.some(l=>UrSketchWire.unpack(l).kind!=='clear')))return;const artist=before.artist||before.players?.[0]?.ship;
    if(free?!contributors.includes(self):artist!==self)return;
    const id=centralId(host,`${room}-${free?'free-':''}${before.token}`);if(captured.has(id))return;
    const people=before.players||[],artists=free?contributors.map(ship=>({ship,name:people.find(p=>p.ship===ship)?.name||ship})):null;
    const canvas=$('canvas'),rect=canvas?.getBoundingClientRect(),messages=after.token===before.token?after.messages||before.messages:before.messages;
    const entry={id,host:self,room:`${host}-${room}`,roomHost:host,sourceRoom:room,title:before.title||room,token:before.token,round:free?0:(before.turn||0)+1,rounds:before.rounds||10,at:Date.now(),localRevision:Date.now(),artist:free?artists[0].ship:artist,name:free?artists.map(p=>p.name).join(', '):before.artistName||people.find(p=>p.ship===artist)?.name||artist,answer:free?'Free Draw':before.answer||after.answer||'',...(free?{kind:'free-draw',artists}:{}),players:people.map(p=>({...p})),guesses:(messages||[]).filter(m=>m.kind==='guess').map(m=>({name:m.who,text:m.text})),lines:before.lines.map(l=>UrSketchWire.pack(UrSketchWire.unpack(l))),width:Math.round(rect?.width)||1000,height:Math.round(rect?.height)||700,theme:document.body.dataset.theme||'classic',captureVersion:3};
    captured.add(id);
    void nativePoke('ursketch-gallery','json',{action:'local-capture',entry}).catch(()=>{captured.delete(id);notify('Your ship could not save this drawing. Check your connection.');});
  }
  function beforeLeave(){const current=currentRoom();if(!current)return;beforeUpdate(current.data,{phase:'left',freeDraw:false,players:[]},current.host,current.id);}
  function settings(){
    if(!showPrevious()){
      mineGeneration++;
      if(mineSub!==null)void unsubscribe(mineSub).catch(()=>{});mineSub=null;
      $('my-sketches').replaceChildren();mineCards.clear();thumbQueue.length=0;thumbObserver?.disconnect();
    }else if($('settings-dialog')?.open&&!$('settings-drawings').hidden)void refreshMine();
  }
  window.addEventListener('pagehide',()=>choose('chat'));
  const timer=setInterval(()=>{if(!stopped&&mode==='gallery'&&!document.hidden&&!currentRoom()&&document.body.classList.contains('hide-lounge-feed')===false)void refreshGallery().catch(e=>galleryStatus(e.message));if(currentPost&&dialog.open){const id=currentPost.id,generation=postGeneration;void get(galleryBase+'post/'+encodeURIComponent(formatId(id))+'.json').then(raw=>{if(generation===postGeneration&&currentPost?.id===id)updatePost(id,raw);}).catch(()=>{});}},15000);
  return{beforeUpdate,beforeLeave,settings,refreshMine,refreshGallery,followRoom,openArchive,reconnect(){mineSub=null;const current=currentRoom();if(current)followRoom(current.data,current.host,current.id);if($('settings-dialog')?.open&&!$('settings-drawings').hidden)void refreshMine();},get mode(){return mode;},leaveRoom(){choose('chat');},stop(){hideTip();tipEvents.abort();tip.remove();stopped=true;mineGeneration++;clearInterval(timer);if(mineSub!==null)void unsubscribe(mineSub).catch(()=>{});thumbObserver?.disconnect();closeViewer();}};
}

/* Host-owned Free Draw; canvas privacy and invitation checks also run in Gall. */
function createSoloStudio({self,coordinator,subscribe,unsubscribe,perform,archive,profile,drawing,audio,notify,fit,onLeave,onPresence,beforeOpen=async()=>{},onDirectory=()=>{},onRecovery=()=>{},inspect=()=>{}}){
 const $=id=>document.getElementById(id);let active=false,ready=false,sub=null,data=null,expanded=false,banner=false,epoch=0,target={host:self,session:0},service=null,eventsSub=null,invitationsSub=null,recoverySub=null,directorySub=null,directoryRetry=null,directoryWork=null,serviceEpoch=0,recovery=null,invites=[],rooms=[];
 const pending=new Map(),invited=new Set(),friendListings=new Map();let friendPeers=[];
 const own=()=>target.host===self;
 const lines=()=>(data?.lines||[]).map(l=>UrSketchWire.unpack(l));
 const presence=()=>active&&data?{host:target.host,room:`free-draw-${data.access}-${data.session}`,title:'Free Draw'}:null;
 const roomInfo=()=>active&&data?{...presence(),mode:'free-draw',session:data.session,access:data.access,players:(data.players||[]).map(p=>p.ship)}:null;
 function log(text){const p=document.createElement('p');p.textContent=text;$('messages').append(p);$('messages').scrollTop=$('messages').scrollHeight;}
 function renderInvites(){
  const holder=$('studio-invitations');if(!holder)return;holder.replaceChildren();$('studio-invitations-section').hidden=!invites.length;
  for(const invite of invites){const row=document.createElement('div');row.className='studio-invitation';const name=document.createElement('span');name.textContent=`${invite.name} invited you to Free Draw.`;const join=document.createElement('button');join.type='button';join.textContent='Join Free Draw';join.onclick=async()=>{join.disabled=true;try{await open({host:invite.host,session:invite.session});$('friends-dialog').close();await raw('dismiss-invite',{ship:invite.host});}catch(e){notify(e.message);}finally{join.disabled=false;}};const dismiss=document.createElement('button');dismiss.type='button';dismiss.textContent='Dismiss';dismiss.onclick=()=>void raw('dismiss-invite',{ship:invite.host}).catch(e=>notify(e.message));row.append(name,join,dismiss);holder.append(row);}
  for(const dot of document.querySelectorAll('.studio-invite-dot'))dot.hidden=!invites.length;
 }
 async function raw(action,packet={}){return perform(action,{...packet,host:packet.host||self});}
 async function start(){
  if(service)return service;const generation=++serviceEpoch;
  async function watch(path,handler,destination=self){const id=await subscribe(path,packet=>{if(generation===serviceEpoch)handler(packet);},destination);if(generation!==serviceEpoch){void unsubscribe(id).catch(()=>{});return null;}return id;}
  service=(async()=>{
   const eventId=await watch('/events',packet=>{if(packet.kind==='studio-ack'){const p=pending.get(packet.request);if(p){clearTimeout(p.timer);pending.delete(packet.request);packet.ok?p.resolve():p.reject(Error('The Free Draw host did not allow this action. Its access setting or session may have changed.'));}}});
   if(generation!==serviceEpoch)return;eventsSub=eventId;
   const invitationId=await watch('/invitations',packet=>{if(packet.kind==='studio-invitations'){invites=packet.entries||[];renderInvites();}});
   if(generation!==serviceEpoch)return;invitationsSub=invitationId;
   const recoveryId=await watch('/studio',packet=>{if(!['studio','solo'].includes(packet.kind))return;recovery=packet.until>Date.now()?{host:self,session:packet.session,until:packet.until}:null;onRecovery();});
   if(generation!==serviceEpoch)return;recoverySub=recoveryId;
   // Remote discovery never delays opening a local canvas.
   void discoverDirectory(generation);
  })().catch(error=>{if(generation===serviceEpoch)service=null;throw error;});return service;
 }
 function discoverDirectory(generation=serviceEpoch){
  if(generation!==serviceEpoch||directorySub!==null)return Promise.resolve();
  if(directoryWork?.generation===generation)return directoryWork.promise;
  clearTimeout(directoryRetry);directoryRetry=null;
  const job={generation,promise:null};directoryWork=job;
  job.promise=(async()=>{
   try{const id=await subscribe('/directory',packet=>{if(generation===serviceEpoch&&packet.kind==='studio-directory'){rooms=packet.rooms||[];onDirectory(rooms);}},coordinator);if(generation!==serviceEpoch){void unsubscribe(id).catch(()=>{});return;}directorySub=id;}
   catch{if(generation===serviceEpoch)directoryRetry=setTimeout(()=>void discoverDirectory(generation),30000);}
   finally{if(directoryWork===job)directoryWork=null;}
  })();return job.promise;
 }
 function setFriends(peers){
  friendPeers=peers||[];const wanted=new Set(friendPeers.filter(p=>p.stage==='friend'&&p.ship!==self&&(p.presence?.expires>Date.now()||friendListings.get(p.ship)?.room?.expires>Date.now())).map(p=>p.ship));
  for(const [ship,entry] of friendListings)if(!wanted.has(ship)){friendListings.delete(ship);if(entry.id!==null)void unsubscribe(entry.id).catch(()=>{});}
  for(const ship of wanted){if(friendListings.has(ship))continue;const entry={id:null,room:null};friendListings.set(ship,entry);void subscribe(`/listing/${self}`,packet=>{if(friendListings.get(ship)!==entry||packet.kind!=='studio-listing')return;const r=packet.room;entry.room=r?.host===ship&&r.access==='friends'&&r.expires>Date.now()?r:null;onDirectory();},ship).then(id=>{if(friendListings.get(ship)===entry)entry.id=id;else void unsubscribe(id).catch(()=>{});}).catch(()=>{if(friendListings.get(ship)===entry)friendListings.delete(ship);onDirectory();});}
  onDirectory();
 }
 async function command(action,packet={},destination=target){
  const request=crypto.randomUUID(),body={...profile(),...packet,host:destination.host,session:destination.session||0,request};
  if(destination.host===self)return perform(action,body);
  await start();const work=new Promise((resolve,reject)=>{const timer=setTimeout(()=>{pending.delete(request);reject(Error('The Free Draw host has not confirmed the action. Check the connection before retrying.'));},60000);pending.set(request,{resolve,reject,timer});});
  try{await Promise.all([work,perform(action,body)]);}catch(e){const p=pending.get(request);if(p){clearTimeout(p.timer);pending.delete(request);p.reject(e);}throw e;}

 }
 // Canvas protocol 2 sends draw batches and canvas-free updates; hosts that
 // refuse the /v2 path send the full canvas every time (protocol 1).
 async function watchCanvas(request){
  const base=own()?'/studio':`/studio/${self}/${target.session}`,handler=packet=>receive(packet,request);
  try{return await subscribe(base+'/v2',handler,target.host);}
  catch(e){if(!/host could not open|host stopped sending/.test(e.message))throw e;return subscribe(base,handler,target.host);}
 }
 function resync(){if(!active||!ready)return;void command('sync').catch(()=>{});}
 function receive(packet,request){
  if(!active||request!==epoch)return;
  if(packet.kind==='studio-chat'){log(packet.name+': '+packet.text);return;}
  if(packet.kind==='studio-draw'){
   if(data&&packet.session===data.session&&packet.revision<=data.revision)return;
   if(!data||packet.session!==data.session||packet.from!==(data.lines||[]).length){resync();return;}
   data={...data,lines:[...(data.lines||[]),...packet.lines],authors:{...(data.authors||{}),...(packet.authors||{})},revision:packet.revision};render();return;
  }
  if(packet.kind==='studio-meta'){
   if(!data||packet.session!==data.session||packet.count!==(data.lines||[]).length){resync();if(!data)return;}
   packet={...packet,kind:'studio',lines:data.lines,authors:data.authors};
  }
  if(!['studio','solo'].includes(packet.kind))return;
  if(!own()&&packet.session!==target.session){void closeExpired('This Free Draw session has ended.');return;}
  if(packet.until===0&&packet.kind==='studio'){void closeExpired('Your Free Draw expired. Start a new canvas or continue a saved drawing.');return;}
  data=packet;target.session=packet.session||target.session;ready=true;render();
 }
 function render(){
  if(!active||!data)return;
  const players=data.players?.length?data.players:[{ship:self,...profile()}],holder=$('players');holder.replaceChildren(...players.map(p=>{const row=document.createElement('li');row.className=p.ship===self?'me':'';row.dataset.ship=p.ship;row.tabIndex=0;row.onclick=()=>inspect(p);row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();inspect(p);}};const picture=document.createElement('span');picture.className='player-avatar';picture.append(createCharacter(p.avatar));const name=document.createElement('span');name.className='player-name';name.textContent=p.name||p.ship;row.append(picture,name);return row;}));
  const owner=players.find(p=>p.ship===target.host),label=owner?.name||(!own()?target.host:profile().name);$('classic-round').textContent='Free Draw by '+label;$('round').textContent=$('classic-round').textContent;
  $('classic-player-count').textContent=players.length;$('player-count').textContent=players.length;
  $('solo-prompt').hidden=!!data.prompt;$('solo-word').hidden=!data.prompt;$('solo-word').textContent=data.prompt||'';$('solo-regenerate').hidden=!data.prompt;$('solo-prompt').disabled=$('solo-regenerate').disabled=!ready;
  for(const radio of $('solo-visibility').querySelectorAll('input')){radio.checked=radio.value===(data.access||'private');radio.disabled=!own();}
  $('solo-banner-word').textContent=data.prompt||'';$('artist-banner').hidden=!banner||!data.prompt;$('solo-banner-word').hidden=!banner||!data.prompt;
  drawing().render(lines(),`free-draw/${target.host}/${target.session}`,Object.entries(data.authors||{}).filter(([,ship])=>ship===self).map(([id])=>id));fit();void onPresence(presence());
 }
 function toggle(){expanded=!expanded;document.body.classList.toggle('solo-expanded',expanded);$('solo-expand').setAttribute('aria-expanded',String(expanded));$('solo-expand').textContent=(expanded?'▾':'▸')+' Users & Chat';if(expanded)$('guess').focus({preventScroll:true});}
 async function open(destination={host:self}){
  if(active)await leave();const request=++epoch;await beforeOpen();await start();if(request!==epoch)return;
  target={host:destination.host||self,session:destination.session||0};active=true;ready=false;expanded=false;banner=false;data=null;invited.clear();
  document.body.classList.add('playing','is-artist','solo');document.body.classList.remove('solo-expanded');$('lobby').hidden=true;$('game').hidden=false;$('studio-toolbar').hidden=$('tools').hidden=false;
  for(const id of ['solo-controls','solo-save-panel','solo-word-area'])$(id).hidden=false;
  for(const id of ['game-finale','artist-secret','round-controls','hint-display','host-start','guest-wait','auto-wait','free-draw-note','artist-instructions'])$(id).hidden=true;
  $('artist-banner').hidden=true;$('messages').replaceChildren();$('chat-messages').replaceChildren();$('solo-expand').setAttribute('aria-expanded','false');$('solo-expand').textContent='▸ Users & Chat';
  $('guess').value='';$('guess').disabled=false;$('guess').dataset.sendLocked='false';$('guess').placeholder='Chat in Free Draw…';$('guess-form').querySelector('button').disabled=false;$('game-status').textContent='';$('select-game-chat').textContent='Chat';$('drawing-status').textContent='Save keeps a screenshot on your Urbit.';
  audio()?.park();audio()?.activate();
  try{await command(own()?'open':'join');if(!active||epoch!==request)return;const id=await watchCanvas(request);if(!active||epoch!==request){void unsubscribe(id);return;}sub=id;log('Free Draw. Use Save to keep a screenshot.');}
  catch(e){if(!active||epoch!==request)return;notify('Could not open Free Draw: '+e.message);await cleanup();onLeave();throw e;}
 }
 async function cleanup(){epoch++;active=ready=false;banner=false;if(sub!==null)void unsubscribe(sub).catch(()=>{});sub=null;data=null;document.body.classList.remove('solo','solo-expanded');$('select-game-chat').textContent='Game';for(const id of ['players','messages','chat-messages'])$(id).replaceChildren();for(const id of ['solo-controls','solo-save-panel','solo-word-area','solo-banner-word'])$(id).hidden=true;drawing().cancel();onRecovery();}
 async function leave(){if(!active){epoch++;return;}await drawing().flushAll();try{if(data)await command('leave');}catch(e){notify(e.message);}finally{await cleanup();}}
 async function closeExpired(message){if(!active)return;notify(message);await cleanup();onLeave();}
 async function save(){const button=$('solo-save');if(!ready||button.disabled)return;button.disabled=true;try{await drawing().flushAll();const record=structuredClone(data),me=profile(),id='solo-'+crypto.randomUUID();const entry={id,host:self,room:'solo',title:'Free Draw',round:0,rounds:0,token:record.revision,at:Date.now(),artist:self,name:me.name,answer:record.prompt||'Free Draw',kind:'solo-free-draw',localOnly:true,captureVersion:3,lines:record.lines.map(l=>UrSketchWire.pack(UrSketchWire.unpack(l))),players:record.players||[{ship:self,...me,score:0}],guesses:[],theme:document.body.dataset.theme||'classic',width:Math.round($('canvas').getBoundingClientRect().width),height:Math.round($('canvas').getBoundingClientRect().height)};await archive(entry);notify('Drawing saved on your Urbit. Find it in Settings → Social.');}catch(e){notify('Could not save your drawing: '+e.message);}finally{button.disabled=false;}}
 async function regenerate(){if(!ready)return;$('solo-prompt').disabled=$('solo-regenerate').disabled=true;try{await command('prompt');banner=true;render();void audio()?.play('YourTurnToDraw');}catch(e){notify(e.message);}finally{$('solo-prompt').disabled=$('solo-regenerate').disabled=!ready;}}
 async function continueFrom(entry){await open({host:self});await drawing().flushAll();const id='restored-'+crypto.randomUUID(),imported=(entry.lines||[]).map((raw,i)=>({...UrSketchWire.unpack(raw),id:`${id}:${i}`}));await command('import',{lines:imported.map(l=>UrSketchWire.pack(l)),prompt:entry.answer==='Free Draw'?'':entry.answer||''});}
 $('solo-expand').onclick=toggle;$('solo-save').onclick=()=>void save();$('solo-prompt').onclick=$('solo-regenerate').onclick=()=>void regenerate();
 for(const radio of $('solo-visibility').querySelectorAll('input'))radio.onchange=async()=>{if(!own()||!data)return;try{await command('visibility',{access:radio.value});}catch(e){notify(e.message);render();}};
 setInterval(()=>{if(active&&ready)void command('heartbeat').then(()=>onPresence(presence())).catch(e=>notify(e.message));if(recovery&&recovery.until<=Date.now()){recovery=null;onRecovery();}else if(recovery&&!active)onRecovery();setFriends(friendPeers);},15000);
 return{start,open,leave,toggle,save,continueFrom,renderInvites,setFriends,get active(){return active;},get ready(){return ready;},get data(){return data;},get rooms(){const combined=new Map(rooms.map(r=>[r.host,r]));for(const [ship,entry] of friendListings)if(entry.room?.expires>Date.now())combined.set(ship,entry.room);return [...combined.values()];},get recovery(){return recovery;},get presence(){return presence();},get room(){return roomInfo();},get canInvite(){return active&&ready&&own();},isInvited:ship=>invited.has(ship),async invite(ship){if(!active||!own())throw Error('Open your own Free Draw to invite a friend.');await command('invite',{ship});invited.add(ship);},send:(action,packet)=>{if(!active||!ready)throw Error('Free Draw is not connected.');return command(action,{...packet,lines:packet?.lines?.map(l=>UrSketchWire.pack(l))});},drew(){banner=false;$('artist-banner').hidden=true;},chat:text=>command('chat',{text}).catch(e=>notify(e.message)),async reconnect(){clearTimeout(directoryRetry);directoryRetry=null;directoryWork=null;for(const id of [eventsSub,invitationsSub,recoverySub,directorySub,sub])if(id!==null)void unsubscribe(id).catch(()=>{});eventsSub=invitationsSub=recoverySub=directorySub=sub=null;service=null;for(const entry of friendListings.values())if(entry.id!==null)void unsubscribe(entry.id).catch(()=>{});friendListings.clear();await start();setFriends(friendPeers);if(!active)return;const request=++epoch;ready=false;try{await command(own()?'open':'join');sub=await watchCanvas(request);}catch(e){if(active&&request===epoch)notify(e.message);}},subscriptionLost(id){for(const [ship,entry] of friendListings)if(entry.id===id){friendListings.delete(ship);onDirectory();}if(id===directorySub){directorySub=null;rooms=[];onDirectory(rooms);clearTimeout(directoryRetry);directoryRetry=setTimeout(()=>void discoverDirectory(),10000);}if(id===sub)void closeExpired('This Free Draw closed or its access changed.');},refresh(){if(active)render();},pagehidePayload(){return active&&data?{...profile(),action:'leave',host:target.host,session:target.session,request:crypto.randomUUID()}:null;}};
}

/* Shared telephone-family screens. Both modes inherit these markup and CSS changes. */
function createTelephoneScreens({prefix='telephone',surface,toolbar}){
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
  const stage=el('section','telephone-stage');stage.id='telephone-stage';stage.hidden=true;stage.innerHTML='<div class="telephone-title"><h2 id="telephone-heading">telurphone</h2><p id="telephone-instruction"></p></div><div id="telephone-lobby"><div class="telephone-tabs" role="tablist" aria-label="telurphone settings"><button type="button" role="tab" aria-selected="true" data-phone-tab="normal">Normal</button><button type="button" role="tab" aria-selected="false" data-phone-tab="custom">Custom settings</button></div><div id="telephone-normal"><div class="telephone-explanation"><p>You write a prompt for a drawing, e.g. <em id="telephone-example"></em></p><span class="telephone-flow-arrow" aria-hidden="true">↓</span><p>The next player receives that prompt, and draws it.</p><span class="telephone-flow-arrow" aria-hidden="true">↓</span><p>The next player receives that drawing, and needs to guess the prompt that inspired it.</p><span class="telephone-flow-arrow" aria-hidden="true">↓</span><p>The next player receives that guess of a prompt and must draw their guess.</p><span class="telephone-flow-arrow" aria-hidden="true">↓</span><p>And so on, for as many iterations as there are players in a game.</p></div><dl class="telephone-durations"><dt>Initial prompt:</dt><dd><span id="telephone-write-time">60</span> seconds</dd><dt>Drawing Time:</dt><dd><span id="telephone-draw-time">150</span> seconds</dd><dt>Prompt guessing:</dt><dd><span id="telephone-describe-time">60</span> seconds</dd></dl></div><form id="telephone-settings" hidden><label>Maximum players <input name="capacity" type="number" min="2" max="25" value="14"></label><label>Write a sentence (seconds) <input name="writing" type="number" min="10" max="600" value="60"></label><label>Draw (seconds) <input name="drawing" type="number" min="10" max="600" value="150"></label><label>Describe (seconds) <input name="describing" type="number" min="10" max="600" value="60"></label><button type="submit">Apply settings</button></form></div><div id="telephone-writing" hidden><img id="telephone-scene" alt="The drawing to describe" hidden><label for="telephone-text" id="telephone-text-label">Your sentence</label><textarea id="telephone-text" maxlength="300" rows="3" placeholder="A sleepy cat riding a bicycle" autocomplete="off"></textarea><p id="telephone-drawing-loading" hidden>Receiving the drawing…</p><small id="telephone-text-status">Your draft saves to the room host as you type.</small></div><div id="telephone-exhibit" hidden><form id="telephone-exhibit-settings"><label>Display <select name="automatic"><option value="true">Auto</option><option value="false">Manual</option></select></label><label>Voice-over <select name="voice"><option value="false">Off</option><option value="true">On</option></select></label><label>Exhibition flow <select name="reverse"><option value="false">Beginning</option><option value="true">End</option></select></label><button type="submit">Start album reveal</button></form><div id="telephone-thread" role="log" aria-label="Album entries"></div><p id="telephone-typing" hidden></p><p id="telephone-album-end" hidden></p></div>';
  surface.append(stage);
  const actions=el('div','telephone-actions');actions.hidden=true;actions.innerHTML='<span id="telephone-progress" aria-live="polite"></span><button id="telephone-roster-toggle" type="button" aria-expanded="false">Players ▸</button><div><button id="telephone-continue" type="button" hidden>Continue with ready players</button><button id="telephone-back" type="button" hidden>Back</button><button id="telephone-redo" type="button" title="Redo (Ctrl+Shift+Z)" aria-label="Redo last drawing action" hidden>↷</button><button id="telephone-download" type="button" hidden>Save drawing ↓</button><button id="telephone-edit" type="button" hidden>Edit drawing</button><button id="telephone-done" type="button">Start</button></div>';toolbar.append(actions);

 for(const root of [stage,actions])for(const e of [root,...root.querySelectorAll('[id]')]){if(!e.id)continue;const part=e.id.replace(/^telephone-/,'');e.dataset.phonePart=part;e.id=prefix+'-'+part;}
 for(const e of stage.querySelectorAll('[for]'))e.htmlFor=e.htmlFor.replace(/^telephone-/,prefix+'-');
 const form=stage.querySelector('[data-phone-part="settings"]');form.replaceChildren(createTelephoneSettingsFields({voicemail:prefix==='voicemail'}),el('button','', 'Apply settings'));form.lastElementChild.type='submit';
 const $=name=>document.getElementById(prefix+'-'+name);
 return{stage,actions,$};
}
function createTelephoneAlbumCard(entry,{lines=entry.lines||[],replay}){
 const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;},card=node('article','telephone-entry '+entry.kind),author=node('div','telephone-entry-author');
 author.append(createCharacter(entry.avatar,{label:entry.name}),node('strong','',entry.name));card.append(author);
 if(entry.kind==='drawing'){const canvas=node('canvas');canvas.width=1000;canvas.height=700;canvas.setAttribute('aria-label','Drawing by '+entry.name);const wrap=node('div','telephone-replay');wrap.style.aspectRatio=`${entry.width||1000} / ${entry.height||700}`;wrap.append(canvas);card.append(wrap);queueMicrotask(()=>replay(canvas,lines));}
 else card.append(node('p','',entry.text||'(No sentence submitted)'));
 return card;
}
function createTelephoneSettingsFields({voicemail=false}={}){
 const holder=document.createElement('div');holder.className='telephone-settings-fields';
 const fields=voicemail?[['hops','Maximum players/hops',1,250,10],['writing','Write initial prompt (seconds)',10,600,120],['drawing','Draw (seconds)',10,600,420],['guessing','Guess (seconds)',10,600,120]]:[['capacity','Maximum players',2,25,14],['writing','Write a sentence (seconds)',10,600,60],['drawing','Draw (seconds)',10,600,150],['describing','Describe (seconds)',10,600,60]];
 for(const[name,text,min,max,value]of fields){const label=document.createElement('label'),input=document.createElement('input');label.textContent=text+' ';input.type='number';input.name=name;input.min=min;input.max=max;input.step='1';input.value=value;input.required=true;label.append(input);holder.append(label);}return holder;
}
/* One creation form for both telephone-family modes; mode changes only copy and rules. */
function createTelephoneCreation({voicemailHost}){
 const form=document.getElementById('create-form'),title=form.elements.title||document.getElementById('title');
 const note=title.nextElementSibling,options=document.createElement('fieldset'),legend=document.createElement('legend'),fields=document.createElement('div'),disclaimer=document.createElement('p');
 options.id='telephone-create-options';options.className='telephone-creation';legend.textContent='Game settings';fields.className='telephone-creation-fields';options.append(legend,fields);disclaimer.className='telephone-name-note';disclaimer.innerHTML='<em>The initial prompt and name of the room should not be the same.</em>';title.after(disclaimer,options);
 let mode='',drafts=new Map();
 function values(){const result={};for(const input of fields.querySelectorAll('input')){const value=Number(input.value);if(!Number.isInteger(value)||value<Number(input.min)||value>Number(input.max))throw Error('Choose valid whole-number game settings.');result[input.name]=value;}return result;}
 function configure(next){if(next!==mode){if(mode==='voicemail'||mode==='telurphone'){const draft={};for(const input of fields.querySelectorAll('input'))draft[input.name]=input.value;drafts.set(mode,draft);}mode=next;fields.replaceChildren(createTelephoneSettingsFields({voicemail:mode==='voicemail'}));const draft=drafts.get(mode);if(draft)for(const input of fields.querySelectorAll('input'))input.value=draft[input.name];}
  const voicemail=mode==='voicemail',telephone=mode==='telurphone';options.hidden=!voicemail&&!telephone;disclaimer.hidden=!voicemail;for(const input of fields.querySelectorAll('input'))input.disabled=options.hidden;
  title.maxLength=voicemail?96:48;form.querySelector('h2').textContent=voicemail?'Create a Voicemail thread':telephone?'Create a telurphone room':'Create a room';form.querySelector('label[for=title]').textContent=voicemail?'Thread name:':'Room name:';note.textContent=voicemail?'Voicemail threads are stored on '+voicemailHost+'.':'Hosted on your ship. Friends can search your ship name to join from theirs.';
 }
 configure('ursketch');return{configure,values};
}

/* Versioned, private background drawing cache. No pixels appear before a reveal. */
function createTelurphoneAssets({command,changed}){
  const records=new Map();let generation=0;
  const order=value=>value?BigInt(String(value).replaceAll('.','')):0n;
  function get(desc){const r=desc&&records.get(desc.key);return r&&r.complete&&r.hash===desc.hash&&r.lines.length===desc.count?r:null;}
  function ready(desc){const r=get(desc);return !!r&&r.renderedHash===desc.hash&&r.width===desc.width&&r.height===desc.height;}
  function want(desc,revision=0,fetch=true){
    if(!desc||!Number.isInteger(desc.count)||desc.count<0||desc.count>40000)return null;
    let r=records.get(desc.key);if(!r){r={lines:[],hash:null,complete:false,order:0n,fetching:false,awaiting:false,retryAt:0,sentHash:null};records.set(desc.key,r);}
    const stamp=order(revision);if(stamp<r.order&&r.desired?.hash!==desc.hash)return r;
    if(r.desired&&r.desired.hash!==desc.hash){r.awaiting=false;r.partialHash=null;r.retryAt=0;}
    r.order=stamp>r.order?stamp:r.order;r.desired=desc;r.wanted=true;
    if(desc.count===0){r.lines=[];r.hash=desc.hash;r.complete=true;}
    prepare(r);if(fetch)pull(r);return r;
  }
  function pull(r){
    const d=r.desired;if(!r.wanted||!d||r.fetching||r.awaiting||Date.now()<r.retryAt||get(d))return;
    if([...records.values()].filter(v=>v.fetching||v.awaiting).length>=2)return;
    const version=generation,hash=d.hash,from=r.partialHash===hash?r.lines.length:0;
    r.fetching=true;r.awaiting=true;r.retryAt=Date.now()+10000;
    void command('asset',{album:d.album,step:d.step,hash,from}).catch(()=>{if(version===generation)r.retryAt=Date.now()+2000;}).finally(()=>{if(version!==generation)return;r.fetching=false;pump();});
  }
  function prepare(r){
    const d=r.desired;if(!r.wanted||!d?.sealed||!get(d))return;
    if(ready(d)){ack(r);return;}if(r.preparing||[...records.values()].some(v=>v.preparing))return;
    const version=generation,hash=d.hash,width=d.width,height=d.height;
    r.preparing=true;
    void UrSketchArchive.snapshot({lines:r.lines,width,height}).then(async source=>{
      const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'})),image=new Image();image.src=url;
      try{await image.decode();}catch(e){URL.revokeObjectURL(url);throw e;}
      if(version!==generation||!r.wanted||r.desired.hash!==hash||r.desired.width!==width||r.desired.height!==height){URL.revokeObjectURL(url);return;}
      if(r.url)URL.revokeObjectURL(r.url);r.svg=source;r.url=url;r.width=width;r.height=height;r.renderedHash=hash;ack(r);changed();
    }).catch(()=>{r.retryAt=Date.now()+2000;}).finally(()=>{r.preparing=false;pump();});
  }
  function ack(r){
    const d=r.desired;if(!r.wanted||!ready(d)||r.sentHash===d.hash||r.acking||Date.now()<r.ackRetryAt)return;
    const version=generation,hash=d.hash;r.acking=true;
    void command('asset-ready',{album:d.album,step:d.step,hash,count:d.count}).then(()=>{if(version===generation&&r.desired.hash===hash)r.sentHash=hash;}).catch(()=>{if(version===generation)r.ackRetryAt=Date.now()+2000;}).finally(()=>{if(version===generation)r.acking=false;});
  }
  function receive(packet){
    const d=packet.asset;if(!d||records.get(d.key)?.wanted===false)return;const r=want(d,packet.revision,false);if(!r||r.desired.hash!==d.hash)return;
    if(packet.invalidate){r.complete=false;r.partialHash=null;r.awaiting=false;r.retryAt=0;pull(r);return;}
    const lines=packet.lines||[],from=packet.from;
    if(!Number.isInteger(from)||from<0||from+lines.length>d.count)return;
    if(!packet.snapshot){
      if(from===0){r.lines=[];r.complete=false;}
      else if(!r.complete||r.hash!==packet.base||r.lines.length!==from){r.awaiting=false;r.retryAt=0;pull(r);return;}
      r.lines.push(...lines);r.partialHash=d.hash;
    }else{
      if(from===0){r.lines=[];r.partialHash=d.hash;r.complete=false;}
      if(r.partialHash!==d.hash||r.lines.length!==from){r.awaiting=false;r.retryAt=0;pull(r);return;}
      r.lines.push(...lines);
    }
    r.awaiting=false;r.retryAt=0;r.complete=r.lines.length===d.count;if(r.complete)r.hash=d.hash;
    prepare(r);pump();changed();
  }
  function pump(){queueMicrotask(()=>{for(const r of records.values()){prepare(r);pull(r);}});}
  function clear(){generation++;for(const r of records.values())if(r.url)URL.revokeObjectURL(r.url);records.clear();}
  const timer=setInterval(()=>{for(const r of records.values()){if(r.awaiting&&!r.fetching&&Date.now()>=r.retryAt)r.awaiting=false;prepare(r);pull(r);}},1000);
  return{want,get,ready,receive,clear,update(descriptors,revision){
    for(const r of records.values())r.wanted=false;
    for(const d of descriptors)want(d,revision);
    if(records.size>24)for(const [key,r]of records){if(records.size<=24)break;if(!r.wanted&&!r.fetching&&!r.preparing){if(r.url)URL.revokeObjectURL(r.url);records.delete(key);}}
  },reconfirm(){for(const r of records.values()){r.sentHash=null;r.ackRetryAt=0;ack(r);}},snapshot(entry){if(!entry.asset)return UrSketchArchive.snapshot(entry);const r=get(entry.asset);if(!r?.svg)throw Error('This drawing is still arriving.');return Promise.resolve(r.svg);},stop(){clear();clearInterval(timer);}};
}

/* urSketch's private, host-authoritative writing/drawing telephone mode. */
function createTelurphone({self,coordinator=self,servers=[],subscribe,unsubscribe,perform,profile,drawing,audio,prefs,inspect,fit,notify,beforeOpen,onLeave,onDirectory,onPresence,archivePresentation}){
  const $=id=>document.getElementById(id),el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
  let directorySub=null,directoryWork=null,directoryRetry=null,directoryGeneration=0,sharedRooms=[],editKey='',clockAnchor={host:0,mono:0},closingKey='',finishingKey='',roomPath='stream',lastGap='',roomWatch=0,busy=false,busyJob=null,latestRevision=0n,latestToken=0,bannerKey='',active=false,ready=false,data=null,target=null,sub=null,eventSub=null,lastSub=null,last=null,epoch=0,eventsWork=null,textTimer=null,textWork=null,textDirty=false,revealKey='',revealed=[],settingsSignature='',wordGeneration=0,recoveryPromise=null,heartbeatWork=null;
  const chat=el('section','telephone-room-chat'),chatTitle=el('h3','','Chat'),chatLog=el('div','telephone-chat-log'),chatForm=el('form','telephone-chat-form'),chatInput=el('input'),chatSend=el('button','','Send');
  chat.hidden=true;chatLog.setAttribute('role','log');chatLog.setAttribute('aria-label','telurphone room chat');chatInput.placeholder='Message the room…';chatInput.maxLength=500;chatInput.setAttribute('aria-label','Room chat message');chatSend.type='submit';chatForm.append(chatInput,chatSend);chat.append(chatTitle,chatLog,chatForm);$('players').closest('.players').append(chat);
  const chatIds=new Set();let chatSending=false;
  function clearChat(){chatLog.replaceChildren();chatInput.value='';chatIds.clear();}
  function receiveChat(packet){if(!active||chatIds.has(packet.ship+'/'+packet.id))return;chatIds.add(packet.ship+'/'+packet.id);const pinned=chatLog.scrollHeight-chatLog.scrollTop-chatLog.clientHeight<40,row=el('p'),name=el('strong','',packet.name+': ');name.title=packet.ship;row.dataset.at=String(Date.now());row.append(name,document.createTextNode(packet.text));chatLog.append(row);while(chatLog.children.length>100||chatLog.firstElementChild&&Date.now()-Number(chatLog.firstElementChild.dataset.at)>3600000)chatLog.firstElementChild.remove();if(chatIds.size>200)chatIds.delete(chatIds.values().next().value);if(pinned)chatLog.scrollTop=chatLog.scrollHeight;}
  chatForm.onsubmit=event=>{event.preventDefault();const text=chatInput.value.trim();if(!active||!text||chatSending)return;const generation=epoch;chatSending=true;chatInput.value='';chatSend.disabled=true;void command('chat',{text}).catch(e=>{if(generation!==epoch)return;if(!chatInput.value)chatInput.value=text;notify(e.message||String(e));}).finally(()=>{chatSending=false;chatSend.disabled=false;});};
  const classicRosterLabel=$('classic-player-count').parentElement.firstChild.textContent;
  let exampleKey='',lastExample=-1;
  const examplePrompts=["A fuzzy kitten with a pink bow sleeping on top of a dalmatian.", "A penguin delivering a pizza on a skateboard.", "A raccoon washing dishes in a bathtub.", "A pirate teaching a parrot how to play chess.", "A robot walking a goldfish on a leash.", "A frog wearing a crown and riding a bicycle.", "A bear trying to fit inside a small tent.", "An astronaut planting flowers on the moon.", "A dinosaur politely waiting at a bus stop.", "A witch using a vacuum cleaner instead of a broom.", "A fox roasting marshmallows over a campfire.", "A jellyfish wearing a raincoat and boots.", "A snowman relaxing on a sunny beach.", "A duck playing a trumpet in the rain.", "A cat steering a spaceship made from a cardboard box.", "A squirrel hiding an enormous acorn under a tiny rug.", "A shark brushing its teeth in front of a mirror.", "A cowboy riding a very surprised ostrich.", "A rabbit pulling a magician out of a hat.", "A panda balancing a stack of pancakes on its head.", "A ghost afraid of a small spider.", "A lobster serving tea to an octopus.", "A giraffe peeking through a second-story window.", "A mushroom sheltering a family of ants from the rain.", "A hedgehog carefully hugging a balloon.", "A crocodile playing the piano.", "A goat eating the instructions for a lawn mower.", "A seal balancing the moon on its nose.", "A monkey building a sandcastle in a sandbox on Mars.", "A butterfly helping a caterpillar choose shoes.", "A tree wearing sunglasses.", "A kangaroo carrying groceries in its pouch.", "A sheep knitting a sweater.", "A crab decorating a Christmas tree underwater.", "A horse wearing roller skates at a disco.", "A bat reading a book upside down.", "A chef trying to cook a cloud in a frying pan.", "A dog that dug up a treasure chest full of tennis balls.", "A frog enjoying a bubble bath.", "A dragon blowing bubbles instead of fire.", "A cat painting a portrait of itself.", "Santa having just come down the chimney and he is surprised at the amount of cookies left for him.", "Rudolf the Red Nosed reindeer using his nose as a flashlight while playing hide and seek with the other reindeer.", "An elf is trapped on the shelf. The other elves are trying to help him, and their elf-sized ladder is still too small for the shelf.", "Santa on his sleigh leaving the North Pole. He is startled by a little kitty that snuck into Santa's gift sack.", "A fidget spinner has been sent to the Island of Misfit Toys.", "A reindeer munching on a gingerbread house while the gingerbread man tries to shoo it off.", "A scene of a family member's car stuck in snow. Everyone is out trying to help get it moving. You can see a Christmas Tree in the window.", "A little kitty batting at ornaments on the Christmas Tree.", "A little boy sitting at the dinner table decorating Christmas ornaments with his mother.", "A father bringing in an armful of logs to feed the fire for his family in the family room. There is a Christmas tree.", "Three children in snow gear jumping in the snow and making snow angels in the middle of a heavy blizzard.", "Three children making a snow man that is twice as large as their house. There is a fourth child that is operating a crane and he is lowering the head of the snow man onto the torso.", "A group of children in a snowball fight against elves at the North Pole. Santa is on the side of the Children."]||['A sleepy cat riding a bicycle'];
  function example(){const key=`${target?.host}/${target?.room}/${data?.token}/${data?.phase}`;if(key===exampleKey)return;exampleKey=key;const choices=examplePrompts.map((_,i)=>i).filter(i=>i!==lastExample);const random=new Uint32Array(1);crypto.getRandomValues(random);lastExample=choices[random[0]%choices.length]??0;$('telephone-example').textContent='“'+examplePrompts[lastExample]+'”';}
  const pending=new Map(),directories=new Map(),directorySubs=new Map(),directoryEpochs=new Map(),directoryRetries=new Map(),wantedHosts=new Set(),initialInvite=new URLSearchParams(location.search);
  const {stage,actions}=createTelephoneScreens({surface:$('canvas').parentElement,toolbar:$('game').querySelector('.studio')});
  const command=(action,extra={})=>{
    if(!target)return Promise.reject(Error('Open a telurphone room first.'));
    const request=crypto.randomUUID(),destination={...target},token=data?.token||0;
    return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{pending.delete(request);reject(Error('The telurphone host has not acknowledged this action yet. Your work stays visible; check the connection before retrying.'));},60000);pending.set(request,{resolve,reject,timer,action,asset:action==='asset'?{album:extra.album,step:extra.step,hash:extra.hash,from:extra.from||0}:null,token:extra.token??token,host:destination.host,room:destination.room,text:action==='text'?extra.text:null,lineIds:action==='draw'?(extra.lines||[]).map(l=>Array.isArray(l)?l[10]:l.id):null});void perform({action,...destination,request,token,...profile(),...extra}).catch(e=>settle(request,e));});
  };
  const assets=createTelurphoneAssets({command,changed:()=>{if(active&&data)render();}});
  function settle(id,error){const job=pending.get(id);if(!job)return;pending.delete(id);clearTimeout(job.timer);error?job.reject(error):job.resolve();}
  // A private host echo is already proof of acceptance; do not wait for a
  // second delivery path's ACK before sending the next drawing batch.
  function confirmDraws(){
    if(!data?.lines?.length||!target)return;
    const ids=new Set(data.lines.map(l=>Array.isArray(l)?l[10]:l.id));
    for(const [id,job]of pending)if(job.action==='draw'&&job.host===target.host&&job.room===target.room&&job.token===data.token&&job.lineIds?.length&&job.lineIds.every(key=>key&&ids.has(key)))settle(id);
  }
  function attempt(fn){return Promise.resolve().then(fn).catch(e=>notify(e.message||String(e)));}
  async function events(){if(eventSub!==null)return;if(eventsWork)return eventsWork;eventsWork=(async()=>{eventSub=await subscribe('/events',packet=>{if(packet.kind==='telephone-ack')settle(packet.request,packet.ok?null:Error('The telurphone host could not accept this action. The round may have changed, or host access may be required.'));},self,true);})().finally(()=>eventsWork=null);return eventsWork;}
  async function create(title,room='phone-'+crypto.randomUUID().slice(0,8),settings={}){await events();target={host:self,room};await command('create',{title,...settings});return{...target};}
  function forgetHost(ship){wantedHosts.delete(ship);clearTimeout(directoryRetries.get(ship));directoryRetries.delete(ship);directoryEpochs.set(ship,(directoryEpochs.get(ship)||0)+1);const id=directorySubs.get(ship);if(id!=null)void unsubscribe(id).catch(()=>{});directorySubs.delete(ship);directories.delete(ship);}
  async function watchHost(ship){wantedHosts.add(ship);if(directorySubs.has(ship))return;clearTimeout(directoryRetries.get(ship));directoryRetries.delete(ship);const epoch=(directoryEpochs.get(ship)||0)+1;directoryEpochs.set(ship,epoch);directorySubs.set(ship,null);try{const id=await subscribe('/lobby',packet=>{if(packet.kind!=='lobby'||!wantedHosts.has(ship)||directoryEpochs.get(ship)!==epoch)return;directories.set(ship,(packet.rooms||[]).map(r=>({...r,host:ship})));onDirectory();},ship,true);if(!wantedHosts.has(ship)||directoryEpochs.get(ship)!==epoch){void unsubscribe(id).catch(()=>{});return;}directorySubs.set(ship,id);}catch{if(directoryEpochs.get(ship)!==epoch)return;directorySubs.delete(ship);directories.delete(ship);onDirectory();if(wantedHosts.has(ship))directoryRetries.set(ship,setTimeout(()=>void watchHost(ship),60000));}}
  function discover(){
    if(directorySub!==null)return Promise.resolve();if(directoryWork)return directoryWork;
    const generation=directoryGeneration;clearTimeout(directoryRetry);directoryRetry=null;
    const job=(async()=>{try{const id=await subscribe('/directory',packet=>{if(generation!==directoryGeneration||packet.kind!=='telephone-directory')return;sharedRooms=packet.rooms||[];onDirectory();},coordinator,true);if(generation!==directoryGeneration){void unsubscribe(id).catch(()=>{});return;}directorySub=id;}catch{if(generation===directoryGeneration)directoryRetry=setTimeout(()=>void discover(),30000);}finally{if(generation===directoryGeneration)directoryWork=null;}})();directoryWork=job;return job;
  }
  async function start(){void discover();for(const entry of servers)void watchHost(entry.host);await events();lastSub=await subscribe('/last',packet=>{last=packet.last;if(last?.host)void watchHost(last.host);onDirectory();},self,true);const invite=initialInvite;if(invite.get('mode')==='telurphone'&&/^~[a-z-]+$/.test(invite.get('ship')||'')&&/^phone-[a-f0-9]{8}$/.test(invite.get('room')||''))await open({host:invite.get('ship'),room:invite.get('room')});}
  async function open(room){if(active&&target?.host===room.host&&target?.room===room.room)return;await beforeOpen();await events();const generation=++epoch;target={host:room.host,room:room.room||room.id};clearChat();assets.clear();editKey=closingKey=finishingKey='';clockAnchor={host:0,mono:performance.now()};lastGap='';data=null;latestRevision=0n;latestToken=0;ready=false;revealed=[];revealKey='';await command('join',{textFlush:true});roomPath='stream';let id;try{id=await watchRoom(generation);}catch{roomPath='room';id=await watchRoom(generation);}if(generation!==epoch){void unsubscribe(id).catch(()=>{});return;}sub=id;active=ready=true;audio()?.activate();document.body.classList.add('playing','telephone');document.body.classList.remove('browsing','solo');$('lobby').hidden=true;$('game').hidden=false;actions.hidden=false;render();void watchHost(target.host);void onPresence(presence());fit();}
  async function watchRoom(generation){const watch=++roomWatch;const id=await subscribe(`/${roomPath}/${target.room}/${self}`,packet=>{if(generation===epoch&&watch===roomWatch)return receive(packet);return false;},target.host,true);if(generation===epoch&&watch===roomWatch)assets.reconfirm();return id;}
  // Full snapshots, status updates and ink can cross while a watch recovers.
  // Never let an earlier host event roll the task or its drawing backwards.
  function receive(packet){
    if(packet.kind==='telephone-closed'&&packet.room===target?.room){
      last=null;for(const [id,job]of pending)settle(id,job.action==='leave'?null:Error('This telurphone room has closed.'));
      closeLocal();onDirectory();return true;
    }
    if(packet.kind==='telephone-chat'){receiveChat(packet);return true;}
    if(packet.kind==='telephone-text'){
      if(packet.token!==data?.token)return false;
      for(const [id,job]of pending)if(job.action==='text'&&job.host===target?.host&&job.room===target?.room&&job.token===packet.token&&job.text===packet.text)settle(id);
      return true;
    }
    if(packet.kind==='telephone-asset'){for(const [id,job]of pending)if(job.asset&&job.host===target?.host&&job.room===target?.room&&job.asset.album===packet.asset?.album&&job.asset.step===packet.asset?.step&&(packet.invalidate||job.asset.hash===packet.asset?.hash&&job.asset.from===packet.from))settle(id);assets.receive(packet);return true;}
    if(!['telephone-room','telephone-status','telephone-draw'].includes(packet.kind))return;
    const full=packet.kind==='telephone-room',ink=packet.kind==='telephone-draw';
    const revision=packet.revision?BigInt(String(packet.revision).replaceAll('.','')):null;
    if(packet.token<latestToken||revision!==null&&revision<latestRevision)return;
    if(ink){
      if(!data||packet.token!==data.token){void resubscribe();return;}
      const from=packet.from,lines=packet.lines||[],count=data.lines.length;
      if(from>count){void resubscribe();return;}
      // A retried/overlapping batch can contain a new tail. Keep it exactly once.
      const overlap=Math.min(count-from,lines.length);
      for(let i=0;i<overlap;i++)if(JSON.stringify(data.lines[from+i])!==JSON.stringify(lines[i])){void resubscribe();return;}
      data.lines.push(...lines.slice(overlap));confirmDraws();
      if(revision!==null)latestRevision=revision;
      drawing().render(data.lines.map(l=>UrSketchWire.unpack(l)),canvasKey());return;
    }
    const previous=data,phase=packet.phase??previous?.phase,changed=!previous||packet.token!==previous.token&&phase==='playing'||phase!==previous.phase;
    latestToken=Math.max(latestToken,packet.token);
    if(!full&&(changed||phase==='exhibit'&&packet.albumIndex!=null&&packet.albumIndex!==previous?.albumIndex)){
      // A status has no prompt/draft. Fetch the complete task before rendering it.
      void resubscribe();return;
    }
    if(full&&previous?.task==='draw'&&previous.phase==='playing'&&(packet.phase!=='playing'||packet.token!==previous.token))savePresentation(previous);
    if(revision!==null)latestRevision=revision;
    data={...data,...packet};data.lines=(data.lines||[]).slice();confirmDraws();
    // Rejoining an unfinished turn must let its final save replace a partial one.
    if(full&&data.phase==='playing'&&data.task==='draw')archivedTurns.delete(`${target.host}-${target.room}-telephone-${data.token}-${self}`);
    if(full&&changed){
      editKey=closingKey=finishingKey='';
      if(data.phase==='lobby')assets.clear();
      busy=false;busyJob=null;document.body.classList.remove('telephone-busy');
      for(const flash of $('canvas').parentElement.querySelectorAll('.telephone-transition'))flash.remove();
      clearTimeout(textTimer);textTimer=null;textDirty=false;textWork=null;wordGeneration++;
      $('telephone-text').value=packet.text||'';drawing().cancel();
      if(data.task==='draw'&&data.phase==='playing')drawing().beginTurn();
      if(previous&&data.phase==='playing')void audio()?.play(data.task==='draw'?'YourTurnToDraw':'NewRound');
      if(data.phase==='playing'){const flash=el('div','telephone-transition'+(previous?.phase==='lobby'?'':' quick'),previous?.phase==='lobby'?'☎  ✎  1':'');$('canvas').parentElement.append(flash);setTimeout(()=>flash.remove(),previous?.phase==='lobby'?1000:200);}
    }
    assets.update([data.prompt?.asset,data.preload,...(data.warm||[]),...(data.entries||[]).map(e=>e.asset),data.entry?.asset],packet.revision);
    if(Number.isFinite(packet.hostNow)&&packet.hostNow>0)clockAnchor={host:clockAnchor.host>0?Math.max(packet.hostNow,estimatedHostNow()):packet.hostNow,mono:performance.now()};
    if(!data.done)editKey='';
    if(data.done&&busyJob?.kind==='drawing-submit'&&busyJob.token===data.token){busy=false;busyJob=null;document.body.classList.remove('telephone-busy');}
    if(packet.entries)revealed=packet.entries.slice();if(packet.entry){const index=data.shown-1;revealed[index]=packet.entry;}
    render();if(changed&&data.phase==='playing'&&data.task!=='draw')requestAnimationFrame(()=>{if(active&&!$('telephone-text').disabled&&!document.querySelector('dialog[open]'))$('telephone-text').focus({preventScroll:true});});return true;
  }
  const estimatedHostNow=()=>clockAnchor.host+Math.max(0,performance.now()-clockAnchor.mono);
  const canvasKey=()=>`telurphone/${target?.host}/${target?.room}/${data?.token}`;
  function roster(){const holder=$('players');holder.replaceChildren();for(const player of data.players||[]){const row=el('li','telephone-player');row.dataset.ship=player.ship;row.classList.toggle('is-self',player.ship===self);row.classList.toggle('album-owner',data.phase==='exhibit'&&player.ship===data.albumOwner?.ship);const profileButton=el('button','telephone-profile');profileButton.type='button';profileButton.append(createCharacter(player.avatar,{label:player.name}),el('span','',player.name+(player.host?' ♛':'')));profileButton.onclick=()=>inspect({...player,score:0});row.append(profileButton);if(player.ready&&data.phase==='playing')row.append(el('span','telephone-ready','✓'));else if(!player.present)row.append(el('small','','Away'));holder.append(row);}if(data.phase==='lobby')for(let i=data.players.length;i<data.capacity;i++)holder.append(el('li','telephone-empty','EMPTY'));$('telephone-roster-toggle').textContent=`Players (${data.players.length}) ${document.body.classList.contains('telephone-roster-open')?'▾':'▸'}`;$('classic-player-count').parentElement.firstChild.textContent='Players (';$('classic-player-count').textContent=`${data.players.length}/${data.capacity}`;$('player-count').textContent=`${data.players.length}/${data.capacity}`;}
  function render(){if(!data)return;chat.hidden=!active;const isHost=data.host===self,playing=data.phase==='playing',draw=playing&&data.task==='draw',exhibit=data.phase==='exhibit';document.body.classList.toggle('is-artist',draw);document.body.classList.toggle('is-guesser',!draw);document.body.dataset.telephoneTask=data.phase==='lobby'?'lobby':exhibit?'exhibit':data.task;
    $('room-title').textContent=data.title;$('room-host').textContent='telurphone';$('round').textContent=playing?`Round ${data.round} / ${data.rounds}`:'telurphone';$('classic-round').textContent=playing?`telurphone · Round ${data.round} of ${data.rounds} in ${data.title}`:`telurphone · ${data.title}`;$('phase-label').textContent=playing?`${data.readyCount?'✓ ':''}${data.readyCount}/${data.rounds} ready`:exhibit?'Album reveal':'Waiting for the host';$('artist-secret').hidden=!draw;$('word').textContent=draw?(data.prompt?.text||'Draw anything you like'):'';$('word').title=$('word').textContent;$('studio-toolbar').hidden=!draw;document.body.classList.toggle('telephone-submitted',draw&&data.done);$('tools').hidden=!draw;$('round-controls').hidden=true;$('hint-display').hidden=true;$('game-finale').hidden=true;$('solo-controls').hidden=true;$('solo-word-area').hidden=true;
    stage.hidden=draw;$('telephone-lobby').hidden=data.phase!=='lobby';$('telephone-writing').hidden=!playing||draw;$('telephone-exhibit').hidden=!exhibit;
    $('telephone-heading').textContent=data.phase==='lobby'?'telurphone':exhibit?`${data.albumOwner?.name}’s album`:data.task==='write'?'Write a sentence':'Describe this scene';$('telephone-instruction').textContent=data.phase==='lobby'?'':exhibit?`Album ${data.albumIndex} of ${data.rounds}`:data.task==='write'?'Start your album with something fun to draw.':'Describe only the drawing you can see. The next artist will draw your words.';
    example();const ownImageReady=data.task!=='describe'||!data.prompt?.asset||assets.ready(data.prompt.asset);
    const input=$('telephone-text');input.disabled=!!data.done||busy||!!data.closing||!ownImageReady;input.placeholder=data.task==='write'?examplePrompts[lastExample]:'Type your description for this scene here…';$('telephone-text-label').textContent=data.task==='write'?'Your sentence':'Your description';$('telephone-text-status').textContent=data.done?'Submitted. Choose Edit to keep working.':'Your draft saves to the room host as you type.';
    if(playing&&data.task==='describe'&&data.prompt?.lines){const scene=$('telephone-scene'),signature=`${target.host}/${target.room}/${data.token}`;if(data.prompt.asset){const cached=assets.get(data.prompt.asset);scene.hidden=!assets.ready(data.prompt.asset);if(!scene.hidden&&scene.src!==cached.url)scene.src=cached.url;}else{if(scene.dataset.key!==signature){scene.dataset.key=signature;setVectorImage(scene,data.prompt);}scene.hidden=false;}}else $('telephone-scene').hidden=true;
    $('telephone-drawing-loading').hidden=!playing||data.task!=='describe'||!data.loading&&ownImageReady;
    $('telephone-drawing-loading').textContent=data.loading?(ownImageReady?'You can describe your drawing now. Waiting for drawings to load':'Waiting for drawings to load')+(data.waitingFor?.length?' for '+data.waitingFor.map(p=>p.name).join(', '):'')+'…':'Receiving the drawing…';
    $('artist-banner').hidden=!draw||data.done||bannerKey===canvasKey();$('host-start').hidden=$('guest-wait').hidden=$('auto-wait').hidden=$('free-draw-note').hidden=true;$('artist-instructions').hidden=!draw;$('banner-word').parentElement.firstChild.textContent='Your sentence is: ';$('banner-word').textContent=data.prompt?.text||'Draw anything you like';if(draw){$('artist-instructions').lastElementChild.textContent='Draw the sentence. Keep it a surprise!';drawing().render(data.lines.map(l=>UrSketchWire.unpack(l)),canvasKey());}
    $('telephone-continue').hidden=!(data.loading||data.closing)||!isHost;$('telephone-continue').disabled=busy&&!data.closing;$('telephone-continue').textContent=data.closing?(draw?'Continue with received drawings':'Continue with saved prompts'):'Continue with ready players';
    $('telephone-progress').textContent=data.closing||closingKey===canvasKey()?'Finishing drawing uploads…':data.loading?'Receiving drawings · the timer is paused':active&&!ready?'Reconnecting to the telurphone host…':playing?`${data.readyCount?`✓ ${data.readyCount}/${data.rounds} ready · `:''}${data.done?'Your work is submitted':draw?'Draw the sentence above':'Write your interpretation'}`:data.phase==='lobby'?'':data.albumComplete?'Album complete':data.running?'Passing the album along…':'The host will start the reveal.';
    $('telephone-redo').hidden=!draw;$('telephone-redo').disabled=data.done;$('telephone-download').hidden=!draw;$('telephone-back').hidden=!exhibit||data.albumIndex<=1||!isHost;
    const button=$('telephone-done');button.hidden=exhibit&&!isHost;button.disabled=busy||draw&&!!data.done||!!data.loading||!!data.closing||(active&&!ready)||(data.phase==='lobby'&&(!isHost||data.players.filter(p=>p.present).length<2))||(exhibit&&data.running&&data.automatic&&!data.albumComplete);button.textContent=data.phase==='lobby'?'Start':playing?(data.done&&!draw?'Edit':'Done'):!data.running?'Start reveal':!data.albumComplete?'Reveal next entry':data.albumIndex>=data.rounds?'New Turn':'Next album';
    const edit=$('telephone-edit');edit.hidden=!draw||!data.done||!!data.closing;edit.disabled=!!data.loading||editKey===canvasKey()||(active&&!ready);edit.textContent=editKey===canvasKey()?'Opening drawing…':'Edit drawing';
    const signature=JSON.stringify([data.capacity,data.writeSeconds,data.drawSeconds,data.describeSeconds,data.automatic,data.voice,data.reverse,isHost]);if(signature!==settingsSignature){settingsSignature=signature;const form=$('telephone-settings');for(const [key,value]of Object.entries({capacity:data.capacity,writing:data.writeSeconds,drawing:data.drawSeconds,describing:data.describeSeconds}))form.elements[key].value=value;for(const field of form.elements)field.disabled=!isHost;const reveal=$('telephone-exhibit-settings');for(const key of ['automatic','voice','reverse'])reveal.elements[key].value=String(data[key]);}
    $('telephone-write-time').textContent=data.writeSeconds;$('telephone-draw-time').textContent=data.drawSeconds;$('telephone-describe-time').textContent=data.describeSeconds;$('telephone-exhibit-settings').hidden=!exhibit||data.running||!isHost;
    if(exhibit)renderAlbum();else{revealKey='';revealed=[];$('telephone-thread').replaceChildren();}roster();if(active){fit();updateClock();}
  }
  function setVectorImage(image,entry){const generation=wordGeneration;void UrSketchArchive.snapshot(entry).then(source=>{if(generation!==wordGeneration)return;const old=image.dataset.url;if(old)URL.revokeObjectURL(old);const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));image.dataset.url=url;image.src=url;});}
  function renderAlbum(){
    const key=`${target.host}/${target.room}/${data.albumIndex}/${data.reverse}`,holder=$('telephone-thread');
    if(key!==revealKey){if(revealKey&&'speechSynthesis' in window)speechSynthesis.cancel();revealKey=key;holder.replaceChildren();}
    let appended=false;
    for(let i=0;i<data.shown;i++){
      const entry=revealed[i];let card=holder.querySelector(`[data-entry-index="${i}"]`);
      if(!entry){if(!card){card=el('article','telephone-entry','Receiving album entry…');card.dataset.entryIndex=i;holder.append(card);}continue;}
      const cached=entry.asset?assets.get(entry.asset):null,complete=!entry.asset||assets.ready(entry.asset),signature=JSON.stringify([entry.ship,entry.name,entry.kind,entry.text,entry.asset?.hash,complete]);
      if(card?.dataset.signature===signature)continue;
      if(!card){card=el('article');card.dataset.entryIndex=i;holder.append(card);appended=true;}
      card.className='telephone-entry '+entry.kind;card.dataset.signature=signature;
      if(entry.kind==='drawing'&&!complete){card.replaceChildren(el('p','','Receiving drawing…'));}
      else{const content=createTelephoneAlbumCard(entry,{lines:cached?.lines||entry.lines,replay:(canvas,lines)=>replay(canvas,lines,key)});card.replaceChildren(...content.childNodes);}
      if(i===data.shown-1&&data.voice&&entry.kind==='text')speak(entry.text);
    }
    const gap=Array.from({length:data.shown},(_,i)=>!revealed[i]).some(Boolean),gapKey=key+'/'+data.shown;
    if(gap&&lastGap!==gapKey){lastGap=gapKey;void resubscribe();}
    const typing=$('telephone-typing');typing.hidden=!data.running||data.albumComplete;typing.textContent=data.loading?'Receiving the next drawing…':(data.nextAuthor?.name||'Next player')+' •••';$('telephone-album-end').hidden=!data.albumComplete;$('telephone-album-end').textContent=`End of ${data.albumOwner?.name}’s album`;
    if(appended)requestAnimationFrame(()=>holder.lastElementChild?.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
  }
  function replay(canvas,packed,key){const context=canvas.getContext('2d'),lines=(packed||[]).map(l=>UrSketchWire.unpack(l));context.fillStyle='#fff';context.fillRect(0,0,1000,700);let index=0;const start=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;function frame(now){if(!canvas.isConnected||revealKey!==key)return;const end=reduced?lines.length:Math.min(lines.length,Math.ceil(lines.length*(now-start)/1800));for(;index<end;index++)UrSketchArt.paint(context,lines[index]);if(index<lines.length)requestAnimationFrame(frame);}requestAnimationFrame(frame);}
  function speak(text){if(!text||!('speechSynthesis' in window)||prefs().muted)return;const voice=new SpeechSynthesisUtterance(text);voice.volume=Math.max(0,Math.min(1,(Number(prefs().volume??100)/100)*(Number(prefs().eventsVolume??100)/100)));speechSynthesis.speak(voice);}
  function updateClock(){if(!active||!data)return;const dial=$('timer-dial'),playing=data.phase==='playing'&&!data.loading&&!data.closing,remaining=playing?Math.max(0,data.deadline-estimatedHostNow()):0;dial.classList.toggle('blank',!playing);dial.classList.toggle('inactive',!playing);dial.classList.toggle('urgent',playing&&remaining<=10000);dial.style.setProperty('--sweep',`${Math.min(1,remaining/(data.duration*1000))*360}deg`);dial.setAttribute('aria-valuemax',data.duration);dial.setAttribute('aria-valuenow',Math.ceil(remaining/1000));dial.setAttribute('aria-valuetext',playing?`${Math.ceil(remaining/1000)} seconds remaining`:'');$('timer-label').textContent=playing?`${Math.ceil(remaining/1000)} seconds remaining`:'';if(data.protocol===2&&data.phase==='playing'&&!data.done&&data.closing){if(closingKey!==canvasKey()){closingKey=canvasKey();render();}if(data.task==='draw')finishDrawing();else finishText();}}
  function finishDrawing(){
    const key=canvasKey(),token=data?.token;if(busy||!active||!ready||finishingKey===key)return;finishingKey=key;
    void attempt(()=>withBusy(async()=>{await drawing().flushAll();if(active&&data?.phase==='playing'&&data.task==='draw'&&data.token===token&&!data.done&&data.closing)await command('done',{token,...canvasDimensions()});})).finally(()=>{if(canvasKey()===key)finishingKey='';});
  }
  function saveText(){
    clearTimeout(textTimer);textTimer=null;
    if(textWork)return textWork;
    if(!textDirty||!data||data.phase!=='playing'||data.task==='draw'||data.done)return Promise.resolve();
    const generation=epoch,token=data.token;
    const work=(async()=>{
      while(textDirty&&epoch===generation&&data?.token===token&&data.phase==='playing'&&!data.done){
        const value=$('telephone-text').value;textDirty=false;
        try{await command('text',{text:value,token});}catch(e){if(epoch===generation&&data?.token===token)textDirty=true;throw e;}
      }
    })();textWork=work;
    void work.finally(()=>{if(textWork===work)textWork=null;}).catch(()=>{});return work;
  }
  function finishText(){
    const key=canvasKey(),token=data?.token;if(busy||!active||!ready||finishingKey===key)return;finishingKey=key;
    // The host holds this turn while the final draft (including an unfinished
    // sentence) is accepted. Only then is it marked complete automatically.
    textDirty=true;
    void attempt(()=>withBusy(async()=>{await saveText();if(active&&data?.phase==='playing'&&data.task!=='draw'&&data.token===token&&!data.done&&data.closing)await command('done',{token});})).finally(()=>{if(canvasKey()===key)finishingKey='';});
  }
  async function withBusy(work,details={}){if(busy)return;const job={...details};busyJob=job;busy=true;document.body.classList.add('telephone-busy');render();try{await work();}finally{if(busyJob===job){busy=false;busyJob=null;document.body.classList.remove('telephone-busy');render();if(active&&data?.phase==='playing'&&data.task!=='draw'&&!data.done&&!document.querySelector('dialog[open]'))$('telephone-text').focus({preventScroll:true});}}}
  function settingsPayload(){return{capacity:data.capacity,writing:data.writeSeconds,drawing:data.drawSeconds,describing:data.describeSeconds,automatic:data.automatic,voice:data.voice,reverse:data.reverse};}
  async function beginReveal(){const form=$('telephone-exhibit-settings');await command('settings',{...settingsPayload(),automatic:form.elements.automatic.value==='true',voice:form.elements.voice.value==='true',reverse:form.elements.reverse.value==='true'});await command('reveal-start');}
  for(const button of stage.querySelectorAll('[data-phone-tab]'))button.onclick=()=>{const custom=button.dataset.phoneTab==='custom';for(const tab of stage.querySelectorAll('[data-phone-tab]'))tab.setAttribute('aria-selected',String(tab===button));$('telephone-normal').hidden=custom;$('telephone-settings').hidden=!custom;};
  $('telephone-settings').onsubmit=event=>{event.preventDefault();const form=event.currentTarget;void attempt(()=>withBusy(async()=>{const payload=settingsPayload();for(const key of ['capacity','writing','drawing','describing'])payload[key]=Number(form.elements[key].value);await command('settings',payload);}));};
  $('telephone-exhibit-settings').onsubmit=event=>{event.preventDefault();void attempt(()=>withBusy(beginReveal));};
  $('telephone-done').onclick=()=>attempt(()=>withBusy(async()=>{
    if(data.phase==='lobby'){await command('start');return;}
    if(data.phase==='playing'){const token=data.token,action=data.done?'edit':'done';if(!data.done){await saveText();if(data.task==='draw')await drawing().flushAll();}if(!data||data.phase!=='playing'||data.token!==token)return;await command(action,{token,...(data.task==='draw'?canvasDimensions():{})});return;}
    if(!data.running)return beginReveal();
    if(!data.albumComplete)return command('reveal-step');
    return command(data.albumIndex>=data.rounds?'new-game':'album-next');
  },{kind:data?.phase==='playing'&&data.task==='draw'?'drawing-submit':'other',token:data?.token}));
  $('telephone-edit').onclick=()=>{
    if(!active||!ready||data?.phase!=='playing'||data.task!=='draw'||!data.done||data.closing||editKey===canvasKey())return;
    const key=canvasKey(),token=data.token;editKey=key;render();
    void command('edit',{token}).catch(e=>{if(canvasKey()===key&&data?.done)notify(e.message);}).finally(()=>{if(editKey===key){editKey='';render();}});
  };
  $('telephone-continue').onclick=()=>attempt(()=>data.closing?command('finish-uploads'):withBusy(()=>command('continue-loaded')));
  $('telephone-back').onclick=()=>attempt(()=>withBusy(()=>command('album-back')));
  $('telephone-redo').onclick=()=>attempt(()=>withBusy(async()=>{await drawing().flushAll();await command('redo');}));
  $('telephone-download').onclick=()=>attempt(async()=>{await drawing().flushAll();const source=await UrSketchArchive.snapshot({lines:data.lines,...canvasDimensions()});UrSketchArchive.download(await UrSketchArchive.raster(source),'telurphone-drawing.png');});
  $('telephone-roster-toggle').onclick=()=>{const expanded=document.body.classList.toggle('telephone-roster-open');$('telephone-roster-toggle').setAttribute('aria-expanded',String(expanded));roster();};
  $('telephone-text').addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing){event.preventDefault();if(!event.shiftKey&&!busy&&!data?.done)$('telephone-done').click();}});
  $('telephone-text').addEventListener('input',()=>{$('telephone-text').value=$('telephone-text').value.replace(/[\r\n\t]/g,' ');textDirty=true;if(textTimer===null&&!textWork)textTimer=setTimeout(()=>void attempt(saveText),500);});
  window.addEventListener('keydown',event=>{if(active&&data?.task==='draw'&&!data.done&&(event.ctrlKey||event.metaKey)&&event.shiftKey&&event.key.toLowerCase()==='z'&&!event.target.closest('input,textarea')){event.preventDefault();void attempt(async()=>{await drawing().flushAll();await command('redo');});}});
  function canvasDimensions(){const r=$('canvas').getBoundingClientRect();return{width:Math.max(1,Math.round(r.width)),height:Math.max(1,Math.round(r.height))};}
  const archivedTurns=new Set();
  function savePresentation(previous){
    if(!target||!Array.isArray(previous.lines))return;
    const id=`${target.host}-${target.room}-telephone-${previous.token}-${self}`;if(archivedTurns.has(id))return;
    const rect=$('canvas').getBoundingClientRect(),me=(previous.players||[]).find(p=>p.ship===self),entry={id,host:self,room:`${target.host}-${target.room}`,roomHost:target.host,sourceRoom:target.room,title:previous.title||'telurphone',at:Date.now(),round:previous.round||1,rounds:previous.rounds||1,artist:self,name:me?.name||profile().name||self,answer:previous.prompt?.text||'telurphone',kind:'telurphone',width:Math.round(rect.width)||1000,height:Math.round(rect.height)||700,theme:document.body.dataset.theme||'classic',lines:previous.lines.map(l=>UrSketchWire.pack(UrSketchWire.unpack(l))),players:previous.players||[],guesses:[],captureVersion:3};
    archivedTurns.add(id);void archivePresentation({action:'local-capture',entry}).catch(()=>{archivedTurns.delete(id);notify('Your ship could not save this drawing. Check your connection.');});
  }
  function resubscribe(){if(recoveryPromise)return recoveryPromise;recoveryPromise=recover().finally(()=>recoveryPromise=null);return recoveryPromise;}
  async function recover(){const generation=epoch;if(sub!==null)void unsubscribe(sub).catch(()=>{});ready=false;try{const id=await watchRoom(generation);if(generation!==epoch){void unsubscribe(id).catch(()=>{});return;}sub=id;ready=true;render();}catch(e){if(generation===epoch&&active){render();setTimeout(()=>{if(generation===epoch&&active&&!ready)void resubscribe();},3000);}}}
  function closeLocal(){if(!active&&!data)return;epoch++;roomWatch++;assets.clear();active=ready=false;chat.hidden=true;clearChat();if(sub!==null)void unsubscribe(sub).catch(()=>{});sub=null;data=null;actions.hidden=stage.hidden=true;document.body.classList.remove('telephone','telephone-submitted','telephone-roster-open','telephone-busy');$('telephone-roster-toggle').setAttribute('aria-expanded','false');delete document.body.dataset.telephoneTask;drawing().cancel();$('banner-word').parentElement.firstChild.textContent='Your word is: ';$('artist-instructions').lastElementChild.textContent='Remember: Letters are NOT allowed!';$('classic-player-count').parentElement.firstChild.textContent=classicRosterLabel;if('speechSynthesis' in window)speechSynthesis.cancel();onLeave();void onPresence(null);}
  async function leave(){if(!active)return;try{await saveText();if(ready&&data?.phase==='playing'&&data.task==='draw'&&estimatedHostNow()<data.deadline)await drawing().flushAll();if(data?.phase==='playing'&&data.task==='draw')savePresentation(data);if(active)await command('leave');}finally{closeLocal();}}
  function presence(){return active&&target?{host:target.host,room:target.room,title:data?.title||'telurphone',mode:'telurphone'}:null;}
  const timer=setInterval(()=>{if(active)updateClock();},100),heartbeat=setInterval(()=>{if(active&&ready&&!heartbeatWork)heartbeatWork=command('heartbeat',{textFlush:true,lineCount:data?.lines?.length||0,submitted:Number(!!data?.done)}).catch(()=>{}).finally(()=>heartbeatWork=null);},5000);
  return{start,create,open,watchHost,forgetHost,receive,command,leave,updateClock,refresh(){if(active)render();if(prefs().muted&&'speechSynthesis' in window)speechSynthesis.cancel();},pagehidePayload(){return active&&target?{action:'leave',...target,request:crypto.randomUUID(),token:data?.token||0,...profile()}:null;},get active(){return active;},get batchLimit(){return active&&data?.protocol===2?256:80;},get canSend(){return active&&ready&&data?.phase==='playing'&&data.task==='draw'&&!data.done;},get canDraw(){return active&&data?.phase==='playing'&&data.task==='draw'&&!data.done&&!data.closing&&closingKey!==canvasKey()&&!(busyJob?.kind==='drawing-submit'&&busyJob.token===data.token);},get room(){return presence();},get rooms(){const rows=new Map(sharedRooms.map(r=>[r.host+'/'+r.id,r]));for(const r of servers){const key=r.host+'/'+r.id;if(!rows.has(key))rows.set(key,{...r,mode:'telurphone',count:0,capacity:14,phase:'lobby'});}for(const [host,list] of directories){for(const key of rows.keys())if(key.startsWith(host+'/'))rows.delete(key);for(const r of list)rows.set(host+'/'+r.id,r);}const rooms=[...rows.values()];if(last&&!directories.has(last.host)&&!rooms.some(r=>r.host===last.host&&r.id===last.room))rooms.unshift({id:last.room,host:last.host,title:'Rejoin telurphone',mode:'telurphone',phase:'Rejoin',count:0,capacity:25});return rooms;},send(action,body){if(!active)return Promise.reject(Error('No telurphone room is open.'));return command(action,action==='draw'?{lines:body.lines.map(l=>UrSketchWire.pack(l)),...canvasDimensions()}:body);},drew(){bannerKey=canvasKey();$('artist-banner').hidden=true;},subscriptionLost(id){if(id===directorySub){directorySub=null;sharedRooms=[];onDirectory();clearTimeout(directoryRetry);directoryRetry=setTimeout(()=>void discover(),3000);return;}if(id===sub&&active){ready=false;void resubscribe();return;}for(const [ship,value]of directorySubs)if(value===id){directorySubs.delete(ship);directories.delete(ship);onDirectory();setTimeout(()=>void watchHost(ship),3000);}},async reconnect(){directoryGeneration++;clearTimeout(directoryRetry);directoryRetry=null;directoryWork=null;if(directorySub!==null)void unsubscribe(directorySub).catch(()=>{});directorySub=null;void discover();for(const [id]of pending)settle(id,Error('Connection restored. Check your last action before retrying.'));eventSub=null;eventsWork=null;await events();if(lastSub!==null)void unsubscribe(lastSub).catch(()=>{});lastSub=await subscribe('/last',packet=>{last=packet.last;if(last?.host)void watchHost(last.host);onDirectory();},self,true);const ships=[...directorySubs.keys()];for(const [ship,id]of directorySubs){if(id!==null)void unsubscribe(id).catch(()=>{});}directorySubs.clear();for(const ship of ships)void watchHost(ship);if(active)await resubscribe();},stop(){directoryGeneration++;clearTimeout(directoryRetry);if(directorySub!==null)void unsubscribe(directorySub).catch(()=>{});directorySub=null;assets.stop();for(const timer of directoryRetries.values())clearTimeout(timer);directoryRetries.clear();wantedHosts.clear();if(active&&'speechSynthesis' in window)speechSynthesis.cancel();clearInterval(timer);clearInterval(heartbeat);clearTimeout(textTimer);for(const [id]of pending)settle(id,Error('telurphone closed.'));}};
}

/* Record locally, review, then upload bounded chunks privately with the claim.
   Device voices synthesize on playback; they are not branded voice imitations. */
function createVoicemailAudio({container,text,canRecord,changed=()=>{},remaining=()=>120000}){
 const el=(tag,value)=>{const e=document.createElement(tag);if(value)e.textContent=value;return e;},panel=el('fieldset'),legend=el('legend','Voice guess'),mode=el('select'),record=el('button','● Record'),stop=el('button','■ Stop'),retake=el('button','↻ Retake'),player=el('audio'),voices=el('select'),preview=el('button','▶ Preview voice'),status=el('p');panel.className='voicemail-recorder';mode.setAttribute('aria-label','How to send your guess');for(const[value,label]of[['text','Text'],['recording','Recording'],['speech','Device voice']])mode.add(new Option(label,value));voices.setAttribute('aria-label','Device voice');player.controls=true;player.hidden=true;status.className='settings-note';status.setAttribute('role','status');const buttons=el('div');buttons.className='voicemail-recorder-buttons';for(const b of[record,stop,retake,preview])b.type='button';buttons.append(record,stop,retake);panel.append(legend,mode,buttons,player,voices,preview,status);container.before(panel);
 let recorder=null,stream=null,parts=[],clip=null,url=null,generation=0,limit=null,stopping=null;stop.disabled=true;retake.disabled=true;
 function listVoices(){const chosen=voices.value;voices.replaceChildren(new Option('System default',''));for(const v of window.speechSynthesis?.getVoices?.()||[])voices.add(new Option(v.name+' · '+v.lang,v.voiceURI));if([...voices.options].some(v=>v.value===chosen))voices.value=chosen;preview.disabled=!window.speechSynthesis;}
 listVoices();window.speechSynthesis?.addEventListener?.('voiceschanged',listVoices);
 function cleanup(){clearTimeout(limit);stream?.getTracks().forEach(t=>t.stop());stream=null;}
 function clear(){if(url)URL.revokeObjectURL(url);url=null;clip=null;player.removeAttribute('src');player.hidden=true;retake.disabled=true;}
 async function payload(){if(mode.value==='text')return null;if(mode.value==='speech'){const value=text.value.trim();if(!value)throw Error('Type your guess to preview or send it with a device voice.');const voice=window.speechSynthesis?.getVoices?.().find(v=>v.voiceURI===voices.value);return{mime:'speech',data:'',size:0,voice:voice?.name||'',lang:voice?.lang||'',text:value};}if(!clip)throw Error('Record and review your guess before choosing Done.');if(recorder?.state==='recording')throw Error('Stop recording before submitting.');const bytes=new Uint8Array(await clip.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));const data=btoa(binary);if(data.length>2000000)throw Error('This recording is too large. Record a shorter guess.');return{mime:clip.type,data,size:data.length,voice:'',lang:'',text:''};}
 function speak(descriptor){if(!window.speechSynthesis)throw Error('This device has no speech playback. Choose a recording or text.');speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(descriptor.text),available=speechSynthesis.getVoices(),voice=available.find(v=>v.name===descriptor.voice&&v.lang===descriptor.lang)||available.find(v=>v.lang===descriptor.lang);if(voice)utterance.voice=voice;if(descriptor.lang)utterance.lang=descriptor.lang;speechSynthesis.speak(utterance);}
 record.onclick=async()=>{if(!canRecord())return;const ticket=++generation;clear();status.textContent='Opening microphone…';record.disabled=true;
  try{if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('Recording is unavailable. Type your guess and choose a device voice instead.');const input=await navigator.mediaDevices.getUserMedia({audio:true});if(ticket!==generation||!canRecord()){input.getTracks().forEach(t=>t.stop());return;}stream=input;const mime=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t));recorder=new MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),audioBitsPerSecond:32000});parts=[];mode.value='recording';recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};stopping=new Promise(resolve=>{recorder.onstop=()=>{cleanup();if(ticket===generation){clip=new Blob(parts,{type:(recorder.mimeType||mime||'audio/webm').split(';')[0]});url=URL.createObjectURL(clip);player.src=url;player.hidden=false;retake.disabled=false;status.textContent='Review your recording before choosing Done.';record.disabled=false;stop.disabled=true;changed();}resolve();};});recorder.onerror=()=>{cleanup();status.textContent='Recording failed. Try again or choose a device voice.';};recorder.start();stop.disabled=false;status.textContent='Recording… (up to two minutes)';limit=setTimeout(()=>{if(recorder?.state==='recording')recorder.stop();},Math.max(1000,Math.min(120000,remaining())));
  }catch(e){cleanup();status.textContent=e.message||'Microphone unavailable. Choose a device voice.';record.disabled=false;}
 };
 stop.onclick=()=>{if(recorder?.state==='recording')recorder.stop();};retake.onclick=()=>{clear();record.click();};mode.onchange=voices.onchange=()=>{if(voices===document.activeElement)mode.value='speech';changed();};preview.onclick=()=>{try{mode.value='speech';speak({text:text.value.trim(),voice:speechSynthesis.getVoices().find(v=>v.voiceURI===voices.value)?.name||'',lang:speechSynthesis.getVoices().find(v=>v.voiceURI===voices.value)?.lang||''});}catch(e){status.textContent=e.message;}};
 return{panel,payload,speak,render(show){panel.hidden=!show;record.disabled=!canRecord()||recorder?.state==='recording';},async stop(){if(recorder?.state==='recording'){recorder.stop();await stopping;}},reset(){generation++;if(recorder?.state==='recording')recorder.stop();cleanup();clear();mode.value='text';record.disabled=false;stop.disabled=true;status.textContent='Record your guess, or type it and choose a device voice. Available voices depend on this device.';},restore(descriptor,blob){clear();if(!descriptor)return;if(descriptor.mime==='speech'){mode.value='speech';if(!text.value)text.value=descriptor.text;const voice=[...voices.options].find(v=>v.textContent.startsWith(descriptor.voice+' ·'));if(voice)voices.value=voice.value;}else if(blob){mode.value='recording';clip=blob;url=URL.createObjectURL(blob);player.src=url;player.hidden=false;retake.disabled=false;}},destroy(){this.reset();window.speechSynthesis?.removeEventListener?.('voiceschanged',listVoices);panel.remove();}};
}

/* Asynchronous telephone: host-confirmed claims, private assets, Groups turn notifications. */
function createVoicemail({self,host,subscribe,unsubscribe,perform,profile,drawing,audio,notify,fit,beforeOpen,onLeave,onPresence,archive,inspect=()=>{},creation=null}){
 const byId=id=>document.getElementById(id),node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
 const {stage,actions,$}=createTelephoneScreens({prefix:'voicemail',surface:byId('canvas').parentElement,toolbar:byId('game').querySelector('.studio')});
 let active=false,data=null,target=null,sub=null,eventSub=null,eventsWork=null,eventsEpoch=0,epoch=0,transportReady=false,hydrating=null,hydrated='',previous=null,ownLines=[],busy=false,textDirty=false,textWork=null,textTimer=null,bannerKey='',anchor={host:0,mono:0},browserOpen=false,albumEpoch=0,albumCursor=0,albumAuto=null;
 const pending=new Map(),pages=new Map(),pageSubs=new Map(),blobUrls=new Set(),archived=new Set();let browserEpoch=0,previewJobs=0,previewQueue=[],total=0;
 const boardKey=()=>`voicemail/${target?.room}/${data?.token}`;
 const estimatedNow=()=>anchor.host+Math.max(0,performance.now()-anchor.mono);
 let localClock=null,clockStarted=0,paused=false,streamConnected=false,newClaimNonce='',lastCheckpoint=0,clockExpirySent=false,retryThreadTimer=null,checkpointTimer=null;const backedUp=new Set();
 const remaining=()=>localClock?Math.max(0,localClock.left-(paused?0:performance.now()-clockStarted)):0;
 const owns=()=>active&&data?.ownClaim&&transportReady&&!!localClock&&!paused&&remaining()>0&&(!data.claimUntil||estimatedNow()<data.claimUntil);
 const clockKey=()=>'ursketch.voicemail-clocks.v1',clockId=()=>`${target?.room}/${data?.nonce}`;
 function diagnostic(event,detail=''){window.UrSketchRoomDiagnostics?.({event,host,room:target?.room,detail});}
 function clockRecords(){try{const value=JSON.parse(UrSketchStore.getItem(clockKey())||'{}');return value&&typeof value==='object'&&!Array.isArray(value)?value:{};}catch{return{};}}
 function saveClock(){if(!localClock||!data?.ownClaim)return;const record={nonce:data.nonce,left:remaining(),paused,at:Date.now(),until:data.claimUntil||0},records=clockRecords();records[clockId()]=record;const kept=Object.entries(records).filter(([,r])=>!r.until||r.until>Date.now()).sort((a,b)=>b[1].at-a[1].at).slice(0,10);try{UrSketchStore.setItem(clockKey(),JSON.stringify(Object.fromEntries(kept)));}catch{}return record;}
 function forgetClock(room,nonce){const records=clockRecords();delete records[`${room}/${nonce}`];try{UrSketchStore.setItem(clockKey(),JSON.stringify(records));}catch{}}
 function checkpointPayload(){const saved=saveClock();if(!saved)return null;const lines=data.task==='draw'?(drawing().snapshot?.()||ownLines.map(l=>UrSketchWire.unpack(l))):[],pending=lines.filter(l=>!backedUp.has(l.id)).map(l=>UrSketchWire.pack(l));return{action:'checkpoint',host,room:target.room,nonce:data.nonce,remaining:Math.ceil(saved.left),paused, text:$('text').value,pending};}
 async function checkpoint(){const packet=checkpointPayload();if(!packet)return;await perform(packet);for(const l of packet.pending)backedUp.add(l[10]);lastCheckpoint=Date.now();}
 function pause(){if(!localClock||paused)return;localClock.left=remaining();paused=true;void recorder.stop();saveClock();void checkpoint().catch(()=>{});render();}
 async function loadBackup(){let first=null,lines=[],from=0;do{const packet=await one(`/checkpoint/${target.room}/${data.nonce}/${from}`,self);if(!packet||packet.kind!=='voicemail-checkpoint')return null;first ||= packet;if(packet.from!==from||packet.count>40000||!Array.isArray(packet.lines))throw Error('Local drawing checkpoint is incomplete.');lines.push(...packet.lines);from+=packet.lines.length;if(from<packet.count&&!packet.lines.length)throw Error('Local drawing checkpoint stopped.');if(from>=packet.count)break;}while(true);return{...first,lines};}
 async function startClock(backup){let saved=null;try{saved=clockRecords()[clockId()];}catch{}const found=backup?.found;localClock={left:found?backup.remaining:saved?.nonce===data.nonce?saved.left:data.duration*1000};paused=newClaimNonce!==data.nonce;clockStarted=performance.now();clockExpirySent=false;if(!paused)newClaimNonce='';saveClock();void checkpoint().catch(()=>{});}

 const attempt=work=>Promise.resolve().then(work).catch(e=>notify(e.message||String(e)));
 function settle(request,error){const job=pending.get(request);if(!job)return;clearTimeout(job.timer);pending.delete(request);error?job.reject(error):job.resolve();}
 async function events(){if(eventSub!==null)return;if(eventsWork)return eventsWork;const generation=eventsEpoch;const job=subscribe('/events',packet=>{if(generation===eventsEpoch&&packet.kind==='voicemail-ack')settle(packet.request,packet.ok?null:Error('Voicemail could not accept that action. The turn may already be claimed, expired, or unavailable to you.'));},self,true).then(id=>{if(generation!==eventsEpoch){void unsubscribe(id).catch(()=>{});return;}eventSub=id;}).finally(()=>{if(eventsWork===job)eventsWork=null;});eventsWork=job;return job;}
 async function command(action,extra={},room=target?.room){await events();const request=crypto.randomUUID();return new Promise((resolve,reject)=>{const timer=setTimeout(()=>settle(request,Error('The Voicemail host has not confirmed this action yet. Check the thread before retrying.')),60000);pending.set(request,{resolve,reject,timer,action,room});void perform({action,host,room,request,nonce:data?.nonce||'',...profile(),...extra}).catch(e=>settle(request,e));});}
 async function one(path,ship=host){let packet;const id=await subscribe(path,value=>{packet=value;return true;},ship,true);await unsubscribe(id).catch(()=>{});return packet;}
 async function fetchAsset(pathFor,{loaded=false,generation=epoch,nonce=data?.nonce,hash=data?.hash}={}){
  let from=0,count=null,entry=null,lines=[];
  do{if(generation!==epoch)throw Error('The Voicemail turn changed.');const packet=await one(pathFor(from));if(packet.kind!=='voicemail-asset'||packet.from!==from||!Number.isInteger(packet.count)||packet.count<from||packet.count>40000||!Array.isArray(packet.lines)||packet.lines.length>320)throw Error('The drawing transfer was incomplete. Reopen the thread to retry.');if(count!==null&&count!==packet.count)throw Error('The drawing changed while loading.');count=packet.count;entry=packet.entry;lines.push(...packet.lines);from+=packet.lines.length;if(from>count||from<count&&!packet.lines.length)throw Error('The drawing transfer stopped before completion.');if(loaded)await command('loaded',{nonce,hash,upto:from});}while(from<count);
  return{...entry,lines};
 }
 function ownAsset(nonce,kind,from){return `/asset/${target.room}/${self}/${nonce}/${kind}/${from}`;}
 async function hydrate(){
  if(!active||!data?.ownClaim)return;const key=boardKey()+'/'+data.nonce;if(hydrated===key||hydrating?.key===key)return;const generation=epoch,nonce=data.nonce,token=data.token,hash=data.hash,job={key};hydrating=job;transportReady=false;render();
  try{
   previous=data.completed?await fetchAsset(from=>ownAsset(nonce,'previous',from),{loaded:true,generation,nonce,hash}):null;
   if(generation!==epoch||!data?.ownClaim||nonce!==data.nonce||token!==data.token)return;
   const backup=await loadBackup().catch(()=>null);
   if(data.draftCount){const draft=await fetchAsset(from=>ownAsset(nonce,'draft',from),{generation,nonce});ownLines=draft.lines;}else ownLines=[];
   if(data.task==='describe'&&previous){const source=await UrSketchArchive.snapshot(previous),image=$('scene'),old=image.dataset.url;if(old){URL.revokeObjectURL(old);blobUrls.delete(old);}const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));blobUrls.add(url);image.dataset.url=url;image.src=url;await image.decode();}
   if(generation!==epoch||!data?.ownClaim||nonce!==data.nonce)return;
   if(data.task==='draw'){drawing().beginTurn();drawing().render(ownLines.map(l=>UrSketchWire.unpack(l)),boardKey());if(backup?.found)drawing().restorePending?.(backup.lines.map(l=>UrSketchWire.unpack(l)));}else if(backup?.found){$('text').value=backup.text||$('text').value;textDirty=$('text').value!==(data.text||'');}
   await prepareAudio();
   // Reserve at the host; the elapsed turn timer is local and can be paused.
   await command('ready',{nonce});if(generation!==epoch||!data?.ownClaim||nonce!==data.nonce)return;hydrated=key;transportReady=true;await startClock(backup);if(data.task==='draw')void audio()?.play('YourTurnToDraw');render();if(data.task!=='draw')$('text').focus({preventScroll:true});
  }catch(e){if(generation===epoch){diagnostic('Voicemail private turn loading delayed',e.message);clearTimeout(retryThreadTimer);retryThreadTimer=setTimeout(()=>{if(active&&generation===epoch)void hydrate();},5000);}}finally{if(hydrating===job){hydrating=null;if(active)render();}}
 }
 function receive(packet){
  if(packet.kind==='voicemail-deleted'){notify('This Voicemail thread was deleted.');closeLocal();void showBrowser();return true;}
  if(packet.kind==='voicemail-ink'){
   if(packet.nonce!==data?.nonce||packet.token!==data?.token)return true;if(packet.count<=ownLines.length)return true;
   if(packet.from!==ownLines.length){void reloadInk();return true;}ownLines.push(...packet.lines);if(owns())drawing().render(ownLines.map(l=>UrSketchWire.unpack(l)),boardKey());return true;
  }
  if(packet.kind==='voicemail-reload'){if(packet.nonce===data?.nonce)void reloadInk();return true;}
  if(packet.kind!=='voicemail-thread')return false;
  if(data?.revision&&BigInt(String(packet.revision).replaceAll('.',''))<BigInt(String(data.revision).replaceAll('.','')))return false;
  const old=data,changed=!old||old.token!==packet.token;data=packet;anchor={host:packet.hostNow,mono:performance.now()};
  if(changed){lastAudioKey='';localClock=null;paused=false;backedUp.clear();recorder.reset();transportReady=false;hydrated='';previous=null;ownLines=[];bannerKey='';drawing().interrupt();drawing().render([],boardKey());$('text').value=packet.text||'';textDirty=false;clearTimeout(textTimer);textTimer=null;}
  if(!data.ownClaim){transportReady=false;for(const [id,job]of pending)if(job.action==='done'&&job.room===target.room&&data.used)settle(id);}
  if(!data.players?.some(p=>p.ship===self)&&!data.admin&&!data.ended){notify('The creator removed you from this Voicemail thread.');closeLocal();return true;}
  render();if(data.ownClaim)void hydrate();return true;
 }
 const recorder=createVoicemailAudio({container:$('text-label'),text:$('text'),canRecord:()=>owns()&&!busy,remaining,changed(){void saveAudioDraft().catch(e=>diagnostic('Voicemail audio draft delayed',e.message));}}),previousAudio=node('audio','voicemail-prompt-audio');previousAudio.controls=true;previousAudio.hidden=true;byId('artist-secret').append(previousAudio);
 const speakPrompt=node('button','voicemail-speak-prompt','▶ Play voice prompt');speakPrompt.type='button';speakPrompt.hidden=true;byId('artist-secret').append(speakPrompt);
 let audioWork=null,lastAudioKey='';
 async function uploadAudio(clip){const room=target.room,nonce=data.nonce,upload=crypto.randomUUID();for(let offset=0;offset<Math.max(1,clip.size);offset+=32000)await command('audio',{...clip,nonce,upload,data:clip.data.slice(offset,offset+32000),offset},room);}
 async function saveAudioDraft(){if(audioWork)await audioWork;if(!data?.ownClaim||data.task!=='describe')return;const clip=await recorder.payload(),key=JSON.stringify(clip);if(key===lastAudioKey)return;const work=clip?uploadAudio(clip):command('clear-audio');audioWork=work;try{await work;lastAudioKey=key;}finally{if(audioWork===work)audioWork=null;}}

 async function audioBlob(descriptor,pathFor){if(descriptor.mime==='speech')return null;let from=0,parts=[];do{const packet=await one(pathFor(from));if(packet.kind!=='voicemail-audio'||packet.from!==from||packet.count!==descriptor.size||typeof packet.data!=='string'||packet.data.length>32000)throw Error('Audio transfer incomplete. Retry the turn.');parts.push(packet.data);from+=packet.data.length;if(from<descriptor.size&&!packet.data.length)throw Error('Audio transfer stopped.');}while(from<descriptor.size);const raw=atob(parts.join(''));return new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))],{type:descriptor.mime});}
 async function prepareAudio(backup){if(data.audio?.complete!==false&&data.audio){const blob=await audioBlob(data.audio,from=>`/audio/${target.room}/${self}/${data.nonce}/draft/${from}`);recorder.restore(data.audio,blob);}previousAudio.hidden=speakPrompt.hidden=true;if(previous?.audio){if(previous.audio.mime==='speech'){speakPrompt.hidden=false;speakPrompt.onclick=()=>recorder.speak(previous.audio);}else{const blob=await audioBlob(previous.audio,from=>`/audio/${target.room}/${self}/${data.nonce}/previous/${from}`);const url=URL.createObjectURL(blob);blobUrls.add(url);previousAudio.src=url;previousAudio.hidden=false;}}}
 const onPageHide=()=>{if(active)pause();},onVisibility=()=>{if(document.hidden&&active)pause();};window.addEventListener('pagehide',onPageHide);document.addEventListener('visibilitychange',onVisibility);
 let inkReload=null;
 async function reloadInk(){if(inkReload||!data?.ownClaim)return inkReload;const generation=epoch,nonce=data.nonce;const job=fetchAsset(from=>ownAsset(nonce,'draft',from),{generation,nonce}).then(entry=>{if(generation===epoch&&data?.nonce===nonce){ownLines=entry.lines;if(owns())drawing().render(ownLines.map(l=>UrSketchWire.unpack(l)),boardKey());}}).catch(e=>notify(e.message)).finally(()=>{if(inkReload===job)inkReload=null;});inkReload=job;return job;}
 async function open(room,{readOnly=false,claim=false}={}){
  if(active&&target?.room===(room.room||room.id))return;if(active)await leave();await beforeOpen();hideBrowser();const generation=++epoch;target={host,room:room.room||room.id};data=null;transportReady=false;hydrated='';previous=null;ownLines=[];await events();if(!readOnly)await command('join',{},target.room);const id=await subscribe(`/thread/${target.room}/${self}`,packet=>generation===epoch?receive(packet):false,host,true);if(generation!==epoch){void unsubscribe(id);return;}sub=id;streamConnected=true;active=true;audio()?.activate();document.body.classList.add('playing','telephone','voicemail');document.body.classList.remove('browsing','solo');byId('lobby').hidden=true;byId('game').hidden=false;actions.hidden=false;render();if(data?.ownClaim)void hydrate();await onPresence(presence());if(claim&&data?.canClaim)await claimTurn();
 }
 async function claimTurn(){if(!active||busy||!data?.canClaim)return;busy=true;render();try{newClaimNonce=crypto.randomUUID();await command('claim',{nonce:newClaimNonce});}finally{busy=false;render();}if(data?.ownClaim)await hydrate();}
 async function create(title,room,settings){await command('create',{title,...settings},room);return{host,room};}
 function roster(){const holder=byId('players');holder.replaceChildren();for(const person of data.players||[]){const row=node('li','telephone-player');row.classList.toggle('is-self',person.ship===self);const button=node('button','telephone-profile');button.append(createCharacter(person.avatar,{label:person.name}),node('span','',person.name+(person.host?' ♛':'')));button.onclick=()=>inspect({...person,score:0});row.append(button);if(person.used)row.append(node('small','','Played'));if(data.manage&&person.ship!==data.owner&&!['~sarhut','~tansyr-tilbus'].includes(person.ship)){const remove=node('button','voicemail-remove','Remove');remove.onclick=()=>{if(confirm('Remove '+person.name+' from this thread?'))void attempt(()=>command('remove',{player:person.ship}));};row.append(remove);}holder.append(row);}byId('classic-player-count').textContent=String(data.players?.length||0);byId('player-count').textContent=String(data.players?.length||0);}
 function render(){if(!active||!data)return;const drawingTurn=transportReady&&data.ownClaim&&data.task==='draw',working=data.ownClaim&&!data.ended,waiting=!working&&!data.ended,exhibit=data.ended;
  document.body.classList.toggle('is-artist',drawingTurn);document.body.classList.toggle('is-guesser',!drawingTurn);document.body.dataset.telephoneTask=exhibit?'exhibit':working?data.task:'lobby';
  byId('room-title').textContent=data.title;byId('room-host').textContent='Voicemail';byId('classic-round').textContent=`Voicemail · Round ${Math.min(data.rounds,data.completed+Number(!data.ended))} of ${data.rounds} in ${data.title}`;byId('round').textContent=`Round ${Math.min(data.rounds,data.completed+1)} / ${data.rounds}`;byId('phase-label').textContent=data.ended?'Album reveal':working?transportReady?'Your turn':'Receiving your private turn…':data.claiming?'Another player is taking their turn':data.used?'You have completed your turn':'Next turn available';
  byId('artist-secret').hidden=!drawingTurn;byId('word').textContent=previous?.audio?'Voice prompt':previous?.text||'';byId('word').title=byId('word').textContent;byId('studio-toolbar').hidden=byId('tools').hidden=!drawingTurn;byId('round-controls').hidden=byId('hint-display').hidden=byId('game-finale').hidden=byId('solo-controls').hidden=byId('solo-word-area').hidden=true;
  stage.hidden=drawingTurn;$('lobby').hidden=!waiting;$('normal').hidden=false;for(const tab of stage.querySelectorAll('.telephone-tabs'))tab.hidden=true;$('settings').hidden=true;$('writing').hidden=!working||data.task==='draw';$('exhibit').hidden=!exhibit;
  $('heading').textContent=exhibit?'Voicemail album':waiting?'Voicemail':data.task==='write'?'Write the initial prompt':data.task==='describe'?'Guess the prompt':'Receiving your drawing turn';$('instruction').textContent=waiting?'Each player completes one turn. Claim the next turn when you are ready.':working?'Your claim is reserved for one hour. Closing this page pauses your local turn timer. Resume when you return.':'';
  const explanation=$('normal').querySelector('.telephone-explanation');if(!explanation.dataset.voicemail){explanation.dataset.voicemail='true';explanation.replaceChildren(node('p','','One thread. A new interpretation at every turn.'),node('p','','Write a prompt, draw the previous prompt, or guess the prompt behind the previous drawing. Only the player who claims the turn receives that material.'));}
  $('write-time').textContent=data.writeSeconds;$('draw-time').textContent=data.drawSeconds;$('describe-time').textContent=data.describeSeconds;
  $('text').disabled=!owns()||busy;$('text').placeholder=data.task==='write'?'Write something fun to draw':'Describe only the drawing you see';$('text-label').textContent=data.task==='write'?'Initial prompt':'Your guess';$('scene').hidden=data.task!=='describe'||!transportReady;$('drawing-loading').hidden=!working||transportReady;$('drawing-loading').textContent='Receiving and preparing your private turn…';$('text-status').textContent=textDirty?'Saving draft…':'Your draft is saved to the Voicemail host. It is submitted only when you choose Done.';
  byId('artist-banner').hidden=!drawingTurn||bannerKey===boardKey();for(const id of ['host-start','guest-wait','auto-wait','free-draw-note'])byId(id).hidden=true;byId('artist-instructions').hidden=!drawingTurn;byId('banner-word').parentElement.firstChild.textContent='Your sentence is: ';byId('banner-word').textContent=previous?.audio?'Listen to the voice prompt above':previous?.text||'';byId('artist-instructions').lastElementChild.textContent='Draw the sentence. Keep it a surprise!';
  $('done').hidden=exhibit||waiting&&!data.canClaim;$('done').textContent=waiting?'Claim turn':paused?'Resume':'Done';$('done').disabled=busy||working&&!owns()&&!paused;for(const name of ['continue','back','redo','download','edit'])$(name).hidden=true;$('progress').textContent=`${data.completed}/${data.rounds} turns complete`;
  recorder.render(working&&data.task==='describe');releaseButton.hidden=!working;releaseButton.disabled=busy;endButton.hidden=!data.manage||data.ended;roster();renderAdmin();updateClock();if(exhibit)void showAlbum();fit();
 }
 const releaseButton=node('button','voicemail-release','Release turn'),endButton=node('button','voicemail-end','End thread');for(const b of [releaseButton,endButton]){b.type='button';actions.prepend(b);}
 releaseButton.onclick=()=>{if(confirm('Release this turn without submitting your work?'))void attempt(()=>command('release'));};endButton.onclick=()=>{if(confirm('End this Voicemail thread and reveal the album?'))void attempt(()=>command('end'));};
 async function saveText(){clearTimeout(textTimer);textTimer=null;if(textWork){await textWork;if(textDirty)return saveText();return;}if(!textDirty||!owns()||data.task==='draw')return;const nonce=data.nonce,text=$('text').value;textDirty=false;const job=command('text',{nonce,text}).catch(e=>{textDirty=true;throw e;}).finally(()=>{if(textWork===job)textWork=null;});textWork=job;await job;if(textDirty&&owns())await saveText();}
 $('text').addEventListener('input',()=>{$('text').value=$('text').value.replace(/[\r\n\t]/g,' ');textDirty=true;clearTimeout(textTimer);textTimer=setTimeout(()=>void attempt(saveText),500);});
 $('text').addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();$('done').click();}});
 function titleSimilarity(title,prompt){const pattern=title.toLowerCase().replace(/[^a-z0-9\u0080-\uffff]/g,''),input=prompt.toLowerCase().replace(/[^a-z0-9\u0080-\uffff]/g,'');if(!pattern)return false;let row=Array.from({length:pattern.length+1},(_,i)=>i),best=pattern.length;for(const char of input){const next=[0];for(let i=1;i<=pattern.length;i++)next[i]=Math.min(row[i]+1,next[i-1]+1,row[i-1]+Number(pattern[i-1]!==char));best=Math.min(best,next[pattern.length]);row=next;}return(pattern.length-best)/pattern.length>=.9;}
 $('done').onclick=()=>void attempt(async()=>{if(busy)return;if(data.canClaim)return claimTurn();if(paused&&transportReady&&data.ownClaim){if(data.claimUntil&&estimatedNow()>=data.claimUntil)throw Error('This claim’s one-hour reservation has ended. Reopen the thread.');paused=false;clockStarted=performance.now();saveClock();void checkpoint().catch(()=>{});render();return;}if(!owns())return;const turn={...data,promptText:previous?.text||''},key=boardKey();if(turn.task==='write'&&titleSimilarity(turn.title,$('text').value))throw Error('The initial prompt and thread name are at least 90% alike. Please make them different.');busy=true;render();try{let saved;if(turn.task==='draw'){await drawing().flushAll();saved=drawing().snapshot();}else{await recorder.stop();const clip=data.task==='describe'?await recorder.payload():null;if(!clip&&!$('text').value.trim())throw Error('Enter a prompt or record your guess before choosing Done.');await saveAudioDraft();await saveText();}await command('done',{nonce:turn.nonce});forgetClock(target.room,turn.nonce);void perform({action:'forget-checkpoint',room:target.room,host,nonce:turn.nonce}).catch(()=>{});if(saved?.length&&!archived.has(key)){archived.add(key);const p=profile(),rect=byId('canvas').getBoundingClientRect();void archive({action:'local-capture',entry:{id:'vm-'+target.room+'-'+self,host:self,room:target.room,roomHost:host,sourceRoom:target.room,title:turn.title,at:Date.now(),round:turn.completed+1,rounds:turn.rounds,artist:self,name:p.name||self,answer:turn.promptText||turn.title,kind:'voicemail',width:Math.round(rect.width)||1000,height:Math.round(rect.height)||700,theme:document.body.dataset.theme||'classic',lines:saved,players:turn.players,guesses:[],captureVersion:3}}).catch(()=>{archived.delete(key);notify('Your drawing was submitted, but your ship could not save the local drawing.');});}}finally{busy=false;render();}});
 function updateClock(){if(!active||!data)return;const running=data.ownClaim&&transportReady&&!!localClock,ms=running?remaining():0,dial=byId('timer-dial');dial.classList.toggle('blank',!running);dial.classList.toggle('inactive',!running||paused);dial.classList.toggle('urgent',running&&!paused&&ms<=20000);dial.style.setProperty('--sweep',`${Math.min(1,ms/(data.duration*1000))*360}deg`);dial.setAttribute('aria-valuemax',data.duration);dial.setAttribute('aria-valuenow',Math.ceil(ms/1000));byId('timer-label').textContent=running?`${Math.ceil(ms/1000)} seconds remaining${paused?' · Paused':''}`:'';if(running&&!paused&&!ms&&!clockExpirySent){clockExpirySent=true;void recorder.stop();drawing().syncControls();void command('release').catch(e=>diagnostic('Voicemail timer release delayed',e.message));}if(running&&!paused&&Date.now()-lastCheckpoint>15000){lastCheckpoint=Date.now();void checkpoint().catch(()=>{});}}
 $('roster-toggle').onclick=()=>{const open=document.body.classList.toggle('telephone-roster-open');$('roster-toggle').setAttribute('aria-expanded',String(open));};
 const timer=setInterval(updateClock,100);
 let albumKey='',albumBusy=null;const albumCache=new Map();
 async function showAlbum(){if(!data?.ended)return;const key=target.room+'/'+data.token;if(albumKey===key)return;albumKey=key;albumEpoch++;albumCursor=0;$('thread').replaceChildren();$('exhibit-settings').hidden=false;$('album-end').hidden=false;$('album-end').textContent=`${data.completed} contributions`;await revealEntry();}
 async function revealEntry(){if(albumBusy||!data?.ended||albumCursor>=data.completed)return;const generation=epoch,albumGeneration=albumEpoch,index=albumReverse?data.completed-1-albumCursor:albumCursor,id=target.room;albumBusy=true;try{let entry=albumCache.get(id+'/'+index);if(!entry){entry=await fetchAsset(from=>`/album/${id}/${self}/${index}/${from}`,{generation});albumCache.set(id+'/'+index,entry);if(albumCache.size>50)albumCache.delete(albumCache.keys().next().value);}if(generation!==epoch||albumGeneration!==albumEpoch)return;const card=createTelephoneAlbumCard(entry,{replay:(canvas,lines)=>{const c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,1000,700);for(const line of lines)c&&UrSketchArt.paint(c,UrSketchWire.unpack(line));}});if(entry.audio){if(entry.audio.mime==='speech'){const play=node('button','','▶ Play voice guess');play.type='button';play.onclick=()=>recorder.speak(entry.audio);card.append(play);if(albumVoice)recorder.speak(entry.audio);}else{const blob=await audioBlob(entry.audio,from=>`/audio-album/${id}/${self}/${index}/${from}`);if(generation!==epoch)return;const url=URL.createObjectURL(blob);blobUrls.add(url);const player=node('audio');player.controls=true;player.src=url;card.append(player);if(albumVoice)void player.play().catch(()=>{});}}$('thread').append(card);albumCursor++;if(albumVoice&&!entry.audio&&entry.kind==='text'&&'speechSynthesis'in window){const speech=new SpeechSynthesisUtterance(entry.text);speech.volume=Math.min(1,(getAudioPrefs().volume??70)/100*(getAudioPrefs().eventsVolume??100)/100);if(!getAudioPrefs().muted)speechSynthesis.speak(speech);}albumNext.hidden=albumCursor>=data.completed;if(albumCursor>=data.completed)clearInterval(albumAuto);}finally{albumBusy=false;}}
 let albumReverse=false,albumVoice=false,getAudioPrefs=()=>({});const albumNext=node('button','voicemail-album-next','Next contribution');$('exhibit').append(albumNext);albumNext.onclick=()=>void attempt(revealEntry);
 $('exhibit-settings').onsubmit=event=>{event.preventDefault();clearInterval(albumAuto);albumEpoch++;albumCursor=0;$('thread').replaceChildren();const form=event.currentTarget;albumReverse=form.elements.reverse.value==='true';albumVoice=form.elements.voice.value==='true';void attempt(revealEntry);if(form.elements.automatic.value==='true')albumAuto=setInterval(()=>void attempt(revealEntry),6000);};
 function presence(){return active&&target?{host,room:target.room,title:data?.title||'Voicemail',mode:'voicemail'}:null;}
 function closeLocal(){clearTimeout(checkpointTimer);clearTimeout(retryThreadTimer);recorder.reset();previousAudio.hidden=true;epoch++;albumEpoch++;clearInterval(albumAuto);clearTimeout(textTimer);if(sub!==null)void unsubscribe(sub).catch(()=>{});sub=null;active=false;transportReady=false;hydrated='';hydrating=null;data=null;actions.hidden=stage.hidden=true;document.body.classList.remove('voicemail','telephone','telephone-busy','telephone-roster-open');delete document.body.dataset.telephoneTask;drawing().cancel();byId('banner-word').parentElement.firstChild.textContent='Your word is: ';byId('artist-instructions').lastElementChild.textContent='Remember: Letters are NOT allowed!';if('speechSynthesis'in window)speechSynthesis.cancel();onLeave();void onPresence(null);}
 async function leave(){if(!active)return;await recorder.stop();pause();await checkpoint().catch(()=>{});closeLocal();}
 let creatingView=false;const creationScreens=createTelephoneScreens({prefix:'voicemail-create',surface:byId('canvas').parentElement,toolbar:byId('game').querySelector('.studio')}),creationForm=byId('create-form'),creationHome=creationForm.parentElement;
 async function showCreate(){if(active)await leave();await beforeOpen();hideBrowser();configureCreate(true);creatingView=true;creationScreens.$('heading').textContent='Create a Voicemail thread';creationScreens.$('instruction').textContent='Name your thread and choose its settings.';creationScreens.$('lobby').replaceChildren(creationForm);creationScreens.$('writing').hidden=creationScreens.$('exhibit').hidden=true;creationScreens.stage.hidden=false;creationScreens.actions.hidden=true;document.body.classList.add('playing','telephone','voicemail','voicemail-creating');document.body.classList.remove('browsing');byId('lobby').hidden=true;byId('game').hidden=false;byId('studio-toolbar').hidden=byId('tools').hidden=true;byId('artist-banner').hidden=true;byId('artist-secret').hidden=true;byId('classic-round').textContent='Create a Voicemail thread';byId('players').replaceChildren();byId('timer-dial').classList.add('blank');fit();creationForm.elements.title.focus();}
 function closeCreate(returnToBrowser=true){if(!creatingView)return;creatingView=false;creationHome.append(creationForm);creationScreens.stage.hidden=true;document.body.classList.remove('playing','telephone','voicemail','voicemail-creating');onLeave();if(returnToBrowser)void showBrowser();}
 // Finder-sized, Gallery-styled browser. Unfinished chains expose only sealed covers.
 const browser=node('section','voicemail-browser');browser.id='voicemail-browser';browser.hidden=true;const browserHeading=node('div','voicemail-browser-heading'),back=node('button','','Back to servers'),heading=node('h2','','Voicemail'),browserStatus=node('p','voicemail-browser-status'),grid=node('div','voicemail-grid'),more=node('button','','Load more');grid.setAttribute('aria-label','Voicemail threads');const newRoom=node('button','voicemail-new-room','New room');newRoom.type='button';newRoom.onclick=()=>byId('create-open').click();const browserButtons=node('div','voicemail-browser-buttons');browserButtons.append(newRoom,back);browserHeading.append(heading,browserButtons);browser.append(browserHeading,browserStatus,grid,more);byId('lobby').append(browser);back.onclick=hideBrowser;more.onclick=()=>void attempt(()=>watchPage(pages.size*40));
 const previewObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const item of entries){if(!item.isIntersecting)continue;previewObserver.unobserve(item.target);previewQueue.push(item.target);pumpPreviews();}}):null;
 function card(meta){const card=node('article','voicemail-card'),cover=node('button','voicemail-cover');cover.type='button';cover.setAttribute('aria-label',(meta.ended?'View album: ':'Open thread: ')+meta.title);cover.append(createCharacter(meta.avatar,{label:meta.name}),node('span','voicemail-seal',meta.ended?'Completed album':'Sealed thread'));cover.onclick=()=>void attempt(()=>open({room:meta.id},{readOnly:meta.ended}));const title=node('strong','voicemail-card-title',meta.title);title.title=meta.title;const owner=node('span','voicemail-card-host','Host: '+(meta.name||meta.creator));owner.title=meta.creator;const round=node('div','voicemail-card-round'),activity=node('span','voicemail-activity');activity.hidden=!meta.active;activity.setAttribute('aria-label',meta.task==='draw'?'Someone is drawing':'Someone is guessing what the drawing was');activity.title=meta.task==='draw'?'Someone is drawing':'Someone is guessing what the drawing was';activity.innerHTML=meta.task==='draw'?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 17 13-13 3 3-13 13-4 1zM15 6l3 3"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h2m2 0h2m2 0h2m2 0h2M5 12h2m2 0h2m2 0h2m2 0h2M7 16h10"/></svg>';for(let i=0;i<3;i++)activity.append(node('i','','•'));round.append(node('span','',`Round: ${meta.round}/${meta.rounds}`),activity);const join=node('button','voicemail-join',meta.full?'Game full':'Join game');join.type='button';join.disabled=meta.full;join.onclick=()=>void attempt(()=>open({room:meta.id}));card.append(cover,title,owner,round,join);if(meta.ended&&Number.isInteger(meta.preview)){card.voicemailMeta=meta;previewObserver?.observe(card);}return card;}
 function renderBrowser(){if(!browserOpen)return;const scroll=browser.scrollTop;grid.replaceChildren();const list=[...pages.entries()].sort((a,b)=>a[0]-b[0]).flatMap(([,p])=>p.threads||[]);for(const meta of list)grid.append(card(meta));browserStatus.textContent=list.length?'':'No Voicemail threads yet. Choose Create Room to start one.';more.hidden=list.length>=total;browser.scrollTop=scroll;renderAdmin();}
 async function pumpPreviews(){while(previewJobs<2&&previewQueue.length){const card=previewQueue.shift();if(!card.isConnected)continue;previewJobs++;const meta=card.voicemailMeta;void fetchAsset(from=>`/album/${meta.id}/${self}/${meta.preview}/${from}`,{generation:epoch}).then(UrSketchArchive.snapshot).then(source=>{if(!card.isConnected)return;const image=node('img');image.alt='Completed drawing from '+meta.title;const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));blobUrls.add(url);image.onload=()=>{URL.revokeObjectURL(url);blobUrls.delete(url);};image.src=url;card.querySelector('.voicemail-cover').replaceChildren(image);}).catch(()=>{}).finally(()=>{previewJobs--;pumpPreviews();});}}
 async function watchPage(offset){if(pageSubs.has(offset))return;const generation=browserEpoch;pageSubs.set(offset,null);try{const id=await subscribe(`/browser/${offset}`,packet=>{if(packet.kind!=='voicemail-browser'||generation!==browserEpoch)return false;pages.set(offset,packet);total=packet.total;renderBrowser();renderAdmin();return true;},host,true);if(generation!==browserEpoch){void unsubscribe(id);return;}pageSubs.set(offset,id);}catch(e){pageSubs.delete(offset);throw e;}}
 async function showBrowser(){if(active)await leave();browserOpen=true;browser.hidden=false;document.body.classList.add('voicemail-browsing');hideFeed();try{await watchPage(0);}catch(e){browserStatus.textContent='Voicemail could not reach its host. '+e.message;}}
 function hideFeed(){byId('global-chat-form').hidden=true;}
 function hideBrowser(){browserOpen=false;browser.hidden=true;browserEpoch++;for(const id of pageSubs.values())if(id!==null)void unsubscribe(id).catch(()=>{});pageSubs.clear();pages.clear();previewQueue=[];previewObserver?.disconnect();document.body.classList.remove('voicemail-browsing');byId('global-chat-form').hidden=false;}
 // Turn-available messages are sent by the host through Groups, outside this UI.
 async function start(){await events();}
 creation ||= createTelephoneCreation({voicemailHost:host});
 function configureCreate(enabled){creation.configure(enabled===true?'voicemail':enabled===false?'ursketch':enabled);}
 function createSettings(){return creation.values();}
 // Thread management lives in the Settings Admin Panel as requested.
 const adminArea=node('section','voicemail-admin');adminArea.id='voicemail-admin';adminArea.hidden=true;adminArea.append(node('h3','','Voicemail threads'));const adminThreads=node('div');adminArea.append(adminThreads);byId('settings-admin').append(adminArea);
 const adminMore=node('button','voicemail-admin-more','Load more threads'),adminStatus=node('p','settings-note');adminArea.append(adminStatus,adminMore);adminMore.type='button';adminMore.onclick=()=>void attempt(()=>watchPage(pages.size*40));
 function renderAdmin(){
  const gameAdmin=['~sarhut','~tansyr-tilbus'].includes(self);adminArea.hidden=!gameAdmin&&!data?.manage;if(adminArea.hidden)return;byId('tab-admin').hidden=false;byId('admin-unavailable').hidden=true;
  const rows=gameAdmin?[...pages.entries()].sort((a,b)=>a[0]-b[0]).flatMap(([,p])=>p.threads||[]):[];
  if(data&&!rows.some(r=>r.id===target.room))rows.unshift({id:target.room,title:data.title,ended:data.ended});
  adminThreads.replaceChildren();for(const item of rows){const row=node('div','voicemail-admin-row'),name=node('span','',item.title);row.append(name);if(!item.ended){const end=node('button','','End thread');end.type='button';end.onclick=()=>{if(confirm('End this thread and reveal its album?'))void attempt(()=>command('end',{},item.id));};row.append(end);}if(gameAdmin){const del=node('button','voicemail-admin-delete','Delete thread');del.type='button';del.onclick=()=>{if(confirm('Delete this entire Voicemail thread?'))void attempt(()=>command('delete',{},item.id));};row.append(del);}adminThreads.append(row);}
  const loaded=[...pages.values()].reduce((n,p)=>n+(p.threads?.length||0),0);adminMore.hidden=!gameAdmin||loaded>=total;adminStatus.textContent=!pages.size&&gameAdmin?'Loading Voicemail threads…':rows.length?'':'No Voicemail threads.';
 }
 byId('tab-admin').addEventListener('click',()=>{if(['~sarhut','~tansyr-tilbus'].includes(self))void watchPage(0).catch(e=>{adminStatus.textContent='Could not load Voicemail threads. '+e.message;});renderAdmin();});
 function subscriptionLost(id){if(id===eventSub){eventSub=null;eventsEpoch++;eventsWork=null;void start().catch(()=>{});}if(id===sub&&active){streamConnected=false;sub=null;diagnostic('Voicemail updates interrupted');void reconnectThread();}for(const[offset,value]of pageSubs)if(value===id){pageSubs.delete(offset);if(browserOpen)setTimeout(()=>void watchPage(offset).catch(()=>{}),3000);}}
 let reconnecting=null;function reconnectThread(){if(reconnecting)return reconnecting;const generation=epoch;reconnecting=subscribe(`/thread/${target.room}/${self}`,packet=>generation===epoch?receive(packet):false,host,true).then(id=>{if(generation===epoch){sub=id;streamConnected=true;diagnostic('Voicemail updates restored');if(data?.ownClaim&&!transportReady)void hydrate();}else void unsubscribe(id);}).catch(e=>{diagnostic('Voicemail reconnect pending',e.message);clearTimeout(retryThreadTimer);retryThreadTimer=setTimeout(()=>{if(active&&generation===epoch)void reconnectThread();},5000);}).finally(()=>reconnecting=null);return reconnecting;}
 return{start,create,open,showCreate,closeCreate,get creating(){return creatingView;},showBrowser,hideBrowser,claim:claimTurn,leave,refresh(){renderBrowser();render();renderAdmin();},renderAdmin,configureCreate,createSettings,subscriptionLost,async reconnect(){eventsEpoch++;eventsWork=null;eventSub=null;await start().catch(e=>diagnostic('Voicemail event stream reconnecting',e.message));if(active){const old=sub;sub=null;streamConnected=false;if(old!==null)void unsubscribe(old).catch(()=>{});await reconnectThread();}if(browserOpen){const offsets=[...pageSubs.keys()];pageSubs.clear();for(const offset of offsets)void watchPage(offset).catch(()=>{});}},stop(){window.removeEventListener('pagehide',onPageHide);document.removeEventListener('visibilitychange',onVisibility);recorder.destroy();clearTimeout(retryThreadTimer);clearTimeout(checkpointTimer);clearInterval(timer);clearInterval(albumAuto);clearTimeout(textTimer);hideBrowser();if(sub!==null)void unsubscribe(sub);if(eventSub!==null)void unsubscribe(eventSub);for(const[id]of pending)settle(id,Error('Voicemail closed.'));for(const url of blobUrls)URL.revokeObjectURL(url);},send(action,body){if(!owns()||data.task!=='draw')return Promise.reject(Error('This Voicemail drawing turn is no longer active.'));return command(action,{...body,nonce:data.nonce,...(action==='draw'?{lines:body.lines.map(l=>UrSketchWire.pack(l)),width:Math.round(byId('canvas').clientWidth)||1000,height:Math.round(byId('canvas').clientHeight)||700}:{})});},drew(){if(!streamConnected&&!checkpointTimer)checkpointTimer=setTimeout(()=>{checkpointTimer=null;void checkpoint().catch(()=>{});},1000);bannerKey=boardKey();byId('artist-banner').hidden=true;},updateClock,get active(){return active;},get canDraw(){return owns()&&data?.task==='draw'&&!busy;},pagehidePayload(){if(!active||!data?.ownClaim)return null;pause();return checkpointPayload();},get canSend(){return streamConnected&&owns()&&data?.task==='draw';},get room(){return presence();},get browserOpen(){return browserOpen;},get adminVisible(){return ['~sarhut','~tansyr-tilbus'].includes(self)||!!data?.manage;},setPrefs(fn){getAudioPrefs=fn;}};
}

/* The browser chat is the native Groups Lounge channel on this player's ship. */
const URSKETCH_LOUNGE_CHANNEL='chat/~sarhut/vjf1fsu';
function createLoungeChat({self,perform,ensureGroups,onMessages,onStatus,active=()=>true}){
  const group='~sarhut/v1ptuanl',postsPath='/~/scry/channels/v1/chat/~sarhut/vjf1fsu/posts/newest/30/post.json';
  let opening=null,ready=false,timer=null,lastSent=0,stopped=false,installRequested=false,lastRefresh=0,refreshing=null;
  const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function get(path){const r=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}
  function inline(value){
    if(typeof value==='string')return value;if(Array.isArray(value))return value.map(inline).join('');if(!value||typeof value!=='object')return '';
    for(const key of ['bold','italics','italic','strike','code','inline','content'])if(Object.hasOwn(value,key))return inline(value[key]);
    if(value.link)return inline(value.link.content||value.link.text||value.link);if(value.ship)return value.ship;
    return '';
  }
  function story(content){return (Array.isArray(content)?content:[]).map(v=>v.inline?inline(v.inline):v.block?'[Attachment]':'').filter(Boolean).join('\n');}
  function parse(data){return Object.entries(data.posts||{}).filter(([,p])=>p?.essay).map(([id,p])=>({id,ship:typeof p.essay.author==='string'?p.essay.author:p.essay.author?.ship,text:story(p.essay.content),at:p.essay.sent})).filter(p=>/^~[a-z-]+$/.test(p.ship||'')).sort((a,b)=>(a.at||0)-(b.at||0));}
  function refresh(){if(refreshing)return refreshing;refreshing=(async()=>{const messages=parse(await get(postsPath));ready=true;lastRefresh=Date.now();onMessages(messages);return messages;})().finally(()=>refreshing=null);return refreshing;}
  function schedule(){clearTimeout(timer);if(stopped)return;timer=setTimeout(async()=>{try{if(active())await refresh();}catch{ready=false;onStatus('Lounge unavailable. Retry.',true);}finally{schedule();}},5000);}
  async function connect(){
    if(opening)return opening;if(stopped)return;if(ready&&Date.now()-lastRefresh<30000){schedule();return;}
    opening=(async()=>{
      try{await refresh();onStatus('');schedule();return;}catch{}
      onStatus('Connecting to the Lounge…');const deadline=Date.now()+600000;let groups;
      for(;;){
        try{groups=await get('/~/scry/groups/v3/groups.json');break;}
        catch(e){if(!installRequested){installRequested=true;onStatus('Preparing Groups on your ship…');await ensureGroups();}if(Date.now()>=deadline)throw new Error('Groups is still preparing. Retry when it is ready.');await pause(2500);}
      }
      if(!groups[group]?.seats?.[self]){
        onStatus('Joining the urSketch Lounge…');await perform('groups','group-join',{flag:group,'join-all':true});
        while(!groups[group]?.seats?.[self]){if(Date.now()>=deadline)throw new Error('The Lounge has not confirmed membership yet. Retry.');await pause(2000);groups=await get('/~/scry/groups/v3/groups.json');}
      }
      // This channel is not configured for automatic joining in Groups.
      let joined=false;try{await refresh();joined=true;}catch{}
      if(!joined){await perform('channels','channel-action',{channel:{nest:URSKETCH_LOUNGE_CHANNEL,action:{join:group}}});
        for(;;){try{await refresh();break;}catch(e){if(Date.now()>=deadline)throw new Error('The Lounge channel is still syncing. Retry.');await pause(2000);}}
      }
      onStatus('');schedule();
    })().catch(e=>{ready=false;onStatus(e.message||'Lounge unavailable. Retry.',true);throw e;}).finally(()=>{opening=null;});
    return opening;
  }
  async function send(text){
    if(!ready)throw new Error('Wait for the Lounge to connect.');
    if(!text.trim()||new TextEncoder().encode(text).length>240||/[\u0000-\u001f\u007f]/.test(text))throw new Error('Use at most 240 bytes of plain text.');
    const sent=Math.max(Date.now(),lastSent+1);lastSent=sent;
    await perform('channels','channel-action',{channel:{nest:URSKETCH_LOUNGE_CHANNEL,action:{post:{add:{content:[{inline:[text]}],author:self,sent,'kind-data':{chat:null}}}}}});
    void refresh().catch(()=>{});
  }
  return{connect,refresh,send,stop(){stopped=true;clearTimeout(timer);},get ready(){return ready;}};
}

/* One ship-backed reconnect candidate, with a short accidental-room grace. */
function createRoomRecovery({save,changed=()=>{},now=()=>Date.now(),duration=120000,grace=10000}){
  let record=null,active=null,pending=null,until=0;
  const same=(a,b)=>!!a&&!!b&&a.host===b.host&&a.id===b.id;
  const meta=r=>({host:r.host,id:r.id,title:r.title||r.id,count:r.count||0,capacity:r.capacity||25});
  function emit(next){record=next;save(record);changed(record);return record;}
  function stamp(r){return {...meta(r),expiresAt:now()+duration};}
  function tick(){
    if(pending&&(now()>=until||!record||record.expiresAt<=now())){const next=pending;pending=null;until=0;emit(stamp(next));}
    if(record&&record.expiresAt<=now()&&!same(active,record))emit(null);
    return record;
  }
  function entered(next){tick();const previous=record;active=meta(next);
    if(previous&&previous.expiresAt>now()&&!same(previous,next)){pending=active;until=now()+grace;return record;}
    pending=null;until=0;return emit(stamp(active));
  }
  function remember(next){active=meta(next);tick();if(pending&&now()<until){pending=active;return record;}
    if(!same(record,active)||record.expiresAt-now()<duration-10000||JSON.stringify(meta(record))!==JSON.stringify(active))return emit(stamp(active));
    return record;
  }
  function leaving(){tick();if(pending&&now()<until){active=pending=null;until=0;changed(record);return record;}
    const previous=active;active=pending=null;until=0;return previous?emit(stamp(previous)):record;
  }
  return{entered,remember,leaving,tick,get value(){return record;},get switching(){return !!pending;},get remaining(){return record?Math.max(0,record.expiresAt-now()):0;},set(next){pending=null;until=0;if(!next){active=null;return emit(null);}return emit({...meta(next),expiresAt:Number.isFinite(next.expiresAt)?next.expiresAt:now()+duration});},update(next){if(record&&same(record,next))return emit({...record,...meta(next)});},restore(next){active=pending=null;until=0;const valid=next&&/^~[a-z-]+$/.test(next.host)&&/^[a-z0-9-]{1,40}$/.test(next.id);if(!valid)return emit(null);emit({...meta(next),expiresAt:Number.isFinite(next.expiresAt)?next.expiresAt:now()+duration});return tick();}};
}

/* urSketch: native Eyre channels, no JavaScript dependencies. */
'use strict';
const $ = id => document.getElementById(id);
const SELF = window.URSKETCH_SHIP;
const DISCOVERY_HOST=window.URSKETCH_DISCOVERY_HOST;
const OFFICIAL_ROOMS=[{"host":"~habryl-ragdus-dozzod-sarhut","id":"english-easy-1","title":"English US 1","wordList":"default","capacity":25},{"host":"~darwer-dozzod-sarhut","id":"english-us-2","title":"English US 2","wordList":"default","capacity":10}];
const TELURPHONE_SERVERS=[{"host":"~picter-dozzod-sarhut","id":"phone-00000001","title":"Telurphone 1"}];
const connectPage = document.documentElement.classList.contains('connect-route');
$('connect-page').hidden=!connectPage;
if(connectPage)document.title='urSketch · Connect';else document.body.classList.add('browsing');
let activeName = SELF, profiles = [], hasLocalProfile=false, hasLocalCharacter=false;
const profileKey = `ursketch.players.${SELF}`;
const characterKey=`ursketch.character.${SELF}`;
let activeCharacter=normalizeCharacter(null),characterReady=Promise.resolve(),characterBuilder=null,characterDraft=false;
try{const saved=JSON.parse(UrSketchStore.getItem(characterKey)||'null');if(saved){hasLocalCharacter=true;activeCharacter=normalizeCharacter(saved.value||saved);characterDraft=saved.pending===true;}}catch{}
function rememberCharacter(value,pending=false){activeCharacter=normalizeCharacter(value);characterDraft=pending;try{UrSketchStore.setItem(characterKey,JSON.stringify({value:activeCharacter,pending}));}catch{}}
let host = SELF, roomId = '', state = null, lobbySub = null, roomSub = null;
let drawing,roomAdmin,social,sketchbook,solo,phone;let ownsRooms=window.URSKETCH_SAVED_DATA?.ownsRooms===true;let selectedMode='ursketch';let nameDraft=false;let rosterSignature='';const messageSignatures=new Map();
let rosterOrder=[];
const PENCIL_URL='/apps/ursketch/media/0a9b5b528bc92d69/images/pencil.svg';
let voicemail=null;
const telephoneMode=()=>voicemail?.active?voicemail:phone;
const telephoneCreation=createTelephoneCreation({voicemailHost:"~picter-dozzod-sarhut"});
let finale=null,gameAudio=null,roomTimeline=[],serverMessages=[],feedbackSeen=new Set(),selectedChat='game',lastTheme='',bannerDismissed=null;
let clockAt = 0, clockSeconds = 0, connectionReady = false;
let unveilClock={key:'',offset:0,bestRtt:Infinity,lastProbe:0},unveilRevealTimer=null,unveilPaintKey='',unveilRevealedKey='';const unveilProbes=new Map();
const ctx = $('canvas').getContext('2d');
// Swatch centers sampled from the supplied palette reference; black/white are exact.
const colors = [
  ['#0b02f1','Blue'],['#20712c','Dark green'],['#f5bb1c','Gold'],['#f50c08','Red'],['#6c1dd1','Violet'],['#7e043f','Maroon'],['#490007','Dark brown'],['#000000','Black'],
  ['#139cec','Azure'],['#02a005','Green'],['#f5f229','Yellow'],['#e53f29','Orange-red'],['#cb0069','Magenta'],['#e0ba96','Peach'],['#883e31','Brown'],['#828280','Gray'],
  ['#8cbaee','Light blue'],['#02f102','Lime'],['#fffa85','Light yellow'],['#fe9c3b','Orange'],['#e67287','Pink'],['#f3ccbd','Light peach'],['#ba7b58','Tan'],['#ffffff','White']
];
function toast(message) { $('toast').textContent = message; $('toast').hidden = false; clearTimeout(toast.timer); toast.timer = setTimeout(() => $('toast').hidden = true, 4500); }
function connection(text, good) { $('status').textContent = text; $('status-dot').classList.toggle('connected', good); connectionReady = good; drawing?.syncControls(); renderPlayerTotal(); chatControls(); busyControls(); roomInputControls(); }
function element(tag, className, text) { const el = document.createElement(tag); if (className) el.className = className; if (text != null) el.textContent = text; return el; }
function rejectedAction(action){
  const detail={dm:'Your ship could not accept the DM. Check that Groups is installed and retry the message.',voice:'Trunk could not accept the voice signal. Check that %trunk is installed on your ship.', 'activity-read':'The chat read marker could not be saved.', 'set-away':'Your room membership may have expired. Rejoin the room to change Away status.','round-count':'A room admin can extend the current game or reset it to 10 rounds.',voicemail:'The Voicemail thread or claim may have changed. Refresh its status and retry.',telephone:'The room or turn may have changed. Check your connection and current task before retrying.','unveil-length':'Only a room admin can change the Unveil timer. Choose 30 seconds, 1 minute, 2 minutes or 3 minutes.',undo:'Only the current artist can undo an action in the active drawing turn.',admin:'Room-admin access is required to change settings. Choose 10–600 seconds and available word lists.', 'end-game':'Room-admin access is required to end the game and return to Free Draw.','reset-timer':'Room-admin access is required to reset an active drawing round.', 'admin-access':'Only game admins can revoke or restore room-admin access.', 'custom-words':'A room admin can upload up to five lists with 101–5,000 unique plain-text entries each.',join:'The room may be full or no longer available.',guess:'The drawing turn may have changed, or you have already guessed correctly.',hint:'Only the artist can give hints, before the first correct guess and up to three times.',draw:'The drawing turn may have changed or its command limit was reached.',start:'Room admins can start the first game when at least two players are present. Later games start automatically.',skip:'Only the current artist can end this drawing turn.',chat:'The message may contain the secret word.',heartbeat:'Your membership may have expired. Use Rejoin to return.',warn:'Both players must still be in the room.',kick:'Room admins can remove players in this room. Game admins are protected from lower-level removal.', 'join-lounge':'Groups could not join the Lounge. Open Groups on your ship and try again.', 'global-chat':'Messages must be at most 240 bytes and at least one second apart.'};
  return new Error('The host could not accept this action. '+(detail[action]||'Check your room connection and try again.'));
}
class Eyre {
  constructor(){this.uid=`${Date.now()}-${crypto.randomUUID()}`;this.next=1;this.handlers=new Map();this.subscriptions=new Map();this.waiters=new Map();this.requests=new Map();this.url=`/~/channel/ursketch-${this.uid}`;this.opening=null;this.reconnectTimer=null;this.reconnectAttempt=0;this.closed=false;}
  async send(action,{timeoutMs=30000}={}){
    const id=this.next++;let response;
    try{response=await fetch(this.url,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify([{id,...action}]),signal:AbortSignal.timeout(timeoutMs)});}
    catch(error){if(error.name==='TimeoutError'||error.name==='AbortError')throw new Error(action.json?.action==='create'?'Your ship is still not responding to this local room request. Retry to check the same room.':'Your ship did not respond within 30 seconds. Check the connection and room before retrying; the action may still have arrived.');throw error;}
    if(!response.ok)throw new Error(response.status===403?'Log into your ship, then reload this page.':`Your ship returned HTTP ${response.status}.`);return id;
  }
  ensure(){if(this.events&&this.events.readyState!==EventSource.CLOSED)return Promise.resolve();if(this.opening)return this.opening;if(this.events?.readyState===EventSource.CLOSED)this.url=`/~/channel/ursketch-${this.uid}-${crypto.randomUUID()}`;this.opening=this.open().finally(()=>this.opening=null);return this.opening;}
  retryChannel(){
    if(this.closed||this.reconnectTimer!==null||this.events?.readyState!==EventSource.CLOSED)return;
    const delay=Math.min(30000,1000*2**Math.min(this.reconnectAttempt++,5))+Math.random()*1000;
    this.reconnectTimer=setTimeout(()=>{this.reconnectTimer=null;if(this.closed)return;void this.ensure().then(()=>this.retryChannel()).catch(()=>this.retryChannel());},delay);
  }
  async open(){
    await this.send({action:'poke',ship:SELF.slice(1),app:'hood',mark:'helm-hi',json:'urSketch connected'});
    this.events=new EventSource(this.url);
    const stream=this.events;let streamOpened=false;
    this.events.onopen=()=>{
      if(this.events!==stream)return;const replay=streamOpened;streamOpened=true;const restored=this.connectedOnce;this.connectedOnce=true;this.reconnectAttempt=0;clearTimeout(this.reconnectTimer);this.reconnectTimer=null;connection(`Connected as ${SELF}`,true);
      if(restored&&!replay){
        recoveryTarget='';recoverySub=null;if(savedRoom)void watchRecovery();
        if(state)restartRoomUpdates();
        if(globalChatSub!==null){const old=globalChatSub;globalChatSub=null;globalChatReady=false;chatControls();void this.unsubscribe(old).catch(()=>{});}
        void connectLoungeAfterRooms();void social?.reconnect();sketchbook?.reconnect();void solo?.reconnect();void phone?.reconnect();void voicemail?.reconnect();
        for(const [ship,entry] of knownHosts){if(entry.id===null)continue;const old=entry.id;entry.id=null;void this.unsubscribe(old).catch(()=>{});void watchHost(ship).catch(()=>{});}
      }
    };
    this.events.onerror=()=>{if(this.events!==stream)return;connection('Reconnecting to your ship…',false);this.retryChannel();};
    this.events.onmessage=event=>{
      if(this.events!==stream)return;const data=JSON.parse(event.data);
      this.send({action:'ack','event-id':Number(event.lastEventId)}).catch(()=>{});
      const subscription=this.subscriptions.get(data.id);
      if(data.response==='diff'){
        try{const ready=this.handlers.get(data.id)?.(data.json);if(ready!==false)subscription?.ready();}catch(e){subscription?.fail(e);}
      }
      if((data.response==='subscribe'&&data.err)||data.response==='quit'){
        const message=new Error(data.err?'The host could not open that room or room list.':'The host stopped sending updates.');
        subscription?.fail(message);
        if(subscription?.settled&&data.response==='quit')subscriptionLost(data.id,message);
        subscription?.onLost?.(data.id);
      }
      const waiter=this.waiters.get(data.id);
      if(waiter&&data.response==='poke'){
        if(waiter.remote&&!data.err)return;
        this.finish(waiter,data.err?rejectedAction(waiter.action):null);
      }
    };
    if(this.relaySub!=null)await this.unsubscribe(this.relaySub).catch(()=>{});
    this.relaySub=await this.subscribe('/relay',data=>{const waiter=this.requests.get(data.request);if(waiter)this.finish(waiter,data.ok?null:rejectedAction(waiter.action));},false,SELF);
  }
  finish(waiter,error){clearTimeout(waiter.timer);this.waiters.delete(waiter.id);this.requests.delete(waiter.request);error?waiter.reject(error):waiter.resolve();}
  async poke(action,data={},target={host,room:roomId},app='ursketch'){
    if(action==='create'&&(target.host!==SELF||data.host&&data.host!==SELF))throw new Error('Create Room must be hosted on your own ship.');
    const turnToken=state?.token||0;
    await characterReady;
    const id=this.next,request=`${this.uid}-${id}`;
    const result=new Promise((resolve,reject)=>{
      const waiter={id,request,action,resolve,reject,remote:target.host!==SELF};
      waiter.timer=setTimeout(()=>this.finish(waiter,new Error(action==='create'?'Your ship has not confirmed the local room yet. Retry to check the same room.':'The host has not acknowledged this action yet. It may still arrive; check the room before repeating it.')),action==='create'?240000:60000);
      this.waiters.set(id,waiter);if(waiter.remote)this.requests.set(request,waiter);
      this.send({action:'poke',ship:SELF.slice(1),app,mark:'json',json:{action,room:target.room,host:target.host,request,name:activeName,avatar:activeCharacter,token:turnToken,...data}},{timeoutMs:action==='create'?180000:30000}).catch(e=>this.finish(waiter,e));
    });
    return result;
  }
  async nativePoke(app,mark,json){
    await this.ensure();const id=this.next,request=`${this.uid}-${id}`;
    return new Promise((resolve,reject)=>{
      const waiter={id,request,action:app==='ursketch-studio'?'studio':app==='ursketch-telurphone'?'telephone':app==='ursketch-voicemail'?'voicemail':app==='chat'?'dm':app==='trunk'?'voice':app==='activity'?'activity-read':'join-lounge',remote:false,resolve,reject};
      waiter.timer=setTimeout(()=>this.finish(waiter,new Error(app==='ursketch-studio'?'Your ship has not confirmed Free Draw yet. Check the connection before retrying.':app==='chat'?'Your ship has not confirmed this DM yet. It may still arrive; use Retry to check the same message.':app==='trunk'?'Your ship has not confirmed the voice signal. Check the connection.':app==='activity'?'The chat read marker has not been confirmed.':'Groups has not confirmed the Lounge join yet. Open Groups and check before retrying.')),60000);
      this.waiters.set(id,waiter);this.send({action:'poke',ship:SELF.slice(1),app,mark,json}).catch(e=>this.finish(waiter,e));
    });
  }
  subscribe(path,handler,initial=false,targetHost=host,app='ursketch',onLost=null){
    const id=this.next,localPath=targetHost===SELF?path:`/proxy/${targetHost}${path}`;
    let resolve,reject;
    const first=initial?new Promise((yes,no)=>{resolve=yes;reject=no;}):null;
    const meta={settled:!initial,onLost,ready:()=>{if(meta.settled)return;meta.settled=true;clearTimeout(meta.timer);resolve(id);},fail:e=>{if(meta.settled)return;meta.settled=true;clearTimeout(meta.timer);this.handlers.delete(id);this.subscriptions.delete(id);this.send({action:'unsubscribe',subscription:id}).catch(()=>{});reject(e);}};
    if(initial)meta.timer=setTimeout(()=>meta.fail(new Error('No room data arrived from the host. Please try again.')),60000);
    this.handlers.set(id,handler);this.subscriptions.set(id,meta);
    const sent=this.send({action:'subscribe',ship:SELF.slice(1),app,path:localPath});
    if(initial){sent.catch(meta.fail);return first;}
    return sent.then(()=>id).catch(e=>{this.handlers.delete(id);this.subscriptions.delete(id);throw e;});
  }
  async unsubscribe(id){if(id==null)return;const sub=this.subscriptions.get(id);if(sub&&!sub.settled)sub.fail(new Error('Search cancelled.'));this.handlers.delete(id);this.subscriptions.delete(id);await this.send({action:'unsubscribe',subscription:id});}
}
// A restored lobby must recreate subscriptions after pagehide closes its channel.
window.addEventListener('pageshow',event=>{if(event.persisted&&!connectPage)location.reload();});
const api=new Eyre();
const recoveryKey=`ursketch.room.${SELF}`,GRACE_MS=120000;
let savedRoom=null,browsing=false,joining=false,searchEpoch=0,roomEpoch=0;
let heartbeatInFlight=null,hostPresenceUntil=0,heartbeatWarning=false;
let roomStream=false,roomStreamPath='',snapshotRequest=null,roomReceiver=null,roomRecovering=false,roomRecoveryTimer=null,roomRecoveryAttempt=0,roomRecoveryInFlight=null;
function operation(id,text,busy=false){const el=$(id);el.textContent=text;el.classList.toggle('is-busy',busy);el.setAttribute('aria-label',text+(busy?'…':''));}
function busyControls(){const busy=browsing||joining;$('host-search').disabled=busy;$('host').disabled=joining;$('create-open').disabled=busy||!connectionReady||!['ursketch','unveil','telurphone','voicemail'].includes(selectedMode);for(const b of $('room-list').querySelectorAll('button'))b.disabled=busy||b.dataset.full==='true';for(const id of ['rejoin-room','leave-saved-room'])if($(id))$(id).disabled=busy;}
const roomRecovery=createRoomRecovery({save:record=>{try{record?UrSketchStore.setItem(recoveryKey,JSON.stringify(record)):UrSketchStore.removeItem(recoveryKey);}catch{}},changed:record=>{savedRoom=record;renderRecovery();}});
function saveRecovery(record){roomRecovery.set(record);}
let recoverySub=null,recoveryTarget='';
function recoveryRecord(title){return {host,id:roomId,title:title||state?.title||roomId,count:state?.players?.length||0,capacity:state?.capacity||10};}
function rememberRoom(title){if(roomId)roomRecovery.remember(recoveryRecord(title));}
function renderRecovery(){if(!savedRoom&&recoverySub!==null){const old=recoverySub;recoverySub=null;recoveryTarget='';void api.unsubscribe(old).catch(()=>{});}if(!state)renderRoomList();}
function updateRecoveryDial(){const dial=$('recovery-dial');if(!dial)return;const ms=roomRecovery.remaining;dial.style.setProperty('--sweep',`${Math.min(1,ms/120000)*360}deg`);dial.classList.toggle('urgent',ms<=20000);dial.setAttribute('aria-label',`${Math.ceil(ms/1000)} seconds to reconnect`);$('rejoin-room')?.setAttribute('title',`${Math.ceil(ms/1000)} seconds remaining`);}
function restoreRecovery(){let value=null;try{value=JSON.parse(UrSketchStore.getItem(recoveryKey)||'null');}catch{}roomRecovery.restore(value);if(savedRoom&&!connectPage)void watchRecovery();}
setInterval(()=>{roomRecovery.tick();updateRecoveryDial();},250);
async function watchRecovery(){
  const record=savedRoom;if(!record||connectPage)return;const target=`${record.host}/${record.id}`;if(target===recoveryTarget)return;recoveryTarget=target;
  const old=recoverySub;recoverySub=null;if(old!==null)void api.unsubscribe(old).catch(()=>{});
  try{const id=await lobbySubscribe(record.host,data=>{if(target!==recoveryTarget||!savedRoom||savedRoom.host!==record.host||savedRoom.id!==record.id)return;const room=data.rooms?.find(r=>r.id===record.id);if(!room){if(!state)saveRecovery(null);return;}roomRecovery.update({host:record.host,id:record.id,title:room.title,count:room.count,capacity:room.capacity});});if(target===recoveryTarget)recoverySub=id;else void api.unsubscribe(id);}catch{if(target===recoveryTarget)recoveryTarget='';}
}
function showLobby({keepRoom=true}={}){voicemail?.hideBrowser();rosterSignature='';clearTimeout(unveilRevealTimer);unveilRevealTimer=null;unveilPaintKey='';unveilRevealedKey='';unveilProbes.clear();unveilClock={key:'',offset:0,bestRtt:Infinity,lastProbe:0};sketchbook?.leaveRoom();roomRecovery.leaving();void social?.presence(null);const old=roomSub;roomEpoch++;clearTimeout(roomRecoveryTimer);roomRecoveryTimer=null;roomReceiver=null;roomRecovering=false;roomRecoveryAttempt=0;roomRecoveryInFlight=null;if(snapshotRequest){clearTimeout(snapshotRequest.timer);snapshotRequest=null;}roomId='';state=null;roomSub=null;rosterOrder=[];finale?.stop();gameAudio?.park();roomAdmin?.render(null);roomTimeline=[];serverMessages=[];messageSignatures.clear();feedbackSeen.clear();if(old!=null)api.unsubscribe(old).catch(()=>{});drawing?.cancel();$('game').hidden=true;$('lobby').hidden=false;document.body.classList.remove('playing','is-artist','is-guesser');document.body.classList.add('browsing');syncThemeLayout();history.replaceState(null,'',location.pathname);if(!keepRoom)saveRecovery(null);renderRecovery();if(savedRoom)void watchRecovery();void connectLoungeAfterRooms();}
const knownHostsKey=`ursketch.hosts.${SELF}`,knownHosts=new Map();
let hideFull=false,hideEmpty=false;
try{const saved=JSON.parse(UrSketchStore.getItem('ursketch.roomFilters')||'{}');hideFull=saved.full===true;hideEmpty=saved.empty===true;}catch{}
$('hide-full-rooms').checked=hideFull;$('hide-empty-rooms').checked=hideEmpty;
function saveRoomFilters(){hideFull=$('hide-full-rooms').checked;hideEmpty=$('hide-empty-rooms').checked;try{UrSketchStore.setItem('ursketch.roomFilters',JSON.stringify({full:hideFull,empty:hideEmpty}));}catch{}renderRoomList();}
$('hide-full-rooms').onchange=$('hide-empty-rooms').onchange=saveRoomFilters;
function rememberHost(ship){
  if(!knownHosts.has(ship)){if(knownHosts.size>=20){const removable=[...knownHosts].find(([key])=>key!==SELF&&key!==host&&!OFFICIAL_ROOMS.some(r=>r.host===key));if(removable){clearTimeout(removable[1].retry);api.unsubscribe(removable[1].id).catch(()=>{});knownHosts.delete(removable[0]);phone?.forgetHost(removable[0]);}}knownHosts.set(ship,{id:null,data:null,pending:null,retry:null,attempt:0});}
  try{UrSketchStore.setItem(knownHostsKey,JSON.stringify([...knownHosts.keys()]));}catch{}
  return knownHosts.get(ship);
}
function renderPlayerTotal(){
  const ships=new Set();let reachable=0,legacy=0;
  for(const entry of knownHosts.values()){
    if(!entry.data)continue;reachable++;
    for(const room of entry.data.rooms){if(Array.isArray(room.players)){for(const player of room.players)ships.add(player.ship);}else legacy=Math.max(legacy,room.count);}
  }
  for(const room of telephoneMode()?.rooms||[])for(const player of room.players||[])ships.add(player.ship);
  const total=Math.max(ships.size,legacy),label=$('browser-player-total');
  label.textContent=connectionReady&&reachable?`Rooms (${legacy?'≥':''}${total} players)`:'Rooms (… players)';
  label.title=`Distinct players across ${reachable} reachable known host ship${reachable===1?'':'s'} (${knownHosts.size} known).`+(legacy?' Some hosts do not provide player IDs, so this is a minimum.':'');
}
// Lobby protocol 2 sends the full list once, then one changed room at a time;
// hosts without it refuse the path and the full-list protocol is used.
function lobbySubscribe(ship,handler){
  let rooms=null;
  const apply=data=>{
    if(data.kind==='lobby'&&Array.isArray(data.rooms)){rooms=data.rooms;return handler(data);}
    if(data.kind==='lobby-room'&&rooms){
      const id=data.room?.id??data.id,next=rooms.slice(),at=next.findIndex(r=>r.id===id);
      if(data.room){if(at>=0)next[at]=data.room;else next.push(data.room);}else if(at>=0)next.splice(at,1);
      rooms=next;return handler({kind:'lobby',rooms});
    }
    return handler(data);
  };
  return api.subscribe('/lobby/v2',apply,true,ship).catch(e=>{
    if(!/host could not open|host stopped sending/.test(e.message))throw e;
    return api.subscribe('/lobby',handler,true,ship);
  });
}
async function watchHost(ship){
  const entry=rememberHost(ship);if(entry.id!==null)return entry.id;if(entry.pending)return entry.pending;
  clearTimeout(entry.retry);entry.retry=null;
  entry.pending=lobbySubscribe(ship,data=>{if(knownHosts.get(ship)!==entry)return;if(data.kind!=='lobby'||!Array.isArray(data.rooms))throw new Error('The host did not return a room list.');entry.data=data;entry.attempt=0;renderPlayerTotal();renderLobby(data);})
    .then(id=>{if(knownHosts.get(ship)!==entry){void api.unsubscribe(id);return id;}entry.id=id;return id;}).catch(error=>{entry.data=null;renderPlayerTotal();renderRoomList();retryHost(ship,entry);throw error;}).finally(()=>entry.pending=null);
  void phone?.watchHost(ship);return entry.pending;
}
function retryHost(ship,entry){
  if(connectPage||knownHosts.get(ship)!==entry||entry.retry!==null)return;
  const delay=Math.min(60000,2000*2**Math.min(entry.attempt++,5))+Math.random()*1000;
  entry.retry=setTimeout(()=>{entry.retry=null;void watchHost(ship).catch(()=>{});},delay);
}
function restoreKnownHosts(){
  let saved=[];try{saved=JSON.parse(UrSketchStore.getItem(knownHostsKey)||'[]');}catch{}
  for(const ship of Array.isArray(saved)?saved.slice(-19):[])if(/^~[a-z-]+$/.test(ship))rememberHost(ship);
  rememberHost(SELF);
  for(const room of OFFICIAL_ROOMS)rememberHost(room.host);
}
async function watchOtherHosts(){await Promise.allSettled([...knownHosts.keys()].filter(ship=>ship!==host).map(watchHost));}

function subscriptionLost(id,error){
  solo?.subscriptionLost(id);phone?.subscriptionLost(id);voicemail?.subscriptionLost(id);social?.subscriptionLost(id);
  if(id===globalChatSub){globalChatSub=null;globalChatReady=false;chatStatus('Chat disconnected. Retry.',true);chatControls();}
  if(id===roomSub)restartRoomUpdates();
  for(const [ship,entry] of knownHosts){if(entry.id!==id)continue;entry.id=null;entry.data=null;renderPlayerTotal();renderRoomList();retryHost(ship,entry);if(ship===host)operation('browse-status','Room search disconnected. Retrying…');}
}
function logRoomConnection(event,detail=''){roomAdmin?.recordConnection?.({event,host,room:roomId,detail});}
function restartRoomUpdates(){
  if(!state||!roomId||!roomReceiver||roomRecovering)return;
  const old=roomSub;roomSub=null;roomRecovering=true;
  if(old!==null)void api.unsubscribe(old).catch(()=>{});
  logRoomConnection('Room updates interrupted');roomInputControls();scheduleRoomRecovery();
}
// Rewatch the existing membership; never send join during recovery.
function scheduleRoomRecovery(){
  if(!state||!roomId||!roomReceiver||roomRecoveryTimer!==null||roomRecoveryInFlight?.epoch===roomEpoch)return;
  const epoch=roomEpoch,receive=roomReceiver,target=host,path=roomStreamPath||`/${roomStream?'stream':'room'}/${roomId}/${SELF}`;
  const delay=Math.min(15000,1000*2**Math.min(roomRecoveryAttempt++,4))+Math.random()*500;
  roomRecoveryTimer=setTimeout(async()=>{
    roomRecoveryTimer=null;if(epoch!==roomEpoch)return;
    const attempt={epoch};roomRecoveryInFlight=attempt;let failed=false;
    try{
      await api.ensure();if(epoch!==roomEpoch)return;const id=await api.subscribe(path,receive,true,target);
      if(epoch!==roomEpoch){void api.unsubscribe(id).catch(()=>{});return;}
      roomSub=id;roomRecovering=false;roomRecoveryAttempt=0;logRoomConnection('Room updates restored');roomInputControls();drawing?.syncControls();void maintainPresence();
    }catch{failed=true;}finally{if(roomRecoveryInFlight===attempt)roomRecoveryInFlight=null;if(failed&&epoch===roomEpoch)scheduleRoomRecovery();}
  },delay);
}
async function browse(ship){
  if(!/^~[a-z-]+$/.test(ship))throw new Error('Enter an Urbit ship name beginning with ~.');
  if(roomId)throw new Error('Leave your current room before searching another host.');
  const epoch=++searchEpoch;browsing=true;host=ship;
  operation('browse-status','Searching',true);operation('join-status','');listedRooms=[];renderRoomList();busyControls();
  try{
    await api.ensure();const id=await watchHost(ship);
    if(epoch!==searchEpoch)return;lobbySub=id;renderLobby(knownHosts.get(ship).data);void watchOtherHosts();$('host').value='';
  }catch(e){if(epoch===searchEpoch)operation('browse-status','Search failed. Please try again.');throw e;}
  finally{if(epoch===searchEpoch){browsing=false;busyControls();renderRoomList();}}
}
let listedRooms=[];
function renderRoomList(){
  if(selectedMode==='voicemail'){const button=element('button','room-name','Open Voicemail Browser');button.type='button';button.onclick=()=>run(()=>voicemail.showBrowser());const row=element('article','room-row voicemail-open-row');row.append(button);$('room-list').replaceChildren(row);return;}
  if(selectedMode==='free-draw'){renderFreeDrawRooms();return;}
  if(selectedMode==='telurphone'){renderRoomCards(telephoneMode()?.rooms||[]);return;}
  const rows=new Map();
  for(const room of OFFICIAL_ROOMS){
    const live=knownHosts.get(room.host)?.data?.rooms.find(r=>r.id===room.id);
    rows.set(`${room.host}/${room.id}`,{...room,...live,unavailable:!live,count:live?.count??0,capacity:live?.capacity||room.capacity||10});
  }
  for(const [ship,entry] of knownHosts)for(const room of entry.data?.rooms||[])
    rows.set(`${ship}/${room.id}`,{...room,host:ship});
  if(savedRoom&&!rows.has(`${savedRoom.host}/${savedRoom.id}`))rows.set(`${savedRoom.host}/${savedRoom.id}`,{...savedRoom,unavailable:true});
  listedRooms=[...rows.values()].filter(room=>(room.mode||'ursketch')===selectedMode);renderRoomCards(listedRooms);
}
function renderFreeDrawRooms(){
  renderRoomCards((solo?.rooms||[]).filter(r=>r.host!==SELF&&r.expires>Date.now()));
  const list=$('room-list'),recovery=solo?.recovery,row=element('article','room-row own-studio'+(recovery?' recovery-room':'')),button=element('button','room-name',recovery?'Rejoin Free Draw':'Start Free Draw');
  if(list.querySelector('.browser-empty'))list.replaceChildren();
  button.type='button';button.onclick=()=>run(()=>solo.open());row.append(button,element('small','recovery-host',SELF));
  if(recovery){const remaining=Math.max(0,Math.ceil((recovery.until-Date.now())/1000));row.append(element('span','studio-recovery-time',`Rejoin within ${remaining} seconds`));}
  list.prepend(row);
}
function renderLobby(data){
  if(data?.kind!=='lobby')return;
  operation('browse-status','');
  $('browse-status').title=$('browse-status').textContent;renderRoomList();
}
function renderRoomCards(rooms){
  const list=$('room-list'),shown=rooms.filter(r=>savedRoom?.host===r.host&&savedRoom?.id===r.id||!(hideFull&&r.count>=(r.capacity||25))&&!(hideEmpty&&r.count===0));list.hidden=false;
  if(!shown.length){list.replaceChildren(element('p','browser-empty',browsing?'Searching…':rooms.length?'No rooms match your filters.':'None found'));return;}
  list.replaceChildren(...shown.map(r=>{
    const row=element('article',`room-row${r.count?' occupied':''}`),rejoin=savedRoom?.host===r.host&&savedRoom?.id===r.id,full=(r.count>=(r.capacity||25)&&!rejoin&&!(r.mode==='telurphone'&&r.seats?.includes(SELF)))||(r.mode==='telurphone'&&r.phase!=='lobby'&&r.phase!=='Rejoin'&&!r.seats?.includes(SELF));
    const button=element('button','room-name',r.title);button.dataset.full=String(full||!!r.unavailable);button.disabled=full||r.unavailable||browsing||joining;button.onclick=()=>run(async()=>{if(joining||roomId)return;if(r.mode==='telurphone'){await phone.open({host:r.host,room:r.id});return;}if(r.mode==='free-draw'){await solo.open({host:r.host,session:r.session});return;}host=r.host;await joinRoom(r.id,r.title);});button.title=`${r.title}\n${r.unavailable?'Connecting to server…':`${r.phase} · ${r.count}/${r.capacity||25} players`}\nHosted by ${r.host}`;
    const count=element('span','room-occupancy',r.unavailable?'…':`${r.count}/${r.capacity||25}`);count.tabIndex=0;count.title=r.unavailable?'Server unavailable. Retrying automatically.':Array.isArray(r.players)?r.players.map(p=>`${p.name||p.ship} (${p.ship})`).join('\n')||'No players yet':`${r.count} players`;
    const details=element('div','room-details');details.append(element('b','',r.title),element('p','',r.unavailable?'Connecting to server…':r.mode==='free-draw'?'Free Draw':`Round: ${r.round||1}/${r.rounds||10}`),element('p','',r.unavailable?'Retrying automatically.':`Players: ${r.count}/${r.capacity||25}`),element('p','',`Host: ${r.host}`));
    row.append(button,count,details);
    if(rejoin&&!state){
      row.classList.add('recovery-room');const hostName=element('small','recovery-host',r.host),actions=element('div','recovery-actions');
      const reconnect=element('button','', 'Reconnect');reconnect.id='rejoin-room';reconnect.type='button';reconnect.disabled=browsing||joining;const dial=element('span','recovery-dial');dial.id='recovery-dial';dial.setAttribute('role','img');reconnect.append(dial);reconnect.onclick=()=>run(async()=>{const record=savedRoom;if(!record||roomRecovery.remaining<=0)return;await browse(record.host);await joinRoom(record.id,record.title);});
      const forget=element('button','','Forget');forget.id='leave-saved-room';forget.type='button';forget.disabled=browsing||joining;forget.onclick=()=>saveRecovery(null);actions.append(forget,reconnect);row.append(hostName,actions);
    }
    return row;
  }));updateRecoveryDial();
}
for(const tab of $('mode-tabs').querySelectorAll('[data-mode]')){
  tab.onclick=()=>run(async()=>{
    if(tab.disabled||joining||browsing)return;voicemail?.hideBrowser();selectedMode=tab.dataset.mode;
    for(const button of $('mode-tabs').querySelectorAll('[data-mode]'))button.setAttribute('aria-selected',String(button===tab));
    $('create-open').disabled=!['ursketch','unveil','telurphone','voicemail'].includes(selectedMode);
    renderRoomList();
  });
}
setInterval(()=>{if(!connectPage&&!state&&connectionReady&&!api.closed)void social?.presence(telephoneMode()?.room||solo?.presence||null);},30000);
let globalChatSub=null,globalChatOpening=null,globalChatReady=false,globalChatSending=false,globalMessages=[];
function chatStatus(text,retry=false){$('global-chat-status').textContent=text;$('global-chat-retry').hidden=!retry;}
function chatControls(){const disabled=!globalChatReady||globalChatSending||!connectionReady;$('global-chat-input').disabled=disabled;$('global-chat-send').disabled=disabled;}
function renderGlobalChat(data){
  if(data.kind!=='global-chat'||!Array.isArray(data.messages))throw new Error('Chat data unavailable.');
  const guide=$('browser-guide'),atBottom=guide.scrollHeight-guide.scrollTop-guide.clientHeight<60,first=globalMessages.length===0;
  globalMessages=data.messages;globalChatReady=true;chatStatus('');chatControls();
  $('global-messages').replaceChildren(...globalMessages.map(message=>{
    const row=element('p','global-message'),name=element('button','global-chat-name',message.name||message.ship);name.type='button';name.title=message.ship;name.onclick=()=>inspectPlayer(message);
    row.append(name,document.createTextNode(': '+message.text));return row;
  }));
  if((atBottom||first&&globalMessages.length)&&sketchbook?.mode!=='gallery')requestAnimationFrame(()=>guide.scrollTop=guide.scrollHeight);
}
let loungeStart=null;
function connectLoungeAfterRooms(){
  if(loungeStart)return loungeStart;
  loungeStart=(async()=>{
    const primary=Promise.allSettled([...new Set(OFFICIAL_ROOMS.map(r=>r.host))].map(watchHost));
    let timer;await Promise.race([primary,new Promise(resolve=>timer=setTimeout(resolve,8000))]);clearTimeout(timer);
    if(!connectPage&&!state&&!telephoneMode()?.active&&!solo?.active&&preferences.values.showLoungeFeed)await connectGlobalChat();
  })().finally(()=>loungeStart=null);return loungeStart;
}
async function connectGlobalChat(){
  try{await api.ensure();await loungeChat.connect();}catch{}
}
$('global-chat-retry').onclick=()=>{void connectGlobalChat();};
$('global-chat-form').onsubmit=async event=>{
  event.preventDefault();const input=$('global-chat-input'),text=input.value.trim();if(!text||!globalChatReady||globalChatSending)return;
  if(new TextEncoder().encode(text).length>240||/[\u0000-\u001f\u007f]/.test(text)){chatStatus('Please shorten your message.');return;}
  globalChatSending=true;chatControls();
  try{await loungeChat.send(text);if(input.value.trim()===text)input.value='';chatStatus('');}
  catch{chatStatus('Message not sent. Please try again.');}
  finally{globalChatSending=false;chatControls();if(!input.disabled)input.focus();}
};
function requestDrawingSnapshot(){
  if(snapshotRequest?.epoch===roomEpoch)return;
  const epoch=roomEpoch;
  const request={epoch,timer:setTimeout(()=>{if(snapshotRequest===request){snapshotRequest=null;logRoomConnection('Drawing snapshot delayed');}},20000)};
  snapshotRequest=request;
  api.poke('sync').catch(e=>{if(snapshotRequest===request){clearTimeout(request.timer);snapshotRequest=null;logRoomConnection('Drawing snapshot failed',e.message);}});
}
// A protocol-2 update holds every visible entry above messageFrom, or the
// whole log when messageComplete is set. A gap means a missed update: keep
// the current log and request a snapshot.
function expandRoomMessages(data){
  if(data.messageComplete)return data.messages;
  const prior=serverMessages||[],last=prior.length?prior[prior.length-1].id:null;
  if(!Number.isSafeInteger(last)||last<data.messageFrom){requestDrawingSnapshot();return null;}
  return prior.filter(m=>Number.isSafeInteger(m.id)&&m.id<=data.messageFrom).concat(data.messages).slice(-160);
}
function roomEvent(data){
  if(data.kind==='clock'){receiveUnveilClock(data);return null;}
  if(state&&Number.isInteger(data.token)&&data.token<state.token)return null;
  if(data.kind==='feedback'){
    if(data.feedback==='close'&&state?.phase==='drawing'&&data.room===roomId&&data.token===state.token&&!feedbackSeen.has(data.id)){
      feedbackSeen.add(data.id);if(feedbackSeen.size>100)feedbackSeen.delete(feedbackSeen.values().next().value);
      roomTimeline.push({who:'',text:data.text,kind:data.channel==='chat'?'chat-close':'close',at:Date.now()});roomTimeline=roomTimeline.slice(-160);renderRoomMessages();void gameAudio?.play('CloseGuess');
    }
    return null;
  }
  if(data.kind==='draw'){
    if(!state){requestDrawingSnapshot();return null;}
    if(data.token<state.token)return null;
    if(data.token!==state.token){requestDrawingSnapshot();return null;}
    if(state.phase!=='drawing'&&!freeDraw())return null;
    if(data.count<=state.lines.length)return null;
    if(data.from!==state.lines.length||data.count!==data.from+data.lines.length){requestDrawingSnapshot();return null;}
    if(Array.isArray(data.mosaic))state.mosaic=data.mosaic;
    if(Array.isArray(data.freeDrawArtists))state.freeDrawArtists=data.freeDrawArtists;
    state.lines.push(...data.lines.map(l=>UrSketchWire.unpack(l)));state.count=data.count;state.seconds=data.seconds;state.remainingMs=data.remainingMs;
    clockSeconds=(data.remainingMs??data.seconds*1000)/1000;clockAt=performance.now();
    syncRoomCountdown();
    if(data.actor===SELF)state.ownActions=[...new Set([...(state.ownActions||[]),...data.lines.map(l=>String(UrSketchWire.unpack(l).id||'').split(':')[0]).filter(Boolean)])];
    paintRoomCanvas();updateDial();
    return null;
  }
  if(data.kind==='state'&&Number.isInteger(data.messageFrom)){
    // Protocol 2 carries only the newest log entries; rebuild the full list.
    const full=expandRoomMessages(data);
    data={...data,messages:full??serverMessages,logVersion:1};
  }
  if(data.kind==='state'){
    if(state&&data.token===state.token&&data.count===state.lines.length)return {...data,kind:'room',lines:state.lines};
    if(data.count===0)return {...data,kind:'room',lines:[]};
    requestDrawingSnapshot();return null;
  }
  if(data.kind==='room'){
    if(snapshotRequest){clearTimeout(snapshotRequest.timer);snapshotRequest=null;}
    return {...data,lines:data.encoding===1?data.lines.map(l=>UrSketchWire.unpack(l)):data.lines};
  }
  return data;
}
async function joinRoom(id,title='',{alreadyMember=false}={}){
  if(joining)throw new Error('A room is already opening.');
  const recovering=savedRoom?.id===id&&savedRoom?.host===host;
  const epoch=++roomEpoch;let firstView=true;
  finale?.stop();gameAudio?.park();gameAudio?.activate();roomTimeline=[];serverMessages=[];feedbackSeen.clear();
  for(const reader of roomLogScroll.values()){reader.activity=0;reader.held=false;}
  joining=true;roomId=id;state=null;rosterOrder=[];rosterSignature='';messageSignatures.clear();operation('join-status',`Joining ${title||id}`,true);busyControls();
  let accepted=false;
  try{
    await api.ensure();if(!alreadyMember)await api.poke('join');accepted=true;hostPresenceUntil=Date.now()+GRACE_MS;heartbeatWarning=false;
    await api.unsubscribe(roomSub);roomSub=null;
    const receive=data=>{
      if(epoch!==roomEpoch)return false;
      // Membership is authoritative even if drawing history needs repair.
      if(data.kind==='removed'||(['state','room'].includes(data.kind)&&Array.isArray(data.players)&&!data.players.some(p=>p.ship===SELF))){if(firstView&&data.kind!=='removed')return false;const kicked=data.messages?.some(m=>m.kind==='kick'&&m.ship===SELF);if(data.kind==='removed'&&savedRoom?.host===host&&savedRoom?.id===id)saveRecovery(null);sketchbook?.beforeLeave();if(kicked)toast('A room admin removed you. You can join again when you choose.');if(firstView)throw new Error('That room is no longer available.');localLeave();operation('join-status','Your place in that room has ended.');return false;}
      data=roomEvent(data);if(!data)return false;
      if(data.kind!=='room')throw new Error('The host did not return a room.');
      if(firstView)roomRecovery.entered({host,id,title:data.title||title,count:data.players.length,capacity:data.capacity||10});
      firstView=false;renderRoom(data);return true;
    };
    roomReceiver=receive;roomStream=true;
    // Protocol 2 (compact draw batches, recent-log updates), then 1, then legacy.
    const refused=e=>/host could not open|host stopped sending/.test(e.message);
    roomStreamPath=`/stream/${id}/${SELF}/v2`;
    try{roomSub=await api.subscribe(roomStreamPath,receive,true);}
    catch(e){
      if(!refused(e))throw e;
      roomStreamPath=`/stream/${id}/${SELF}`;
      try{roomSub=await api.subscribe(roomStreamPath,receive,true);}
      catch(e2){
        if(!refused(e2))throw e2;
        roomStream=false;roomStreamPath=`/room/${id}/${SELF}`;
        roomSub=await api.subscribe(roomStreamPath,receive,true);
      }
    }
    $('lobby').hidden=true;$('game').hidden=false;$('room-host').textContent=`HOSTED BY ${host.toUpperCase()}`;
    document.body.classList.add('playing');requestAnimationFrame(fitCanvas);history.replaceState(null,'',`?host=${encodeURIComponent(host)}&room=${id}`);
    rememberRoom(state.title);operation('join-status','');requestAnimationFrame(focusGuess);
    if(!recovering)void gameAudio?.play('JoinRoom');
  }catch(e){showLobby({keepRoom:accepted||!!savedRoom});operation('join-status',`Could not join: ${e.message}`);throw e;}
  finally{joining=false;busyControls();}
}
setInterval(()=>{if(!state&&savedRoom)void watchRecovery();},15000);
// Only the host expires membership. A stale lobby tab must never evict an active tab.
window.addEventListener('storage',event=>{if(event.key===recoveryKey&&!state){restoreRecovery();renderRoomList();}});
async function maintainPresence(){
  if(!state||!roomId||!connectionReady||heartbeatInFlight?.epoch===roomEpoch)return;
  const current={host,room:roomId},epoch=roomEpoch;
  heartbeatInFlight={epoch};
  try{
    await api.poke('heartbeat',{},current);
    if(epoch!==roomEpoch)return;
    hostPresenceUntil=Date.now()+GRACE_MS;rememberRoom(state.title);void social?.presence({host,room:roomId,title:state.title});
    if(heartbeatWarning)logRoomConnection('Host heartbeat restored');
    heartbeatWarning=false;
  }catch(e){
    if(epoch!==roomEpoch)return;
    if(!heartbeatWarning){heartbeatWarning=true;logRoomConnection('Host heartbeat delayed',e.message);}
    if(Date.now()>=hostPresenceUntil)restartRoomUpdates();
  }finally{if(heartbeatInFlight?.epoch===epoch)heartbeatInFlight=null;}
}
setInterval(()=>{void maintainPresence();},10000);
window.addEventListener('online',()=>{void api.ensure().then(()=>maintainPresence()).catch(()=>{});if(roomRecovering)scheduleRoomRecovery();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){checkUnveilDeadline();void maintainPresence();}});
window.addEventListener('pagehide',()=>{api.closed=true;clearTimeout(api.reconnectTimer);clearTimeout(roomRecoveryTimer);if(!api.events&&!api.opening)return;const actions=[];actions.push({id:api.next++,action:'poke',ship:SELF.slice(1),app:'ursketch-social',mark:'json',json:{action:'presence',name:activeName,avatar:activeCharacter,title:'',room:'',host:SELF}});if(state&&roomId){rememberRoom(state.title);roomRecovery.leaving();void UrSketchStore.flush().catch(()=>{});actions.push({id:api.next++,action:'poke',ship:SELF.slice(1),app:'ursketch',mark:'json',json:{action:'leave',host,room:roomId,request:`leave-${api.uid}`,name:activeName}});}const voicemailSave=voicemail?.pagehidePayload?.();if(voicemailSave)actions.push({id:api.next++,action:'poke',ship:SELF.slice(1),app:'ursketch-voicemail',mark:'json',json:voicemailSave});const phoneLeave=phone?.pagehidePayload();if(phoneLeave)actions.push({id:api.next++,action:'poke',ship:SELF.slice(1),app:'ursketch-telurphone',mark:'json',json:phoneLeave});const studioLeave=solo?.pagehidePayload();if(studioLeave)actions.push({id:api.next++,action:'poke',ship:SELF.slice(1),app:'ursketch-studio',mark:'json',json:studioLeave});actions.push({id:api.next++,action:'delete'});api.events?.close();fetch(api.url,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(actions),keepalive:true}).catch(()=>{});});

function updatePlayerPortrait(row,player){
  const portrait=row.querySelector('.player-avatar'),avatar=normalizeCharacter(viewAvatar(player)),key=JSON.stringify(avatar);
  if(portrait.dataset.avatar===key)return;
  portrait.dataset.avatar=key;portrait.replaceChildren(createCharacter(avatar));
}
function viewAvatar(player){return player.ship!==SELF&&document.body.dataset.theme==='garfield'?{body:'orange',face:'garfield',hat:'none'}:player.avatar;}
function isArtist() { return state?.players[0]?.ship === SELF; }
function freeDraw(){return state?.freeDraw===true&&state.phase==='waiting'&&!state.started;}
function canDraw() { if(voicemail?.active)return voicemail.canDraw;if(telephoneMode()?.active)return telephoneMode().canDraw;if(solo?.active)return solo.ready;return freeDraw()||state?.phase === 'drawing' && isArtist(); }
function inRoomChat(m){return ['chat','chat-close','warning','kick','rename','team'].includes(m.kind)||(m.kind==='system'&&/^(joined the room|left the room|disconnected\b)/.test(m.text));}
function pruneRoomChat(){const now=Date.now();roomTimeline=roomTimeline.filter(m=>!inRoomChat(m)||!Number.isFinite(m.at)||now-m.at<3600000);}
function appendRoomMessages(messages,{initial=false,scoped=true}={}){
  const key=m=>Number.isSafeInteger(m.id)?'id:'+m.id:JSON.stringify([m.who,m.kind,m.text]);
  // Treat the first snapshot as a baseline, including cached proxy snapshots.
  if(initial){serverMessages=messages;return [];}
  let fresh;
  if(scoped&&messages.every(m=>Number.isSafeInteger(m.id))){
    const before=new Set(serverMessages.map(key)),current=new Set(messages.map(key));
    fresh=messages.filter(m=>!before.has(key(m)));
    roomTimeline=roomTimeline.filter(m=>!m.serverLog||current.has(key(m)));
  }else{
    let overlap=Math.min(serverMessages.length,messages.length);
    while(overlap&&!serverMessages.slice(-overlap).every((m,i)=>key(m)===key(messages[i])))overlap--;
    fresh=messages.slice(overlap);
  }
  fresh=fresh.map(m=>({...m,at:Number.isFinite(m.at)?m.at:Date.now(),serverLog:scoped&&Number.isSafeInteger(m.id)}));
  roomTimeline.push(...fresh);roomTimeline=roomTimeline.slice(-160);serverMessages=messages;pruneRoomChat();
  return fresh;
}
function renderRoomMessages(){
  renderMessages('messages',roomTimeline.filter(m=>!inRoomChat(m)));
  renderMessages('chat-messages',roomTimeline.filter(inRoomChat));
}
setInterval(()=>{if(!state)return;const count=roomTimeline.length;pruneRoomChat();if(count!==roomTimeline.length)renderRoomMessages();},1000);
const roomDrafts={game:'',chat:''};
function roomInputControls(){
  if(solo?.active)return;
  const input=$('guess'),game=selectedChat==='game',me=state?.players.find(p=>p.ship===SELF);
  const locked=game&&(state?.phase!=='drawing'||isArtist()||me?.solved);
  input.disabled=!state;
  input.dataset.sendLocked=String(!!locked);
  input.maxLength=game?160:240;
  input.placeholder=!game?'Type a chat message…':state?.phase!=='drawing'?'Guesses open when a round starts':isArtist()?'You’re drawing this turn':me?.solved?'You guessed it!':'Type your guess…';
  $('guess-form').querySelector('label').textContent=game?'Your guess':'Chat message';
  const button=$('guess-form').querySelector('button');button.disabled=input.disabled||locked||!connectionReady||roomRecovering;button.setAttribute('aria-label',game?'Send guess':'Send chat');
}
function selectChat(which,focus=false,sound=false){
  if(document.body.dataset.mobile==='true')which='game';
  if(which!==selectedChat){if(sound)void buttonClick.play();roomDrafts[selectedChat]=$('guess').value;$('guess').value=roomDrafts[which];}
  selectedChat=which;document.body.dataset.activeChat=which;
  for(const name of ['game','chat']){
    document.querySelector(`[data-chat="${name}"]`).classList.toggle('chat-selected',which===name);
    $('select-'+name+'-chat').setAttribute('aria-pressed',String(which===name));
  }
  roomInputControls();
  if(focus)($('guess').disabled?$(which==='game'?'messages':'chat-messages'):$('guess')).focus({preventScroll:true});
}
for(const name of ['game','chat']){
  $('select-'+name+'-chat').onclick=()=>selectChat(name,true,true);
  const pane=document.querySelector(`[data-chat="${name}"]`);
  pane.addEventListener('pointerdown',event=>{if(!event.target.closest('#guess-form'))selectChat(name,false,true);});
  pane.addEventListener('focusin',event=>{if(!event.target.closest('#guess-form'))selectChat(name,false,true);});
  pane.addEventListener('click',event=>{if(!event.target.closest('button,a,#guess-form')&&!getSelection()?.toString())selectChat(name,true,true);});
}
selectChat('game');
function roomSounds(before,after,fresh){
  if(before){
    if(after.players.some(p=>!before.players.some(old=>old.ship===p.ship)))void gameAudio?.play('JoinRoom');
    if(fresh.some(m=>m.kind==='found-word'))void gameAudio?.play('YouGotTheWord');
    if(fresh.some(m=>m.kind==='correct'&&m.ship!==SELF))void gameAudio?.play('SomeoneElseGotTheWord');
    if(after.phase==='reveal'&&before.phase==='drawing'||after.phase==='drawing'&&['waiting','finished'].includes(before.phase))void gameAudio?.play('NewRound');
    if(after.phase==='drawing'&&(before.phase!=='drawing'||before.token!==after.token)&&after.players[0]?.ship===SELF)void gameAudio?.play('YourTurnToDraw');
    if(after.phase==='drawing'&&before.phase==='drawing'&&before.token===after.token&&after.hintCount>before.hintCount)void gameAudio?.play('HintNoise');
    if(fresh.some(m=>m.kind==='warning'))void gameAudio?.play('RemindsRules');
  }
  syncRoomCountdown();
}
function focusGuess(){if(!document.querySelector('dialog[open]')&&!$('game').hidden&&!$('guess').disabled){selectChat('game');$('guess').focus({preventScroll:true});}}
function dismissBanner(){if(freeDraw())return;if(state)bannerDismissed=state.token;$('artist-banner').hidden=true;}
function renderRoom(data) {
  if (data.kind === 'removed') { localLeave(); return; }
  if (data.kind !== 'room') return;
  if (!data.players.some(p => p.ship === SELF)) { sketchbook?.beforeUpdate(state,data,host,roomId);localLeave(); return; }
  const changedTurn=state?.token!==data.token,toolsWereHidden=$('tools').hidden;
  sketchbook?.beforeUpdate(state,data,host,roomId);
  const before=state,fresh=appendRoomMessages(data.messages,{initial:!state,scoped:data.logVersion===1});
  UrSketchFeedback.observe(data,before?fresh:[],{host,room:roomId,title:data.title});
  state=data;clockSeconds=(data.remainingMs??data.seconds*1000)/1000;clockAt=performance.now();
  prepareUnveilClock(data);
  roomSounds(before,data,fresh);
  if(changedTurn||before?.phase==='drawing'&&data.phase!=='drawing')drawing?.cancel();
  if(data.players[0]?.ship===SELF&&data.phase==='drawing'&&(!before||before.phase!=='drawing'||before.token!==data.token||before.players[0]?.ship!==SELF))drawing?.beginTurn();
  $('room-title').textContent=data.title;
  document.body.classList.toggle('is-artist',freeDraw()||isArtist()&&data.phase==='drawing');
  document.body.classList.toggle('is-guesser',!isArtist()&&data.phase==='drawing');
  $('round').textContent=`Round ${Math.min(data.rounds||10,data.turn+1)} / ${data.rounds||10}`;
  const artist=data.players.find(p=>p.ship===(data.artist||data.players[0]?.ship)), name=data.artistName||artist?.name||artist?.ship||'The artist';
  const labels={waiting:'Waiting for players',choosing:`${name} is choosing a word`,drawing:`${name} is drawing`,reveal:'Artwork pause — next round in 3 seconds',finished:'Game over'};
  const round=Math.min(data.rounds||10,data.turn+1);
  const roundPrefix=`Round ${round} of ${data.rounds||10} in ${data.title} by `,roundText=roundPrefix+name,roundLabel=$('classic-round');
  if(roundLabel.textContent!==roundText){roundLabel.replaceChildren(document.createTextNode(roundPrefix),element('b','',name));roundLabel.title=roundText;}
  $('classic-player-count').textContent=data.players.length;
  $('phase-label').textContent=labels[data.phase];$('game-status').textContent=data.phase;
  $('artist-secret').hidden=!(isArtist()&&data.phase==='drawing');
  $('word').textContent=isArtist()?data.answer:'';$('word-value').textContent=data.artistValue??10;
  const away=data.players.find(p=>p.ship===SELF)?.away===true;$('away-toggle').setAttribute('aria-pressed',String(away));$('away-toggle').title=away?'Return to the drawing rotation':'Stay in the room and skip your drawing turns';
  $('player-count').textContent=`${data.players.length}/${data.capacity||25}`;
  rosterOrder=rosterOrder.filter(ship=>data.players.some(p=>p.ship===ship));
  for(const p of data.players)if(!rosterOrder.includes(p.ship))rosterOrder.push(p.ship);
  const roster=rosterOrder.map(ship=>data.players.find(p=>p.ship===ship)).sort((a,b)=>b.score-a.score);
  const nextRoster=JSON.stringify([document.body.dataset.theme,data.phase,roster,data.players[0]?.ship]);
  // Keep decoded portrait layers and unchanged rows attached across room updates.
  if(rosterSignature!==nextRoster){
    rosterSignature=nextRoster;
    const holder=$('players'),existing=new Map([...holder.children].map(row=>[row.dataset.ship,row])),wanted=new Set(roster.map(p=>p.ship));
    for(const row of [...holder.children])if(!wanted.has(row.dataset.ship))row.remove();
    let cursor=holder.firstElementChild;
    for(const p of roster){
      let row=existing.get(p.ship);
      if(!row){
        row=element('li');row.dataset.ship=p.ship;row.tabIndex=0;row.setAttribute('role','button');
        const portrait=element('div','player-avatar');portrait.setAttribute('aria-hidden','true');
        row.append(portrait,element('div','player-name'),element('span','player-score'),element('span','player-drawing-marker'));
        row.onclick=()=>inspectPlayer(row.player);row.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();inspectPlayer(row.player);}};
      }
      row.player=p;
      const classes=[p.ship===SELF?'me':'',data.phase==='drawing'&&p.solved?'solved':'',p.away?'away':''].filter(Boolean).join(' ');
      if(row.className!==classes)row.className=classes;
      updatePlayerPortrait(row,p);
      const label=row.querySelector('.player-name'),name=p.name||p.ship,nameKey=JSON.stringify([name,p.team||'']);
      if(label.dataset.nameKey!==nameKey){
        label.dataset.nameKey=nameKey;label.replaceChildren(document.createTextNode(name));label.title=p.ship;
        if(p.team){const team=element('span','player-team',p.team);team.title='Team '+p.team;label.append(team);}
        row.setAttribute('aria-label',`Inspect ${name}`);
      }
      const score=row.querySelector('.player-score'),points=`${p.score} Points`;
      if(score.textContent!==points)score.textContent=points;
      const marker=row.querySelector('.player-drawing-marker'),drawingNow=data.phase==='drawing'&&p.ship===data.players[0]?.ship;
      if(marker.dataset.drawing!==String(drawingNow)){
        marker.dataset.drawing=String(drawingNow);marker.replaceChildren();
        if(drawingNow){const pencil=element('img','artist-pencil');pencil.src=PENCIL_URL;pencil.alt='Drawing';pencil.title='Currently drawing';marker.append(pencil);}
      }
      if(row===cursor)cursor=cursor.nextElementSibling;else holder.insertBefore(row,cursor);
    }
  }
  paintRoomCanvas();rememberRoom(data.title);void social?.presence({host,room:roomId,title:data.title});roomAdmin?.render(data);
  const waiting=['waiting','finished'].includes(data.phase)&&!data.celebrating;
  const canStart=data.canStart??data.owner===SELF;
  const hostStart=canStart&&waiting&&!data.started;
  const artistPrompt=isArtist()&&data.phase==='drawing'&&bannerDismissed!==data.token&&!data.lines.some(l=>l.kind!=='clear');
  const guestWait=waiting&&!data.started&&!canStart,autoWait=waiting&&data.started;
  $('guest-wait').hidden=!guestWait;$('auto-wait').hidden=!autoWait;
  $('waiting-host').textContent=data.players.find(p=>p.ship===data.owner)?.name||data.owner;
  $('host-start').hidden=!hostStart;$('start').disabled=data.players.length<2;
  $('artist-instructions').hidden=!artistPrompt;
  $('banner-word').textContent=isArtist()?data.answer:'';
  $('artist-banner').hidden=!(hostStart||guestWait||autoWait||artistPrompt);
  $('tools').hidden=!canDraw();$('free-draw-note').hidden=!freeDraw();
  $('round-controls').hidden=!(isArtist()&&data.phase==='drawing');
  const hintCount=data.hintCount||0,solved=data.finishing||data.players.some(p=>p.solved);
  $('hints-used').textContent=`${hintCount}/3`;
  $('give-hint').hidden=data.mode==='unveil';$('hints-used').hidden=data.mode==='unveil';
  $('give-hint').disabled=!canDraw()||hintCount>=3||solved||data.hintCount==null;
  $('give-hint').title=solved?'Hints close after the first correct guess':hintCount>=3?'All three hints have been used':`Give hint — artist reward becomes ${8-hintCount*2} points`;
  const mask=data.hint||'';$('hint-display').hidden=!mask||data.phase!=='drawing';
  $('hint-letters').textContent=mask.split(' ').map(word=>Array.from(word).join(' ')).join('   ');
  $('studio-toolbar').hidden=!freeDraw()&&(data.phase!=='drawing'||(!isArtist()&&!mask));
  $('hint-length').textContent=mask?`${Array.from(mask).filter(c=>c!==' ').length} letters`:'';
  drawing.syncControls();
  $('skip').disabled=!canDraw();
  $('drawing-status').textContent=freeDraw()?'Free draw together until the host starts.':canDraw()?'Draw the word. No letters or numbers.':data.phase==='drawing'?'Watch the drawing. Enter guesses in Game.':'Everyone has an artist in them.';
  roomInputControls();
  finale?.update(data,`${host}/${roomId}/${data.token}`);
  void sketchbook?.followRoom(data,host,roomId);
  renderRoomMessages();
  $('skip').textContent=solved?'Done':'Skip';
  $('round-controls').dataset.done=String(solved);
  if(changedTurn){roomDrafts.game='';if(selectedChat==='game')$('guess').value='';}
  const doneDrawing=before?.players[0]?.ship===SELF&&before.phase==='drawing'&&(data.players[0]?.ship!==SELF||data.phase!=='drawing');
  updateDial();
  if(changedTurn||before?.phase!==data.phase||toolsWereHidden!==$('tools').hidden)requestAnimationFrame(fitCanvas);
  if(doneDrawing||changedTurn&&data.phase==='drawing'&&!isArtist())requestAnimationFrame(focusGuess);
}
function renderMessages(id,messages){
  const signature=JSON.stringify(messages);if(messageSignatures.get(id)===signature)return;messageSignatures.set(id,signature);
  const list=$(id),reader=roomLogScroll.get(id),oldTop=list.scrollTop,atBottom=list.scrollHeight-oldTop-list.clientHeight<50&&(!reader||!reader.held&&Date.now()-reader.activity>=10000);
  list.replaceChildren(...messages.map(m=>{
    const row=element('div',`message ${m.kind}`);if(m.who)row.append(element('b','',m.who+':'));
    if(m.kind==='game-result'){row.append(element('strong','',m.text));
    }else if(m.kind==='found-word'){
      const prefix='You found the word: ';row.append(document.createTextNode(prefix),element('strong','',m.text.slice(prefix.length)));
    }else if(m.kind==='round-result'){
      const match=m.text.match(/"([^"]+)"$/);
      if(match)row.append(document.createTextNode(m.text.slice(0,match.index+1)),element('strong','',match[1]),document.createTextNode('"'));
      else row.append(document.createTextNode(m.text));
    }else row.append(document.createTextNode(m.text));
    return row;
  }));list.scrollTop=atBottom?list.scrollHeight:oldTop;
}
const roomLogScroll=new Map(['messages','chat-messages'].map(id=>[id,{activity:0,held:false}]));
function readingRoomLog(id){const reader=roomLogScroll.get(id);if(reader)reader.activity=Date.now();}
for(const [id,reader] of roomLogScroll){
  const log=$(id);log.addEventListener('wheel',()=>readingRoomLog(id),{passive:true});log.addEventListener('touchmove',()=>readingRoomLog(id),{passive:true});
  log.addEventListener('pointerdown',()=>{reader.held=true;readingRoomLog(id);});
  log.addEventListener('pointermove',()=>{if(reader.held)readingRoomLog(id);});
  log.addEventListener('keydown',event=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key))readingRoomLog(id);});
}
function finishRoomLogScroll(){for(const [id,reader] of roomLogScroll){if(reader.held)readingRoomLog(id);reader.held=false;}}
window.addEventListener('pointerup',finishRoomLogScroll);window.addEventListener('pointercancel',finishRoomLogScroll);window.addEventListener('blur',finishRoomLogScroll);
setInterval(()=>{
  if(!state||$('game').hidden)return;
  for(const [id,reader] of roomLogScroll){const log=$(id);if(reader.held||Date.now()-reader.activity<10000)continue;if(log.scrollHeight-log.scrollTop-log.clientHeight>1)log.scrollTop=log.scrollHeight;}
},500);
// Absolute host deadline survives slow snapshots, tab suspension and redraws.
function unveilHostNow(){return Date.now()+unveilClock.offset;}
function roomRemainingMs(){if(state?.mode==='unveil'&&state.phase==='drawing'&&state.unveilAt>0)return Math.max(0,state.unveilAt+20000-unveilHostNow());return Math.max(0,(clockSeconds-(performance.now()-clockAt)/1000)*1000);}
function unveilVisible(){if(state?.mode!=='unveil')return !!state?.unveiled;const key=`${host}/${roomId}/${state.token}/${state.unveilAt}`;if(state.unveiled||state.preloaded&&state.unveilAt>0&&unveilHostNow()>=state.unveilAt)unveilRevealedKey=key;return unveilRevealedKey===key;}
function paintRoomCanvas(){if(!state||!drawing)return;const mask=state.mode==='unveil'&&state.phase==='drawing'&&!unveilVisible()&&!isArtist()?(state.mosaic||Array(25).fill(0xffffff)):null;drawing.render(state.lines,`${host}/${roomId}/${state.token}`,state.ownActions,mask);unveilPaintKey=`${host}/${roomId}/${state.token}/${state.unveilAt}/${unveilVisible()}`;}
function checkUnveilDeadline(){if(!state||state.mode!=='unveil'||state.phase!=='drawing')return;const key=`${host}/${roomId}/${state.token}/${state.unveilAt}/${unveilVisible()}`;if(key!==unveilPaintKey)paintRoomCanvas();}
function scheduleUnveilReveal(){clearTimeout(unveilRevealTimer);unveilRevealTimer=null;if(!state||state.mode!=='unveil'||state.phase!=='drawing'||!state.unveilAt)return;const key=`${host}/${roomId}/${state.token}/${state.unveilAt}`,delay=state.unveilAt-unveilHostNow();if(delay<=0){checkUnveilDeadline();return;}unveilRevealTimer=setTimeout(()=>{unveilRevealTimer=null;if(!state||key!==`${host}/${roomId}/${state.token}/${state.unveilAt}`)return;checkUnveilDeadline();if(unveilHostNow()<state.unveilAt)scheduleUnveilReveal();},Math.min(2147483647,delay));}
function probeUnveilClock(){if(!state||state.mode!=='unveil'||!state.unveilAt||!connectionReady)return;const nonce=crypto.randomUUID(),probe={key:`${host}/${roomId}`,mono:performance.now(),wall:Date.now()};unveilProbes.set(nonce,probe);unveilClock.lastProbe=Date.now();void api.poke('clock',{nonce}).catch(()=>unveilProbes.delete(nonce));for(const [id,p] of unveilProbes)if(performance.now()-p.mono>15000)unveilProbes.delete(id);}
function receiveUnveilClock(packet){const probe=unveilProbes.get(packet.nonce);unveilProbes.delete(packet.nonce);if(!probe||!state||probe.key!==`${host}/${roomId}`||packet.room!==roomId||!Number.isFinite(packet.hostNow))return;const rtt=performance.now()-probe.mono;if(performance.now()-(unveilClock.measuredAt||0)>60000)unveilClock.bestRtt=Infinity;if(rtt<0||rtt>15000||rtt>unveilClock.bestRtt)return;unveilClock.measuredAt=performance.now();unveilClock.bestRtt=rtt;unveilClock.offset=packet.hostNow+rtt/2-Date.now();scheduleUnveilReveal();checkUnveilDeadline();}
function prepareUnveilClock(data){if(data.mode!=='unveil'||!data.unveilAt){clearTimeout(unveilRevealTimer);unveilRevealTimer=null;return;}const key=`${host}/${roomId}`;if(unveilClock.key!==key){unveilClock={key,offset:Number.isFinite(data.hostNow)?data.hostNow-Date.now():0,bestRtt:Infinity,lastProbe:0};unveilProbes.clear();for(const delay of [0,500,1500])setTimeout(()=>{if(key===`${host}/${roomId}`)probeUnveilClock();},delay);}else if(Date.now()-unveilClock.lastProbe>15000)probeUnveilClock();scheduleUnveilReveal();}
function syncRoomCountdown(){
  if(!state)return;const ms=roomRemainingMs(),unveil=state.mode==='unveil';
  const ticks=state.phase!=='drawing'?null:unveil?(!unveilVisible()&&ms>20000&&ms<=30000?ms-20000:null):state.finishing?ms:null;
  gameAudio?.countdown(ticks,`${host}/${roomId}/${state.token}`);
}
function updateDial() {
  if(telephoneMode()?.active){telephoneMode().updateClock();return;}
  const dial=$('timer-dial'), inactive=!state||['waiting','reveal','finished'].includes(state.phase);
  if(state?.mode==='unveil')checkUnveilDeadline();
  const veiled=state?.mode==='unveil'&&state.phase==='drawing'&&!unveilVisible()&&(!state.unveilAt||unveilHostNow()<state.unveilAt);
  if(state?.mode==='unveil')syncRoomCountdown();
  const duration=(state?.mode==='unveil'&&state.phase==='drawing'?(veiled?state.unveilSeconds:20):0)||state?.duration || ({choosing:15,drawing:120,reveal:7}[state?.phase] || 120);
  const remaining=inactive?0:Math.max(0,roomRemainingMs()/1000-(veiled?20:0));
  dial.style.setProperty('--sweep',`${Math.min(1,remaining/duration)*360}deg`);
  dial.classList.toggle('inactive',inactive);dial.classList.toggle('urgent',remaining<=(veiled?10:20)&&state?.phase==='drawing');
  dial.setAttribute('aria-valuemax',duration);dial.setAttribute('aria-valuenow',Math.ceil(remaining));
  const label=['reveal','finished'].includes(state?.phase)?'':inactive?'Waiting for players':`${Math.ceil(remaining)} seconds ${veiled?'until unveil':'remaining'}`;
  dial.classList.toggle('blank',['reveal','finished'].includes(state?.phase));
  dial.setAttribute('aria-valuetext',label);$('timer-label').textContent=label;
}
setInterval(updateDial,100);
async function run(fn) {try {await fn();} catch(e) {toast(e.message || 'Something went wrong. Please try again.');}}
$('start').onclick=()=>run(async()=>{await drawing?.flushAll();await api.poke('start');});
$('give-hint').onclick=()=>run(async()=>{const button=$('give-hint');button.disabled=true;try{await api.poke('hint');}catch(e){if(state)renderRoom(state);throw e;}});
$('skip').onclick=()=>run(async()=>{await drawing.flushAll();await api.poke('skip');});
$('guess-form').onsubmit=event=>{
  event.preventDefault();const input=$('guess'),text=input.value.trim(),channel=selectedChat,token=state?.token;
  if(solo?.active){if(text){solo.chat(text);input.value='';}return;}
  if(!text||input.disabled||input.dataset.sendLocked==='true'||!connectionReady||roomRecovering)return;
  input.value='';roomDrafts[channel]='';
  run(async()=>{try{if(/^\/team(?:\s|$)/i.test(text)){if(!state?.teamsEnabled)throw new Error('This host needs the latest urSketch update to use teams.');await api.poke('team',{team:text.slice(5).trim()});}else await api.poke(channel==='game'?'guess':'chat',{text});
    }catch(error){throw new Error(`${channel==='game'?'Guess':'Message'} “${text}” was not confirmed: ${error.message}`);}
  });
};
$('host-form').onsubmit=event=>{event.preventDefault();run(()=>browse($('host').value.trim().toLowerCase()));};
const creationKey=`ursketch.pending-create.${SELF}`;
let pendingCreation=null,creating=false;
try{const saved=JSON.parse(sessionStorage.getItem(creationKey)||'null');if(saved&&/^room-[a-f0-9]{8}$/.test(saved.id)&&typeof saved.title==='string')pendingCreation=saved;}catch{}
function saveCreation(value){pendingCreation=value;try{value?sessionStorage.setItem(creationKey,JSON.stringify(value)):sessionStorage.removeItem(creationKey);}catch{}}
$('away-toggle').onclick=()=>run(async()=>{if(!state||telephoneMode()?.active||solo?.active)return;const button=$('away-toggle');button.disabled=true;try{await api.poke('set-away',{away:button.getAttribute('aria-pressed')!=='true'});}finally{button.disabled=false;}});
$('create-open').onclick=()=>{telephoneCreation.configure(selectedMode);$('create-error').hidden=true;$('create-status').hidden=!pendingCreation;if(pendingCreation){$('title').value=pendingCreation.title;$('create-status').textContent='Retry will check your previous room request on your own ship.';}if(selectedMode==='voicemail'){void run(()=>voicemail.showCreate());return;}$('create-dialog').showModal();};$('cancel-create').onclick=()=>{if(voicemail?.creating)voicemail.closeCreate();else $('create-dialog').close();};
$('create-form').onsubmit=event=>{event.preventDefault();run(async()=>{
  if(creating)return;creating=true;
  const title=$('title').value.trim(),previous=host,button=$('create-form').querySelector('button.primary');
  if(!pendingCreation||pendingCreation.title!==title||(pendingCreation.mode||'ursketch')!==selectedMode)saveCreation({id:`room-${crypto.randomUUID().slice(0,8)}`,title,mode:selectedMode});
  const id=pendingCreation.id;button.disabled=true;button.textContent='Creating room…';$('create-error').hidden=true;$('create-status').hidden=false;$('create-status').textContent=selectedMode==='voicemail'?'Creating this thread on the Voicemail host…':'Creating this room on your own ship…';
  const slow=setTimeout(()=>{$('create-status').textContent=selectedMode==='voicemail'?'The Voicemail host is still processing your thread.':'Your ship is taking longer than usual. Still waiting for this local room; no other host is needed.';},30000);
  try{await api.ensure();if(selectedMode==='voicemail'){if(new TextEncoder().encode(title).length>96)throw Error('Use a thread name of at most 96 bytes.');const room=await voicemail.create(title,id.replace(/^room-/,'vm-'),telephoneCreation.values());if(!voicemail.creating&&!$('create-dialog').open)return;voicemail.closeCreate(false);if($('create-dialog').open)$('create-dialog').close();saveCreation(null);await voicemail.open(room,{claim:true});return;}if(selectedMode==='telurphone'){const room=await phone.create(title,id.replace(/^room-/,'phone-'),telephoneCreation.values());if(!$('create-dialog').open)return;await phone.open(room);saveCreation(null);$('create-dialog').close();return;}await api.poke('create',{title,mode:pendingCreation.mode||selectedMode},{host:SELF,room:id});ownsRooms=true;roomAdmin?.render(state);if(!$('create-dialog').open)return;host=SELF;await joinRoom(id,title,{alreadyMember:true});saveCreation(null);$('create-dialog').close();}
  catch(e){$('create-error').textContent=e.message;$('create-error').hidden=false;if(!state){roomId='';host=previous;renderLobby(knownHosts.get(previous)?.data||{kind:'lobby',rooms:[]});}throw e;}
  finally{clearTimeout(slow);creating=false;button.disabled=false;button.textContent=pendingCreation?'Retry / open room →':'Create room →';busyControls();}
});};
function localLeave(){showLobby({keepRoom:true});}
async function leaveCurrentRoom(){if(voicemail?.creating){voicemail.closeCreate();return;}if(telephoneMode()?.active){await telephoneMode().leave();return;}if(solo?.active){await solo.leave();syncThemeLayout();showLobby();return;}if(!roomId)return;const target={host,room:roomId};if(freeDraw())await drawing?.flushAll();sketchbook?.beforeLeave();finale?.stop();gameAudio?.park();const leaving=api.poke('leave',{},target);localLeave();await leaving;}
$('leave').onclick=()=>run(leaveCurrentRoom);
$('browser-help').onclick=()=>$('help-dialog').showModal();$('browser-settings').onclick=()=>$('settings-open').click();
$('help').onclick=()=>$('help-dialog').showModal();$('close-help').onclick=()=>$('help-dialog').close();
function renderProfiles(){}
function validPlayerName(name){return !!name&&!/[\u0000-\u001f\u007f]/.test(name)&&new TextEncoder().encode(name).length<=96;}
function rememberProfile(name){activeName=name;if(!profiles.includes(name))profiles.push(name);profiles=profiles.slice(-20);try{UrSketchStore.setItem(profileKey,JSON.stringify({names:profiles,active:name}));}catch{}renderProfiles();}
$('player-name').value=SELF||'';
$('player-name').oninput=()=>{nameDraft=true;$('player-name').setCustomValidity('');$('connect-error').textContent='';};
$('profile-form').onsubmit=async event=>{
  event.preventDefault();const name=$('player-name').value.trim(),button=$('connect-submit');
  if(!validPlayerName(name)){$('player-name').setCustomValidity('Enter a display name using at most 96 bytes, without control characters.');$('player-name').reportValidity();return;}
  const clicked=buttonClick.play();button.disabled=true;button.textContent='Connecting…';$('connect-error').textContent='';
  try{
    await characterReady;rememberCharacter(characterBuilder.value,true);
    await api.ensure();const previous=activeName;activeName=name;
    try{await api.poke('profile',{}, {host:SELF,room:''});}catch(error){activeName=previous;throw error;}
    rememberCharacter(characterBuilder.value,false);rememberProfile(name);await UrSketchStore.flush();await clicked;location.assign('/apps/ursketch/play');
  }catch(error){$('connect-error').textContent=error.message||'Could not connect. Please try again.';button.disabled=false;button.textContent='Connect';}
};
function fitProfileId(){
  const text=$('player-profile-ship');if(!text.getClientRects().length)return;
  const context=document.createElement('canvas').getContext('2d');context.font='13px monospace';
  const width=context.measureText(text.textContent).width,available=text.parentElement.clientWidth-$('copy-player-ship').getBoundingClientRect().width-10;
  text.style.fontSize=Math.min(13,13*Math.max(1,available)/Math.max(1,width))+'px';
}
new ResizeObserver(fitProfileId).observe($('player-profile-ship'));
$('copy-player-ship').onclick=async()=>{
  try{
  const text=$('player-profile-ship').textContent;
  try{if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');await navigator.clipboard.writeText(text);}
  catch{const field=document.createElement('textarea');field.value=text;field.readOnly=true;field.style.cssText='position:fixed;left:-9999px';$('player-profile-dialog').append(field);field.select();const copied=document.execCommand('copy');field.remove();if(!copied)throw new Error('Could not copy the Urbit ID. Select the ID to copy it.');}
  $('profile-copy-status').textContent='Urbit ID copied.';
  }catch(error){$('profile-copy-status').textContent=error.message||'Could not copy the Urbit ID. Select the ID to copy it.';}
};
function inspectPlayer(player){
  $('profile-copy-status').textContent='';
  social?.inspect(player);
  $('player-profile-avatar').replaceChildren(createCharacter(viewAvatar(player)));
  $('player-profile-name').textContent=player.name||player.ship;$('player-profile-ship').textContent=player.ship;
  const button=$('warn-player');button.hidden=!state||player.ship===SELF||!state.players.some(p=>p.ship===player.ship);button.disabled=false;
  button.onclick=()=>run(async()=>{button.disabled=true;try{await api.poke('warn',{player:player.ship});$('player-profile-dialog').close();}finally{button.disabled=false;}});
  const remove=$('remove-player');remove.hidden=!state||!state.admin||(!state.gameAdmin&&['~sarhut','~tansyr-tilbus'].includes(player.ship))||player.ship===SELF||!state.players.some(p=>p.ship===player.ship);remove.disabled=false;
  remove.onclick=()=>run(async()=>{remove.disabled=true;try{await api.poke('kick',{player:player.ship});$('player-profile-dialog').close();}finally{remove.disabled=false;}});
  $('player-profile-dialog').showModal();requestAnimationFrame(fitProfileId);
}
function installClassicScrollbars(){
  for(const id of ['players','messages','chat-messages','browser-guide','room-list']){
    const content=$(id),shell=element('div','classic-scroll-shell'),rail=element('div','classic-scrollbar');
    const up=element('button','scroll-up'),track=element('div','scroll-track'),thumb=element('div','scroll-thumb'),down=element('button','scroll-down');
    up.type=down.type='button';up.setAttribute('aria-label','Scroll up');down.setAttribute('aria-label','Scroll down');
    if(roomLogScroll.has(id)){const reader=roomLogScroll.get(id);shell.addEventListener('pointerdown',event=>{if(event.target.closest('.classic-scrollbar')){reader.held=true;readingRoomLog(id);}});shell.addEventListener('pointermove',()=>{if(reader.held)readingRoomLog(id);});shell.addEventListener('keydown',()=>readingRoomLog(id),{capture:true});}
    thumb.tabIndex=0;thumb.setAttribute('role','scrollbar');thumb.setAttribute('aria-orientation','vertical');thumb.setAttribute('aria-controls',id);thumb.setAttribute('aria-valuemin','0');
    content.before(shell);shell.append(content,rail);track.append(thumb);rail.append(up,track,down);
    function update(){
      if(!rail.offsetHeight)return;
      const max=Math.max(0,content.scrollHeight-content.clientHeight),size=Math.min(track.clientHeight,['browser-guide','room-list'].includes(id)?42:23);
      thumb.style.height=size+'px';thumb.style.top=(max?(track.clientHeight-size)*content.scrollTop/max:0)+'px';
      thumb.setAttribute('aria-valuemax',String(max));thumb.setAttribute('aria-valuenow',String(Math.round(content.scrollTop)));
    }
    let repeat=null;
    function stop(){clearInterval(repeat);repeat=null;}
    for(const [button,amount] of [[up,-17],[down,17]]){button.onclick=()=>{content.scrollTop+=amount;};button.onpointerdown=()=>{stop();repeat=setInterval(()=>{content.scrollTop+=amount;},80);};button.onpointerup=stop;button.onpointercancel=stop;button.onpointerleave=stop;}
    let drag=null;
    thumb.onpointerdown=e=>{e.preventDefault();thumb.focus({preventScroll:true});drag={y:e.clientY,top:content.scrollTop};thumb.setPointerCapture(e.pointerId);};
    thumb.onpointermove=e=>{if(!drag)return;const distance=Math.max(1,track.clientHeight-thumb.offsetHeight);content.scrollTop=drag.top+(e.clientY-drag.y)*(content.scrollHeight-content.clientHeight)/distance;};
    thumb.onpointerup=thumb.onpointercancel=thumb.onlostpointercapture=()=>{drag=null;};
    window.addEventListener('blur',()=>{stop();drag=null;});
    track.onpointerdown=e=>{if(e.target===track){content.scrollTop+=(e.clientY<thumb.getBoundingClientRect().top?-1:1)*content.clientHeight;}};
    thumb.onkeydown=e=>{const steps={ArrowUp:-17,ArrowDown:17,PageUp:-content.clientHeight,PageDown:content.clientHeight};if(e.key in steps){e.preventDefault();e.stopPropagation();content.scrollTop+=steps[e.key];}else if(e.key==='Home'||e.key==='End'){e.preventDefault();e.stopPropagation();content.scrollTop=e.key==='Home'?0:content.scrollHeight;}};
    let scrollbarFrame=null;const requestUpdate=()=>{if(scrollbarFrame!==null)return;scrollbarFrame=requestAnimationFrame(()=>{scrollbarFrame=null;update();});};
    content.addEventListener('scroll',requestUpdate,{passive:true});new ResizeObserver(requestUpdate).observe(content);new MutationObserver(requestUpdate).observe(content,{childList:true,subtree:true,characterData:true});
  }
}
function syncThemeLayout(){
  drawing?.syncControls();
  if(document.body.dataset.mobile==='true'&&selectedChat==='chat')selectChat('game');
  $('guess-form').querySelector('button').textContent=document.body.dataset.mobile==='true'?'Send':'↑';
  const classic=document.body.dataset.layout==='classic'&&!solo?.active;
  for(const [id,anchor] of [['guess-form','guess-form-home'],['round-controls','round-controls-home']]){
    const target=classic?$('classic-left-controls'):$(anchor).parentElement;
    if($(id).parentElement!==target){if(classic)target.append($(id));else $(anchor).after($(id));}
  }
}
function fitCanvas(){const wrap=$('canvas').parentElement;if(!wrap.clientWidth||!wrap.clientHeight)return;const width=wrap.clientWidth,height=wrap.clientHeight;$('canvas').style.width=`${width}px`;$('canvas').style.height=`${height}px`;const rect=wrap.getBoundingClientRect();document.body.style.setProperty('--solo-board-left',rect.left+'px');document.body.style.setProperty('--solo-board-top',rect.top+'px');wrap.style.setProperty('--board-left','0px');wrap.style.setProperty('--board-top','0px');wrap.style.setProperty('--board-width',`${width}px`);drawing?.resolution(solo?.active||telephoneMode()?.active?width:1000,solo?.active||telephoneMode()?.active?height:700,solo?.active||telephoneMode()?.active?(window.devicePixelRatio||1):1);drawing?.fit();}
new ResizeObserver(fitCanvas).observe($('canvas').parentElement);
try{const saved=JSON.parse(UrSketchStore.getItem(profileKey)||'null');if(saved){profiles=(saved.names||[]).filter(n=>typeof n==='string'&&validPlayerName(n));if(profiles.includes(saved.active)){activeName=saved.active;hasLocalProfile=true;}}}catch{}
$('player-name').value=activeName;
characterBuilder=createCharacterBuilder({initial:activeCharacter,onChange:value=>rememberCharacter(value,true)});
characterReady=(async()=>{
  try{
    const response=await fetch('/apps/ursketch/profile',{signal:AbortSignal.timeout(10000)});if(!response.ok)return;
    const saved=await response.json();ownsRooms=saved?.ownsRooms===true;roomAdmin?.render(state);
    if(saved?.name&&!nameDraft&&validPlayerName(saved.name)){rememberProfile(saved.name);$('player-name').value=saved.name;}
    if(saved?.avatar&&!characterDraft&&!characterBuilder.dirty){characterBuilder.restore(saved.avatar);rememberCharacter(saved.avatar,false);}
  }catch{}
})();
installClassicScrollbars();
const preferences=createSettings({notify:toast,onSocialOpen:connectPage?null:()=>void sketchbook?.refreshMine(),onNameChange:async name=>{await UrSketchStore.rename(name);rememberProfile(name);$('player-name').value=name;if(state&&host!==SELF)await api.poke(state.profileUpdates?'rename':'heartbeat',{name});await UrSketchStore.flush();},onResetDrawing:()=>drawing?.resetTools(),onStrokeWidth:value=>drawing?.setWidth(value),onChange:prefs=>{drawing?.configure(prefs);if(lastTheme!==prefs.theme){drawing?.resetView();lastTheme=prefs.theme;for(const row of $('players').children){const player=state?.players.find(p=>p.ship===row.dataset.ship);if(player)updatePlayerPortrait(row,player);}rosterSignature='';}gameAudio?.settings();social?.settings();sketchbook?.settings();solo?.refresh();phone?.refresh();voicemail?.refresh();syncThemeLayout();requestAnimationFrame(fitCanvas);}});
const buttonClick=createButtonClick({url:{"ButtonClick": "/apps/ursketch/media/aab3817ff6d6b7e0/audio/cues/ButtonClick.mp3", "CloseGuess": "/apps/ursketch/media/45ce5ea566101a31/audio/cues/CloseGuess.mp3", "Fireworks": "/apps/ursketch/media/6abac6841644b7d1/audio/cues/Fireworks.mp3", "HintNoise": "/apps/ursketch/media/29269f063d4fefaf/audio/cues/HintNoise.mp3", "JoinRoom": "/apps/ursketch/media/f960ddde6b03f9ea/audio/cues/JoinRoom.mp3", "NewRound": "/apps/ursketch/media/192ae75c6062a0a2/audio/cues/NewRound.mp3", "RemindsRules": "/apps/ursketch/media/c8f3b35dec323958/audio/cues/RemindsRules.mp3", "SomeoneElseGotTheWord": "/apps/ursketch/media/c47a746566111b61/audio/cues/SomeoneElseGotTheWord.mp3", "TickingNoise": "/apps/ursketch/media/b573d4be00730331/audio/cues/TickingNoise.mp3", "YouGotTheWord": "/apps/ursketch/media/6a416efa93ae0731/audio/cues/YouGotTheWord.mp3", "YourTurnToDraw": "/apps/ursketch/media/262d70bca42c5ffc/audio/cues/YourTurnToDraw.mp3"}.ButtonClick,getPrefs:()=>preferences.values});
document.addEventListener('click',event=>{const button=event.target.closest('button');if(!button||button.disabled)return;if(button.matches('#tool-grid button,#lighter,#darker,#solo-save,#start,#skip,#away-toggle,.room-name,.friend-join,.chat-room-invite,.studio-invitation button:first-of-type,#rejoin-room,#telephone-continue,#telephone-done,#telephone-edit,#telephone-next,#voicemail-done,.voicemail-join,.voicemail-album-next,#solo-prompt,#solo-regenerate'))void buttonClick.play();},true);
if(!connectPage){gameAudio=createGameAudio({urls:{"ButtonClick": "/apps/ursketch/media/aab3817ff6d6b7e0/audio/cues/ButtonClick.mp3", "CloseGuess": "/apps/ursketch/media/45ce5ea566101a31/audio/cues/CloseGuess.mp3", "Fireworks": "/apps/ursketch/media/6abac6841644b7d1/audio/cues/Fireworks.mp3", "HintNoise": "/apps/ursketch/media/29269f063d4fefaf/audio/cues/HintNoise.mp3", "JoinRoom": "/apps/ursketch/media/f960ddde6b03f9ea/audio/cues/JoinRoom.mp3", "NewRound": "/apps/ursketch/media/192ae75c6062a0a2/audio/cues/NewRound.mp3", "RemindsRules": "/apps/ursketch/media/c8f3b35dec323958/audio/cues/RemindsRules.mp3", "SomeoneElseGotTheWord": "/apps/ursketch/media/c47a746566111b61/audio/cues/SomeoneElseGotTheWord.mp3", "TickingNoise": "/apps/ursketch/media/b573d4be00730331/audio/cues/TickingNoise.mp3", "YouGotTheWord": "/apps/ursketch/media/6a416efa93ae0731/audio/cues/YouGotTheWord.mp3", "YourTurnToDraw": "/apps/ursketch/media/262d70bca42c5ffc/audio/cues/YourTurnToDraw.mp3"},getPrefs:()=>preferences.values,notify:toast});gameAudio.park();}
if(!connectPage)finale=createFinale({surface:$('canvas').parentElement,layer:$('game-finale'),getAudio:()=>gameAudio,getPrefs:()=>preferences.values,onEnd:()=>{if(state?.phase==='finished'){state={...state,celebrating:false,remainingMs:0,seconds:0};renderRoom(state);}}});
roomAdmin=createRoomAdmin({getState:()=>state,hasCreatedRooms:()=>ownsRooms,externalAdmin:()=>voicemail?.adminVisible,perform:(action,data)=>api.poke(action,data),notify:toast});roomAdmin.render(state);window.UrSketchRoomDiagnostics=entry=>roomAdmin.recordConnection(entry);
const voiceChat=!connectPage?createVoiceChat({self:SELF,subscribe:(handler,lost)=>api.subscribe('/calls',handler,false,SELF,'trunk',lost),unsubscribe:id=>api.unsubscribe(id),nativePoke:(...args)=>api.nativePoke(...args),getPrefs:()=>preferences.values,notify:toast}):null;
const socialChat=!connectPage?createSocialChat({self:SELF,subscribe:(handler,lost)=>api.subscribe('/dm/invited',handler,false,SELF,'chat',lost),unsubscribe:id=>api.unsubscribe(id),nativePoke:(...args)=>api.nativePoke(...args),peers:()=>social?.state.peers||[],voice:()=>voiceChat,onJoinInvite:target=>social.joinRoom(target),onUnreadChange:(ship,count)=>social?.unreadChanged(ship,count),notify:toast}):null;
if(socialChat){window.UrSketchChat=socialChat;$('feedback-dm').textContent='DM ~sarhut';}
social=createSocial({self:SELF,chat:socialChat,voice:voiceChat,inviteRoom:async peer=>{const current=telephoneMode()?.room||solo?.room||(state&&roomId?{host,room:roomId,title:state.title,mode:state.mode||'ursketch'}:null);if(!current)throw Error('Join a room before inviting a friend.');const url=new URL('/apps/ursketch/play',location.origin);url.searchParams.set('ship',current.host);url.searchParams.set('room',current.room);url.searchParams.set('mode',current.mode||'ursketch');await socialChat.sendText(peer,'Join me in '+current.title+': '+url.href);},getPrefs:()=>preferences.values,watchDms:(handler,lost)=>api.subscribe('/v4',handler,false,SELF,'chat',lost),perform:(action,data)=>api.poke(action,data,{host:SELF,room:''},'ursketch-social'),subscribe:handler=>api.subscribe('/friends',handler,true,SELF,'ursketch-social'),unsubscribe:id=>api.unsubscribe(id),profile:()=>({name:activeName,avatar:activeCharacter}),inspect:inspectPlayer,notify:toast,onFriendsChange:peers=>solo?.setFriends(peers),studio:()=>solo,currentRoom:()=>telephoneMode()?.room||solo?.room||(state&&roomId?{host,room:roomId,title:state.title,players:state.players.map(p=>p.ship)}:null),joinLounge:()=>api.nativePoke('groups','group-join',{flag:URSKETCH_LOUNGE_GROUP,'join-all':true}),join:async target=>{if(target.room?.startsWith('vm-')){await voicemail.open(target);return;}if(target.room?.startsWith('phone-')){await phone.open(target);return;}if(target.room?.startsWith('free-draw-')){const session=Number(target.room.split('-').at(-1));await solo.open({host:target.host,session});return;}if(roomId&&host===target.host&&roomId===target.room)return;if(roomId||solo?.active||telephoneMode()?.active)await leaveCurrentRoom();await browse(target.host);await joinRoom(target.room,target.title||'Drawing room');}});
const loungeChat=createLoungeChat({self:SELF,perform:(app,mark,json)=>api.nativePoke(app,mark,json),ensureGroups:()=>api.poke('ensure-groups',{}, {host:SELF,room:''}),onStatus:(text,retry)=>{if(retry){globalChatReady=false;chatControls();}chatStatus(text,retry);},onMessages:messages=>renderGlobalChat({kind:'global-chat',messages}),active:()=>!state&&!solo?.active&&!telephoneMode()?.active&&!voicemail?.browserOpen&&!connectPage&&!document.hidden&&preferences.values.showLoungeFeed&&sketchbook?.mode!=='gallery'});
if(!connectPage)sketchbook=createSketchbook({self:SELF,subscribe:async(...args)=>{await api.ensure();return api.subscribe(...args);},unsubscribe:id=>api.unsubscribe(id),nativePoke:(...args)=>api.nativePoke(...args),connectLounge:()=>loungeChat.connect(),currentRoom:()=>state&&roomId?{host,id:roomId,data:state}:null,getPrefs:()=>preferences.values,continueDrawing:async entry=>{if($('settings-dialog').open)$('settings-dialog').close();await solo.continueFrom(entry);},notify:toast});
renderProfiles();drawing=createDrawing({canvas:$('canvas'),colors,canDraw,canSend:()=>telephoneMode()?.active?connectionReady&&telephoneMode().canSend:connectionReady&&!roomRecovering&&canDraw(),retryFailedDraw:()=>!!telephoneMode()?.active||!!roomId&&(roomRecovering||!connectionReady),batchLimit:()=>telephoneMode()?.batchLimit||80,drainOnAck:()=>!!telephoneMode()?.active&&telephoneMode().batchLimit>80,isShared:()=>solo?.active||freeDraw(),canTargetUndo:()=>telephoneMode()?.active||solo?.active||state?.undoTargets===true,send:(action,data)=>{if(telephoneMode()?.active)return telephoneMode().send(action,data);if(solo?.active)return solo.send(action,data);const mosaic=state?.mode==='unveil'&&state.phase==='drawing'&&!unveilVisible()&&isArtist()?drawing.mosaic():null;return api.poke(action,{...(action==='draw'&&roomStream?{encoding:1,lines:data.lines.map(l=>UrSketchWire.pack(l))}:data),...(mosaic?{mosaic}:{})});},error:e=>{if(telephoneMode()?.active){const mode=telephoneMode(),room=mode.room;roomAdmin?.recordConnection?.({event:voicemail?.active?'Voicemail drawing delivery delayed':'telurphone drawing delivery delayed',host:room?.host,room:room?.room,detail:e.message||String(e)});return;}if(roomId&&(!connectionReady||roomRecovering))logRoomConnection('Drawing delivery delayed',e.message||String(e));else toast(e.message||String(e));},onDraw:()=>telephoneMode()?.active?telephoneMode().drew():solo?.active?solo.drew():dismissBanner(),onSwitchChat:()=>solo?.active?solo.toggle():selectChat(selectedChat==='game'?'chat':'game',true,true),getPrefs:()=>preferences.values,onArrangementChange:value=>preferences.setToolArrangement(value),storageKey:`ursketch.palettes.${SELF}`});
if(!connectPage)solo=createSoloStudio({self:SELF,coordinator:DISCOVERY_HOST,inspect:inspectPlayer,subscribe:async(path,handler,target=SELF)=>{await api.ensure();return api.subscribe(path,handler,true,target,'ursketch-studio');},unsubscribe:id=>api.unsubscribe(id),perform:(action,data={})=>api.nativePoke('ursketch-studio','json',{action,...data}),archive:entry=>api.nativePoke('ursketch-gallery','json',{action:'local-capture',entry}),profile:()=>({name:activeName,avatar:activeCharacter}),drawing:()=>drawing,audio:()=>gameAudio,notify:toast,fit:()=>{syncThemeLayout();requestAnimationFrame(fitCanvas);},onLeave:()=>{syncThemeLayout();showLobby();},beforeOpen:async()=>{if(roomId||telephoneMode()?.active)await leaveCurrentRoom();},onDirectory:()=>{if(!state&&!solo?.active)renderRoomList();},onRecovery:()=>{if(!state&&!solo?.active)renderRoomList();},onPresence:room=>social.presence(room)});
if(!connectPage)phone=createTelurphone({self:SELF,coordinator:DISCOVERY_HOST,servers:TELURPHONE_SERVERS,subscribe:async(path,handler,ship=SELF,initial=true)=>{await api.ensure();return api.subscribe(path,handler,initial,ship,'ursketch-telurphone');},unsubscribe:id=>api.unsubscribe(id),perform:async json=>{await characterReady;return api.nativePoke('ursketch-telurphone','json',{...json,name:activeName,avatar:activeCharacter});},profile:()=>({name:activeName,avatar:activeCharacter}),drawing:()=>drawing,audio:()=>gameAudio,prefs:()=>preferences.values,inspect:inspectPlayer,fit:()=>{syncThemeLayout();requestAnimationFrame(fitCanvas);},notify:toast,beforeOpen:async()=>{if(roomId||solo?.active||telephoneMode()?.active)await leaveCurrentRoom();gameAudio?.park();finale?.stop();roomAdmin?.render(null);sketchbook?.leaveRoom();},onLeave:()=>showLobby(),onDirectory:()=>{if(!state&&!solo?.active&&!telephoneMode()?.active){renderRoomList();renderPlayerTotal();}},onPresence:room=>social.presence(room),archivePresentation:json=>api.nativePoke('ursketch-gallery','json',json)});
restoreRecovery();
if(!connectPage)voicemail=createVoicemail({creation:telephoneCreation,self:SELF,host:"~picter-dozzod-sarhut",subscribe:async(path,handler,ship=SELF,initial=true)=>{await api.ensure();return api.subscribe(path,handler,initial,ship,'ursketch-voicemail');},unsubscribe:id=>api.unsubscribe(id),perform:async json=>{await characterReady;return api.nativePoke('ursketch-voicemail','json',json);},profile:()=>({name:activeName,avatar:activeCharacter}),drawing:()=>drawing,audio:()=>gameAudio,notify:toast,fit:()=>{syncThemeLayout();requestAnimationFrame(fitCanvas);},beforeOpen:async()=>{if(roomId||solo?.active||telephoneMode()?.active)await leaveCurrentRoom();gameAudio?.park();finale?.stop();roomAdmin?.render(null);sketchbook?.leaveRoom();},onLeave:()=>showLobby(),onPresence:room=>social.presence(room),archive:json=>api.nativePoke('ursketch-gallery','json',json),inspect:inspectPlayer});
if(voicemail)voicemail.setPrefs(()=>preferences.values);roomAdmin.render(state);
if(!connectPage)run(async()=>{if(!SELF)throw new Error('Open urSketch through your Urbit ship at /apps/ursketch.');restoreKnownHosts();await api.ensure();host=SELF;$('host').value='';history.replaceState(null,'',location.pathname);operation('browse-status','');renderRoomList();busyControls();for(const room of OFFICIAL_ROOMS)void watchHost(room.host).catch(()=>{});void watchHost(SELF).catch(()=>{});void watchOtherHosts();void social.start();void socialChat?.start();void voiceChat?.start();void phone.start().catch(e=>toast(e.message));void voicemail.start().catch(()=>{});void solo.start().catch(e=>toast(e.message));void social.presence(null);void connectLoungeAfterRooms();});

window.addEventListener('ursketch:ship-sync',event=>{const saved=event.detail;if(saved.name&&!nameDraft){activeName=saved.name;$('player-name').value=activeName;renderProfiles();}if(saved.avatar&&!characterDraft&&!characterBuilder.dirty){activeCharacter=normalizeCharacter(saved.avatar);characterBuilder.restore(activeCharacter);}});

window.addEventListener('pagehide',()=>{loungeChat.stop();sketchbook?.stop();phone?.stop();voicemail?.stop();});

window.addEventListener('ursketch:ship-sync',()=>{if(!state)restoreRecovery();});

if(!connectPage&&['social','drawings'].includes(new URLSearchParams(location.search).get('settings'))){$('browser-settings').click();$('tab-drawings').click();}
