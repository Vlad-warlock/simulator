export function spawnSparks(x, y, color = '#22d3ee', count = 14) {
  const layer = document.body;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = 'fx-spark';
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const dist = 26 + Math.random() * 48;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist;

    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.background = color;
    p.style.setProperty('--dx', `${dx.toFixed(1)}px`);
    p.style.setProperty('--dy', `${dy.toFixed(1)}px`);
    layer.appendChild(p);
    setTimeout(() => p.remove(), 540);
  }
}

export function spawnConfetti() {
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
