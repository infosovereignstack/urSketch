/* Only answers already disclosed to this player enter this ship-backed history. */
const UrSketchFeedback=(()=>{
  const key='ursketch.feedback.words.v1',$=id=>document.getElementById(id);
  const plain=value=>String(value??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g,'');
  const response=value=>Array.from(plain(value)).slice(0,500).join('');
  function words(){try{const saved=JSON.parse(UrSketchStore.getItem(key)||'[]');return Array.isArray(saved)?[...new Set(saved.filter(w=>typeof w==='string'&&w.length>0&&w.length<=64&&!/[\x00-\x1f\x7f]/.test(w)))].slice(0,10):[];}catch{return[];}}
  function remember(word){
    if(typeof word!=='string'||!word.trim()||word.length>64||/[\x00-\x1f\x7f]/.test(word))return;
    const previous=words();if(previous[0]===word)return;
    UrSketchStore.setItem(key,JSON.stringify([word,...previous.filter(w=>w!==word)].slice(0,10)));render();
  }
  function observe(view,messages=[]){
    for(const m of messages){
      let match;
      if(m.kind==='round-result')match=m.text?.match(/word: "([^\r\n]+)"$/);
      else if(m.kind==='found-word')match=m.text?.match(/^You found the word: (.+)!$/);
      else if(m.kind==='artist-word')match=m.text?.match(/^You're up next to draw! Your word is: (.+)$/);
      if(match)remember(match[1]);
    }
    const self=UrSketchStore.ship||window.URSKETCH_SHIP;
    if(['reveal','finished'].includes(view.phase)||view.phase==='drawing'&&view.players?.[0]?.ship===self)remember(view.answer);
  }
  function draft(word,reason,text){
    if(!words().includes(word))return null;
    const labels={hard:'This word is too hard',misspelled:'Misspelled',other:'Other'};
    if(!Object.hasOwn(labels,reason))return null;
    const note=response(text).trim();if(reason==='other'&&!note)return null;
    const version='URSKETCH_FEEDBACK_VERSION';
    const body=`Word: ${word}\nFeedback: ${labels[reason]}${reason==='other'?'\n'+note:''}\n\nurSketch ${version}\nUrbit ID: ${UrSketchStore.ship||window.URSKETCH_SHIP||''}`;
    return 'mailto:support@ursketch.net?subject='+encodeURIComponent('urSketch word feedback: '+word)+'&body='+encodeURIComponent(body);
  }
  function update(){
    if(!$('feedback-word'))return;
    const other=$('feedback-reason').value==='other';$('feedback-custom').hidden=!other;
    const text=response($('feedback-text').value);if(text!==$('feedback-text').value)$('feedback-text').value=text;
    $('feedback-count').value=String(Array.from(text).length);
    const href=draft($('feedback-word').value,$('feedback-reason').value,text),link=$('feedback-draft');
    if(href)link.href=href;else link.removeAttribute('href');link.setAttribute('aria-disabled',String(!href));
  }
  function render(){
    const select=$('feedback-word');if(!select)return;
    const previous=select.value,list=words();select.replaceChildren(...list.map(w=>new Option(w,w)));
    if(list.includes(previous))select.value=previous;
    select.disabled=$('feedback-reason').disabled=!list.length;$('feedback-empty').hidden=!!list.length;update();
  }
  function setup(){
    $('feedback-word').onchange=update;$('feedback-reason').onchange=update;$('feedback-text').oninput=update;
    $('feedback-draft').onclick=e=>{update();if(!$('feedback-draft').hasAttribute('href')){e.preventDefault();$('feedback-status').textContent='Select a word and enter a response for Other.';}else $('feedback-status').textContent='Opening your email app. Send the draft there to submit your feedback.';};
    let opening=false;
    $('feedback-dm').onclick=()=>{if(opening)return;opening=true;$('feedback-dm-status').textContent='';void openGroupsDm('~sarhut').catch(error=>{$('feedback-dm-status').textContent=error.message||'Could not open Groups.';}).finally(()=>{opening=false;});};
    window.addEventListener('ursketch:ship-sync',render);render();
  }
  return{observe,render,setup};
})();
