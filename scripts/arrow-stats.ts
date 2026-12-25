// Temple Arrows: generation time and difficulty per band for levels 1-500.
// Run: npx tsx scripts/arrow-stats.ts
import { generateLevel } from '../src/arrow/generator';
import { ARROW_BANDS, bandForLevel } from '../src/arrow/config';
import { blockedCount, hasOverlap } from '../src/arrow/rules';
import { isSolvable } from '../src/arrow/solver';

const MAX = Number(process.argv[2] ?? 500);
const rows = new Map<number, { n: number; arrows: number; blocked: number; fill: number; below: number; minB: number; maxB: number }>();
let slowest = { ms: 0, level: 0 };
let total = 0;
for (let lv = 1; lv <= MAX; lv++) {
  const t0 = performance.now();
  const L = generateLevel(lv);
  const ms = performance.now() - t0;
  total += ms;
  if (ms > slowest.ms) slowest = { ms, level: lv };
  if (!isSolvable(L.arrows, L.size) || hasOverlap(L.arrows, L.size)) throw new Error('bad level ' + lv);
  const band = bandForLevel(lv);
  const b = blockedCount(L.arrows, L.size) / L.arrows.length;
  const fill = L.arrows.reduce((s, a) => s + a.cells.length, 0) / (L.size * L.size);
  const r = rows.get(band.fromLevel) ?? { n: 0, arrows: 0, blocked: 0, fill: 0, below: 0, minB: 1, maxB: 0 };
  r.n++; r.arrows += L.arrows.length; r.blocked += b; r.fill += fill; if (b < band.minBlockedPct) r.below++;
  r.minB = Math.min(r.minB, b); r.maxB = Math.max(r.maxB, b);
  rows.set(band.fromLevel, r);
}
console.log('band      size  levels  avg arrows  avg blocked  min-max blocked  target  below target  avg fill');
ARROW_BANDS.forEach((band, i) => {
  const r = rows.get(band.fromLevel); if (!r) return;
  const to = ARROW_BANDS[i + 1] ? ARROW_BANDS[i + 1].fromLevel - 1 : MAX;
  const pct = (x: number) => (x * 100).toFixed(0) + '%';
  console.log(`${String(band.fromLevel).padStart(3)}-${String(Math.min(to, MAX)).padEnd(4)}  ${band.size}x${band.size}`.padEnd(16) +
    `${String(r.n).padStart(5)}  ${(r.arrows / r.n).toFixed(1).padStart(10)}  ${pct(r.blocked / r.n).padStart(11)}  ${(pct(r.minB) + '-' + pct(r.maxB)).padStart(15)}  ${pct(band.minBlockedPct).padStart(6)}  ${String(r.below).padStart(12)}  ${pct(r.fill / r.n).padStart(8)}`);
});
console.log(`slowest: level ${slowest.level} ${slowest.ms.toFixed(1)} ms; average ${(total / MAX).toFixed(1)} ms; total ${(total / 1000).toFixed(1)} s`);
