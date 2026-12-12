interface ConfettiOptions {
  particleCount?: number;
  spread?: number;
  startVelocity?: number;
  origin?: { x?: number; y?: number };
  colors?: string[];
  disableForReducedMotion?: boolean;
}

const DEFAULT_COLORS = ['#FF5252', '#448AFF', '#FFD740', '#69F0AE', '#E040FB', '#FFAB40'];

/**
 * Pure DOM/CSS confetti burst — avoids creating full-screen <canvas> elements
 * that trigger GPU SharedImageBackingFactory white-screen crashes on Android WebView.
 */
export function safeConfetti(opts: ConfettiOptions = {}): void {
  if (typeof document === 'undefined') return;
  if (
    opts.disableForReducedMotion &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  const count = Math.min(24, Math.max(6, Math.round((opts.particleCount ?? 20) * 0.6)));
  const colors = opts.colors && opts.colors.length > 0 ? opts.colors : DEFAULT_COLORS;
  const originX = (opts.origin?.x ?? 0.5) * window.innerWidth;
  const originY = (opts.origin?.y ?? 0.5) * window.innerHeight;
  const spreadRad = ((opts.spread ?? 70) * Math.PI) / 180;
  const baseVel = opts.startVelocity ?? 26;

  const container = document.createElement('div');
  container.style.cssText =
    'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:9999;';
  document.body.appendChild(container);

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    const color = colors[i % colors.length];
    const size = 6 + Math.random() * 5;
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * spreadRad * 1.4;
    const dist = (baseVel * 3.5) + Math.random() * 90;
    const tx = Math.cos(angle) * dist;
    const ty = Math.sin(angle) * dist + 70;
    const rot = (Math.random() - 0.5) * 540;

    piece.style.cssText = `
      position:absolute;
      left:${originX}px;
      top:${originY}px;
      width:${size}px;
      height:${size * 0.75}px;
      border-radius:2px;
      background:${color};
      opacity:1;
      transform:translate(-50%,-50%) scale(1) rotate(0deg);
      transition:transform 680ms cubic-bezier(0.22,1,0.36,1), opacity 680ms ease-out;
    `;
    container.appendChild(piece);

    requestAnimationFrame(() => {
      piece.style.transform = `translate(calc(-50% + ${tx.toFixed(1)}px), calc(-50% + ${ty.toFixed(1)}px)) scale(0.4) rotate(${rot.toFixed(0)}deg)`;
      piece.style.opacity = '0';
    });
  }

  window.setTimeout(() => {
    container.remove();
  }, 750);
}
