/* Render native drawing commands only when viewed or explicitly exported. */
const UrSketchArchive=(()=>{
  async function snapshot(entry){const source=UrSketchArt.svg(entry.lines||[]);const width=Number(entry.width),height=Number(entry.height);return width>0&&height>0?source.replace('width="1000" height="700"',`width="${Math.round(width)}" height="${Math.round(height)}" preserveAspectRatio="none"`):source;}
  async function raster(source){if(source.startsWith('data:image/png;'))return(await fetch(source)).blob();const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));try{const image=new Image();image.src=url;await image.decode();const canvas=document.createElement('canvas');canvas.width=image.naturalWidth||1000;canvas.height=image.naturalHeight||700;canvas.getContext('2d').drawImage(image,0,0);return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Could not export PNG')),'image/png'));}finally{URL.revokeObjectURL(url);}}
  function download(blob,name){const link=document.createElement('a'),url=URL.createObjectURL(blob);link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  return{snapshot,raster,download};
})();
