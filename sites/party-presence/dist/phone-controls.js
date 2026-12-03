/* "Try it on the phone": the launch controls beside the phone hub. They drive
   the same launch as the bar above the desktop hub (bingo-launch.js), so the
   player picker, enabled states and labels mirror the originals. */
(() => {
  'use strict';
  const bar = document.querySelector('.launch-bar.is-phone');
  const mainSelect = document.getElementById('launch-player');
  const select = document.getElementById('phone-launch-player');
  if (!bar || !mainSelect || !select) return;

  function syncOptions() {
    select.innerHTML = mainSelect.innerHTML;
    select.value = mainSelect.value;
    select.disabled = mainSelect.disabled;
  }
  function syncButtons() {
    bar.querySelectorAll('[data-proxy]').forEach(b => {
      const src = document.getElementById(b.dataset.proxy);
      if (!src) return;
      b.disabled = src.disabled;
      const label = src.querySelector('.launch-button-label');
      if (label) b.querySelector('.launch-button-label').textContent = label.textContent;
      else b.textContent = src.textContent;
    });
  }

  bar.addEventListener('click', e => {
    const b = e.target.closest('[data-proxy]');
    if (!b || b.disabled) return;
    document.getElementById(b.dataset.proxy)?.click();
    // Keep the phone in view while it launches.
    if (b.dataset.proxy === 'mock-launch-bingo') document.querySelector('.phone-device')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  select.addEventListener('change', () => {
    mainSelect.value = select.value;
    mainSelect.dispatchEvent(new Event('change', { bubbles: true }));
  });
  mainSelect.addEventListener('change', () => { select.value = mainSelect.value; });

  new MutationObserver(syncOptions).observe(mainSelect, { childList: true, subtree: true, attributes: true });
  const watch = new MutationObserver(syncButtons);
  bar.querySelectorAll('[data-proxy]').forEach(b => {
    const src = document.getElementById(b.dataset.proxy);
    if (src) watch.observe(src, { attributes: true, childList: true, subtree: true, characterData: true });
  });
  syncOptions();
  syncButtons();

  /* The phone keeps its real 393×852 screen (so the whole Bingo lobby fits
     without scrolling) and is scaled down as a whole to fit the window. */
  const device = document.querySelector('.phone-device');
  const PHONE_MAX = 700; // tallest the phone shows on screen, in px
  function fitPhone() {
    if (!device || document.documentElement.dataset.embed) return;
    device.style.zoom = '';
    const full = device.offsetHeight;
    // Fit the visible window: inside the claude.ai viewer the frame can be as tall as
    // the whole page, so also cap by the screen height and at about 700px on screen.
    const visible = Math.min(window.innerHeight, (window.screen?.availHeight || window.innerHeight) - 180);
    const room = device.parentElement?.clientWidth || device.offsetWidth; // narrow screens: fit the width too
    const k = Math.max(0.4, Math.min(1, (visible - 64) / full, PHONE_MAX / full, room / device.offsetWidth));
    device.style.zoom = k < 1 ? String(Math.round(k * 1000) / 1000) : '';
  }
  /* Shortcut: L launches Bingo (Relaunch once in the lobby). Ignored while
     typing, with a modifier held, or while a dialog is open. */
  document.addEventListener('keydown', e => {
    if (document.documentElement.dataset.managed) return;
    if (e.key.toLowerCase() !== 'l' || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    if (document.querySelector('dialog[open], .bk-confirm')) return;
    const launch = document.getElementById('mock-launch-bingo');
    if (!launch || launch.disabled) return;
    e.preventDefault();
    launch.click();
  });
  window.addEventListener('resize', fitPhone);
  fitPhone();
})();
