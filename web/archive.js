/* Classic round keepsakes are rebuilt from the host's immutable vector record. */
const UrSketchArchive=(()=>{
  const cache=new Map();
  const escape=v=>UrSketchArt.escape(v);
  async function embedded(url){if(!cache.has(url))cache.set(url,fetch(url).then(r=>{if(!r.ok)throw Error('Could not load a capture asset');return r.blob();}).then(blob=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);})).catch(e=>{cache.delete(url);throw e;}));return cache.get(url);}
  async function avatar(value,x,y,size=50){
    const svg=createCharacter(value);svg.setAttribute('x',x);svg.setAttribute('y',y);svg.setAttribute('width',String(size));svg.setAttribute('height',String(size));
    for(const image of svg.querySelectorAll('image'))image.setAttribute('href',await embedded(image.getAttribute('href')));
    return new XMLSerializer().serializeToString(svg);
  }
  function wrap(text,max){const rows=[];let line='';for(const word of String(text).split(/\s+/)){if(line.length+word.length+1>max&&line){rows.push(line);line='';}for(let i=0;i<word.length;i+=max){const part=word.slice(i,i+max);if(i){rows.push(line);line=part;}else line+=(line?' ':'')+part;}}if(line)rows.push(line);return rows;}
  async function snapshot(entry){
    const logo=document.querySelector('#browser-logo')?.src||document.querySelector('.game-logo')?.src;let art=UrSketchArt.svg(entry.lines);art=art.replace('<svg ', '<svg x="590" y="100" ');
    const players=[...(entry.players||[])].sort((a,b)=>b.score-a.score);let roster='';
    const rowHeight=Math.min(52,680/Math.max(1,players.length));for(const [i,p] of players.entries()){const y=110+i*rowHeight;roster+=await avatar(p.avatar,12,y,Math.min(50,rowHeight-2));roster+=`<text x="68" y="${y+rowHeight/2+4}" font-size="12" clip-path="url(#roster-names)">${escape(p.name)}</text><text x="205" y="${y+rowHeight/2+4}" text-anchor="end" font-size="12">${p.score}</text>`;}
    let row=0,guesses='';for(const g of (entry.guesses||[]).slice(-28)){for(const line of wrap(`${g.name}: ${g.text}`,42)){if(row>=40)break;guesses+=`<text x="238" y="${122+row++*16}" font-size="13">${escape(line)}</text>`;}}
    const image=logo?`<image href="${await embedded(logo)}" x="12" y="10" width="175" height="70" preserveAspectRatio="xMidYMid meet"/>`:'';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="850" viewBox="0 0 1600 850"><defs><clipPath id="roster-names"><rect x="68" y="105" width="125" height="695"/></clipPath><linearGradient id="chrome" x2="0" y2="1"><stop stop-color="#f5f5f5"/><stop offset="1" stop-color="#aaa"/></linearGradient></defs><metadata>${escape(JSON.stringify(entry))}</metadata><rect width="1600" height="850" fill="url(#chrome)"/><g font-family="Verdana,Arial,sans-serif" fill="#000">${image}<text x="238" y="28" font-size="16">Round ${entry.round} of ${entry.rounds} in ${escape(entry.title)} by ${escape(entry.name)}</text><text x="238" y="55" font-size="18">Word: <tspan fill="red" font-weight="bold">${escape(entry.answer)}</tspan></text><text x="12" y="96" font-size="14">Users (${players.length})</text><text x="236" y="96" font-size="14">Game · public guesses</text><rect x="8" y="102" width="212" height="700" fill="#fff" stroke="#888" stroke-width="3"/><rect x="230" y="102" width="350" height="700" fill="#ffffdf" stroke="#888" stroke-width="3"/><rect x="588" y="98" width="1004" height="704" fill="#fff" stroke="#888" stroke-width="3"/>${roster}${guesses}${art}<text x="14" y="831" font-size="12">${escape(entry.answer)} — ${escape(entry.name)} (${escape(entry.artist)}) · ${escape(entry.host)} · ${escape(new Date(entry.at).toLocaleString())}</text></g></svg>`;
  }
  async function raster(svg){const blob=new Blob([svg],{type:'image/svg+xml'}),url=URL.createObjectURL(blob);try{const image=new Image();image.src=url;await image.decode();const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=850;canvas.getContext('2d').drawImage(image,0,0);return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Could not export PNG')),'image/png'));}finally{URL.revokeObjectURL(url);}}
  function download(blob,name){const link=document.createElement('a'),url=URL.createObjectURL(blob);link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  return{snapshot,raster,download};
})();
