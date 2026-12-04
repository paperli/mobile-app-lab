'use strict';

const ICONS = {
  line:'<circle cx="4" cy="8" r="2.5"/><circle cx="12" cy="8" r="2.5"/><rect x="1.5" y="13" width="13" height="2" rx="1"/>',
  collapse:'<rect x="1.5" y="2.5" width="13" height="11" rx="2"/><path d="M10 3v10m-4-7 2 2-2 2"/>',
  expand:'<rect x="1.5" y="2.5" width="13" height="11" rx="2"/><path d="M10 3v10M7 6 5 8l2 2"/>',
  sidebar:'<rect x="1.5" y="2.5" width="13" height="11" rx="2"/><path d="M10 3v10M12 6h.1M12 9h.1"/>',
  header:'<rect x="1.5" y="2.5" width="13" height="11" rx="2"/><path d="M2 6h12"/>',
  plus:'<path d="M8 3v10M3 8h10"/>',
  chevron:'<path d="m4 6 4 4 4-4"/>',
  play:'<path d="m5 3 8 5-8 5Z" fill="currentColor" stroke="none"/>',
  sparkle:'<path d="m8 1 1.8 5.2L15 8l-5.2 1.8L8 15l-1.8-5.2L1 8l5.2-1.8Z"/>',
  reset:'<path d="M2.5 6a5.5 5.5 0 1 1-.1 4M2.5 2.5V6H6"/>',
  person:'<circle cx="8" cy="5" r="2.5"/><path d="M3 14v-1a5 5 0 0 1 10 0v1"/>',
  leave:'<path d="M7 2H3v12h4M6 8h9m-3-3 3 3-3 3"/>',
  signout:'<path d="M8 1.5v6M4.5 3.5a5.5 5.5 0 1 0 7 0"/>',
  more:'<circle cx="3" cy="8" r="1" fill="currentColor" stroke="none"/><circle cx="8" cy="8" r="1" fill="currentColor" stroke="none"/><circle cx="13" cy="8" r="1" fill="currentColor" stroke="none"/>',
  share:'<path d="M8 10V1m-3 3 3-3 3 3M4 6H2v8h12V6h-2"/>',
  copy:'<rect x="5" y="5" width="9" height="9" rx="2"/><path d="M3 10H2V2h8v1"/>',
  close:'<path d="m4 4 8 8M12 4l-8 8"/>',
  check:'<path d="m3 8 3 3 7-7"/>',
  grid:'<rect x="2" y="2" width="4" height="4" rx="1"/><rect x="10" y="2" width="4" height="4" rx="1"/><rect x="2" y="10" width="4" height="4" rx="1"/><rect x="10" y="10" width="4" height="4" rx="1"/>'
};
const icon = (name,size=16) => `<svg width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.person}</svg>`;
const escapeHTML = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = selector => document.querySelector(selector);
const avatarBank = window.PartyAvatarBank;
const cast = avatarBank.characters;
const fakePlayers = [
  {id:'ken',name:'Ken',character:'ays-04'},
  {id:'mia',name:'Mia',character:'ays-01'},
  {id:'jules',name:'Jules',character:'ays-02'},
  {id:'alex',name:'Alex',character:'ays-03'},
  {id:'sam',name:'Sam',character:'ays-05'},
  {id:'robin',name:'Robin',character:'ays-06'}
];
const direction = {
  sidebar:{title:'The whole crew, always in view.',copy:'Your people, with an invitation for a friend. Find your account actions in the menu beside your name.'},
  line:{title:'Everyone has a place.',copy:'A circle for every friend, with your account anchored on the right. Hover your profile to peek inside.'},
  bar:{title:'A shared place, right from the top.',copy:'A solid header gives your people and the Weekend logo a place of their own. The game artwork starts below.'},
  topbar:{title:'One bar, in the hub and every game.',copy:'The Weekend top bar from our games, in its hub state: the logo on the left, then your badge and party controls. When you’re in a party, the mic’s ring follows your input volume (simulated here), growing as you talk. Tap the circles for everyone in the party, Invite to Party, Edit Profile and Get Support.'}
};
const DEFAULT_LAYOUT = 'sidebar';
const resolveLayout = layout => Object.prototype.hasOwnProperty.call(direction,layout) ? layout : DEFAULT_LAYOUT;
const games = [
  {id:'jeopardy',name:'Jeopardy!',meta:'Trivia · 1–3 players'},
  {id:'song-quiz',name:'Song Quiz',meta:'Music · 1–4 players'},
  {id:'wheel-of-fortune',name:'Wheel of Fortune',meta:'Word games · 1–3 players'},
  {id:'guess-the-emoji',name:'Guess the Emoji',meta:'Party · 1–6 players'},
  {id:'wits-end',name:"Wit’s End",meta:'Trivia · 1–3 players'},
  {id:'sketchy-af',name:'Sketchy AF',meta:'Drawing · 1–4 players'},
  {id:'spot-on',name:'Spot On',meta:'Geography · 1–4 players'},
  {id:'bffs',name:'BFF',meta:'Party · Play together'},
  {id:'weekend-pool',name:'Weekend Pool',meta:'Sports · Play together'},
  {id:'the-price-is-right',name:'The Price Is Right',meta:'Game shows · Play together'},
  {id:'bingo',name:'Bingo',meta:'Party · 1–6 players',tile:'assets/bingo/tile.webp'}
];
const PARTY_CODE = '604291';
const PARTY_ORIGIN = 'https://weekend.com';
const partyIcons = [
  {id:'popper',name:'Confetti Popper'},
  {id:'balloons',name:'Balloon Trio'},
  {id:'hat',name:'Party Hat'},
  {id:'disco',name:'Disco Sparkle'},
  {id:'horn',name:'Party Horn'},
  {id:'stars',name:'Dancing Stars'}
];
const DEFAULT_PARTY_ICON = 'disco';
function resolvePartyIcon(id) {
  return partyIcons.some(option=>option.id===id) ? id : DEFAULT_PARTY_ICON;
}
function partyTitleIconURL(id=state.partyIcon) {
  return `assets/party-icons/${resolvePartyIcon(id)}.webp`;
}
function partyInviteURL() {
  return new URL(`/party/${encodeURIComponent(PARTY_CODE)}`, PARTY_ORIGIN).href;
}
const initialParams = new URLSearchParams(location.search);
const initialLayout = initialParams.get('layout');
const state = {
  layout:resolveLayout(initialLayout),
  players:[{...fakePlayers[0]}],
  current:{...fakePlayers[0]},
  partyActive:false,
  canJoinParty:initialParams.get('canJoinParty')==='1',
  canLaunch:initialParams.get('canLaunch')==='1',
  localLaunch:initialParams.get('localLaunch')==='1',
  signedIn:true,
  sidebarCollapsed:true,
  partyIcon:resolvePartyIcon(initialParams.get('icon')),
  shine:true,
  menu:null,
  newest:null,
  game:'jeopardy',
  mic:true
};
/* Embed mode, used by the invite-link prototype when a game ends and everyone
   lands back on the hub: ?embed=desk shows only the desktop hub, ?embed=phone
   only the phone hub, with no exploration chrome. ?party=Maya,Sam seats that
   party (the first name is you). partyActive=0 keeps just your profile. */
