/* Desktop tile previews adapted from hub-prod/ProdDesktopHub.tsx. */
(() => {
  'use strict';
  const INTENT_MS = 250;
  const EXIT_MS = 180;
  const AUDIO_KEY = 'desktop-hub-preview-audio';
  const TILE_SELECTOR = '.game-tile[data-open-game]';
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const metadata = {
    jeopardy:{title:'Jeopardy',description:'The iconic quiz show. Now on your TV.',minPlayers:1,maxPlayers:3,voice:true},
    'song-quiz':{title:'Song Quiz',description:'Guess songs from every era.',minPlayers:1,maxPlayers:4,voice:true},
    'wheel-of-fortune':{title:'Wheel of Fortune',description:'Spin, solve, and win.',minPlayers:1,maxPlayers:3,voice:true},
    'guess-the-emoji':{title:'Guess The Emoji',description:'Crack the phrase hiding inside a string of emoji.',minPlayers:1,maxPlayers:6,voice:true},
    'wits-end':{title:"Wit's End",description:'Fantasy Adventure Game.',minPlayers:1,maxPlayers:3,voice:true},
    'sketchy-af':{title:'Sketchy AF',description:'Draw it. Guess it. Win it.',minPlayers:1,maxPlayers:4,voice:true},
    'spot-on':{title:'Spot On',description:'Explore. Guess. Discover the world.',minPlayers:1,maxPlayers:4,hand:true},
    bffs:{title:'BFF',description:'The party game for besties!',minPlayers:2,maxPlayers:6,hand:true},
    'weekend-pool':{title:'Weekend Pool',description:'Rack up and run the table with friends or the house bot.',minPlayers:1,maxPlayers:2,hand:true},
    'the-price-is-right':{title:'The Price Is Right',description:'Bid on prizes, play pricing games, and spin the Big Wheel.',minPlayers:1,maxPlayers:4,voice:true,hand:true},
    bingo:{title:'Bingo',description:'Daub your card. Race the room. Yell Bingo.',minPlayers:1,maxPlayers:10,hand:true},
    fighter:{title:'Cerebral Combat',description:'Pick a fighter and challenge a friend.',minPlayers:2,maxPlayers:2,hand:true},
    cocomelon:{title:'CoComelon',description:'Sing, play, and learn with CoComelon.',minPlayers:1,maxPlayers:1,voice:true}
  };
  const aliases = {'emoji-multiplatform':'guess-the-emoji','let-build-ball-pool':'weekend-pool',bff:'bffs'};
  const playIcon = '<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>';
  const likeIcon = liked => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 11v9H4v-9h3zm2 9h8.2a2 2 0 0 0 2-1.6l1.2-6A2 2 0 0 0 18.4 10H14l.7-3.6A1.8 1.8 0 0 0 13 4.3L9 11v9z" fill="${liked?'currentColor':'none'}" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  const soundIcon = sound => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${sound?'M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z':'M4 9v6h4l5 4V5L8 9H4zm12 0l5 6m0-6l-5 6'}"/></svg>`;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  let host = null;
  let gameById = new Map();
  let onPlay = null;
  let pending = null;
  let current = null;
  let suppressFocus = null;
  let cleanups = [];

  function listen(target,type,callback,options) {
    target.addEventListener(type,callback,options);
    cleanups.push(()=>target.removeEventListener(type,callback,options));
  }
  function cancelIntent() {
    if(pending)clearTimeout(pending.timer);
    pending=null;
  }
  function localTile(target) {
    const tile = target instanceof Element ? target.closest(TILE_SELECTOR) : null;
    return tile && host?.contains(tile) ? tile : null;
  }
  function canOpen() {
    const phase=document.body.dataset.gameLaunch;
    return !!host?.isConnected && !host.closest('[inert]') && !document.querySelector('dialog[open]') && (!phase || phase==='idle');
  }
  function restoreTileFocus(tile) {
    if(!tile?.isConnected || tile.closest('[inert],[hidden]'))return;
    suppressFocus=tile;
    tile.focus({preventScroll:true});
    queueMicrotask(()=>{if(suppressFocus===tile)suppressFocus=null;});
  }
  function removePreview(preview,{restoreFocus=false}={}) {
    clearTimeout(preview.exitTimer);
    preview.card.remove();
    if(current===preview)current=null;
    if(restoreFocus)restoreTileFocus(preview.tile);
  }
  function close({immediate=true,restoreFocus=false}={}) {
    cancelIntent();
    const preview=current;
    if(!preview)return;
    if(immediate){removePreview(preview,{restoreFocus});return;}
    if(preview.leaving)return;
    preview.leaving=true;
    preview.card.classList.add('is-leaving');
    if(restoreFocus)restoreTileFocus(preview.tile);
    preview.exitTimer=setTimeout(()=>removePreview(preview),EXIT_MS);
  }
  function descriptionFor(game) {
    const id=aliases[game.id] || game.id;
    const details=metadata[id];
    const fallback=game.tile || game.art?.tile || (id==='bingo'?'assets/bingo/tile.webp':`assets/tile-${id}.webp`);
    const tile=/^(?:\.?\/?assets\/|https?:\/\/)/i.test(fallback)?fallback:'';
    return {...game,...details,title:details?.title || game.title || game.name || 'Weekend game',tile,hasLogo:!!details || !!game.logo};
  }
  function pillsFor(game) {
    const min=Number.isFinite(game.minPlayers)?game.minPlayers:1;
    const max=Number.isFinite(game.maxPlayers)?game.maxPlayers:min;
    const players=min===max?(min===1?'Single Player':`${min} Players`):`${min}–${max} Players`;
    const pills=[{icon:'players',label:players}];
    if(game.voice)pills.push({icon:'voice',label:'Voice Control'});
    if(game.hand)pills.push({icon:'hand',label:'Touch & Gesture'});
    return pills.map(pill=>`<span class="game-preview-pill"><img src="assets/game-pills/${pill.icon}.webp" alt="" width="16" height="16">${escapeHTML(pill.label)}</span>`).join('');
  }
  function readSound() {
    try{return sessionStorage.getItem(AUDIO_KEY)==='on';}catch{return false;}
  }
  function place(preview) {
    const frame=host.getBoundingClientRect();
    const tile=preview.tile.getBoundingClientRect();
    const frameWidth=host.clientWidth;
    const frameHeight=host.clientHeight;
    const gutter=Math.min(72,Math.max(20,frameWidth*.04));
    const inset=Math.max(gutter,16);
    const width=Math.min(Math.max(tile.width*1.5,320),520,frameWidth-2*inset);
    const mediaHeight=width*9/16;
    const centerX=tile.left+tile.width/2-frame.left-host.clientLeft;
    const centerY=tile.top+tile.height/2-frame.top-host.clientTop;
    preview.card.style.width=`${width}px`;
    preview.card.style.maxHeight=`${Math.max(1,frameHeight-32)}px`;
    const height=preview.card.offsetHeight;
    const left=Math.min(Math.max(centerX-width/2,inset),frameWidth-inset-width);
    const top=Math.max(16,Math.min(centerY-mediaHeight/2,frameHeight-16-height));
    preview.card.style.left=`${left}px`;
    preview.card.style.top=`${top}px`;
    preview.card.style.transformOrigin=`${centerX-left}px ${centerY-top}px`;
    preview.card.style.setProperty('--start',String(Math.min(1,tile.width/width)));
    preview.card.style.visibility='';
  }
  function openPreview(tile,viaKeyboard) {
    if(!canOpen() || !tile.isConnected)return;
    const source=gameById.get(tile.dataset.openGame);
    if(!source)return;
    if(current?.tile===tile && !current.leaving)return;
    close();
    const game=descriptionFor(source);
    const card=document.createElement('div');
    card.className='game-preview';
    card.setAttribute('role','dialog');
    card.setAttribute('aria-label',game.title);
    card.style.visibility='hidden';
    const sound=readSound();
    card.innerHTML=`<div class="game-preview-media"><img src="${escapeHTML(game.tile)}" alt="" draggable="false"><button type="button" class="game-preview-icon game-preview-icon-sm game-preview-sound ${sound?'is-on':''}" data-preview-control="sound" aria-label="${sound?'Mute preview':'Unmute preview'}" aria-pressed="${sound}">${soundIcon(sound)}</button></div><div class="game-preview-body">${game.hasLogo?'':`<h3 class="game-preview-title">${escapeHTML(game.title)}</h3>`}<div class="game-preview-actions"><button type="button" class="game-preview-play" data-preview-control="play">${playIcon}Play</button><button type="button" class="game-preview-icon game-preview-icon-md" data-preview-control="like" aria-label="Like" aria-pressed="false">${likeIcon(false)}</button></div>${game.description?`<p class="game-preview-description">${escapeHTML(game.description)}</p>`:''}<div class="game-preview-pills">${pillsFor(game)}</div></div>`;
    const preview={card,tile,game,liked:false,sound,leaving:false,exitTimer:null};
    current=preview;
    host.append(card);
    place(preview);
    card.addEventListener('click',event=>{
      event.stopPropagation();
      if(current!==preview || preview.leaving)return;
      const button=event.target.closest('[data-preview-control]');
      if(button?.dataset.previewControl==='like'){
        preview.liked=!preview.liked;
        button.classList.toggle('is-on',preview.liked);
        button.setAttribute('aria-pressed',String(preview.liked));
        button.innerHTML=likeIcon(preview.liked);
        return;
      }
      if(button?.dataset.previewControl==='sound'){
        preview.sound=!preview.sound;
        button.classList.toggle('is-on',preview.sound);
        button.setAttribute('aria-pressed',String(preview.sound));
        button.setAttribute('aria-label',preview.sound?'Mute preview':'Unmute preview');
        button.innerHTML=soundIcon(preview.sound);
        try{sessionStorage.setItem(AUDIO_KEY,preview.sound?'on':'off');}catch{/* Storage can be unavailable. */}
        return;
      }
      close({restoreFocus:true});
      onPlay?.(game);
    });
    if(viaKeyboard)card.querySelector('[data-preview-control="play"]').focus({preventScroll:true});
  }
  function schedule(tile,viaKeyboard) {
    if(!canOpen())return;
    if(viaKeyboard && suppressFocus===tile){suppressFocus=null;return;}
    cancelIntent();
    if(current?.tile===tile && !current.leaving)return;
    pending={tile,viaKeyboard,timer:setTimeout(()=>{pending=null;openPreview(tile,viaKeyboard);},INTENT_MS)};
  }
  function init({games,onPlay:play}={}) {
    destroy();
    host=document.querySelector('#hub');
    if(!host)return false;
    const app=window.PartyPrototype;
    const items=games || app?.getGames?.() || [];
    gameById=new Map(items.map(game=>[game.id,game]));
    onPlay=typeof play==='function'?play:game=>{
      if(typeof app?.playGame==='function')return app.playGame(game.id);
      if(game.id==='bingo' && window.PartyLaunchDemo?.launch)return window.PartyLaunchDemo.launch();
      return app?.openGame?.(game.id);
    };
    listen(host,'pointerover',event=>{
      if(event.pointerType==='touch' || !finePointer.matches)return;
      const tile=localTile(event.target);
      if(tile && !tile.contains(event.relatedTarget))schedule(tile,false);
    });
    listen(host,'pointerout',event=>{
      const tile=localTile(event.target);
      if(tile && !tile.contains(event.relatedTarget) && pending?.tile===tile)cancelIntent();
    });
    listen(host,'pointerleave',event=>{
      if(event.pointerType!=='touch'){cancelIntent();close({immediate:false});}
    });
    listen(host,'focusin',event=>{
      const tile=localTile(event.target);
      if(tile && event.target===tile && tile.matches(':focus-visible'))schedule(tile,true);
    });
    listen(host,'focusout',event=>{
      const tile=localTile(event.target);
      if(tile && pending?.tile===tile)cancelIntent();
      const next=event.relatedTarget;
      if(current?.card.contains(event.target) && next && !current.card.contains(next) && !current.tile.contains(next))close({immediate:false});
    });
    listen(document,'pointermove',event=>{
      if(!current || event.pointerType==='touch' || !finePointer.matches)return;
      if(current.card.contains(event.target) || current.tile.contains(event.target) || localTile(event.target))return;
      close({immediate:false});
    });
    listen(document,'pointerdown',event=>{
      if(!current)return;
      if(!current.card.contains(event.target) && !current.tile.contains(event.target))close({immediate:false});
    },true);
    listen(document,'keydown',event=>{
      if(event.key!=='Escape' || (!current && !pending))return;
      event.preventDefault();
      event.stopPropagation();
      const restoreFocus=!!current?.card.contains(document.activeElement);
      close({immediate:false,restoreFocus});
    },true);
    listen(window,'scroll',event=>{
      if(current && event.target instanceof Node && current.card.contains(event.target))return;
      if(pending?.viaKeyboard && pending.tile===document.activeElement)return;
      close();
    },true);
    listen(window,'wheel',event=>{
      if(current && event.target instanceof Node && current.card.contains(event.target))return;
      close();
    },{capture:true,passive:true});
    listen(window,'resize',()=>close());
    const layoutObserver=new MutationObserver(records=>{
      if(records.some(record=>record.type==='attributes') || (current && !current.tile.isConnected))close();
    });
    layoutObserver.observe(host,{attributes:true,attributeFilter:['data-layout','data-collapsed'],subtree:true,childList:true});
    cleanups.push(()=>layoutObserver.disconnect());
    const launchObserver=new MutationObserver(()=>{
      const phase=document.body.dataset.gameLaunch;
      if(phase && phase!=='idle')close();
    });
    launchObserver.observe(document.body,{attributes:true,attributeFilter:['data-game-launch']});
    cleanups.push(()=>launchObserver.disconnect());
    return true;
  }
  function destroy() {
    close();
    cleanups.forEach(cleanup=>cleanup());
    cleanups=[];
    host=null;
    suppressFocus=null;
  }

  window.PartyGameTiles=Object.freeze({init,close,dismiss:close,destroy});
  if(window.PartyPrototype?.getGames)init();
})();
