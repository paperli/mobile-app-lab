const HOVER_INTENT_MS = 250;

export function mountTilePreviews(root) {
  if (document.body.dataset.device === 'phone') return () => {};
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let activeTile = null;
  let activeVideo = null;
  let timer;

  function stop() {
    clearTimeout(timer);
    activeTile = null;
    if (!activeVideo) return;

    const video = activeVideo;
    activeVideo = null;
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.remove();
  }

  function schedule(tile) {
    if (tile === activeTile || reduceMotion.matches || document.hidden || root.hidden || tile.disabled) return;
    stop();
    activeTile = tile;
    timer = setTimeout(() => {
      if (document.hidden || root.hidden || tile.disabled) {
        stop();
        return;
      }

      const video = document.createElement('video');
      activeVideo = video;
      video.className = 'vote-tile-video';
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.setAttribute('aria-hidden', 'true');
      video.addEventListener('playing', () => video.classList.add('is-playing'), { once: true });
      const onFailure = () => {
        if (activeVideo === video) stop();
      };
      video.addEventListener('error', onFailure, { once: true });
      tile.querySelector('.vote-tile-art').append(video);
      video.src = tile.dataset.previewSrc;
      video.play().catch(onFailure);
    }, HOVER_INTENT_MS);
  }

  for (const tile of root.querySelectorAll('[data-preview-src]')) {
    tile.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') schedule(tile);
    });
    tile.addEventListener('pointerleave', () => {
      if (activeTile === tile && !tile.matches(':focus-visible')) stop();
    });
    tile.addEventListener('focus', () => {
      if (tile.matches(':focus-visible')) schedule(tile);
    });
    tile.addEventListener('blur', () => {
      if (activeTile === tile && !tile.matches(':hover')) stop();
    });
    tile.addEventListener('pointercancel', () => {
      if (activeTile === tile) stop();
    });
  }

  window.addEventListener('blur', stop);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  reduceMotion.addEventListener('change', () => {
    if (reduceMotion.matches) stop();
  });
  return stop;
}