const EMBED=['desk','phone'].includes(initialParams.get('embed'))?initialParams.get('embed'):null;
const MANAGED=Boolean(EMBED && initialParams.get('managed')==='1' && window.parent!==window);
const INVITE_FLOW=MANAGED && initialParams.get('inviteFlow')==='1';
if(EMBED)document.documentElement.dataset.embed=EMBED;
if(MANAGED)document.documentElement.dataset.managed='true';
const bingoGame=games.find(game=>game.id==='bingo');
const fighterGame={id:'fighter',name:'Cerebral Combat',meta:'Fighting · 2 players',tile:'assets/tile-fighter.webp'};
const partyGames=[bingoGame,fighterGame];
if(MANAGED)games.push(fighterGame);
/* Two endpoints: index.html is the desktop hub, phone.html the phone hub
   (phone.html is index.html with data-view="phone"; see make-phone-page.py).
   Old ?view=phone links forward to phone.html. */
if(!EMBED && initialParams.get('view')==='phone' && document.documentElement.dataset.view!=='phone'){
  const to=new URL('phone.html',location.href);initialParams.forEach((v,k)=>{if(k!=='view')to.searchParams.set(k,v);});location.replace(to);
}
const VIEW=document.documentElement.dataset.view==='phone'?'phone':'desktop';
if(!EMBED)document.documentElement.dataset.view=VIEW;
document.querySelectorAll('.view-switch a').forEach(a=>{if(a.dataset.view===VIEW)a.setAttribute('aria-current','page');});
function readParty(value) {
  if(!value)return [];
  if(value.startsWith('[')){
    try{
      const players=JSON.parse(value);
      if(Array.isArray(players))return players;
    }catch{/* A legacy comma-separated name may start with '['. */}
  }
  return value.split(',').map(name=>({name}));
}
function syncPartyProfiles(profiles,partyActive=true) {
  const players=profiles.filter(profile=>typeof profile?.name==='string' && profile.name.trim())
    .slice(0,fakePlayers.length)
    .map((profile,i)=>({
      ...fakePlayers[i],
      name:profile.name.trim().slice(0,24),
      character:avatarBank.has(profile.character)?profile.character:fakePlayers[i].character
    }));
  if(!players.length)return false;
  const roster=partyActive?players:players.slice(0,1);
  if(partyActive===state.partyActive && roster.length===state.players.length && roster.every((player,i)=>{
    const previous=state.players[i];
    return player.id===previous.id && player.name===previous.name && player.character===previous.character;
  }))return false;
  state.partyActive=partyActive;
  state.players=roster;
  state.current={...roster[0]};
  return true;
}
syncPartyProfiles(readParty(initialParams.get('party')),initialParams.get('partyActive')!=='0');
let managedLaunching=false;
let toastTimer, joinTimer, newestTimer, menuCloseTimer;
let pinnedMenu = null;
let modalDraft = null;
let modalReturnFocus = null;
let modalReturnSelector = null;
let modalAvatarGroup = 'ays';
let modalAvatarBrowse = false;
const modal = $('#modal');

