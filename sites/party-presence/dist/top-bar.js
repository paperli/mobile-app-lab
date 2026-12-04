/* The Weekend top bar, from the invite-link prototype (packages/invite TopBar),
   in its hub state: the Weekend logo on the left; on the right your badge and,
   while in a party, the mic toggle and any other players’ stacked portraits. On desktop each portrait shows the
   player's name on hover and opens their profile on click; your own circle
   (with the ⋯ badge) opens the party menu; on the phone the whole stack opens the menu. */
(() => {
  'use strict';
  const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const MIC_KEYS = IS_MAC ? ['⌘','⇧','M'] : ['Ctrl','Shift','M'];
  const svg = (body,size=22) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const ICON = {
    headset:'<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="13.5" width="4" height="6" rx="1.6"/><rect x="17" y="13.5" width="4" height="6" rx="1.6"/><path d="M19 19.5c0 1.5-1.5 2.5-3.5 2.5h-1.5"/><rect x="11" y="20.6" width="3" height="2.8" rx="1.4" fill="currentColor" stroke="none"/>',
    slash:'<path d="M3.5 3.5l17 17"/>',
    invite:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M19 8v6M16 11h6"/>',
    tv:'<rect x="2.5" y="4.5" width="19" height="12.5" rx="2"/><path d="M8 20.5h8M12 17v3.5"/>',
    phone:'<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
    profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.2 3.6-7 8-7 1.3 0 2.5.2 3.6.7"/><path d="M17.5 21.5l.4-2.3 3.6-3.6a1.4 1.4 0 0 1 2 2l-3.6 3.6z"/>',
    help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6"/><circle cx="12" cy="17.2" r="0.6" fill="currentColor"/>',
    leave:'<path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5"/><path d="M14 8l4 4-4 4M18 12H9"/>',
    dots:'<circle cx="2" cy="2" r="1.3" fill="currentColor"/><circle cx="6" cy="2" r="1.3" fill="currentColor"/><circle cx="10" cy="2" r="1.3" fill="currentColor"/>'
  };
  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function micHTML(on,desk=true) {
    const tip = desk ? `<span class="kit-tip" role="tooltip"><span class="kit-tip-label">${on?'Mute':'Unmute'}</span><span class="kit-keys">${MIC_KEYS.map(k=>`<kbd>${k}</kbd>`).join('')}</span></span>` : '';
    return `<button class="kit-circle kit-mic ${on?'is-on':'is-off'}" data-action="toggle-mic" data-desk="${desk}" aria-label="Mic" aria-pressed="${on}">${svg(on?ICON.headset:ICON.headset+ICON.slash)}${tip}</button>`;
  }

  const DOTS = `<svg viewBox="0 0 12 4" width="10" height="4" aria-hidden="true">${ICON.dots}</svg>`;
  const WIDE_MAX = 6;   // circles fully shown when the bar is wide enough to spread them
  const NARROW_MAX = 4; // circles shown when the bar is narrow and they stack

  /** One direction: the current player is rightmost and fully shown; everyone else
      lines up leftwards in join order, each tucked under its right neighbour. */
  function stackHTML(players,current,portrait,desk=false,key='desk',menuOpen=false) {
    const row=[...players.filter(p=>p.id!==current.id),...players.filter(p=>p.id===current.id)];
    const n=row.length;
    const wide=n<=WIDE_MAX?n:WIDE_MAX-1, narrow=n<=NARROW_MAX?n:NARROW_MAX-1;
    // Desktop: each circle is its own button (hover for the name, click for the profile)
    // and the +N chip opens the party menu. Phone: the whole stack is one menu button.
    const chip=(cls,more)=>desk
      ? `<button class="kit-stack-more ${cls}" data-action="toggle-party" data-bar="${key}" aria-label="${more} more in the party">+${more}</button>`
      : `<span class="kit-stack-more ${cls}">+${more}</span>`;
    const chips=(n>WIDE_MAX?chip('is-wide',n-wide):'')+(n>NARROW_MAX?chip('is-narrow',n-narrow):'');
    return chips+row.map((p,i)=>{
      const fromRight=n-1-i;
      const me=p.id===current.id;
      const cls=`${me?'is-me':''} ${fromRight>=wide?'is-wide-hidden':''} ${fromRight>=narrow?'is-narrow-hidden':''}`;
      if(!desk) return `<span class="kit-stack-dot ${cls}" data-edit="${esc(p.id)}" style="z-index:${i+1}">${portrait(p.character,i*1.1)}</span>`;
      // Your own circle (rightmost, with the ⋯ badge) opens the party menu.
      if(me) return `<button class="kit-stack-dot is-button kit-party-toggle ${cls}" data-action="toggle-party" data-bar="${key}" aria-haspopup="menu" aria-controls="party-options-${key}" aria-expanded="${menuOpen}" aria-label="${esc(p.name)} (you): party menu" style="z-index:${i+1}">${portrait(p.character,i*1.1)}<span class="kit-party-more" aria-hidden="true">${DOTS}</span><span class="kit-tip" role="tooltip">${esc(p.name)} (you)</span></button>`;
      return `<button class="kit-stack-dot is-button ${cls}" data-edit="${esc(p.id)}" aria-haspopup="dialog" aria-label="View ${esc(p.name)}’s profile" style="z-index:${i+1}">${portrait(p.character,i*1.1)}<span class="kit-tip" role="tooltip">${esc(p.name)}</span></button>`;
    }).join('');
  }

  function inviteButtonHTML() {
    return `<button type="button" class="kit-invite-dot" data-action="invite" aria-label="Invite to Party">${svg(ICON.invite,18)}<span class="kit-tip" role="tooltip">Invite to Party</span></button>`;
  }

  /** ctx: {key, desk, players, current, signedIn, partyActive, mic, menuOpen, portrait(character, delay), screen}.
      screen ('phone' | 'tv'): a phone in a game gets the quiet Play on the TV / on this
      phone switch in its menu. Never passed on desktop or the hub.
      Desktop puts Invite on the bar while there is room. The phone shows it beside a single badge. */
  function markup(ctx) {
    const {key='desk',desk=true,current,signedIn,partyActive=true,mic,menuOpen,portrait,screen} = ctx;
    if(!signedIn) return `<button class="signed-out-button" data-action="sign-in">Sign in</button>`;
    const players = partyActive ? ctx.players : [current];
    const currentIsIn = players.some(p=>p.id===current.id);
    const count = players.length===1?'1 player':`${players.length} players`;
    const menuId = `party-options-${key}`;
    const rows = players.map((p,i)=>`<li><button class="kit-menu-player" role="menuitem" data-edit="${esc(p.id)}">${portrait(p.character,i*1.1)}<b>${esc(p.name)}${p.id===current.id?' <i>(you)</i>':''}</b></button></li>`).join('');
    const inviteItem = players.length>=6 ? '' : `<button class="kit-menu-item" role="menuitem" data-action="invite">${svg(ICON.invite,20)}Invite to Party</button>`;
    const showInvite = desk ? players.length<6 : players.length===1 && currentIsIn;
    const inviteButton = showInvite ? inviteButtonHTML() : '';
    const dots = `<svg viewBox="0 0 12 4" width="10" height="4" aria-hidden="true">${ICON.dots}</svg>`;
    const trigger = desk
      ? `<div class="kit-party is-split" role="group" aria-label="${partyActive?`Party: ${count}`:'Your player badge'}">
          ${inviteButton}
          <span class="kit-stack">${stackHTML(players,current,portrait,true,key,menuOpen)}</span>
          ${currentIsIn?'':`<button class="kit-party-more kit-party-toggle" data-action="toggle-party" data-bar="${key}" aria-haspopup="menu" aria-controls="${menuId}" aria-expanded="${menuOpen}" aria-label="Party menu">${dots}</button>`}
        </div>`
      : `<button class="kit-party kit-party-toggle" data-action="toggle-party" data-bar="${key}" aria-haspopup="menu" aria-controls="${menuId}" aria-expanded="${menuOpen}" aria-label="${partyActive?`Party: ${count}`:`${esc(current.name)} (you): party menu`}">
          <span class="kit-stack" aria-hidden="true">${stackHTML(players,current,portrait)}</span>
          <span class="kit-party-more" aria-hidden="true">${dots}</span>
        </button>`;
    const party = players.length ? `<div class="kit-more">
        ${trigger}
        <div class="kit-menu" id="${menuId}" role="menu" aria-label="Party" ${menuOpen?'':'hidden'}>
          <ul class="kit-menu-players">${rows}</ul>
          <hr>
          ${inviteItem}
          ${currentIsIn?`<button class="kit-menu-item" role="menuitem" data-profile-edit="${esc(current.id)}">${svg(ICON.profile,20)}Edit Profile</button>`:''}
          <button class="kit-menu-item" role="menuitem" data-action="get-support">${svg(ICON.help,20)}Get Support</button>
          ${!desk && screen ? `<button class="kit-menu-item" role="menuitem" data-action="switch-screen">${svg(screen==='tv'?ICON.phone:ICON.tv,20)}${screen==='tv'?'Play on this phone':'I’m on TV'}</button>` : ''}
          ${partyActive && currentIsIn?`<hr><button class="kit-menu-item is-danger" role="menuitem" data-action="leave-party">${svg(ICON.leave,20)}Leave Party</button>`:''}
        </div>
      </div>` : '';
    return `<div class="kit-bar-end" data-menu-wrap="party-${key}">${partyActive?micHTML(mic,desk):''}${desk?'':inviteButton}${party}</div>`;
  }

  /** Swap the mic button in place so the rest of the bar (and an open menu) stays put. */
  function setMic(on) {
    document.querySelectorAll('.kit-mic').forEach(old=>{
      const hadFocus = document.activeElement===old;
      const tmp = document.createElement('div');
      tmp.innerHTML = micHTML(on, old.dataset.desk!=='false');
      const next = tmp.firstElementChild;
      old.replaceWith(next);
      if(hadFocus) next.focus();
    });
  }

  /* Simulated voice level while the mic is on (prototype: no real audio). A
     speech-like envelope (talk bursts of 0.6–2.5s with syllable flicker, then
     0.7–3s pauses) is written to --level (0–1) on every .kit-mic.is-on; CSS turns
     it into a canary speaking ring. Off when muted or with reduced motion. */
  let voiceRaf = 0;
  function voice(on) {
    cancelAnimationFrame(voiceRaf);
    voiceRaf = 0;
    if(!on || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let speaking=false, until=0, nextSyllable=0, target=0, level=0;
    const tick = t => {
      if(t>until){speaking=!speaking;until=t+(speaking?600+Math.random()*1900:700+Math.random()*2300);}
      if(!speaking)target=0;
      else if(t>nextSyllable){target=.3+Math.random()*.7;nextSyllable=t+70+Math.random()*110;}
      level+=(target-level)*(target>level?.35:.12); // fast attack, slow release
      const v=level<.01?'0':level.toFixed(3);
      document.querySelectorAll('.kit-mic.is-on').forEach(el=>el.style.setProperty('--level',v));
      voiceRaf=requestAnimationFrame(tick);
    };
    voiceRaf=requestAnimationFrame(tick);
  }

  const isMicShortcut = e => e.key.toLowerCase()==='m' && e.shiftKey && (IS_MAC ? e.metaKey : e.ctrlKey);

  window.PartyTopBar = Object.freeze({markup,inviteButtonHTML,setMic,isMicShortcut,voice});
})();
