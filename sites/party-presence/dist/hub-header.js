/* Compact only after the hub surface itself scrolls, never the surrounding lab. */
(() => {
  'use strict';
  const COMPACT_AT = 28;
  const EXPAND_AT = 8;
  let hub = null;
  let scroller = null;
  let frame = null;
  let cleanups = [];

  function refresh() {
    if(!hub || !scroller)return;
    const supported=hub.dataset.layout==='line' || hub.dataset.layout==='bar';
    let compact=supported && hub.dataset.headerCompact==='true';
    if(!supported || scroller.scrollTop<=EXPAND_AT)compact=false;
    else if(scroller.scrollTop>=COMPACT_AT)compact=true;
    const value=String(compact);
    if(hub.dataset.headerCompact!==value)hub.dataset.headerCompact=value;
  }
  function schedule() {
    if(frame!==null)return;
    frame=requestAnimationFrame(()=>{frame=null;refresh();});
  }
  function init() {
    destroy();
    hub=document.querySelector('#hub');
    scroller=hub?.querySelector(':scope > .hub-main');
    if(!hub || !scroller){hub=null;scroller=null;return false;}
    const onScroll=event=>{if(event.target===scroller)schedule();};
    scroller.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('resize',schedule);
    cleanups.push(()=>scroller?.removeEventListener('scroll',onScroll));
    cleanups.push(()=>window.removeEventListener('resize',schedule));
    const observer=new MutationObserver(schedule);
    observer.observe(hub,{attributes:true,attributeFilter:['data-layout']});
    cleanups.push(()=>observer.disconnect());
    refresh();
    return true;
  }
  function destroy() {
    if(frame!==null)cancelAnimationFrame(frame);
    frame=null;
    cleanups.forEach(cleanup=>cleanup());
    cleanups=[];
    if(hub)hub.dataset.headerCompact='false';
    hub=null;
    scroller=null;
  }

  window.PartyHubHeader=Object.freeze({init,refresh,destroy});
  init();
})();
