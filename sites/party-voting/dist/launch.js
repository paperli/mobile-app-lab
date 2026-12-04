const bingoStage = '../party-presence/assets/bingo/stage-dark.webp';

export function mountLaunch(root, { game, onBack }) {
  const screen = document.createElement('section');
  screen.className = 'vote-launch';
  screen.dataset.game = game.id;
  screen.setAttribute('aria-labelledby', 'vote-launch-title');
  screen.innerHTML = `
    <img class="vote-launch-backdrop" alt="">
    <div class="vote-launch-content">
      <img class="vote-launch-art" width="800" height="450" alt="">
      <h1 id="vote-launch-title" tabindex="-1"></h1>
      <p>Your party voted to play.</p>
      <button class="vote-launch-return" type="button">Back to hub</button>
    </div>`;

  screen.querySelector('.vote-launch-backdrop').src = game.id === 'bingo' ? bingoStage : (game.hero ?? game.art);
  screen.querySelector('.vote-launch-art').src = game.art;
  const heading = screen.querySelector('h1');
  heading.textContent = game.title;
  screen.querySelector('button').addEventListener('click', onBack);
  root.replaceChildren(screen);
  heading.focus({ preventScroll: true });
}
