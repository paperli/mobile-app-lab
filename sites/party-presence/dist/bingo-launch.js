/* Local party-launch demo. All motion is bounded and returns to the existing hub. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const button = $('#mock-launch-bingo');
  const playerSelect = $('#launch-player');
  const backButton = $('#mock-back-to-hub');
  const readyButton = $('#mock-ready-bingo');
  const launchNote = $('#game-launch-note');
  const hub = $('#hub');
  const defaultGame = { id:'bingo', name:'Bingo', tile:'assets/bingo/tile.webp' };
  const live = document.createElement('div');
  live.className = 'launch-sr-only';
  live.setAttribute('role','status');
  live.setAttribute('aria-live','polite');
  document.body.append(live);
  const overlay = document.createElement('div');
  overlay.id = 'bingo-launch-overlay';
  overlay.hidden = true;
  overlay.setAttribute('role','dialog');
  overlay.setAttribute('aria-label','Starting Bingo');
  overlay.innerHTML = '<div class="bingo-launch-backdrop"></div><svg class="bingo-launch-split" aria-hidden="true" hidden><path></path></svg><div class="bingo-launch-source" aria-hidden="true" hidden><span><img alt=""></span></div><div class="bingo-launch-center"><div class="bingo-tile-flight"><div class="bingo-tile-backlit"><div class="bingo-launch-glow" aria-hidden="true"><div class="bingo-launch-ring-back"></div><div class="bingo-launch-ring-front"></div></div><img class="bingo-launch-tile" src="assets/bingo/tile.webp" width="1024" height="576" alt="Bingo game tile"></div></div></div><div class="bingo-launch-caption"></div>';
  hub.append(overlay);
  const backdrop = overlay.querySelector('.bingo-launch-backdrop');
  const glow = overlay.querySelector('.bingo-launch-glow');
  const flight = overlay.querySelector('.bingo-tile-flight');
  const backlit = overlay.querySelector('.bingo-tile-backlit');
  const halo = overlay.querySelector('.bingo-launch-ring-back');
  const tile = overlay.querySelector('.bingo-launch-tile');
  const split = overlay.querySelector('.bingo-launch-split');
  const splitPath = split.querySelector('path');
  const sourceBubble = overlay.querySelector('.bingo-launch-source');
  const caption = overlay.querySelector('.bingo-launch-caption');
  let players = [];
  let currentId = 'ken';
  let phase = 'idle';
  let run = 0;
  let activeActor = null;
  let activeGame = defaultGame;
  let origin = null;
  let animations = new Set();
  let previousHubHeight = null;
  let inertSnapshot = [];
  let splitFrame = 0;

  function sync(nextPlayers, nextCurrentId='ken') {
    players = nextPlayers.map(p=>({...p}));
    currentId = nextCurrentId;
    const selected = playerSelect.value;
    const others = players.filter(p=>p.id!==currentId);
    const launchers=others.length?others:players;
    playerSelect.innerHTML = launchers.map(p=>`<option value="${escapeHTML(p.id)}">${p.id===currentId?'You':escapeHTML(p.name)}</option>`).join('');
    if(launchers.some(p=>p.id===selected))playerSelect.value=selected;
    button.disabled = !['idle','lobby'].includes(phase) || !launchers.length;
    playerSelect.disabled = button.disabled;
    button.title = others.length ? 'Mock a party member launching Bingo' : 'Launch Bingo as yourself';
  }
  function setPhase(value) {
    phase=value;
    overlay.dataset.phase=value;
    document.body.dataset.gameLaunch=value;
    hub.dataset.gameLaunch=value;
    button.disabled=!['idle','lobby'].includes(value) || !players.length;
    playerSelect.disabled=button.disabled;
    button.querySelector('.launch-button-label').textContent=value==='idle'?'Launch Bingo':value==='lobby'?'Relaunch':'Launching…';
    backButton.disabled=value==='idle';
    backButton.textContent=['idle','lobby'].includes(value)?'Back to hub':'Cancel launch';
    readyButton.disabled=value!=='lobby';
    const announcing=activeActor && activeActor.id!==currentId && !['idle','lobby'].includes(value);
    launchNote.hidden=!announcing;
    launchNote.textContent=announcing?`${activeActor.name} is launching ${activeGame.name}.`:'';
  }
  function blockHub() {
    previousHubHeight=hub.style.height;
    hub.style.height=`${hub.getBoundingClientRect().height}px`;
    inertSnapshot=[...hub.children].filter(el=>el!==overlay && el.id!=='bingo-lobby').map(el=>({el,inert:el.inert}));
    inertSnapshot.forEach(({el})=>el.inert=true);
  }
  function unblockHub() {
    inertSnapshot.forEach(({el,inert})=>el.inert=inert);
    inertSnapshot=[];
    if(previousHubHeight!==null)hub.style.height=previousHubHeight;
    previousHubHeight=null;
  }
  function cancelAnimations() {
    cancelAnimationFrame(splitFrame);
    splitFrame=0;
    split.setAttribute('hidden','');
    sourceBubble.hidden=true;
    animations.forEach(animation=>animation.cancel());
    animations.clear();
  }
  async function motion(el, frames, options, token) {
    if(token!==run)throw new Error('superseded');
    const animation=el.animate(frames,{fill:'forwards',...options});
    animations.add(animation);
    try{await animation.finished;}catch{throw new Error('superseded');}
    if(token!==run)throw new Error('superseded');
  }
  function clearOrigin() {
    origin?.classList.remove('is-launch-origin');
    origin=null;
  }
  // A short liquid neck joins the avatar and budding tile before they split.
  // It follows the real animated tile geometry, so every party layout works.
  function splitBubble(rect, token) {
    const frame=overlay.getBoundingClientRect();
    const sx=rect.left+rect.width/2-frame.left, sy=rect.top+rect.height/2-frame.top;
    const radius=rect.width*.44;
    const started=performance.now();
    split.setAttribute('viewBox',`0 0 ${frame.width} ${frame.height}`);
    split.removeAttribute('hidden');
    function draw(now) {
      if(token!==run)return;
      const progress=Math.min(1,(now-started)/540);
      const box=flight.getBoundingClientRect();
      const currentFrame=overlay.getBoundingClientRect();
      const ex=box.left+box.width/2-currentFrame.left, ey=box.top+box.height/2-currentFrame.top;
      const distance=Math.hypot(ex-sx,ey-sy);
      const ux=(ex-sx)/(distance||1), uy=(ey-sy)/(distance||1);
      const px=-uy, py=ux;
      const endRadius=Math.min(box.height*.42,rect.width*.7);
      const neck=Math.max(.5,1-progress*1.45);
      const point=(x,y)=>`${x.toFixed(2)},${y.toFixed(2)}`;
      const a=point(sx+px*radius,sy+py*radius);
      const b=point(ex+px*endRadius,ey+py*endRadius);
      const c=point(ex-px*endRadius,ey-py*endRadius);
      const d=point(sx-px*radius,sy-py*radius);
      const cx=sx+(ex-sx)*.53,cy=sy+(ey-sy)*.53;
      const width=Math.min(radius,endRadius)*neck*.3;
      splitPath.setAttribute('d',`M${a} C${point(cx+px*width,cy+py*width)} ${point(cx+px*width,cy+py*width)} ${b} L${c} C${point(cx-px*width,cy-py*width)} ${point(cx-px*width,cy-py*width)} ${d} Z`);
      split.style.opacity=String(Math.sin(progress*Math.PI)*.8);
      if(progress<1)splitFrame=requestAnimationFrame(draw);
      else{split.setAttribute('hidden','');splitFrame=0;}
    }
    splitFrame=requestAnimationFrame(draw);
  }
  function backToHub({focus=true}={}) {
    ++run;
    cancelAnimations();
    clearOrigin();
    overlay.hidden=true;
    window.PartyBingoLobby?.hide();
    window.PartyPhoneLaunch?.cancel();
    unblockHub();
    setPhase('idle');
    sync(players,currentId);
    live.textContent='Back at the Weekend hub.';
    if(focus)button.focus({preventScroll:true});
  }
  function showLobby(actor) {
    window.PartyBingoLobby.show({
      players:players.map(p=>({...p})),launcher:{...actor},
      onBack:()=>backToHub(),
      onReplay:()=>{
        const actorId=activeActor?.id;
        backToHub({focus:false});
        launch(actorId);
      }
    });
  }
  // Your own circle in the hub's bar: the first one on screen (the topbar's "me" circle,
  // or the party button in other layouts), so a launch of your own buds from you.
  function playerSource(id) {
    const portrait=`[data-edit="${CSS.escape(id)}"]`;
    const picks=[...hub.querySelectorAll(id===currentId?`.kit-stack-dot.is-me, .kit-party-toggle, ${portrait}`:portrait)];
    const fallbacks=[...hub.querySelectorAll('.kit-stack-more, .kit-party-toggle')];
    return picks.find(el=>el.getClientRects().length) || fallbacks.find(el=>el.getClientRects().length) || picks[0] || null;
  }
  /** id: who launches. Omitted or your own id = you launched it from a game tile. */
  async function launch(id=playerSelect.value,{game=defaultGame,onReady}={}) {
    if(phase!=='idle')return;
    const self=id===currentId;
    const actor=players.find(p=>p.id===id);
    if(!actor || !window.PartyBingoLobby)return;
    activeActor={...actor};
    activeGame=game;
    const token=++run;
    window.PartyPrototype?.dismissOverlays();
    const source=playerSource(actor.id);
    if(!source){live.textContent=`Open the hub to see the player launching ${game.name}.`;return;}
    let sourceRect=source.getBoundingClientRect();
    // Bring the avatar into view only when the desktop hub itself is on screen;
    // launching from further down the page (the phone hub) must not jump to the top.
    const hubRect=hub.getBoundingClientRect();
    const hubVisible=hubRect.bottom>0 && hubRect.top<innerHeight;
    if(hubVisible && (sourceRect.bottom<0 || sourceRect.top>innerHeight || sourceRect.right<0 || sourceRect.left>innerWidth)){
      source.scrollIntoView({behavior:'instant',block:'nearest',inline:'nearest'});
      await new Promise(resolve=>requestAnimationFrame(resolve));
      if(token!==run)return;
    }
    origin=source.querySelector('.portrait') || source;
    const rect=origin.getBoundingClientRect();
    origin.classList.add('is-launch-origin');
    blockHub();
    setPhase('travelling');
    overlay.dataset.game=game.id;
    overlay.setAttribute('aria-label',`Starting ${game.name}`);
    tile.src=game.tile;
    tile.alt=`${game.name} game tile`;
    if(!onReady)window.PartyPhoneLaunch?.start(actor,{self,game}); // standalone mock launches on both previews
    overlay.hidden=false;
    const frame=overlay.getBoundingClientRect();
    overlay.style.setProperty('--launch-tile-width',`${Math.min(360,frame.width*(frame.width<600?.72:.52),frame.height*.56)}px`);
    backdrop.style.opacity='0';
    glow.style.opacity='0';
    caption.style.opacity='0';
    caption.innerHTML=self?'':`<span class="bingo-launch-caption-avatar"><img src="${window.PartyAvatarBank.imageURL(actor.character)}" style="${window.PartyAvatarBank.imageStyle(actor.character)}" alt="" width="36" height="36"></span><strong>${escapeHTML(actor.name)} launched ${escapeHTML(game.name)}</strong>`;
    const dx=rect.left+rect.width/2-frame.left-frame.width/2;
    const dy=rect.top+rect.height/2-frame.top-frame.height/2;
    const startScale=Math.max(.08,Math.min(.4,rect.width/flight.getBoundingClientRect().height*.82));
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    live.textContent=self?`Starting ${game.name}.`:`${actor.name} is starting ${game.name}.`;
    if(!onReady)backButton.focus({preventScroll:true});
    try {
      if(reduced){
        flight.style.transform='none';
        await Promise.all([
          motion(backdrop,[{opacity:0},{opacity:.97}],{duration:180},token),
          motion(flight,[{opacity:0},{opacity:1}],{duration:180},token),
          motion(glow,[{opacity:0},{opacity:1}],{duration:180},token),
          motion(caption,[{opacity:0},{opacity:1}],{duration:180},token),
        ]);
        setPhase('loading');
      }else{
        const distance=Math.hypot(dx,dy)||1;
        const ux=-dx/distance,uy=-dy/distance;
        const angle=Math.atan2(uy,ux)*180/Math.PI;
        Object.assign(sourceBubble.style,{left:`${rect.left-frame.left}px`,top:`${rect.top-frame.top}px`,width:`${rect.width}px`,height:`${rect.height}px`});
        sourceBubble.querySelector('img').src=window.PartyAvatarBank.imageURL(actor.character);
        sourceBubble.querySelector('img').style.cssText=window.PartyAvatarBank.imageStyle(actor.character);
        sourceBubble.querySelector('span').style.transform=`rotate(${-angle}deg)`;
        sourceBubble.hidden=false;
        splitBubble(rect,token);
        await Promise.all([
          motion(flight,[
            {transform:`translate3d(${dx}px,${dy}px,0) scale(${startScale*.8})`,opacity:0},
            {transform:`translate3d(${dx+ux*rect.width*.4}px,${dy+uy*rect.width*.4}px,0) scale(${startScale})`,opacity:1,offset:.13},
            {transform:`translate3d(${dx+ux*rect.width*1.35}px,${dy+uy*rect.width*1.35}px,0) scale(${startScale*1.14})`,opacity:1,offset:.3},
            {transform:`translate3d(${dx*.55}px,${dy*.55}px,0) scale(.55)`,opacity:1,offset:.53},
            {transform:'translate3d(0,0,0) scale(1.035)',opacity:1,offset:.86},
            {transform:'translate3d(0,0,0) scale(1)',opacity:1}
          ],{duration:1450,easing:'cubic-bezier(.35,0,.2,1)'},token),
          motion(tile,[
            {clipPath:'inset(0% 21.875% 0% 21.875% round 50%)',borderRadius:'50%'},
            {clipPath:'inset(5% 15% 5% 25% round 48%)',borderRadius:'45%',offset:.2},
            {clipPath:'inset(0% 8% 0% 8% round 35%)',borderRadius:'32%',offset:.42},
            {clipPath:'inset(0% 0% 0% 0% round 22px)',borderRadius:'22px',offset:.72},
            {clipPath:'inset(0% 0% 0% 0% round 14px)',borderRadius:'14px'}
          ],{duration:1450,easing:'ease-in-out'},token),
          motion(sourceBubble,[
            {transform:`rotate(${angle}deg) scale(1)`,opacity:1},
            {transform:`rotate(${angle}deg) scale(1.24,.82)`,opacity:1,offset:.28},
            {transform:`rotate(${angle}deg) scale(.91,1.07)`,opacity:1,offset:.62},
            {transform:`rotate(${angle}deg) scale(1)`,opacity:0}
          ],{duration:700,easing:'ease-in-out'},token),
          motion(backdrop,[{opacity:0},{opacity:.97}],{duration:1000,easing:'ease-out'},token),
          motion(glow,[{opacity:0,transform:'scale(.5)'},{opacity:0,transform:'scale(.6)',offset:.3},{opacity:1,transform:'scale(1)'}],{duration:1450,easing:'ease-out'},token)
        ]);
        sourceBubble.hidden=true;
        setPhase('loading');
        motion(caption,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:240,easing:'ease-out'},token).catch(()=>{});
        // Two complete shake-and-settle rounds. The rim follows the tile while
        // the diffuse halo counter-rotates slightly, then rests between rounds.
        await Promise.all([
          motion(backlit,[
            {transform:'rotate(0deg)'},{transform:'rotate(-5deg)',offset:.12},
            {transform:'rotate(4deg)',offset:.23},{transform:'rotate(-4deg)',offset:.34},
            {transform:'rotate(3deg)',offset:.43},{transform:'rotate(-2deg)',offset:.51},
            {transform:'rotate(0deg)',offset:.62},{transform:'rotate(0deg)',offset:1}
          ],{duration:1350,iterations:2,easing:'ease-in-out'},token),
          motion(halo,[
            {transform:'rotate(0deg) scale(1)'},
            {transform:'rotate(12deg) scale(1.08)',offset:.12},
            {transform:'rotate(-10deg) scale(1.04)',offset:.23},
            {transform:'rotate(9deg) scale(1.06)',offset:.34},
            {transform:'rotate(-7deg) scale(1.03)',offset:.43},
            {transform:'rotate(5deg) scale(1.02)',offset:.51},
            {transform:'rotate(0deg) scale(1)',offset:.62},
            {transform:'rotate(0deg) scale(1)',offset:1}
          ],{duration:1350,iterations:2,easing:'ease-in-out'},token)
        ]);
      }
      if(token!==run)return;
      if(onReady){
        // The presenter replaces both hub frames together with the shared lobby.
        onReady();
        return;
      }
      setPhase('revealing');
      showLobby(actor);
      clearOrigin();
      await Promise.all([
        motion(flight,reduced?[{opacity:1},{opacity:0}]:[
          {transform:'translate3d(0,0,0) scale(1)',opacity:1},
          {transform:'translate3d(0,0,0) scale(1.85)',opacity:0}
        ],{duration:reduced?220:820,easing:'cubic-bezier(.4,0,.2,1)'},token),
        motion(backdrop,[{opacity:.97},{opacity:0}],{duration:reduced?220:820,easing:'ease-out'},token),
        motion(glow,[{opacity:1,transform:'scale(1)'},{opacity:0,transform:reduced?'scale(1)':'scale(1.5)'}],{duration:reduced?220:820},token),
        motion(caption,[{opacity:1},{opacity:0}],{duration:reduced?160:260},token),
      ]);
      if(token!==run)return;
      overlay.hidden=true;
      cancelAnimations();
      setPhase('lobby');
      live.textContent='Bingo lobby is ready.';
      window.PartyBingoLobby.focus();
    }catch(error){
      if(token===run){backToHub();live.textContent='The launch was cancelled. You’re back at the hub.';}
    }
  }
  button.addEventListener('click',()=>{
    const id=playerSelect.value;
    if(phase==='lobby')backToHub({focus:false});
    launch(id);
  });
  backButton.addEventListener('click',()=>backToHub());
  readyButton.addEventListener('click',()=>window.PartyBingoLobby?.readyAll());
  document.addEventListener('keydown',event=>{
    if(document.documentElement.dataset.managed)return;
    if(!hub.contains(event.target) && !event.target.closest('.mock-launch-controls'))return;
    if(event.key==='Escape' && phase!=='idle'){
      if(document.querySelector('dialog[open], .kit-menu:not([hidden]), .inv-pop.is-open, .inv-scrim.is-open'))return;
      event.preventDefault();event.stopImmediatePropagation();backToHub();
    }
  },true);
  /** You pick Bingo from a hub tile: the same launch, from your own circle. */
  function launchSelf() {
    if(phase==='lobby')backToHub({focus:false});
    return launch(currentId);
  }
  window.PartyLaunchDemo={sync,launch,launchSelf,backToHub};
  const context=window.PartyPrototype?.getContext();
  if(context)sync(context.players,context.currentId);
})();
