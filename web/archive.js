/* Preserve the artist's visible game screen before the next room update mutates it.
 * html-to-image 1.11.13 is bundled locally under its MIT license. */
const UrSketchArchive=(()=>{
  function freeze(){
    const width=innerWidth,height=innerHeight,root=document.createElement('div'),scrolls=[];
    function copy(source){
      if(source.nodeType===Node.TEXT_NODE)return source.cloneNode();
      if(source.nodeType!==Node.ELEMENT_NODE)return null;
      const style=getComputedStyle(source);if(style.display==='none'||source.matches('script,style,dialog,#toast,.toast,[data-no-capture]'))return null;
      let clone;
      if(source instanceof HTMLCanvasElement){clone=document.createElement('img');clone.src=source.toDataURL('image/png');}
      else clone=source.cloneNode(false);
      if(source.namespaceURI!=='http://www.w3.org/2000/svg')clone.removeAttribute('id');clone.removeAttribute('autofocus');clone.removeAttribute('draggable');
      for(const property of style)clone.style.setProperty(property,style.getPropertyValue(property),'important');
      if(source instanceof HTMLCanvasElement){clone.style.setProperty('overflow','visible','important');clone.style.setProperty('object-fit','fill','important');}
      clone.style.setProperty('animation','none','important');clone.style.setProperty('transition','none','important');clone.style.setProperty('caret-color','transparent','important');
      if(source instanceof HTMLInputElement)clone.setAttribute('value',source.value);
      if(source instanceof HTMLTextAreaElement)clone.textContent=source.value;
      if(!(source instanceof HTMLCanvasElement)&&!(source instanceof HTMLTextAreaElement))for(const child of source.childNodes){const result=copy(child);if(result)clone.append(result);}
      for(const pseudo of ['::before','::after']){const ps=getComputedStyle(source,pseudo);if(!ps.content||['none','normal'].includes(ps.content))continue;const span=document.createElement('span');for(const property of ps)span.style.setProperty(property,ps.getPropertyValue(property));span.textContent=ps.content.replace(/^['"]|['"]$/g,'');span.style.content='normal';if(pseudo==='::before')clone.prepend(span);else clone.append(span);}
      if(source.scrollTop||source.scrollLeft)scrolls.push([clone,source.scrollLeft,source.scrollTop]);
      return clone;
    }
    root.className=document.body.className+' ursketch-frozen';Object.assign(root.dataset,document.body.dataset);const pseudoStyle=document.createElement('style');pseudoStyle.textContent='.ursketch-frozen *::before,.ursketch-frozen *::after{content:none!important}';root.append(pseudoStyle);
    const bodyStyle=getComputedStyle(document.body);for(const property of bodyStyle)root.style.setProperty(property,bodyStyle.getPropertyValue(property));
    Object.assign(root.style,{position:'relative',width:width+'px',height:height+'px',margin:'0',padding:'0',overflow:'hidden',transform:'translateZ(0)'});
    for(const source of [document.querySelector('body>header'),document.querySelector('body>main')])if(source){const clone=copy(source);if(clone)root.append(clone);}
    for(const pseudo of ['::before','::after']){const ps=getComputedStyle(document.body,pseudo);if(!ps.content||['none','normal'].includes(ps.content))continue;const decoration=document.createElement('span');for(const property of ps)decoration.style.setProperty(property,ps.getPropertyValue(property));decoration.textContent=ps.content.replace(/^['"]|['"]$/g,'');decoration.style.content='normal';if(pseudo==='::before')root.prepend(decoration);else root.append(decoration);}
    const stage=document.createElement('div');stage.dataset.noCapture='true';Object.assign(stage.style,{position:'fixed',left:'-100000px',top:'0',width:width+'px',height:height+'px',pointerEvents:'none'});stage.append(root);document.body.append(stage);
    // foreignObject does not preserve scroll offsets: translate each scrolled content box.
    for(const [element,x,y] of scrolls){const inner=document.createElement('div');while(element.firstChild)inner.append(element.firstChild);Object.assign(inner.style,{transform:`translate(${-x}px,${-y}px)`,display:'flow-root'});element.append(inner);element.style.overflow='hidden';}
    const theme=document.body.dataset.theme||'classic';
    return{width,height,theme,async render(){try{await Promise.all([...root.querySelectorAll('img')].map(image=>image.decode()));const png=await htmlToImage.toPng(root,{width,height,pixelRatio:1,cacheBust:false,skipFonts:false});if(png.length>5500000)throw Error('This capture is too large to save. Please use a smaller game window.');const image=new Image();image.src=png;await image.decode();const canvas=document.createElement('canvas');canvas.width=Math.min(400,width);canvas.height=Math.round(height*canvas.width/width);canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);return{png,thumbnail:canvas.toDataURL('image/png'),width,height,theme};}finally{stage.remove();}},dispose(){stage.remove();}};
  }
  async function snapshot(entry){return UrSketchArt.svg(entry.lines||[]);}
  async function raster(source){if(source.startsWith('data:image/png;'))return(await fetch(source)).blob();const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));try{const image=new Image();image.src=url;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.naturalWidth||1000;canvas.height=image.naturalHeight||700;canvas.getContext('2d').drawImage(image,0,0);return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Could not export PNG')),'image/png'));}finally{URL.revokeObjectURL(url);}}
  function download(blob,name){const link=document.createElement('a'),url=URL.createObjectURL(blob);link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  return{freeze,snapshot,raster,download};
})();