function portrait(character,delay=0) {
  const c = avatarBank.resolve(character);
  return `<span class="portrait" style="--delay:${delay}s"><span class="portrait-core"><img src="${avatarBank.imageURL(c.id)}" style="${avatarBank.imageStyle(c.id)}" alt="${escapeHTML(c.name)} from ${escapeHTML(c.game)}" width="384" height="384"></span></span>`;
}
function avatarButton(player,index=0) {
  return `<button class="avatar-button ${state.newest===player.id?'new-member':''}" data-edit="${player.id}" aria-label="View ${escapeHTML(player.name)}’s player profile">${portrait(player.character,index*1.1)}<span class="avatar-tooltip">${escapeHTML(player.name)}</span></button>`;
}
function accountMenuHTML() {
  const invite=state.players.length<6?`<button class="menu-item" role="menuitem" data-action="invite">${icon('plus')}Invite to Party</button>`:'';
  const leave=state.partyActive?`<button class="menu-item" role="menuitem" data-action="leave-party">${icon('leave')}Leave Party</button>`:'';
  return `<div class="account-menu" id="account-options" role="menu" aria-label="Account options" ${state.menu==='account'?'':'hidden'}><button class="menu-item" role="menuitem" data-action="manage-account">${icon('person')}Manage Account</button>${invite}${leave}<button class="menu-item danger" role="menuitem" data-action="sign-out">${icon('signout')}Sign Out</button></div>`;
}
function accountHTML() {
  if (!state.signedIn) return `<button class="signed-out-button" data-action="sign-in">Sign in</button>`;
  return `<div class="account-wrap" data-menu-wrap="account" data-hover-menu="account"><div class="account-pill"><button class="account-avatar-profile" data-edit="ken" aria-haspopup="dialog" aria-label="View ${escapeHTML(state.current.name)}’s player profile">${portrait(state.current.character,-1.1)}</button><button class="account-trigger" aria-label="${escapeHTML(state.current.name)}’s account" aria-haspopup="menu" aria-controls="account-options" aria-expanded="${state.menu==='account'}" data-action="toggle-account"><span class="account-label"><span class="account-name">${escapeHTML(state.current.name)}</span></span><span class="account-chevron">${icon('chevron',14)}</span></button></div>${accountMenuHTML()}</div>`;
}
function memberHTML(player) {
  const self=player.id==='ken';
  if(state.sidebarCollapsed){
    const label=`View ${player.name}’s player profile`;
    return `<div class="sidebar-member-row ${self?'self':''} ${state.newest===player.id?'new-member':''}"><button class="sidebar-avatar avatar-button" data-edit="${player.id}" aria-haspopup="dialog" aria-label="${escapeHTML(label)}" title="${escapeHTML(player.name)}">${portrait(player.character,fakePlayers.findIndex(p=>p.id===player.id)*1.1)}<span class="avatar-tooltip">${escapeHTML(player.name)}</span></button></div>`;
  }
  const profile=`<button class="sidebar-member" data-edit="${player.id}" aria-label="View ${escapeHTML(player.name)}’s player profile">${portrait(player.character,fakePlayers.findIndex(p=>p.id===player.id)*1.1)}<span class="member-name">${escapeHTML(player.name)}${self?' <span class="current-player-label">(you)</span>':''}</span></button>`;
  return `<div class="sidebar-member-row ${self?'self':''} ${state.newest===player.id?'new-member':''}" ${self?'data-menu-wrap="account"':''}>${profile}${self?`<button class="member-actions account-trigger" aria-label="More actions" aria-haspopup="menu" aria-controls="account-options" aria-expanded="${state.menu==='account'}" data-action="toggle-account">${icon('more',20)}</button>${accountMenuHTML()}`:''}</div>`;
}
function soloInviteHTML() {
  return state.signedIn && state.players.length===1 ? window.PartyTopBar.inviteButtonHTML() : '';
}
function renderSidebar() {
  const panel=$('#party-sidebar');
  panel.hidden=state.layout!=='sidebar';
  if(panel.hidden){panel.innerHTML='';return;}
  const collapsed=state.sidebarCollapsed;
  panel.dataset.collapsed=String(collapsed);
  const recovery=state.signedIn?'':collapsed
    ?`<button class="sidebar-rejoin sidebar-recovery avatar-button" data-action="sign-in" aria-label="Sign in" title="Sign in">${icon('person',20)}</button>`
    :`<button class="sidebar-rejoin join-back" data-action="sign-in">${icon('person',14)}Sign in</button>`;
  const heading=`<div class="sidebar-heading">${collapsed?'':`<div class="sidebar-title-lockup"><img class="party-title-icon" src="${partyTitleIconURL()}" alt="" width="30" height="30"><h2 class="sidebar-party-title">${state.partyActive?'Your party':'No party'}</h2></div>`}<button class="sidebar-toggle" id="sidebar-toggle" data-action="toggle-sidebar" aria-label="${collapsed?'Expand sidebar':'Collapse sidebar'}" title="${collapsed?'Expand sidebar':'Collapse sidebar'}" aria-expanded="${!collapsed}" aria-controls="sidebar-content">${icon(collapsed?'expand':'collapse',18)}</button></div>`;
  const invite=collapsed ? soloInviteHTML() : state.signedIn && state.players.length<6
    ? `<button class="invite-slot" data-action="invite"><span>${icon('plus')}</span><span>Invite to Party</span></button>`
    : '';
  const members=state.signedIn?state.players.map(memberHTML).join(''):'';
  panel.innerHTML=`${heading}<div class="sidebar-content" id="sidebar-content"><div class="sidebar-members">${members}${recovery}${invite}</div></div>`;
}
function toggleSidebar() {
  setMenu(null);
  state.sidebarCollapsed=!state.sidebarCollapsed;
  renderSidebar();
  bindHoverMenus();
  $('#sidebar-toggle')?.focus();
}
function topBarHTML(key,desk,extra={}) {
  return window.PartyTopBar.markup({
    key,desk,players:state.players,current:state.current,signedIn:state.signedIn,partyActive:state.partyActive,
    mic:state.mic,menuOpen:state.menu===`party-${key}`,portrait,...extra
  });
}
function renderParty() {
  const friends=state.players.filter(p=>p.id!==state.current.id);
  let partyHTML='';
  if(state.layout==='topbar'){
    partyHTML=topBarHTML('desk',true);
  } else if(state.layout!=='sidebar'){
    partyHTML=`<div class="party-row">${soloInviteHTML()}${friends.map(avatarButton).join('')}</div>${accountHTML()}`;
  }
  $('#header-party').hidden=state.layout==='sidebar';
  $('#header-party').innerHTML=partyHTML;
  // The phone hub always wears the top bar, whatever the desktop layout.
  const phoneParty=$('#phone-bar-party');
  if(phoneParty)phoneParty.innerHTML=topBarHTML('phone',false);
  renderSidebar();
  $('#hero-player-note').textContent=friends.length?`${state.players.length} players. One game night.`:'Your next game night starts here.';
  $('#demo-count').textContent=state.partyActive?`${state.players.length} / 6`:'No party';
  $('#add-player').disabled=!nextInvitee();
  $('#remove-player').disabled=!friends.length;
  window.PartyTopBar.voice(state.partyActive && state.mic);
  bindHoverMenus();
  window.PartyLaunchDemo?.sync(state.players,state.current.id);
  window.PartyBingoLobby?.refresh?.();
}
function setMenu(menu,{focus=false}={}) {
  clearTimeout(menuCloseTimer);
  state.menu=menu;
  if(!menu)pinnedMenu=null;
  const account=$('.account-menu');
  if(account)account.hidden=menu!=='account';
  $('.account-trigger')?.setAttribute('aria-expanded',String(menu==='account'));
  ['desk','phone','game-desk','game-phone'].forEach(key=>{
    const list=$(`#party-options-${key}`);
    if(list)list.hidden=menu!==`party-${key}`;
    $(`.kit-party-toggle[data-bar="${key}"]`)?.setAttribute('aria-expanded',String(menu===`party-${key}`));
  });
  if(focus){pinnedMenu=menu;(menu?.startsWith('party-')?$(`#party-options-${menu.slice(6)}`):account)?.querySelector('[role="menuitem"]')?.focus();}
}
function bindHoverMenus() {
  document.querySelectorAll('[data-menu-wrap]').forEach(wrap=>{
    if(wrap.dataset.hoverMenu){
      wrap.addEventListener('mouseenter',()=>setMenu('account'));
      wrap.addEventListener('mouseleave',()=>{if(pinnedMenu!=='account')menuCloseTimer=setTimeout(()=>setMenu(null),160)});
    }
    wrap.addEventListener('focusout',e=>{
      if(!wrap.contains(e.relatedTarget))menuCloseTimer=setTimeout(()=>setMenu(null),80);
    });
  });
}
function setLayout(layout,{focus=false}={}) {
  window.PartyGameTiles?.close();
  layout=resolveLayout(layout);
  state.layout=layout;
  setMenu(null);
  $('#hub').dataset.layout=layout;
  $('#hub').setAttribute('aria-labelledby',`tab-${layout}`);
  document.querySelectorAll('[data-layout].layout-tab').forEach(tab=>{
    const selected=tab.dataset.layout===layout;
    tab.classList.toggle('active',selected);
    tab.setAttribute('aria-selected',String(selected));
    tab.tabIndex=selected?0:-1;
    if(selected && focus)tab.focus();
  });
  $('#direction-title').textContent=direction[layout].title;
  $('#direction-copy').textContent=direction[layout].copy;
  const url=new URL(location.href);
  if(layout===DEFAULT_LAYOUT)url.searchParams.delete('layout');else url.searchParams.set('layout',layout);
  history.replaceState(null,'',url);
  renderParty();
}
function gameTile(game) {
  return `<button class="game-tile" data-open-game="${game.id}" aria-label="Play ${game.name}"><img src="${game.tile || `assets/tile-${game.id}.webp`}" alt="${game.name}" width="800" height="450" loading="lazy"><span class="game-tile-name">${game.name}</span><span class="game-tile-meta">${game.meta}</span></button>`;
}
function changeHero(game) {
  if(!['jeopardy','song-quiz','wheel-of-fortune'].includes(game))return;
  state.game=game;
  $('#hero-art').src=`assets/hero-${game}.webp`;
  $('#hero-art').alt=games.find(g=>g.id===game).name+' featured game';
  document.querySelectorAll('[data-game]').forEach(b=>{
    b.classList.toggle('selected',b.dataset.game===game);
    b.setAttribute('aria-pressed',String(b.dataset.game===game));
  });
}
function showToast(message,{showInEmbed=false}={}) {
  clearTimeout(toastTimer);
  const toast=$('#toast');
  (modal.open?modal:document.body).append(toast);
  toast.textContent=message;
  toast.classList.toggle('visible-in-embed',showInEmbed);
  toast.classList.add('visible');
  toastTimer=setTimeout(()=>toast.classList.remove('visible'),3100);
}
function nextInvitee() {
  return state.signedIn && state.players.length<6 && fakePlayers.find(p=>!state.players.some(joined=>joined.id===p.id));
}
function addPlayer() {
  const next=nextInvitee();
  if(!next)return;
  state.partyActive=true;
  state.players.push({...next});
  state.newest=next.id;
  setMenu(null);
  renderParty();
  clearTimeout(joinTimer);
  clearTimeout(newestTimer);
  const announcement=$('#join-announcement');
  announcement.innerHTML=`${portrait(next.character)}<span><strong>${escapeHTML(next.name)} joined the party</strong> <small>Let’s play.</small></span>`;
  announcement.classList.add('visible');
  joinTimer=setTimeout(()=>announcement.classList.remove('visible'),3500);
  newestTimer=setTimeout(()=>{state.newest=null;document.querySelectorAll('.new-member').forEach(n=>n.classList.remove('new-member'))},2000);
}
function clearJoinAnnouncement() {
  clearTimeout(joinTimer);clearTimeout(newestTimer);
  state.newest=null;
  $('#join-announcement').classList.remove('visible');
}
function removePlayer() {
  if(state.players.length<=1)return;
  const player=state.players.pop();
  clearJoinAnnouncement();
  setMenu(null);
  renderParty();
  showToast(`${player.name} left the party.`);
}
function resetParty() {
  state.current={...fakePlayers[0]};
  state.signedIn=true;
  state.mic=true;
  leaveParty();
}
/* Dialogs started from the phone hub open inside the phone, not over the page. */
/* Input modality: Safari doesn't focus a button on click, so when a popover or modal
   hands focus back to its trigger in code, Safari shows it as keyboard focus (ring,
   lift, tooltip). The root notes how you last moved: after a pointer, top-bar focus
   styles stay hidden; after Tab or the arrows, they show as usual. */
