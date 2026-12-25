import React, { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../lib/effectsRegistry';

interface PooledParticle {
  active: boolean;
  kind: 0 | 1 | 2; // 0 = dissolve square, 1 = shatter shard, 2 = landing spark
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  gravity: number;
  drag: number;
  life: number;
  maxLife: number;
  color: string;
}

const MAX_PARTICLES = 180;

class CanvasVfxPool {
  private pool: PooledParticle[] = Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    kind: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 4,
    rot: 0,
    vRot: 0,
    gravity: 0,
    drag: 0.94,
    life: 0,
    maxLife: 0.35,
    color: '#FFFFFF',
  }));
  private nextSlot = 0;
  private activeCount = 0;
  private wakeFn: (() => void) | null = null;

  registerWake(fn: (() => void) | null): void {
    this.wakeFn = fn;
  }

  private alloc(): PooledParticle {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const idx = (this.nextSlot + i) % MAX_PARTICLES;
      if (!this.pool[idx].active) {
        this.nextSlot = (idx + 1) % MAX_PARTICLES;
        this.activeCount++;
        return this.pool[idx];
      }
    }
    const recycled = this.pool[this.nextSlot];
    this.nextSlot = (this.nextSlot + 1) % MAX_PARTICLES;
    return recycled;
  }

  emitDissolve(x: number, y: number, color: string, count = 4, durationScale = 1): void {
    if (prefersReducedMotion()) return;
    for (let i = 0; i < count; i++) {
      const p = this.alloc();
      const angle = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 95;
      p.active = true;
      p.kind = 0;
      p.x = x + (Math.random() - 0.5) * 14;
      p.y = y + (Math.random() - 0.5) * 14;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 18;
      p.size = 4.5 + Math.random() * 4.5;
      p.rot = Math.random() * Math.PI;
      p.vRot = (Math.random() - 0.5) * 4;
      p.gravity = 90;
      p.drag = 0.93;
      p.life = 0;
      p.maxLife = (0.32 + Math.random() * 0.12) * durationScale;
      p.color = color;
    }
    this.wakeFn?.();
  }

  emitShatter(x: number, y: number, color: string, count = 5, durationScale = 1): void {
    if (prefersReducedMotion()) return;
    for (let i = 0; i < count; i++) {
      const p = this.alloc();
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const speed = 75 + Math.random() * 130;
      p.active = true;
      p.kind = 1;
      p.x = x + (Math.random() - 0.5) * 10;
      p.y = y + (Math.random() - 0.5) * 10;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 45;
      p.size = 5 + Math.random() * 5;
      p.rot = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 12;
      p.gravity = 280;
      p.drag = 0.95;
      p.life = 0;
      p.maxLife = (0.38 + Math.random() * 0.12) * durationScale;
      p.color = color;
    }
    this.wakeFn?.();
  }

  emitLanding(x: number, y: number, color: string, count = 5, durationScale = 1): void {
    if (prefersReducedMotion()) return;
    for (let i = 0; i < count; i++) {
      const p = this.alloc();
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 35 + Math.random() * 55;
      p.active = true;
      p.kind = 2;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.size = 3 + Math.random() * 2.5;
      p.rot = 0;
      p.vRot = 0;
      p.gravity = 60;
      p.drag = 0.9;
      p.life = 0;
      p.maxLife = 0.2 * durationScale;
      p.color = color;
    }
    this.wakeFn?.();
  }

  clear(): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.pool[i].active = false;
    }
    this.activeCount = 0;
  }

  stepAndDraw(ctx: CanvasRenderingContext2D, dt: number, width: number, height: number): boolean {
    ctx.clearRect(0, 0, width, height);
    let alive = 0;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      alive++;
      const t = p.life / p.maxLife;
      const alpha = 1 - t * t;
      const scale = 1 - t * 0.65;

      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;

      const s = p.size * scale;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      if (p.rot !== 0) ctx.rotate(p.rot);
      if (p.kind === 2) {
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-s * 0.5, -s * 0.5, s, p.kind === 1 ? s * 0.72 : s);
      }
      ctx.restore();
    }
    this.activeCount = alive;
    return alive > 0;
  }
}

export const vfxPool = new CanvasVfxPool();

/**
 * Single pooled 60fps Canvas overlay for per-cell block dissolve, micro-shatter,
 * and landing impact particles. Sleeps with zero RAF callbacks when idle.
 */
export const CanvasVfxLayer: React.FC = React.memo(() => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number | null = null;
    let lastTs = 0;

    const resize = () => {
      // 1x is enough for small, fast particles and is a quarter of the pixels of 2x on every frame
      const dpr = 1;
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const loop = (ts: number) => {
      const dt = lastTs === 0 ? 0.016 : Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const keepGoing = vfxPool.stepAndDraw(ctx, dt, window.innerWidth, window.innerHeight);
      if (keepGoing) {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = null;
        lastTs = 0;
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    const wake = () => {
      if (rafId === null) {
        lastTs = 0;
        rafId = requestAnimationFrame(loop);
      }
    };

    vfxPool.registerWake(wake);
    return () => {
      vfxPool.registerWake(null);
      vfxPool.clear();
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-[9998]"
    />
  );
});
CanvasVfxLayer.displayName = 'CanvasVfxLayer';
