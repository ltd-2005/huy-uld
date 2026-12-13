// Bộ kiểm tra hồi quy: các bài Đạt đã duyệt + các quy tắc trong project.
// Chạy: node app/test/reg.mjs   (thêm tên để chạy một bài: node app/test/reg.mjs "Q7 12")
import fs from 'fs';
import { engineFactory } from '../src/engine/engine.js';
import { check } from './chk.mjs';
const F = JSON.parse(fs.readFileSync(new URL('./fixtures.json', import.meta.url), 'utf8'));
const only = process.argv[2];
const E = engineFactory();
let fail = 0;
for (const f of F) {
  if (only && !f.name.includes(only)) continue;
  const t0 = Date.now();
  const r = E.plan({ rows: f.rows, ulds: f.ulds, opt: { ...f.opt, budget: 60000, iters: f.iters || 8 } });
  const errs = [];
  const tot = {}, ctnH = {}, nsHB = new Set();
  for (const x of f.rows) {
    const pcs = +x.pcs || 0; if (!pcs) continue; tot[x.hb] = (tot[x.hb] || 0) + pcs;
    const L = +x.L, W = +x.W, H = +x.H; const pal = x.type === 'pal' || (x.type !== 'ctn' && x.type !== 'cbm' && L > 0 && W > 0 && H > 0 && Math.max(L, W) >= 80);
    if (!pal && H > 0) (ctnH[x.hb] = ctnH[x.hb] || new Set()).add(H); if (x.ns) nsHB.add(x.hb);
  }
  for (const [pi, p] of [r, ...(r.alts || [])].entries()) {
    const tag = pi ? `PA${pi + 1} ` : '';
    const got = {}; const add = (hb, n) => (got[hb] = (got[hb] || 0) + n);
    for (const U of p.Us) {
      for (const e of check(U, E)) errs.push(`${tag}${U.type}${U.id} ${e}`);
      if (U.kg > U.max + 1) errs.push(`${tag}${U.type}${U.id} quá tải ${U.kg}>${U.max}`);
      for (const q of U.pos) {
        q.stack.forEach((s, k) => {
          add(s.hb, 1);
          // kiện Không chồng: không có gì đè lên
          if (s.ns && (k < q.stack.length - 1 || q.cart.length || (q.side || []).some((c) => c.z >= q.stack.slice(0, k + 1).reduce((a, b) => a + b.H, q.stack[0].sk || 0) - 0.5 && Math.abs(c.dx) < 1 && Math.abs(c.dy) < 1)))
            errs.push(`${tag}${U.type}${U.id} có hàng đè lên kiện Không chồng ${s.hb}`);
        });
        for (const c of q.cart) { add(c.hb, c.n); if (!c.volOnly && ctnH[c.hb] && !ctnH[c.hb].has(c.H)) errs.push(`${tag}carton ${c.hb} bị lật (cao ${c.H})`); }
        for (const c of q.side || []) { add(c.hb, c.n); if (!c.pal && ctnH[c.hb] && !ctnH[c.hb].has(c.H)) errs.push(`${tag}carton ${c.hb} bị lật (cao ${c.H})`); }
      }
      for (const d of U.decks || []) for (const t of d.slots) for (const s of t) add(s.hb, 1);
    }
    for (const x of p.unP) add(x.hb, 1);
    for (const c of p.unC) add(c.hb, c.fluid ? 1 : c.n);
    for (const k in tot) if (got[k] !== tot[k] && !p.unC.some((c) => c.hb === k && c.fluid)) errs.push(`${tag}đếm ${k}: ${got[k]}/${tot[k]}`);
  }
  // phương án khác phải tốt ngang phương án 1 (Đạt: PA khác bỏ lại kiện trong khi PA 1 xếp đủ là sai logic)
  for (const [i, a] of (r.alts || []).entries()) if (a.unP.length > r.unP.length || a.unC.reduce((s, c) => s + c.n, 0) > r.unC.reduce((s, c) => s + c.n, 0)) errs.push(`PA${i + 2} bỏ lại nhiều hơn PA 1`);
  const X = f.expect || {}; const nC = r.unC.reduce((s, c) => s + c.n, 0); const placed = r.palTotal - r.unP.length;
  if (X.unP !== undefined && r.unP.length > X.unP) errs.push(`sót ${r.unP.length} pallet (${r.unP.map((p) => p.hb).join(',')})`);
  if (X.unC !== undefined && nC > X.unC) errs.push(`sót ${nC} carton`);
  if (X.placed !== undefined && placed < X.placed) errs.push(`chỉ xếp ${placed}, cần ${X.placed}`);
  if (X.maxUsed !== undefined && r.used > X.maxUsed) errs.push(`dùng ${r.used} mâm, tối đa ${X.maxUsed}`);
  if (X.nsInW2) for (const U of r.Us) if (U.type !== 'W2') for (const q of U.pos) for (const s of q.stack) if (s.ns && s.w2) errs.push(`kiện Không chồng ${s.hb} không vào W2 (${U.type}${U.id})`);
  const ok = !errs.length; if (!ok) fail++;
  console.log(`${ok ? 'OK  ' : 'LỖI '} ${f.name} · xếp ${placed}/${r.palTotal} pallet, sót carton ${nC}, ${r.used} mâm, ${r.alts.length + 1} PA, ${Date.now() - t0} ms`);
  for (const e of [...new Set(errs)].slice(0, 6)) console.log('     ' + e);
}
console.log(fail ? `${fail} bài lỗi` : 'Tất cả đạt');
process.exit(fail ? 1 : 0);