const NAV_KEYS=new Set(['Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','PageUp','PageDown']);
document.addEventListener('pointerdown',()=>{document.documentElement.dataset.input='pointer'},true);
document.addEventListener('keydown',e=>{if(NAV_KEYS.has(e.key))document.documentElement.dataset.input='keyboard'},true);
/* Modals open inside the frame you pressed in: the phone's screen or the desktop hub.
   The frame is noted on press, because a menu item is gone by the time its modal opens. */
const FRAMES='.phone-screen, #hub';
let lastPress=null, lastFrame=null;
const noteFrame=target=>{lastPress=target;lastFrame=target?.closest?.(FRAMES)||null;};
document.addEventListener('pointerdown',e=>noteFrame(e.target),true);
document.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')noteFrame(e.target)},true);
function frameFor(){
  if(lastFrame?.isConnected)return lastFrame;
  const origin=lastPress?.isConnected?lastPress:document.activeElement;
  return origin?.closest?.(FRAMES)||null;
}
function openModal(html,{className='',returnFocus=null}={}) {
  window.PartyGameTiles?.close();
  if(!modal.open || returnFocus){
    modalReturnFocus=returnFocus ? $(returnFocus) : document.activeElement;
    const source=modalReturnFocus;
    modalReturnSelector=returnFocus || (source?.dataset.edit ? `[data-edit="${source.dataset.edit}"]` : source?.closest('[data-menu-wrap="account"]') ? '.account-trigger' : null);
  }
  setMenu(null);
  modal.classList.toggle('party-icon-picker',className==='party-icon-picker');
  modal.classList.toggle('player-profile-sheet',className==='player-profile-sheet');
  modal.classList.toggle('avatar-bank-editor',className==='avatar-bank-editor');
  modal.classList.toggle('avatar-catalog',className==='avatar-catalog');
  const partyConfirm=className==='party-confirm-dialog';
  modal.classList.toggle('party-confirm-dialog',partyConfirm);
  if(partyConfirm){
    modal.setAttribute('role','alertdialog');
    modal.setAttribute('aria-describedby','leave-party-description');
  }
  $('#modal-content').innerHTML=html;
  if(!modal.open){
    const frame=frameFor();
    if(frame){
      const scrim=document.createElement('div');
      scrim.className=partyConfirm?'phone-modal-scrim party-confirm-scrim':'phone-modal-scrim';
      scrim.addEventListener('click',closeModal);
      frame.append(scrim,modal);
      modal.classList.add('in-phone');
      modal.classList.toggle('in-desk',frame.id==='hub');
      modal.show();
      modal.querySelector('[autofocus], button, input')?.focus({preventScroll:true});
      // The frame can run past the window: bring the whole modal into view.
      modal.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    }else modal.showModal();
  }
}
function modalHeading(title) {
  return `<div class="modal-top"><h2 id="modal-title">${title}</h2><button class="icon-button" data-action="close-modal" aria-label="Close dialog">${icon('close',20)}</button></div>`;
}
function closeModal() {
  const wasIconPicker=modal.classList.contains('party-icon-picker');
  document.body.append($('#toast'));
  modal.close();modalDraft=null;
  if(modal.classList.contains('in-phone')){
    modal.classList.remove('in-phone','in-desk');
    modal.previousElementSibling?.classList.contains('phone-modal-scrim') && modal.previousElementSibling.remove();
    document.body.append(modal);
  }
  modal.classList.remove('party-icon-picker','player-profile-sheet','avatar-bank-editor','avatar-catalog','party-confirm-dialog');
  modal.removeAttribute('role');
  modal.removeAttribute('aria-describedby');
  if(wasIconPicker){
    const url=new URL(location.href);
    url.searchParams.delete('icons');
    history.replaceState(null,'',url);
  }
  const restored=modalReturnSelector ? $(modalReturnSelector) : modalReturnFocus;
  if(restored?.isConnected && restored.getClientRects().length && !restored.closest('[hidden]'))restored.focus();
  else (document.querySelector('.account-trigger,.signed-out-button') || document.querySelector('[role="tab"][aria-selected="true"]'))?.focus();
}
function characterGrid(selected) {
  const group=avatarBank.groups.find(g=>g.id===modalAvatarGroup)||avatarBank.groups[0];
  const choices=cast.filter(c=>c.group===group.id);
  return `<div id="avatar-bank" class="avatar-bank"><div class="avatar-collections" role="group" aria-label="Avatar collections">${avatarBank.groups.map(g=>`<button class="avatar-collection ${g.id===group.id?'active':''}" data-avatar-group="${g.id}" aria-pressed="${g.id===group.id}">${g.short}</button>`).join('')}</div><div class="character-grid" role="group" aria-label="${modalAvatarBrowse?'Browse':'Choose'} ${group.name} characters">${choices.map(c=>modalAvatarBrowse?`<div class="character-option" role="img" aria-label="${escapeHTML(c.name)}" title="${escapeHTML(c.name)}">${portrait(c.id)}</div>`:`<button class="character-option ${selected===c.id?'selected':''}" data-character="${c.id}" aria-pressed="${selected===c.id}" aria-label="Choose ${escapeHTML(c.name)} from ${escapeHTML(c.game)}" title="${escapeHTML(c.name)}">${portrait(c.id)}<span class="character-selected-mark">${icon('check',11)}</span></button>`).join('')}</div></div>`;
}
function selectAvatarGroup(id) {
  if(!avatarBank.groups.some(g=>g.id===id))return;
  modalAvatarGroup=id;
  $('#avatar-bank').outerHTML=characterGrid(modalDraft?.character);
  $(`[data-avatar-group="${id}"]`)?.focus({preventScroll:true});
}
function viewPlayer(id) {
  const player=id==='ken'?state.current:state.players.find(p=>p.id===id);
  if(!player)return;
  modalDraft=null;
  const avatar=avatarBank.resolve(player.character);
  openModal(window.PartyPlayerProfile.markup({player,portraitHTML:portrait(player.character),avatar:{name:avatar.name,group:avatar.game},games,isCurrent:player.id===state.current.id}),{className:'player-profile-sheet'});
}
function editPlayer(id,{account=false}={}) {
  if(id!==state.current.id)return;
  const player=id==='ken'?state.current:state.players.find(p=>p.id===id);
  if(!player)return;
  modalDraft={...player};
  modalAvatarGroup=avatarBank.resolve(player.character).group;
  modalAvatarBrowse=false;
  openModal(`<div class="modal-body">${modalHeading(account?'Manage Account':'Edit Profile')}<div class="modal-profile-preview" id="profile-preview">${portrait(player.character)}<span><strong id="preview-name">${escapeHTML(player.name)}</strong><small>${id==='ken'?'Your Weekend identity':'Weekend player'}</small></span></div><label class="field-label" for="player-name">Player name</label><input class="name-input" id="player-name" maxlength="20" value="${escapeHTML(player.name)}" autocomplete="off" placeholder="Your player name"><span class="field-label">Choose your avatar</span>${characterGrid(player.character)}<div class="modal-buttons avatar-editor-actions"><button class="modal-primary" data-action="save-profile">Save changes</button></div></div>`,{className:'avatar-bank-editor'});
  $('#player-name').addEventListener('input',e=>{
    modalDraft.name=e.target.value;
    $('#preview-name').textContent=e.target.value.trim()||'Your name';
  });
  $('#player-name').focus({preventScroll:true});
}
function saveProfile() {
  const name=modalDraft.name.trim();
  if(!name){$('#player-name').focus();showToast('Give your player a name first.');return}
  const next={...modalDraft,name};
  if(next.id==='ken')state.current={...next};
  state.players=state.players.map(p=>p.id===next.id?{...next}:p);
  renderParty();closeModal();showToast('A fresh face for game night.');
  if(MANAGED)window.parent.postMessage({type:'weekend:hub-profile',name,character:next.character},location.origin);
}
function chooseCharacter(character) {
  if(!modalDraft || !avatarBank.has(character))return;
  modalDraft.character=character;
  document.querySelectorAll('[data-character]').forEach(button=>{
    const selected=button.dataset.character===character;
    button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));
  });
  const preview=$('#profile-preview .portrait');
  if(preview)preview.outerHTML=portrait(character);
}
function confirmLeaveParty(trigger) {
  const bar=trigger.closest('.kit-more')?.querySelector('.kit-party-toggle')?.dataset.bar;
  const returnFocus=bar?`.kit-party-toggle[data-bar="${bar}"]`:null;
  openModal(`<div class="party-confirm">
    <div class="party-confirm__surface">
      <div class="party-confirm__heading">
        <h2 class="party-confirm__title" id="modal-title">Leave party?</h2>
        <button type="button" class="party-confirm__close" data-action="close-modal" aria-label="Close dialog">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>
      <div class="party-confirm__divider" aria-hidden="true"></div>
      <p class="party-confirm__description" id="leave-party-description">You’ll leave this party and stay signed in.</p>
      <footer class="party-confirm__actions">
        <button type="button" class="party-confirm__button" data-variant="secondary" data-action="close-modal" id="cancel-leave-party" autofocus>Cancel</button>
        <button type="button" class="party-confirm__button" data-variant="danger" data-action="confirm-leave">Leave Party</button>
      </footer>
    </div>
  </div>`,{className:'party-confirm-dialog',returnFocus});
  $('#cancel-leave-party')?.focus({preventScroll:true});
}
function confirmSignOut() {
  openModal(`<div class="modal-body">
    ${modalHeading('Sign out of Weekend?')}
    <p class="modal-copy">You’ll return to the signed-out hub.</p>
    <div class="modal-buttons">
      <button class="modal-secondary" data-action="close-modal">Stay here</button>
      <button class="modal-primary destructive" data-action="confirm-signout">Sign Out</button>
    </div>
    <p class="modal-fine-print">This is a local prototype. No real account is changed.</p>
  </div>`);
}
function leaveParty(signOut=false) {
  if(MANAGED && state.partyActive)window.parent.postMessage({type:'weekend:hub-leave-party'},location.origin);
  const wasActive=state.partyActive;
  state.partyActive=false;
  state.players=[{...state.current}];
  if(signOut)state.signedIn=false;
  clearJoinAnnouncement();
  setMenu(null);
  renderParty();
  if(modal.open)closeModal();
  if(signOut || wasActive)showToast(signOut?'Signed out in this prototype.':'You left the party.');
}
function signIn() {
  state.signedIn=true;
  setMenu(null);
  renderParty();
  showToast('Welcome back.');
}
/** Invite: the game invite's share content, contextual to where it was pressed
    (share sheet in the phone hub, popover under the button on desktop). */
