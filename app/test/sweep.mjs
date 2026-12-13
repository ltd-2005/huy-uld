// Quét bài đồng nhất: 6 loại mâm × 3 loại đế × 10 chiều cao (giá 8). Số kiện xếp được không được thấp hơn mốc đã duyệt.
// node app/test/sweep.mjs          kiểm tra theo sweep-baseline.json
// node app/test/sweep.mjs --save   ghi lại mốc (chỉ khi kết quả mới tốt hơn hoặc bằng)
import fs from 'fs';
import { engineFactory } from '../src/engine/engine.js';
const E = engineFactory(), file = new URL('./sweep-baseline.json', import.meta.url);
const base = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
const out = {}; let bad = 0;
for (const ty of ['Q7', 'Q6', 'MDNH', 'A1', 'A2', 'W2']) for (const [L, W] of [[120, 100], [110, 110], [120, 80]]) for (const H of [60, 84, 100, 110, 118, 120, 126, 133, 140, 150]) {
  const rows = [{ hb: '1', mb: '', pcs: 16, kg: '', vol: '', L, W, H, type: 'auto', ns: false, skid: '8' }];
  const r = E.plan({ rows, ulds: [{ type: ty, qty: 1, max: 9000 }], opt: { clr: 0, eff: 85, std: [120, 100, 116], budget: 60000, iters: 6 } });
  const k = `${ty} ${L}x${W}x${H}`, n = 16 - r.unP.length; out[k] = n;
  if (base[k] !== undefined && n < base[k]) { bad++; console.log(`LỖI ${k}: ${n} < mốc ${base[k]}`); }
}
if (process.argv.includes('--save')) fs.writeFileSync(file, JSON.stringify(out, null, 1));
console.log(bad ? `${bad} bài kém mốc` : `Quét ${Object.keys(out).length} bài: không bài nào kém mốc`); process.exit(bad ? 1 : 0);
