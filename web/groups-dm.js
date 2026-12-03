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