function invite(trigger) {
  setMenu(null);
  window.PartyGameTiles?.close();
  if(modal.open)closeModal();
  // From the phone menu, the sheet opens from the party button the menu belonged to.
  const anchor=trigger?.closest('.kit-menu')
    ? trigger.closest('.kit-more')?.querySelector('.kit-party-toggle')
    : trigger?.closest('.account-menu') ? trigger.closest('[data-menu-wrap]')?.querySelector('.account-trigger') : trigger;
  if(INVITE_FLOW && state.canJoinParty){
    anchor?.focus({preventScroll:true});
    $('#toast').classList.remove('visible');
    window.parent.postMessage({type:'weekend:hub-invite'},location.origin);
    return;
  }
  const simulateJoin=MANAGED
    ? (state.canJoinParty?()=>window.parent.postMessage({type:'weekend:hub-join-party'},location.origin):null)
    : (nextInvitee()?addPlayer:null);
  window.PartyInviteShare.open({
    hostName:state.current.name,
    url:partyInviteURL(),
    code:PARTY_CODE.replace(/(\d{3})(?=\d)/g,'$1 '),
    image:`assets/hero-${state.game}.webp`,
    copy:copyInvite,
    share:shareParty,
    simulateJoin,
    toast:showToast
  },anchor);
}
function inviteModal() {
  const roomCode=PARTY_CODE.replace(/(\d{3})(?=\d)/g,'$1 ');
  openModal(`<div class="modal-body">${modalHeading('Bring a friend.')}<p class="modal-copy">Friends can join at <strong>weekend.com/party</strong> with this room code.</p><div class="code-large" aria-label="Room code ${PARTY_CODE.split('').join(' ')}">${roomCode}</div><div class="modal-buttons"><button class="modal-primary" data-action="share-party">${icon('share')}Share link</button></div></div>`);
}
function showInviteLink() {
  if(modal.open && $('#invite-link')){$('#invite-link').focus();$('#invite-link').select();return;}
  openModal(`<div class="modal-body">${modalHeading('Your party link')}<p class="modal-copy">Copy this link to invite someone to the exploration.</p><label class="field-label" for="invite-link">Party invite link</label><input class="name-input invite-url-input" id="invite-link" value="${escapeHTML(partyInviteURL())}" readonly><button class="modal-primary" style="width:100%" data-action="close-modal">Done</button></div>`);
  $('#invite-link').focus();$('#invite-link').select();
}
async function copyInvite() {
  try{
    if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(partyInviteURL());
    showToast('Party link copied.');
  }catch{showInviteLink();}
}
async function shareParty() {
  const payload={title:'Join my Weekend party',text:'A little friendly competition? Join my party.',url:partyInviteURL()};
  if(typeof navigator.share==='function'){
    try{await navigator.share(payload);return;}
    catch(error){if(error?.name==='AbortError')return;}
  }
  await copyInvite();
}
function characterSheet() {
  modalDraft=null;modalAvatarGroup='ays';modalAvatarBrowse=true;
  openModal(`<div class="modal-body">${modalHeading('Find your game face.')}<p class="modal-copy">70 characters from your favorite games and Mee Studio. Open your profile and choose Edit profile to change your avatar.</p>${characterGrid(null)}<button class="modal-primary" style="width:100%;margin-top:23px" data-action="close-modal">Back to the party</button></div>`,{className:'avatar-catalog'});
}
function partyIconComparison() {
  const cards=partyIcons.map(option=>{
    const selected=state.partyIcon===option.id;
    return `<article class="party-icon-card ${selected?'is-previewed':''}" aria-labelledby="party-icon-name-${option.id}"><span class="party-icon-check" aria-hidden="true">${icon('check',12)}</span><div class="party-icon-art"><img src="${partyTitleIconURL(option.id)}" alt="" width="80" height="80"></div><h3 id="party-icon-name-${option.id}">${option.name}</h3><div class="party-icon-lockup" aria-label="${option.name} beside Your party"><img src="${partyTitleIconURL(option.id)}" alt="" width="30" height="30"><span>Your party</span></div><button class="party-icon-preview" data-preview-party-icon="${option.id}" aria-pressed="${selected}">Preview ${option.name}</button></article>`;
  }).join('');
  openModal(`<div class="modal-body">${modalHeading('A little party personality.')}<p class="modal-copy">Disco Sparkle is the default. Preview any of the six icons beside your party.</p><div class="party-icon-grid" role="group" aria-label="Compare six party title icons">${cards}</div><div class="party-icon-picker-footer"><p>Preview only · nothing is saved</p><button class="modal-secondary" data-action="restore-party-icon" ${state.partyIcon===DEFAULT_PARTY_ICON?'disabled':''}>${icon('reset',16)}Restore default</button></div></div>`,{className:'party-icon-picker',returnFocus:'#open-party-icons'});
  const url=new URL(location.href);
  url.searchParams.set('icons','compare');
  history.replaceState(null,'',url);
}
function previewPartyIcon(id) {
  if(id===null)id=DEFAULT_PARTY_ICON;
  if(!partyIcons.some(option=>option.id===id))return;
  state.partyIcon=id;
  state.sidebarCollapsed=false;
  const url=new URL(location.href);
  if(id===DEFAULT_PARTY_ICON)url.searchParams.delete('icon');else url.searchParams.set('icon',id);
  history.replaceState(null,'',url);
  setLayout('sidebar');
  closeModal();
}
function previewGame(id) {
  const game=games.find(g=>g.id===id)||games[0];
  const partyCopy=state.partyActive?` Your party of ${state.players.length} is here for game night.`:'';
  openModal(`<div class="modal-body">${modalHeading(game.name)}<img class="modal-game-art" src="${game.tile || `assets/tile-${game.id}.webp`}" alt="${game.name}"><p class="modal-copy">${game.meta}.${partyCopy}</p><div class="modal-game-actions">${['jeopardy','song-quiz','wheel-of-fortune'].includes(id)?`<button class="modal-primary" data-feature-game="${id}">Feature on the hub</button>`:''}<button class="modal-secondary" data-action="close-modal">Keep exploring</button></div><p class="modal-fine-print">Game preview only. This exploration is all about the party.</p></div>`);
}

