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

/* Source footage supplies the animation; the theme song starts independently. */
'use strict';
(() => {
  const $=id=>document.getElementById(id),video=$('intro-video'),play=$('intro-play');
  const track={"fps":24,"width":1620,"height":1080,"frames":[[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1428,751,324,346],[1428,751,324,346],[1439,751,302,346],[1439,751,302,346],[1451,751,282,346],[1451,751,282,346],[1463,751,258,346],[1463,751,258,346],[1475,751,238,346],[1475,751,238,346],[1486,751,216,346],[1486,751,216,346],[1498,751,196,346],[1498,751,196,346],[1510,751,172,346],[1510,751,172,346],[1522,751,152,346],[1522,751,152,346],[1533,751,130,346],[1533,751,130,346],[1545,751,110,346],[1545,751,110,346],[1557,751,86,346],[1557,751,86,346],[1570,751,60,346],[1570,751,60,346],[1581,751,42,346],[1581,751,42,346],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1591,749,22,310],[1583,750,38,340],[1583,750,38,340],[1497,751,206,346],[1497,751,206,346],[1410,752,372,344],[1410,752,372,344],[1438,751,312,346],[1438,751,312,346],[1416,752,344,344],[1416,752,344,344],[1431,751,314,346],[1431,751,314,346],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1428,752,324,344],[1428,752,324,344],[1439,751,302,346],[1439,751,302,346],[1451,751,282,346],[1451,751,282,346],[1463,751,258,346],[1463,751,258,346],[1475,751,238,346],[1475,751,238,346],[1486,751,216,346],[1486,751,216,346],[1498,751,196,346],[1498,751,196,346],[1510,751,172,346],[1510,751,172,346],[1522,751,152,346],[1522,751,152,346],[1533,751,130,346],[1533,751,130,346],[1545,751,110,346],[1545,751,110,346],[1557,751,86,346],[1557,751,86,346],[1570,751,60,346],[1570,751,60,346],[1581,751,42,346],[1581,751,42,346],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1591,750,22,308],[1583,751,38,342],[1583,751,38,342],[1497,751,206,346],[1497,751,206,346],[1410,752,372,344],[1410,752,372,344],[1438,751,312,346],[1438,751,312,346],[1416,752,344,344],[1416,752,344,344],[1431,751,314,346],[1431,751,314,346],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1416,752,344,344],[1428,751,324,346],[1428,751,324,346],[1439,751,302,346],[1439,751,302,346],[1451,751,282,346],[1451,751,282,346],[1463,751,258,346],[1463,752,258,348],[1438,751,312,346],[1475,751,238,346],[1439,752,326,348],[1439,752,326,348],[1439,752,326,348],[1439,752,326,348],[1439,752,326,348],[1439,752,326,348]],"brightness":[1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,1.0,0.9685,0.9382,0.9139,0.8836,0.8536,0.8233,0.7917,0.7666,0.7351,0.7089,0.6773,0.6444,0.6272,0.5898,0.56,0.5279,0.4981,0.4704,0.443,0.4085,0.3812,0.3539,0.3265,0.2921,0.2662,0.2334,0.2096,0.1768,0.1477,0.117,0.0894,0.0673,0.0399,0.0071]},settingsKey='ursketch.settings.v1',themeUrl='/apps/ursketch/media/dc3e0a37af589226/audio/music/theme_song.mp3';
  const buttonClick=createButtonClick({url:'/apps/ursketch/media/aab3817ff6d6b7e0/audio/cues/ButtonClick.mp3',getPrefs:()=>preferences.values});
  const music=new Audio();music.preload='auto';music.loop=true;
  let prefs={},unlocked=false,pendingMusic=null,loading=null,videoUrl=null,poster=null,visualPaused=false,framePending=false,leaving=false,lastPosition=null;
  const systemMotion=matchMedia('(prefers-reduced-motion: reduce)');
  // Render the decoded footage and the repaired background in one sRGB surface.
  // A video compositor can display different blue values from drawImage samples.
  const scene=$('intro-scene'),context=scene.getContext('2d',{alpha:false,willReadFrequently:true});
  const status=text=>$('intro-status').textContent=text;
  const themeEnabled=()=>(prefs.themeVolume??100)>0&&!prefs.muted&&prefs.volume>0;
  function paintFrame(source){
    if(!source)return;
    context.drawImage(source,0,0,track.width,track.height);
    const image=context.getImageData(0,0,track.width,track.height),d=image.data;
    const at=(x,y)=>Array.from(d.slice((y*track.width+x)*4,(y*track.width+x)*4+3));
    const sky=at(1590,10),circle=[45,100,154].map((v,i)=>Math.round(v*sky[i]/[159,193,224][i])),tolerance=Math.max(1,Math.round(8*sky[2]/224));
    // The original sample at (738,70) is occluded by the exclamation and bulb.
    // Use the measured circle palette, scaled only by the unobstructed sky fade.
    // Flatten compression noise in both solid blues. The canvas edge and page
    // then contain identical pixels, including during the source's fade to black.
    for(let i=0;i<d.length;i+=4){
      let colour=null;
      if(Math.abs(d[i]-sky[0])<=tolerance&&Math.abs(d[i+1]-sky[1])<=tolerance&&Math.abs(d[i+2]-sky[2])<=tolerance)colour=sky;
      else if(Math.abs(d[i]-circle[0])<=tolerance&&Math.abs(d[i+1]-circle[1])<=tolerance&&Math.abs(d[i+2]-circle[2])<=tolerance)colour=circle;
      if(colour){d[i]=colour[0];d[i+1]=colour[1];d[i+2]=colour[2];}
    }
    context.putImageData(image,0,0);
    const css=c=>`rgb(${c.join(',')})`;
    // Cover the original logo and codec ringing, following its lower S tail.
    // A full rectangle down to y=280 erases the orange-haired woman's crown.
    // These source-space bounds leave her original hair and outline untouched.
    context.save();context.beginPath();
    context.rect(940,0,680,240);
    context.rect(1024,240,160,8);context.rect(1040,248,144,8);
    context.rect(1056,256,128,8);context.rect(1072,264,112,8);context.clip();
    context.fillStyle=css(sky);context.fillRect(940,0,680,280);
    context.fillStyle=css(circle);context.beginPath();context.arc(738,532,511,0,Math.PI*2);context.fill();context.restore();
    document.documentElement.style.setProperty('--intro-sky',css(sky));
  }
  function align(){
    // Use the media element's local playhead for every replay, independently
    // of callback presentation timestamps that may belong to another timeline.
    const time=video.readyState>=2?video.currentTime:0;
    const wrapped=lastPosition!==null&&time<lastPosition-.5;lastPosition=time;
    const n=Math.max(0,Math.min(track.frames.length-1,Math.floor(time*track.fps+.001))),[x,y,w,h]=track.frames[n];
    play.style.left=`${x/track.width*100}%`;play.style.top=`${y/track.height*100}%`;play.style.width=`${w/track.width*100}%`;play.style.height=`${h/track.height*100}%`;
    paintFrame(video.readyState>=2?video:poster);$('intro-wordmark').style.filter=`url(#logo-alpha-cleanup) brightness(${track.brightness[n]??1})`;
    if(!video.paused&&!visualPaused&&unlocked&&themeEnabled()){
      // The MP3 and video have slightly different durations. Explicitly reset
      // audio on every visual wrap, including recovery from an ended song.
      if(wrapped||(!music.paused&&Math.abs(music.currentTime-time)>.18)){try{music.currentTime=time;}catch{}}
      if(wrapped&&music.paused)void startMusic();
    }
  }
  function frames(){
    if(framePending||video.paused||document.hidden)return;framePending=true;
    if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(()=>{framePending=false;align();frames();});
    else requestAnimationFrame(()=>{framePending=false;align();frames();});
  }
  async function output(){
    if(music.setSinkId&&music.sinkId!==prefs.output){try{await music.setSinkId(prefs.output||'');}catch{try{await music.setSinkId('');}catch{}}}
  }
  function startMusic(){
    if(!themeEnabled()||document.hidden||leaving)return Promise.resolve();
    if(pendingMusic)return pendingMusic;
    if(!music.src)music.src=themeUrl;
    if(!music.paused){void output();return Promise.resolve();}
    if(!video.paused&&video.readyState>=2){try{music.currentTime=video.currentTime;}catch{}}
    // Call play synchronously so a real pointer/key event can unlock browser audio.
    pendingMusic=music.play().then(()=>{unlocked=true;if(!themeEnabled()||document.hidden||leaving)music.pause();else status('');})
      .catch(()=>{status('Theme music will start after your first interaction if your browser blocks autoplay.');})
      .finally(()=>{pendingMusic=null;});
    void output();return pendingMusic;
  }
  async function load(){
    if(loading)return loading;
    loading=(async()=>{try{
      const response=await fetch('/apps/ursketch/media/03b6bde870e95c7c/video/intro.mp4',{cache:'force-cache'});if(!response.ok)throw new Error('Video unavailable');
      videoUrl=URL.createObjectURL(await response.blob());
      const metadata=new Promise((resolve,reject)=>{video.addEventListener('loadedmetadata',resolve,{once:true});video.addEventListener('error',reject,{once:true});});
      video.src=videoUrl;video.load();await metadata;
      if(!visualPaused&&!document.hidden&&!leaving){if(!music.paused&&Number.isFinite(video.duration))video.currentTime=music.currentTime%video.duration;await video.play();}
    }catch{loading=null;status('Animation unavailable. Use Play now to continue.');$('intro-fallback').hidden=false;}})();
    return loading;
  }
  async function setVisualPaused(value){
    visualPaused=value;if(value){video.pause();if((prefs.reduceMotion||systemMotion.matches)&&video.readyState>=1)video.currentTime=1/12;paintFrame(video.readyState>=2?video:poster);return;}
    await load();if(!visualPaused&&!document.hidden&&!leaving)try{if(!music.paused&&Number.isFinite(video.duration))video.currentTime=music.currentTime%video.duration;await video.play();}catch{status('Use Settings to change Reduce motion, or choose Play now.');}
  }
  function applyPrefs(next){
    prefs=next;music.volume=(prefs.volume/100)*((prefs.themeVolume??100)/100);music.muted=!!prefs.muted;
    if(!themeEnabled())music.pause();else void startMusic();
    const reduced=!!prefs.reduceMotion||systemMotion.matches;
    if(reduced!==visualPaused)void setVisualPaused(reduced);
  }
  const preferences=createSettings({notify:status,onChange:applyPrefs});
  function refreshPrefs(){preferences.refresh();}
  function interaction(event){if(event.isTrusted&&(!unlocked||music.paused))void startMusic();}
  document.addEventListener('pointerdown',interaction,{capture:true});document.addEventListener('keydown',interaction,{capture:true});
  video.addEventListener('playing',frames);video.addEventListener('seeked',()=>align());
  video.addEventListener('error',()=>{status('Animation unavailable. Use Play now to continue.');$('intro-fallback').hidden=false;});
  let resumeHelp=false;
  $('intro-instructions').onclick=()=>{resumeHelp=!visualPaused;void setVisualPaused(true);$('intro-help').showModal();};
  $('intro-help').addEventListener('close',()=>{if(resumeHelp)void setVisualPaused(!!prefs.reduceMotion||systemMotion.matches);});
  function leave(){leaving=true;video.pause();music.pause();}
  play.addEventListener('click',event=>{event.preventDefault();const clicked=buttonClick.play();leave();void Promise.all([clicked,UrSketchStore.flush()]).then(()=>location.assign(preferences.values.skipConnect?'/apps/ursketch/play':'/apps/ursketch/connect')).catch(()=>{status('Your ship could not save the settings. Please retry.');leaving=false;});});$('intro-fallback').addEventListener('click',event=>{event.preventDefault();play.click();});
  document.addEventListener('visibilitychange',async()=>{if(document.hidden){video.pause();music.pause();}else{if(pendingMusic)await pendingMusic;refreshPrefs();if(!visualPaused)void setVisualPaused(false);}});
  window.addEventListener('storage',event=>{if(event.key===settingsKey)refreshPrefs();});
  window.addEventListener('pagehide',event=>{leave();if(!event.persisted&&videoUrl)URL.revokeObjectURL(videoUrl);});
  window.addEventListener('pageshow',event=>{if(event.persisted){leaving=false;refreshPrefs();if(!visualPaused)void setVisualPaused(false);}});
  systemMotion.addEventListener?.('change',()=>void setVisualPaused(!!prefs.reduceMotion||systemMotion.matches));
  const image=src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src;});
  Promise.all([image('/apps/ursketch/media/3cd27feef6be5d8c/images/intro-poster.jpg').then(img=>{poster=img;paintFrame(img);}),image('/apps/ursketch/media/53160c12c3b4aa4d/images/ursketch-logo.png')])
    .then(()=>document.body.classList.add('art-ready')).catch(()=>{status('Artwork unavailable. Use Play now to continue.');$('intro-fallback').hidden=false;});
  align();if(!visualPaused)void load();
})();
