const WINTER_COLORS = ['#ffffff', '#e0f2fe', '#bae6fd', '#7dd3fc', '#38bdf8'];
const WINTER_FLAKES = ['❄', '❅', '✦'];
const isWinter = () => document.documentElement.dataset.winter === 'on';

export function spawnSparks(x, y, color = '#22d3ee', count = 14) {
  const layer = document.body;
  const winter = isWinter();
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = winter ? 'fx-spark fx-winter-spark' : 'fx-spark';
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const dist = 26 + Math.random() * 48;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist;

    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.background = winter ? WINTER_COLORS[i % WINTER_COLORS.length] : color;
    p.style.setProperty('--dx', `${dx.toFixed(1)}px`);
    p.style.setProperty('--dy', `${dy.toFixed(1)}px`);
    layer.appendChild(p);
    setTimeout(() => p.remove(), 540);
  }
}

export function spawnConfetti() {
  if (isWinter()) {
    const count = 44;
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('span');
      piece.className = 'fx-confetti fx-winter-flake';
      piece.textContent = WINTER_FLAKES[i % WINTER_FLAKES.length];
      piece.style.left = `${5 + Math.random() * 90}vw`;
      piece.style.color = WINTER_COLORS[i % WINTER_COLORS.length];
      piece.style.setProperty('--flake-size', `${(11 + Math.random() * 7).toFixed(1)}px`);
      piece.style.setProperty('--fall-x', `${(Math.random() - 0.5) * 160}px`);
      piece.style.setProperty('--rot', `${Math.floor((Math.random() - 0.5) * 540)}deg`);
      piece.style.animationDelay = `${Math.random() * 0.4}s`;
      document.body.appendChild(piece);
      setTimeout(() => piece.remove(), 2200);
    }
    return;
  }

  const colors = ['#22d3ee', '#f59e0b', '#10b981', '#f43f5e', '#a78bfa'];
  const count = 42;
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    piece.className = 'fx-confetti';
    piece.style.left = `${10 + Math.random() * 80}vw`;
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty('--fall-x', `${(Math.random() - 0.5) * 140}px`);
    piece.style.setProperty('--rot', `${Math.floor(Math.random() * 720)}deg`);
    piece.style.animationDelay = `${Math.random() * 0.35}s`;
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 1700);
  }
}