function playGame(id) {
  if(MANAGED && partyGames.some(game=>game.id===id)){
    if(INVITE_FLOW && !state.canLaunch){
      showToast('Invite a friend to start a game.',{showInEmbed:true});
      return;
    }
    if(!state.localLaunch){
      if(!managedLaunching)window.parent.postMessage({type:'weekend:hub-launch',game:id},location.origin);
      return;
    }
  }
  if(id==='bingo' && window.PartyLaunchDemo)return window.PartyLaunchDemo.launchSelf();
  return previewGame(id);
}

function toggleMic() {
  if(!state.partyActive)return;
  state.mic=!state.mic;
  window.PartyTopBar.setMic(state.mic);
  window.PartyTopBar.voice(state.mic);
  showToast(state.mic?'Mic on':'Mic muted');
}
function toggleMenu(menu) {
  if(pinnedMenu===menu){setMenu(null);return;}
  setMenu(menu);pinnedMenu=menu;
}
const actions={
  'toggle-account':()=>toggleMenu('account'),
  'toggle-sidebar':toggleSidebar,
  'manage-account':()=>editPlayer('ken',{account:true}),
  'leave-party':confirmLeaveParty,
  'sign-out':confirmSignOut,
  'sign-in':signIn,
  'confirm-leave':()=>leaveParty(),
  'confirm-signout':()=>leaveParty(true),
  'close-modal':closeModal,
  'save-profile':saveProfile,
  'restore-party-icon':()=>previewPartyIcon(DEFAULT_PARTY_ICON),
  'invite':invite,
  'toggle-party':button=>toggleMenu(`party-${button.dataset.bar}`),
  'toggle-mic':toggleMic,
  'get-support':()=>{setMenu(null);showToast('Opening Weekend Support…');},
  'switch-screen':()=>{setMenu(null);window.PartyBingoLobby?.switchScreen?.();},
  'share-party':shareParty
};
document.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button){if(!e.target.closest('[data-menu-wrap]'))setMenu(null);return}
  if(button.dataset.layout)return setLayout(button.dataset.layout);
  if(button.dataset.edit)return viewPlayer(button.dataset.edit);
  if(button.dataset.profileEdit)return editPlayer(button.dataset.profileEdit);
  if(button.dataset.avatarGroup)return selectAvatarGroup(button.dataset.avatarGroup);
  if(button.dataset.character)return chooseCharacter(button.dataset.character);
  if(button.dataset.previewPartyIcon)return previewPartyIcon(button.dataset.previewPartyIcon);
  if(button.dataset.openGame)return playGame(button.dataset.openGame);
  if(button.dataset.game)return changeHero(button.dataset.game);
  if(button.dataset.featureGame){changeHero(button.dataset.featureGame);closeModal();return}
  if(button.dataset.action && actions[button.dataset.action])return actions[button.dataset.action](button);
  if(!button.closest('[data-menu-wrap]'))setMenu(null);
});
document.addEventListener('keydown',e=>{
  const tab=e.target.closest('[role="tab"]');
  if(tab && ['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) {
    e.preventDefault();
    const layouts=Object.keys(direction), index=layouts.indexOf(state.layout);
    const next=e.key==='Home'?0:e.key==='End'?layouts.length-1:(index+(e.key==='ArrowRight'?1:layouts.length-1))%layouts.length;
    setLayout(layouts[next],{focus:true});return;
  }
  if(e.key==='Escape' && modal.open && modal.classList.contains('in-phone')){e.preventDefault();closeModal();return;}
  if(e.key==='Escape' && !modal.open){
    const wasOpen=state.menu;setMenu(null);
    if(wasOpen==='account')$('.account-trigger')?.focus();
    if(wasOpen?.startsWith('party-'))$(`.kit-party-toggle[data-bar="${wasOpen.slice(6)}"]`)?.focus();
  }
  if(state.partyActive && state.layout==='topbar' && window.PartyTopBar.isMicShortcut(e) && !e.target.closest('input,textarea')){e.preventDefault();toggleMic();return;}
  const partyButton=e.target.closest('.kit-party-toggle');
  if(e.key==='ArrowDown' && partyButton){e.preventDefault();setMenu(`party-${partyButton.dataset.bar}`,{focus:true});}
  if(e.key==='ArrowDown' && e.target.closest('.account-trigger')){e.preventDefault();setMenu('account',{focus:true});}
  const menu=e.target.closest('[role="menu"]');
  if(menu && ['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
    e.preventDefault();const items=[...menu.querySelectorAll('[role="menuitem"]')];const i=items.indexOf(e.target);
    const next=e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:items.length-1))%items.length;
    items[next]?.focus();
  }
});
$('#add-player').addEventListener('click',addPlayer);
$('#remove-player').addEventListener('click',removePlayer);
$('#reset-party').addEventListener('click',resetParty);
$('#shine-toggle').addEventListener('click',()=>{
  state.shine=!state.shine;
  $('#hub').dataset.shine=String(state.shine);
  $('#shine-toggle').setAttribute('aria-checked',String(state.shine));
});
$('#open-character-sheet').addEventListener('click',characterSheet);
$('#open-party-icons').addEventListener('click',partyIconComparison);
$('#play-now').addEventListener('click',()=>previewGame(state.game));
modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});
modal.addEventListener('cancel',e=>{e.preventDefault();closeModal()});
window.addEventListener('popstate',()=>{
  const params=new URLSearchParams(location.search);
  const layout=params.get('layout');
  state.partyIcon=resolvePartyIcon(params.get('icon'));
  setLayout(resolveLayout(layout));
  if(params.get('icons')==='compare')partyIconComparison();
  else if(modal.classList.contains('party-icon-picker'))closeModal();
});
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
$('#popular-games').innerHTML=(MANAGED?[...partyGames,...games.slice(0,4)]:[...games.slice(0,3),bingoGame,games[3]]).map(gameTile).join('');
const phoneTile=game=>`<button class="ph-tile" data-open-game="${game.id}" aria-label="${escapeHTML(game.name)}"><img src="${game.tile || `assets/tile-${game.id}.webp`}" alt="" width="800" height="450" loading="lazy"><span>${escapeHTML(game.name)}</span></button>`;
if($('#phone-games')){
  const phoneGames=MANAGED?[...partyGames,...games.filter(game=>!partyGames.includes(game))]:games;
  $('#phone-games').innerHTML=phoneGames.map(phoneTile).join('');
  $('.ph-title span').textContent=`${phoneGames.length} unlocked`;
}
$('#party-games').innerHTML=[games[5],games[3],games[6],games[7],games[8],games[9]].map(gameTile).join('');
setLayout(state.layout);
if(new URLSearchParams(location.search).get('code')===PARTY_CODE)showToast('Welcome to the party exploration.');
if(initialParams.get('icons')==='compare')partyIconComparison();

