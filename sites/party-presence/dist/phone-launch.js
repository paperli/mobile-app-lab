/* The Bingo launch, on the phone hub. Mirrors the desktop launch
   (bingo-launch.js): the tile buds from the launching player's portrait in the
   phone's top bar, travels to the centre on a cobalt backlight, runs two
   shake-and-settle rounds, then scales up and fades to reveal the phone Bingo
   lobby. Kept in step with the desktop: bingo-launch.js calls start() when the
   desktop tile leaves its avatar and cancel() on Back to hub / Escape; the
   lobby's show() calls reveal(). */
(() => {
  'use strict';
  const TRAVEL = 1450;
  const SHAKE = 1350;
  const defaultGame = { id: 'bingo', name: 'Bingo', tile: 'assets/bingo/tile.webp' };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let run = 0;
  let el = null;
  let shaken = false;
  let revealWanted = false;
  let anims = [];
  let hubChildren = [];

  const animate = (node, frames, options) => {
    const a = node.animate(frames, { fill: 'forwards', ...options });
    anims.push(a);
    return a.finished;
  };

  function sourceFor(phone, id, self) {
    const selector = self ? '.is-me' : `[data-edit="${CSS.escape(id)}"]`;
    const dot = phone.querySelector(`.ph-bar .kit-stack-dot${selector}`);
    if (dot?.getClientRects().length) return dot;
    return phone.querySelector('.ph-bar .kit-party') || phone.querySelector('.ph-bar');
  }

  async function start(actor, { self = false, game = defaultGame, onReady } = {}) {
    const phone = document.getElementById('phone-hub');
    if (!phone || !phone.getClientRects().length || !actor) return;
    cancel();
    const token = ++run;
    shaken = false;
    revealWanted = false;
    const bank = window.PartyAvatarBank;
    el = document.createElement('div');
    el.className = 'phl';
    el.dataset.game = game.id;
    el.setAttribute('role', 'status');
    if (self) el.setAttribute('aria-label', `Starting ${game.name}`);
    const captionHTML = self
      ? ''
      : `<span class="phl-face"><img src="${bank.imageURL(actor.character)}" style="${bank.imageStyle(actor.character)}" alt=""></span><strong>${esc(actor.name)} launched ${esc(game.name)}</strong>`;
    el.innerHTML = `<div class="phl-backdrop"></div><div class="phl-glow"></div>
      <div class="phl-flight"><div class="phl-ring"></div><img class="phl-tile" src="${game.tile}" alt="${esc(game.name)}" width="800" height="450"></div>
      <div class="phl-caption">${captionHTML}</div>`;
    if (onReady) {
      hubChildren = [...phone.children].filter(child => !child.inert);
      hubChildren.forEach(child => { child.inert = true; });
    }
    phone.append(el);

    // Measure in the overlay's own CSS pixels: the phone may be zoomed to fit the window.
    const box = el.getBoundingClientRect();
    const k = box.width / el.offsetWidth || 1;
    const bw = el.offsetWidth;
    const bh = el.offsetHeight;
    const w = Math.min(250, bw * 0.7);
    const h = (w * 9) / 16;
    const cx = bw / 2;
    const cy = bh * 0.44;
    el.style.setProperty('--phl-w', `${w}px`);
    el.style.setProperty('--phl-top', `${cy}px`);
    el.style.setProperty('--phl-half', `${h / 2}px`);
    const flight = el.querySelector('.phl-flight');
    const src = sourceFor(phone, actor.id, self).getBoundingClientRect();
    const sx = (src.left + src.width / 2 - box.left) / k;
    const sy = (src.top + src.height / 2 - box.top) / k;
    const s0 = Math.max(0.08, Math.min(src.width, src.height) / k / h);

    const backdrop = el.querySelector('.phl-backdrop');
    const glow = el.querySelector('.phl-glow');
    const caption = el.querySelector('.phl-caption');
    const ring = el.querySelector('.phl-ring');
    try {
      if (reduced()) {
        await Promise.all([
          animate(backdrop, [{ opacity: 0 }, { opacity: 0.97 }], { duration: 220 }),
          animate(flight, [{ opacity: 0 }, { opacity: 1 }], { duration: 220 }),
          animate(glow, [{ opacity: 0 }, { opacity: 1 }], { duration: 220 }),
          animate(caption, [{ opacity: 0 }, { opacity: 1 }], { duration: 220 })
        ]);
      } else {
        // Bud from the avatar: a round bubble that stretches into the 16:9 tile on its way to the centre.
        await Promise.all([
          animate(flight, [
            { opacity: 0, borderRadius: '999px', transform: `translate(${sx - cx}px, ${sy - cy}px) scale(${s0})` },
            { opacity: 1, borderRadius: '999px', transform: `translate(${(sx - cx) * 0.8}px, ${(sy - cy) * 0.8}px) scale(${s0 * 1.25})`, offset: 0.18 },
            { opacity: 1, borderRadius: '40px', transform: `translate(${(sx - cx) * 0.35}px, ${(sy - cy) * 0.35}px) scale(0.7)`, offset: 0.55 },
            { opacity: 1, borderRadius: '14px', transform: 'translate(0, 0) scale(1)' }
          ], { duration: TRAVEL, easing: 'cubic-bezier(.35,0,.2,1)' }),
          animate(backdrop, [{ opacity: 0 }, { opacity: 0.97 }], { duration: 1000, easing: 'ease-out' }),
          animate(glow, [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 0, transform: 'scale(.6)', offset: 0.3 }, { opacity: 1, transform: 'scale(1)' }], { duration: TRAVEL, easing: 'ease-out' })
        ]);
        if (token !== run) return;
        animate(caption, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 240, easing: 'ease-out' }).catch(() => {});
        // Two shake-and-settle rounds; the backlight breathes with them.
        await Promise.all([
          animate(flight, [
            { transform: 'rotate(0deg)' }, { transform: 'rotate(-5deg)', offset: 0.12 }, { transform: 'rotate(4deg)', offset: 0.23 },
            { transform: 'rotate(-4deg)', offset: 0.34 }, { transform: 'rotate(3deg)', offset: 0.43 }, { transform: 'rotate(-2deg)', offset: 0.51 },
            { transform: 'rotate(0deg)', offset: 0.62 }, { transform: 'rotate(0deg)' }
          ], { duration: SHAKE, iterations: 2, easing: 'ease-in-out' }),
          animate(ring, [
            { transform: 'rotate(0deg) scale(1)' }, { transform: 'rotate(12deg) scale(1.08)', offset: 0.12 }, { transform: 'rotate(-10deg) scale(1.04)', offset: 0.23 },
            { transform: 'rotate(9deg) scale(1.06)', offset: 0.34 }, { transform: 'rotate(-7deg) scale(1.03)', offset: 0.43 }, { transform: 'rotate(5deg) scale(1.02)', offset: 0.51 },
            { transform: 'rotate(0deg) scale(1)', offset: 0.62 }, { transform: 'rotate(0deg) scale(1)' }
          ], { duration: SHAKE, iterations: 2, easing: 'ease-in-out' })
        ]);
      }
      if (token !== run) return;
      shaken = true;
      onReady?.();
      if (revealWanted) doReveal(token);
    } catch {
      /* cancelled */
    }
  }

  async function doReveal(token) {
    if (!el || token !== run) return;
    const r = reduced();
    const flight = el.querySelector('.phl-flight');
    try {
      await Promise.all([
        animate(flight, r ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.6)' }], { duration: r ? 220 : 820, easing: 'cubic-bezier(.4,0,.2,1)' }),
        animate(el.querySelector('.phl-backdrop'), [{ opacity: 0.97 }, { opacity: 0 }], { duration: r ? 220 : 820, easing: 'ease-out' }),
        animate(el.querySelector('.phl-glow'), [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: r ? 'scale(1)' : 'scale(1.5)' }], { duration: r ? 220 : 820 }),
        animate(el.querySelector('.phl-caption'), [{ opacity: 1 }, { opacity: 0 }], { duration: r ? 160 : 260 })
      ]);
    } catch {
      /* cancelled */
    }
    if (token === run) cancel();
  }

  /** The Bingo lobby is ready underneath: fade the launch away (after the shakes finish). */
  function reveal() {
    if (!el) return;
    revealWanted = true;
    if (shaken) doReveal(run);
  }

  function cancel() {
    run++;
    anims.forEach(a => { try { a.cancel(); } catch { /* gone */ } });
    anims = [];
    hubChildren.forEach(child => { child.inert = false; });
    hubChildren = [];
    el?.remove();
    el = null;
    shaken = false;
    revealWanted = false;
  }

  window.PartyPhoneLaunch = Object.freeze({ start, reveal, cancel });
})();
