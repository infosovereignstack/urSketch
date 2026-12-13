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
