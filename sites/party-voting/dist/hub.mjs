import { mountTilePreviews } from './tile-previews.mjs';

const assets = '../party-presence/assets/';

const catalog = [
  { id: 'fighter', title: 'Cerebral Combat', meta: 'Fighting · 2 players', featured: true },
  { id: 'bingo', title: 'Bingo', meta: 'Party · 1–6 players', tile: 'bingo/tile.webp', featured: true },
  { id: 'sketchy-af', title: 'Sketchy AF', meta: 'Drawing · 1–4 players', featured: true },
  { id: 'jeopardy', title: 'Jeopardy!', meta: 'Trivia · 1–3 players', carousel: true },
  { id: 'song-quiz', title: 'Song Quiz', meta: 'Music · 1–4 players', carousel: true },
  { id: 'wheel-of-fortune', title: 'Wheel of Fortune', meta: 'Word games · 1–3 players', carousel: true },
  { id: 'guess-the-emoji', title: 'Guess the Emoji', meta: 'Party · 1–6 players' },
  { id: 'wits-end', title: 'Wit’s End', meta: 'Trivia · 1–3 players' },
  { id: 'spot-on', title: 'Spot On', meta: 'Geography · 1–4 players' },
  { id: 'bffs', title: 'BFF', meta: 'Party · Play together' },
  { id: 'weekend-pool', title: 'Weekend Pool', meta: 'Sports · Play together' },
  { id: 'the-price-is-right', title: 'The Price Is Right', meta: 'Game shows · Play together' }
];

export const games = catalog.map(({ tile, carousel, ...game }) => ({
  ...game,
  art: `${assets}${tile || `tile-${game.id}.webp`}`,
  hero: carousel ? `${assets}hero-${game.id}.webp` : null,
  preview: game.id === 'fighter' ? null : `./previews/${game.id}.mp4`,
}));

const heroGames = games.filter(game => game.hero);
const arrow = direction => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${direction < 0 ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'}"/></svg>`;

function gameTile(game) {
  return `<div class="vote-tile-card" data-vote-card>
    <button type="button" class="vote-tile" data-vote-game="${game.id}" ${game.preview ? `data-preview-src="${game.preview}"` : ''} aria-label="Vote for ${game.title}" aria-pressed="false">
      <span class="vote-tile-art">
        <img src="${game.art}" alt="" width="800" height="450" loading="lazy" draggable="false">
        <span class="vote-tile-chips" data-vote-chips aria-hidden="true"></span>
      </span>
      <span class="vote-tile-title">${game.title}</span>
      <span class="vote-tile-meta">${game.meta}</span>
    </button>
    <div data-vote-tip-slot hidden></div>
  </div>`;
}

export function mountHub(root, { onVote, onChange }) {
  root.classList.add('vote-hub');
  const firstGame = heroGames[0];
  root.innerHTML = `
    <section data-vote-card aria-label="Featured game carousel" aria-roledescription="carousel">
      <div class="vote-hero">
        <button type="button" class="vote-hero-action" data-vote-game="${firstGame.id}" aria-label="Vote for ${firstGame.title}" aria-pressed="false">
          <img class="vote-hero-art" src="${firstGame.hero}" alt="" width="1920" height="900" fetchpriority="high" draggable="false">
          <span class="vote-hero-shade" aria-hidden="true"></span>
          <span class="vote-hero-chips" data-vote-chips aria-hidden="true"></span>
        </button>
        <div class="vote-hero-pages" role="group" aria-label="Featured games">
          ${heroGames.map((game, index) => `<button type="button" data-hero-page="${index}" aria-label="Show ${game.title}" aria-pressed="${index === 0}"><span></span></button>`).join('')}
        </div>
        <div class="vote-hero-arrows" role="group" aria-label="Carousel controls">
          <button type="button" data-hero-step="-1" aria-label="Previous featured game">${arrow(-1)}</button>
          <button type="button" data-hero-step="1" aria-label="Next featured game">${arrow(1)}</button>
        </div>
        <span class="vote-hub-sr-only" data-hero-title aria-live="polite">${firstGame.title}</span>
      </div>
      <div data-vote-tip-slot hidden></div>
    </section>
    <section class="vote-shelf" aria-labelledby="party-games-title">
      <h2 id="party-games-title">Play together</h2>
      <div class="vote-featured-grid">${games.filter(game => game.featured).map(gameTile).join('')}</div>
    </section>
    <section class="vote-shelf" aria-labelledby="more-games-title">
      <h2 id="more-games-title">More games</h2>
      <div class="vote-catalog-grid">${games.filter(game => !game.featured).map(gameTile).join('')}</div>
    </section>`;

  const stopPreviews = mountTilePreviews(root);
  let slide = 0;
  const heroImage = root.querySelector('.vote-hero-art');
  const heroAction = root.querySelector('.vote-hero-action');
  const heroChips = heroAction.querySelector('[data-vote-chips]');
  const heroTitle = root.querySelector('[data-hero-title]');
  const pages = Array.from(root.querySelectorAll('[data-hero-page]'));

  function showSlide(index) {
    const next = (index + heroGames.length) % heroGames.length;
    if (next === slide) return;
    pages[slide].setAttribute('aria-pressed', 'false');
    pages[next].setAttribute('aria-pressed', 'true');
    slide = next;
    const game = heroGames[slide];
    heroImage.src = game.hero;
    heroAction.dataset.voteGame = game.id;
    heroAction.setAttribute('aria-label', `Vote for ${game.title}`);
    heroAction.setAttribute('aria-pressed', 'false');
    heroChips.replaceChildren();
    heroTitle.textContent = game.title;
    onChange();
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-hero-step')) {
      showSlide(slide + Number(button.dataset.heroStep));
    } else if (button.hasAttribute('data-hero-page')) {
      showSlide(Number(button.dataset.heroPage));
    } else if (button.hasAttribute('data-vote-game')) {
      onVote(button.dataset.voteGame, button, event.detail > 0);
    }
  });

  return {
    stopPreviews,
    revealGame(id, preferredTarget) {
      const target = preferredTarget?.dataset.voteGame === id && root.contains(preferredTarget)
        ? preferredTarget
        : Array.from(root.querySelectorAll('[data-vote-game]')).find(button => button.dataset.voteGame === id);
      if (!target) return null;
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const block = target === heroAction ? 'start' : 'center';
      const scrollTarget = target === heroAction ? target.closest('.vote-hero') : target;
      scrollTarget.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block });
      return target;
    }
  };
}