window.PartyPrototype={
  getContext:()=>({players:state.players.map(player=>({...player})),currentId:state.current.id}),
  getGames:()=>games.map(game=>({...game})),
  openGame:previewGame,
  playGame,
  dismissOverlays:()=>{window.PartyGameTiles?.close();setMenu(null);if(modal.open)closeModal();},
  /** The top bar's right side (mic, party, desktop Invite) for an in-game bar. */
  topBarHTML,
  toast:showToast
};

if(MANAGED)window.addEventListener('message',event=>{
  if(event.source!==window.parent || event.origin!==location.origin)return;
  if(event.data?.type==='weekend:sync-party' && Array.isArray(event.data.party)){
    state.canJoinParty=event.data.canJoinParty===true;
    if(typeof event.data.localLaunch==='boolean')state.localLaunch=event.data.localLaunch;
    if(typeof event.data.canLaunch==='boolean')state.canLaunch=event.data.canLaunch;
    if(syncPartyProfiles(event.data.party,event.data.partyActive))renderParty();
    return;
  }
  if(event.data?.type!=='weekend:play-launch' || state.localLaunch || managedLaunching)return;
  const {game:id,actorIndex}=event.data;
  const game=partyGames.find(game=>game.id===id);
  const actor=Number.isInteger(actorIndex)?state.players[actorIndex]:null;
  if(!game || !actor)return;
  managedLaunching=true;
  const onReady=()=>window.parent.postMessage({type:'weekend:launch-finished',game:id},location.origin);
  if(EMBED==='phone'){
    window.PartyPrototype.dismissOverlays();
    window.PartyPhoneLaunch?.start(actor,{self:actor.id===state.current.id,game,onReady});
  }else{
    window.PartyLaunchDemo?.launch(actor.id,{game,onReady});
  }
});
