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
