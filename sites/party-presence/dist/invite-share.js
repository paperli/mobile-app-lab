/* Hub invite, matching the game invite in the invite-link prototype
   (packages/invite: share sheet + link preview + invite message).
   Phone hub: the iOS share sheet slides up inside the phone.
   Desktop hub: the same content in a popover anchored to the Invite button. */
(() => {
  'use strict';
  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const svg = (body,size=18) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const ICON = {
    copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/>',
    msg:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    share:'<path d="M12 15V3m-4 4 4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
    close:'<path d="M6 6l12 12M18 6L6 18"/>'
  };
  // Contacts suggested by the share sheet: friends not in the party yet.
  const PEOPLE = [
    {name:'Taylor',color:'#E86AA6'},{name:'Jordan',color:'#4C6EF5'},{name:'Priya',color:'#1B9E5C'},{name:'Chris',color:'#FF9F1C'},{name:'Dana',color:'#9B5DE5'}
  ];
  let active = null; // {el, cleanup}

  /** The preview that travels with the link, as in the game invite. */
  function content(ctx) {
    return {
      title:`${ctx.hostName} saved you a spot in the party`,
      url:ctx.url.replace(/^https?:\/\//,''),
      image:ctx.image
    };
  }

  function close({restore=true}={}) {
    if(!active)return;
    const {el,cleanup,trigger}=active;
    active=null;
    cleanup();
    el.classList.remove('is-open');
    setTimeout(()=>el.remove(),320);
    if(restore && trigger?.isConnected)trigger.focus();
  }

  function bindCommon(el,ctx,trigger) {
    const onClick=e=>{
      const b=e.target.closest('[data-share]');
      if(!b)return;
      const kind=b.dataset.share;
      if(kind==='close')return close();
      close({restore:false});
      if(kind==='copy')ctx.copy();
      else if(kind==='native')ctx.share();
      else if(kind==='simulate-join')ctx.simulateJoin();
      else ctx.toast(b.dataset.label);
    };
    el.addEventListener('click',onClick);
    const onKey=e=>{if(e.key==='Escape'){e.stopPropagation();close();}};
    const onDown=e=>{if(!el.contains(e.target) && e.target!==trigger && !trigger?.contains(e.target))close({restore:false});};
    document.addEventListener('keydown',onKey,true);
    setTimeout(()=>document.addEventListener('pointerdown',onDown),0);
    return ()=>{document.removeEventListener('keydown',onKey,true);document.removeEventListener('pointerdown',onDown);};
  }

  /** Phone: the iOS share sheet, the same one the game invite uses. */
  function openSheet(ctx,trigger,host) {
    const c=content(ctx);
    const el=document.createElement('div');
    el.className='inv-scrim';
    el.innerHTML=`<div class="inv-sheet" role="dialog" aria-modal="true" aria-label="Share party invite">
      <div class="inv-grabber"></div>
      <div class="inv-head"><img src="${esc(c.image)}" alt=""><span><b>${esc(c.title)}</b><small><a class="inv-url" href="${esc(ctx.url)}" target="_blank" rel="noopener">${esc(c.url)}</a></small></span><button class="inv-x" data-share="close" aria-label="Close">${svg(ICON.close,14)}</button></div>
      <div class="inv-people" aria-label="Suggested people">${PEOPLE.map(p=>`<button data-share="person" data-label="Opening Messages to ${esc(p.name)}…"><span class="inv-avatar" style="background:${p.color}">${esc(p.name[0])}<i>${svg(ICON.msg,12)}</i></span>${esc(p.name)}</button>`).join('')}</div>
      <div class="inv-apps">
        <button data-share="app" data-label="Opening Messages…"><span class="inv-app" style="background:linear-gradient(#5df777,#0ebe2c)">${svg(ICON.msg,28)}</span>Messages</button>
        <button data-share="app" data-label="Opening Mail…"><span class="inv-app" style="background:linear-gradient(#1e9bff,#1468ef)">${svg(ICON.mail,28)}</span>Mail</button>
        <button data-share="app" data-label="Opening WhatsApp…"><span class="inv-app" style="background:#25d366;font:700 24px Arial">W</span>WhatsApp</button>
        <button data-share="native"><span class="inv-app is-more">•••</span>More</button>
      </div>
      <div class="inv-actions"><button data-share="copy">Copy Link ${svg(ICON.copy)}</button><span>Room code <b>${esc(ctx.code)}</b></span>${ctx.simulateJoin?'<button data-share="simulate-join">Simulate invite acceptance</button>':''}</div>
    </div>`;
    el.addEventListener('click',e=>{if(e.target===el)close();});
    host.append(el);
    requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('is-open')));
    active={el,trigger,cleanup:bindCommon(el,ctx,trigger)};
    el.querySelector('.inv-x').focus({preventScroll:true});
  }

  /** Desktop: a popover under the Invite button with the same preview, message and targets. */
  function openPopover(ctx,trigger,host) {
    const c=content(ctx);
    const el=document.createElement('div');
    el.className='inv-pop';
    el.setAttribute('role','dialog');
    el.setAttribute('aria-label','Invite to Party');
    el.innerHTML=`<div class="inv-pop-top"><h3>Invite to Party</h3><button class="inv-x" data-share="close" aria-label="Close">${svg(ICON.close,14)}</button></div>
      <div class="inv-card"><img src="${esc(c.image)}" alt=""><div><b>${esc(c.title)}</b><small><a class="inv-url" href="${esc(ctx.url)}" target="_blank" rel="noopener">${esc(c.url)}</a></small></div></div>
      <div class="inv-link"><input value="${esc(ctx.url)}" readonly aria-label="Party invite link"><button class="inv-copy" data-share="copy">${svg(ICON.copy)}Copy link</button></div>
      <div class="inv-targets">
        <button data-share="app" data-label="Opening Messages…">${svg(ICON.msg)}Messages</button>
        <button data-share="app" data-label="Opening Mail…">${svg(ICON.mail)}Mail</button>
        <button data-share="native">${svg(ICON.share)}More</button>
      </div>
      <p class="inv-code">Or join at <a class="inv-url" href="https://weekend.com/party" target="_blank" rel="noopener">weekend.com/party</a> with code <b>${esc(ctx.code)}</b></p>
      ${ctx.simulateJoin?'<div class="inv-targets inv-simulation"><button data-share="simulate-join">Simulate invite acceptance</button></div>':''}`;
    host.append(el);
    // Anchor under the trigger, right-aligned to it, kept inside the hub.
    const h=host.getBoundingClientRect(), t=trigger.getBoundingClientRect();
    const w=Math.min(360,h.width-24);
    el.style.width=w+'px';
    const left=Math.max(12,Math.min(t.right-h.left-w,h.width-w-12));
    el.style.left=left+'px';
    el.style.top=(t.bottom-h.top+10)+'px';
    el.style.setProperty('--arrow-x',Math.max(18,Math.min(w-18,t.left+t.width/2-h.left-left))+'px');
    requestAnimationFrame(()=>el.classList.add('is-open'));
    active={el,trigger,cleanup:bindCommon(el,ctx,trigger)};
    el.querySelector('.inv-copy').focus({preventScroll:true});
  }

  /** ctx: {hostName, url, code, image, copy(), share(), simulateJoin?(), toast(msg)} */
  function open(ctx,trigger) {
    const wasSame=active && active.trigger===trigger;
    close({restore:false});
    if(wasSame)return; // second press on the same button toggles it shut
    const phone=trigger?.closest('.phone-screen');
    if(phone)return openSheet(ctx,trigger,phone);
    const hub=trigger?.closest('#hub') || document.querySelector('#hub');
    return openPopover(ctx,trigger || hub,hub);
  }

  window.PartyInviteShare=Object.freeze({open,close});
})();
