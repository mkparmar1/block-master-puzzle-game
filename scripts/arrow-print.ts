// Prints Temple Arrows boards as text. Run: npx tsx scripts/arrow-print.ts 3 15 40
import { generateLevel } from '../src/arrow/generator';
import { cellKey, firstBlocker, occupancy } from '../src/arrow/rules';
import { solve } from '../src/arrow/solver';
const HEAD = { U: '^', D: 'v', L: '<', R: '>' } as const;
const NAMES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
for (const lv of process.argv.slice(2).map(Number)) {
  const L = generateLevel(lv);
  const occ = occupancy(L.arrows, L.size);
  const grid: string[][] = Array.from({ length: L.size }, () => Array(L.size).fill(' .'));
  L.arrows.forEach((a, i) => a.cells.forEach(([r, c], j) => {
    grid[r][c] = j === a.cells.length - 1 ? NAMES[i] + HEAD[a.dir] : ' ' + NAMES[i].toLowerCase();
  }));
  const blocked = L.arrows.filter((a) => firstBlocker(a, occ, L.size) !== null).map((a) => NAMES[L.arrows.indexOf(a)]);
  const order = solve(L.arrows, L.size)!.map((id) => NAMES[L.arrows.findIndex((a) => a.id === id)]);
  console.log(`\nLevel ${lv}: ${L.size}x${L.size}, ${L.arrows.length} arrows, ${blocked.length} blocked at start (${Math.round(blocked.length / L.arrows.length * 100)}%)`);
  console.log(grid.map((row) => row.join(' ')).join('\n'));
  console.log(`blocked at start: ${blocked.join(' ')}`);
  console.log(`one solution:     ${order.join(' ')}`);
}
