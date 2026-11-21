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
