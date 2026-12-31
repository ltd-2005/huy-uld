import { E, X, CT } from "./plan";

export const esc = (s: any) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" } as any)[c]);
export const f1 = (v: number) => String(Math.round(v * 10) / 10);
export const f2 = (v: number) => (Math.round(v * 100) / 100).toFixed(2);
export const nf = (v: number) => Math.round(v).toLocaleString("vi-VN");
// HB colours: neighbours in the list differ in hue and lightness so stacks side by side stay apart
export const PAL = ["#1F6FB2", "#C2410C", "#2B7A3B", "#862E9C", "#F2B705", "#0B7285", "#C2255C", "#7B4F2C", "#A9E34B", "#FF8787", "#74C0FC", "#495057"];
const lum = (h: string) => { const m = /^#?([0-9a-f]{6})$/i.exec(h); if (!m) return 0; const n = parseInt(m[1], 16);
  return [16, 8, 0].map((sh) => { const v = ((n >> sh) & 255) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0); };
/** label colour on an HB fill: white or near-black, whichever reads better */
export const onFill = (c: string) => (1.05 / (lum(c) + 0.05) >= (lum(c) + 0.05) / 0.0617 ? "#fff" : "#1b1a17");
export const stackH = (p: any) => p.stack.reduce((s: number, q: any) => s + q.H, p.stack.length ? p.stack[0].sk || 0 : 0);
const SKID = "#9a6b3f";
const skidSvg = (x: number, y: number, w: number, h: number) => h > 0 ? `<rect x="${x + 3}" y="${y}" width="${w - 6}" height="${h}" fill="${SKID}"/><line x1="${x + 3}" y1="${y + h / 2}" x2="${x + w - 3}" y2="${y + h / 2}" stroke="#6e4a29" stroke-width=".8"/>` : "";
/** how cartons in a side gap are laid out: columns along X (na) and Y (nb), footprint cl×cw */
export function sideGrid(c: any) {
  let cl = c.L, cw = c.W, na = Math.floor(c.w / cl + 1e-9), nb = Math.floor(c.d / cw + 1e-9);
  if (Math.floor(c.w / c.W + 1e-9) * Math.floor(c.d / c.L + 1e-9) > na * nb) { cl = c.W; cw = c.L; na = Math.floor(c.w / cl + 1e-9); nb = Math.floor(c.d / cw + 1e-9); }
  const per = Math.max(1, na * nb), layers = Math.ceil(c.n / per), ua = Math.min(na, c.n) * cl;
  return { cl, cw, na: Math.max(1, na), nb: Math.max(1, nb), per, layers, ua };
}
export const short = (s: string) => (s.length > 11 ? s.slice(0, 10) + "…" : s);

const v = (n: string) => `hsl(var(--${n}))`;
const GOOD = "var(--good)";
const INK = v("foreground"), MUT = v("muted-foreground"), CARD = v("card"), ACC = v("primary"), RED = "var(--pen)", SIL = v("silver");

export function prepare(r: any) {
  const cnt: Record<string, number> = {};
  for (const U of r.Us) {
    cnt[U.type] = (cnt[U.type] || 0) + 1; U.no = cnt[U.type]; U.name = `${CT[U.type].name} ${U.no}`;
    U.rows = U.rows && U.rows.length ? U.rows : [{ y0: 0, y1: U.Y }];
    layout(U);
    U.pv = 0; U.cv = 0;
    for (const p of U.pos) { for (const q of p.stack) U.pv += (q.L * q.W * q.H) / 1e6; for (const c of p.cart) U.cv += c.cbm || 0; for (const c of p.side || []) { if (c.pal) U.pv += c.cbm || 0; else U.cv += c.cbm || 0; } }
    U.decks = U.decks || []; for (const q of deckItems(U)) U.pv += (q.L * q.W * q.H) / 1e6;
    U.cap = r.cvol[U.id];
    U.hbs = [...new Set([...U.pos.flatMap((p: any) => [...p.stack.map((q: any) => q.hb), ...p.cart.map((c: any) => c.hb), ...(p.side || []).map((c: any) => c.hb)]), ...deckItems(U).map((q: any) => q.hb)])];
    U.mbs = [...new Set(U.pos.flatMap((p: any) => [...p.stack.map((q: any) => q.mb), ...p.cart.map((c: any) => c.mb)]).filter(Boolean))];
    U.has = U.pos.some((p: any) => p.stack.length || p.cart.length || (p.side || []).length) || U.decks.length > 0;
  }
  return r;
}
// vị trí trên hình = đúng tọa độ engine đã đặt (sàn tự do, không còn lưới ô)
function layout(U: any) {
  for (const p of U.pos) { p.oa = p.a || p.x1 - p.x0; p.ob = p.b || p.y1 - p.y0; p.ox = p.x0; p.oy = p.y0; }
}
export const deckItems = (U: any): any[] => (U.decks || []).flatMap((d: any) => d.slots.flat());
export const deckTop = (d: any, t: any[]) => d.z + t.reduce((s: number, q: any) => s + q.H, 0);
export const upX = (q: any, p: any) => (q.rot !== undefined ? (q.rot ? q.W : q.L) : q.L <= p.oa + 2 && q.W <= p.ob + 2 ? q.L : q.W);
/** trần của một vị trí: chồng đang đỡ tầng trên thì lấy trần contour thật (hmax khi đó chỉ là đáy tầng trên) */
export const posMax = (U: any, p: any) => (p.deck ? Math.floor((E.minCeil(U.T, p.x0, p.x1, p.y0, p.y1) - (U.clr || 0)) * 10) / 10 : p.hmax);
export const laneLimit = (U: any, j: number) => { const all = U.pos.filter((p: any) => p.j === j); return all.length ? Math.min(...all.map((p: any) => posMax(U, p))) : U.T.top; };

function box(x: number, y: number, w: number, h: number, c: string, l: string, hh: string, ns: boolean) {
  const t = onFill(c);
  let s = `<rect x="${x + 1}" y="${y}" width="${w - 2}" height="${h}" fill="${c}" stroke="${CARD}" stroke-width="1.2"/>`;
  if (ns) s += `<line x1="${x + 4}" y1="${y + 4}" x2="${x + w - 4}" y2="${y + 4}" stroke="${t}" stroke-width="2"/>`;
  if (h >= 32) s += `<text x="${x + w / 2}" y="${y + h / 2 - 2}" text-anchor="middle" font-size="11" font-weight="600" fill="${t}">${esc(l)}</text><text x="${x + w / 2}" y="${y + h / 2 + 12}" text-anchor="middle" font-size="10.5" fill="${t}" class="mono">${hh}</text>`;
  else s += `<text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" font-size="9.5" font-weight="600" fill="${t}">${esc(l)} · ${hh}</text>`;
  return s;
}
export function elevSVG(U: any, j: number, col: (h: string) => string, std: number[]) {
  const T = U.T, top = T.top, y0 = U.rows[j].y0, y1 = U.rows[j].y1;
  let pr = "", pl = "";
  for (let x = 0; x <= X; x += 2) { const c = E.minCeil(T, x, x, y0, y1); pr += `L${x} ${top - c}`; pl += (x ? "L" : "M") + x + " " + (top - c + U.clr); }
  let s = `<path d="M0 ${top}${pr}L${X} ${top}Z" fill="${CARD}" stroke="${ACC}" stroke-width="1.6"/><path d="${pl}" fill="none" stroke="${RED}" stroke-width="1.1" stroke-dasharray="6 4"/><line x1="-6" y1="${top}" x2="${X + 6}" y2="${top}" stroke="${SIL}" stroke-width="4"/>`;
  const [sL, sW, sH] = std;
  for (const p of U.pos.filter((p: any) => p.j === j)) {
    let y = top; const bx = p.ox, ba = p.oa;
    const sk0 = p.stack.length ? p.stack[0].sk || 0 : 0; if (sk0) { y -= sk0; s += skidSvg(bx, y, ba, sk0); }
    for (const c of (p.side || []).filter((c: any) => !c.pal)) { const G = sideGrid(c); const pal = !!c.pal;
      // vẽ trước chồng: phần nằm sau/trước chồng bị chồng che, phần đặt cạnh theo X vẫn thấy
      // carton: khối thật theo chiều X (đè nhau theo chiều sâu thì chồng màu); pallet đặt cạnh phía sau chỉ viền
      const ext = pal ? (c.dy ? Math.min(c.w, G.ua) : G.ua) : Math.min(c.w, G.na * G.cl), x0 = bx + ba / 2 + c.dx - ext / 2, hh = G.layers * c.H, yy = top - c.z - hh, back = pal && c.dy;
      s += back ? `<rect x="${x0 + 0.5}" y="${yy}" width="${ext - 1}" height="${hh}" fill="none" stroke="${INK}" stroke-width="1.2" stroke-dasharray="4 3"/>`
        : `<rect x="${x0 + 0.5}" y="${yy}" width="${Math.max(1, ext - 1)}" height="${hh}" fill="${col(c.hb)}" fill-opacity="${pal ? ".45" : ".55"}" stroke="${col(c.hb)}" stroke-width="1"/>`;
      if (pal || (ext >= 30 && hh >= 13)) s += `<text x="${x0 + ext / 2}" y="${yy + hh - 4}" text-anchor="middle" font-size="9.5" font-weight="600" fill="${back ? INK : onFill(col(c.hb))}">${pal ? esc(short(c.hb)) + " " + f1(c.H) : "×" + c.n}${back ? " (sau)" : ""}</text>`; }
    p.stack.forEach((q: any, k: number) => { const w = k ? upX(q, p) : ba; const x = bx + (ba - w) / 2 + (q.sx || 0); y -= q.H; s += box(x, y, w, q.H, col(q.hb), short(q.hb), f1(q.H), q.ns); });
    for (const c of p.cart) { if (c.off) y -= c.off; if (c.sk) { y -= c.sk; s += skidSvg(bx, y, ba, c.sk); } y -= c.h; const fw = c.fw ?? ba, fx = bx + (ba - fw) / 2 + (c.fx || 0); s += `<rect x="${fx + 1}" y="${y}" width="${fw - 2}" height="${c.h}" fill="${col(c.hb)}" fill-opacity=".3" stroke="${col(c.hb)}" stroke-width="1.2"/><text x="${fx + fw / 2}" y="${y + c.h / 2 + 4}" text-anchor="middle" font-size="10" font-weight="600" fill="${INK}">CTN ${esc(short(c.hb))} ${c.fluid ? f2(c.cbm || 0) + " CBM" : "×" + c.n}</text>`; }
    for (const c of (p.side || []).filter((c: any) => c.pal)) { const G = sideGrid(c); const pal = !!c.pal;
      // vẽ trước chồng: phần nằm sau/trước chồng bị chồng che, phần đặt cạnh theo X vẫn thấy
      // carton: khối thật theo chiều X (đè nhau theo chiều sâu thì chồng màu); pallet đặt cạnh phía sau chỉ viền
      const ext = pal ? (c.dy ? Math.min(c.w, G.ua) : G.ua) : Math.min(c.w, G.na * G.cl), x0 = bx + ba / 2 + c.dx - ext / 2, hh = G.layers * c.H, yy = top - c.z - hh, back = pal && c.dy;
      s += back ? `<rect x="${x0 + 0.5}" y="${yy}" width="${ext - 1}" height="${hh}" fill="none" stroke="${INK}" stroke-width="1.2" stroke-dasharray="4 3"/>`
        : `<rect x="${x0 + 0.5}" y="${yy}" width="${Math.max(1, ext - 1)}" height="${hh}" fill="${col(c.hb)}" fill-opacity="${pal ? ".45" : ".55"}" stroke="${col(c.hb)}" stroke-width="1"/>`;
      if (pal || (ext >= 30 && hh >= 13)) s += `<text x="${x0 + ext / 2}" y="${yy + hh - 4}" text-anchor="middle" font-size="9.5" font-weight="600" fill="${back ? INK : onFill(col(c.hb))}">${pal ? esc(short(c.hb)) + " " + f1(c.H) : "×" + c.n}${back ? " (sau)" : ""}</text>`; }
    const cw = p.x1 - p.x0;
    const sw = p.stack.length ? Math.min(ba, sL <= ba + 2 ? sL : sW) : Math.min(cw, sL <= cw ? sL : sW);
    // kiện chuẩn: số tầng theo chiều cao; trên ô sàn trống rộng thì vẽ đủ số kiện theo chiều 318
    const nAcross = p.stack.length ? 1 : Math.max(1, Math.min(p.stdPer || 1, Math.floor(cw / sw)));
    const sx0 = bx + (ba - nAcross * sw) / 2;
    for (let k = 0; k < (p.stdL ?? p.std); k++) { y -= sH; for (let c = 0; c < nAcross; c++) s += `<rect x="${sx0 + c * sw + 1}" y="${y}" width="${sw - 2}" height="${sH}" fill="none" stroke="${MUT}" stroke-width="1.2" stroke-dasharray="5 4"/><text x="${sx0 + c * sw + sw / 2}" y="${y + sH / 2 + 4}" text-anchor="middle" font-size="10" fill="${MUT}">kiện TC</text>`; }
    const used = stackH(p) + p.cartH;
    if ((p.stack.length || p.cart.length) && !p.deck) s += `<text x="${bx + ba / 2}" y="${top - used - 6}" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}" class="mono">${f1(used)}</text>`;
    if (j === p.j) s += `<text x="${bx + ba / 2}" y="${top + 16}" text-anchor="middle" font-size="10" fill="${MUT}" class="mono">${p.j + 1}-${p.i + 1} · ${p.deck ? "có tầng trên" : "dư " + f1(p.hmax - used)}</text>`;
  }
  // tầng trên: kiện thuộc dãy này, kiện phía trong vẽ trước, kiện phía trước (gần y=0) vẽ sau; kiện bị che chỉ vẽ viền đứt
  const up = (U.decks || []).filter((d: any) => d.j === j).sort((a: any, b: any) => b.y0 - a.y0);
  up.forEach((d: any, di: number) => {
    const xa = d.x0, xb = d.x0 + d.a * d.slots.length;
    const hid = up.slice(di + 1).reduce((m: number, e: any) => Math.max(m, Math.min(xb, e.x0 + e.a * e.slots.length) - Math.max(xa, e.x0)), 0) > 0.5 * (xb - xa);
    // kiện tầng trên đứng ở chỗ trần cao hơn trần thấp nhất của dãy: vẽ thêm trần thật ngay trên nó
    if (!hid && d.c > E.minCeil(T, xa, xb, y0, y1) - U.clr + 1) s += `<line x1="${xa}" y1="${top - d.c}" x2="${xb}" y2="${top - d.c}" stroke="${ACC}" stroke-width="1.1" stroke-dasharray="3 3"/><text x="${xb + 3}" y="${top - d.c + 3.5}" font-size="9.5" fill="${ACC}" class="mono">${f1(d.c)}</text>`;
    d.slots.forEach((t: any[], k: number) => { let y = top - d.z; const x = d.x0 + k * d.a;
      for (const q of t) { y -= q.H; s += hid ? `<rect x="${x + 1}" y="${y}" width="${d.a - 2}" height="${q.H}" fill="${col(q.hb)}" fill-opacity=".35" stroke="${col(q.hb)}" stroke-width="1.2" stroke-dasharray="4 3"/>` : box(x, y, d.a, q.H, col(q.hb), short(q.hb), f1(q.H), q.ns); }
      if (!hid) s += `<text x="${x + d.a / 2}" y="${y - 6}" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}" class="mono">${f1(deckTop(d, t))}</text>`; });
  });
  // height labels at this lane's real ceiling (highest and lowest point), on the same scale as every other lane
  let hi = 0, lo = 1e9; for (let x = 0; x <= X; x += 2) { const c = E.minCeil(T, x, x, y0, y1); hi = Math.max(hi, c); lo = Math.min(lo, c); }
  const tick = (h: number) => `<line x1="-5" y1="${top - h}" x2="0" y2="${top - h}" stroke="${MUT}"/><text x="-8" y="${top - h + 3.5}" text-anchor="end" font-size="10" fill="${MUT}" class="mono">${f1(h)}</text>`;
  s += tick(hi); if (hi - lo >= 14) s += tick(lo);
  s += `<text x="-8" y="${top + 3.5}" text-anchor="end" font-size="10" fill="${MUT}" class="mono">0</text>`;
  return { vb: `-34 -20 ${X + 48} ${top + 46}`, s };
}
/** part "low": các chồng từ sàn; "up": kiện tầng trên, trên nền viền các chồng dưới */
export function topSVG(U: any, col: (h: string) => string, part: "low" | "up" = "low") {
  const T = U.T;
  let s = T.z.map(([a, b, c, d]: number[]) => `<rect x="${a}" y="${c}" width="${b - a}" height="${d - c}" fill="${SIL}" opacity=".35"/>`).join("");
  s += `<rect x="0" y="0" width="${X}" height="${U.Y}" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
  if (part === "up") for (const p of U.pos) if (p.stack.length) s += `<rect x="${p.ox + 1}" y="${p.oy + 1}" width="${p.oa - 2}" height="${p.ob - 2}" fill="${col(p.stack[0].hb)}" fill-opacity=".14" stroke="${MUT}" stroke-width=".8" stroke-dasharray="2 3"/>`;
  for (const p of part === "up" ? [] : U.pos) {
    const lines: [string, number][] = [];
    for (const c of [...p.cart].reverse()) lines.push(["CTN " + short(c.hb) + (c.fluid ? " " + f2(c.cbm || 0) + " CBM" : " ×" + c.n), 0]);
    for (const q of [...p.stack].reverse()) lines.push([short(q.hb) + " " + f1(q.H), 0]);
    for (const c of p.side || []) lines.push([c.pal ? "+ " + short(c.hb) + " " + f1(c.H) + " cạnh" : "+ CTN " + short(c.hb) + " ×" + c.n + (c.top ? "" : " cạnh"), 0]);
    const skx = p.stack.length ? p.stack[0].sk || 0 : (p.cart[0] && p.cart[0].sk) || 0; if (skx) lines.push(["giá " + skx, 0]);
    if (p.stack.length || p.cart.length) lines.push(["= " + f1(stackH(p) + p.cartH) + " / " + f1(posMax(U, p)), 1]);
    if (p.std) lines.push(["+" + p.std + " kiện TC", 2]);
    const has = p.stack.length; const x = p.ox, y = p.oy, w = p.oa, h = p.ob;
    if (has) s += `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" fill="${col(p.stack[0].hb)}" rx="2"/>`;
    else s += `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" fill="none" stroke="${MUT}" stroke-dasharray="${p.std ? "5 4" : "2 4"}" stroke-width="1.2" rx="2"/>`;
    if (!has && p.cart.length) s += `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" fill="${col(p.cart[0].hb)}" fill-opacity=".3"/>`;
    const fs = Math.max(7.5, Math.min(10.5, (h - 8) / (lines.length + 1), w / 9)); const c = has ? onFill(col(p.stack[0].hb)) : MUT;
    const yy = y + h / 2 - ((lines.length - 1) * fs * 1.25) / 2 + fs / 3;
    lines.forEach(([t, b], k) => { s += `<text x="${x + w / 2}" y="${yy + k * fs * 1.25}" text-anchor="middle" font-size="${fs}" ${b === 1 ? 'font-weight="700"' : ""} fill="${c}">${esc(t)}</text>`; });
  }
  if (part === "up") for (const d of U.decks || []) d.slots.forEach((t: any[], k: number) => {
    const x = d.x0 + k * d.a, y = d.y0, w = d.a, h = d.b;
    s += `<rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" fill="${col(t[0].hb)}" rx="2"/>`;
    const fs = Math.max(7.5, Math.min(10, w / 10));
    const ls = [...t.map((q: any) => short(q.hb) + " " + f1(q.H)), `${f1(w)}×${f1(h)}`, "= " + f1(deckTop(d, t)) + " / " + f1(d.c)];
    const yy = y + h / 2 - ((ls.length - 1) * fs * 1.25) / 2 + fs / 3;
    const tc = onFill(col(t[0].hb));
    ls.forEach((l, i) => { s += `<text x="${x + w / 2}" y="${yy + i * fs * 1.25}" text-anchor="middle" font-size="${fs}" ${i === ls.length - 1 ? 'font-weight="700"' : ""} fill="${tc}">${esc(l)}</text>`; });
  });
  if (part === "up") for (const b of U.stdBox || []) s += `<rect x="${b.x0 + 1.5}" y="${b.y0 + 1.5}" width="${b.a - 3}" height="${b.b - 3}" fill="${GOOD}" fill-opacity=".08" stroke="${GOOD}" stroke-width="1.4" stroke-dasharray="5 3"/><text x="${b.x0 + b.a / 2}" y="${b.y0 + b.b / 2 + 4}" text-anchor="middle" font-size="10" font-weight="600" fill="${GOOD}">+1 kiện TC</text>`;
  // empty floor regions (from the floor up): dashed green, with D×R×C
  for (const f of part === "up" ? [] : freeBoxes(U).filter((f) => f.floor)) {
    s += `<rect x="${f.x0 + 1.5}" y="${f.y0 + 1.5}" width="${f.w - 3}" height="${f.d - 3}" fill="${GOOD}" fill-opacity=".08" stroke="${GOOD}" stroke-width="1.4" stroke-dasharray="5 3"/>`;
    const fs = Math.max(7.5, Math.min(10, f.w / 8, f.d / 3));
    if (f.w >= 40) s += `<text x="${f.x0 + f.w / 2}" y="${f.y0 + f.d / 2 + fs / 3}" text-anchor="middle" font-size="${fs}" font-weight="600" fill="${GOOD}" class="mono">${f1(f.w)}×${f1(f.d)}×${f1(f.h)}</text>`;
  }
  for (let j = 0; j < U.rows.length; j++) { const cy = (U.rows[j].y0 + U.rows[j].y1) / 2; s += `<text x="-8" y="${cy}" text-anchor="middle" font-size="10" fill="${MUT}" transform="rotate(-90 -8 ${cy})">Dãy ${j + 1}</text>`; }
  s += `<text x="${X / 2}" y="${U.Y + 14}" text-anchor="middle" font-size="10" fill="${MUT}" class="mono">318</text><text x="${X + 9}" y="${U.Y / 2}" text-anchor="middle" font-size="10" fill="${MUT}" class="mono" transform="rotate(90 ${X + 9} ${U.Y / 2})">${U.Y}</text>`;
  return { vb: `-20 -6 ${X + 40} ${U.Y + 26}`, s };
}
export function sectionSVG(T: any, clr: number) {
  const H = T.top;
  const sec = (len: number, fn: (u: number) => number, ox: number) => {
    let p = `M${ox} ${H}`; for (let u = 0; u <= len; u += 2) p += `L${ox + u} ${H - fn(Math.min(u, len))}`; p += `L${ox + len} ${H}Z`;
    let q = ""; for (let u = 0; u <= len; u += 2) q += (u ? "L" : "M") + (ox + u) + " " + (H - fn(Math.min(u, len)) + clr);
    return `<path d="${p}" fill="${CARD}" stroke="${ACC}" stroke-width="1.6"/><path d="${q}" fill="none" stroke="${RED}" stroke-width="1" stroke-dasharray="5 4"/>`;
  };
  // view along each side: the outline is the highest point across the other side (what you see standing there)
  const silX = (x: number) => { let m = 0; for (let y = 0; y <= T.Y; y += 2) m = Math.max(m, T.c(x, Math.min(y, T.Y - 0.01))); return m; };
  const silY = (y: number) => { let m = 0; for (let x = 0; x <= X; x += 2) m = Math.max(m, T.c(Math.min(x, X - 0.01), y)); return m; };
  const edge = (x: number) => T.c(x, T.Y - 1);
  let low = ""; if ([0, 80, 159, 240, 318].some((x) => Math.abs(edge(Math.min(x, X - 0.01)) - silX(Math.min(x, X - 0.01))) > 1)) {
    let q = ""; for (let u = 0; u <= X; u += 2) q += (u ? "L" : "M") + (T.Y + 40 + u) + " " + (H - edge(Math.min(u, X - 0.01)));
    low = `<path d="${q}" fill="none" stroke="${ACC}" stroke-width="1" stroke-dasharray="2 3" opacity=".7"/><text x="${T.Y + 40 + X - 4}" y="${H - edge(X - 0.01) + 12}" text-anchor="end" font-size="10" fill="${MUT}">mép ${Math.round(edge(X - 0.01))}</text>`;
  }
  const s = sec(T.Y, silY, 0) + sec(X, silX, T.Y + 40) + low +
    `<text x="${T.Y / 2}" y="${H + 16}" text-anchor="middle" font-size="11" fill="${MUT}">cạnh ${T.Y}</text><text x="${T.Y + 40 + X / 2}" y="${H + 16}" text-anchor="middle" font-size="11" fill="${MUT}">cạnh 318</text><text x="-4" y="4" text-anchor="end" font-size="11" fill="${MUT}" class="mono">${T.top}</text>`;
  return { vb: `-30 -16 ${T.Y + X + 84} ${H + 44}`, s };
}
export function planText(r: any) {
  const L: string[] = [];
  for (const U of r.Us) {
    L.push(`${U.name}${U.mbs.length ? " [" + U.mbs.join(", ") + "]" : ""} · ${nf(U.kg)} kg · dư ${f2(U.cap - U.pv - U.cv)} CBM · ${U.std} kiện TC`);
    for (const p of [...U.pos].sort((a: any, b: any) => a.j - b.j || a.i - b.i)) {
      const sk1 = p.stack.length ? p.stack[0].sk || 0 : 0;
      const parts = (sk1 ? [`giá ${sk1}`] : []).concat(p.stack.map((q: any) => `${q.hb} ${f1(q.H)}`)).concat(p.cart.map((c: any) => (c.fluid ? `CTN ${c.hb} ${f2(c.cbm || 0)} CBM` : `CTN ${c.hb} x${c.n}`)));
      const sd = (p.side || []).map((c: any) => (c.pal ? `${c.hb} ${c.L}×${c.W}×${f1(c.H)} đặt cạnh` : `CTN ${c.hb} x${c.n} ${c.top ? "trên đầu chồng" : "đặt cạnh"} (${c.L}×${c.W}×${c.H})`));
      L.push(`  ${p.j + 1}-${p.i + 1}: ${parts.length ? parts.join(" + ") + " = " + f1(stackH(p) + p.cartH) : "trống"} / ${f1(posMax(U, p))}${p.std ? ` (+${p.std} TC)` : ""}${sd.length ? "; " + sd.join(", ") : ""}`);
    }
    for (const d of U.decks || []) L.push(`  Dãy ${d.j + 1} tầng trên (đặt ${d.a}×${d.b} ở độ cao ${f1(d.z)}, cách mép trái ${f1(d.x0)}, cách cạnh trước ${f1(d.y0)} cm): ${d.slots.map((t: any[]) => t.map((q: any) => `${q.hb} ${f1(q.H)}`).join(" + ") + " = " + f1(deckTop(d, t))).join(" | ")} / ${f1(d.c)}`);
  }
  return L.join("\n");
}

/** Everything a ULD holds as floor footprints with the height they reach. Pieces only ever sit on what is
 *  under them, so each column is full from the floor up to its top: a height map is exact. */
function footprints(U: any) {
  const out: { x0: number; x1: number; y0: number; y1: number; top: number }[] = [];
  const add = (cx: number, cy: number, w: number, d: number, top: number) => { if (w > 0 && d > 0 && top > 0) out.push({ x0: cx - w / 2, x1: cx + w / 2, y0: cy - d / 2, y1: cy + d / 2, top }); };
  for (const p of U.pos) {
    const a = p.oa, b = p.ob, cx = p.ox + a / 2, cy = p.oy + b / 2;
    let y = p.stack.length ? p.stack[0].sk || 0 : (p.cart[0] && p.cart[0].sk) || 0; if (y) add(cx, cy, a, b, y);
    p.stack.forEach((q: any, k: number) => { let w = a, d = b; if (k) { const ux = upX(q, p); w = ux; d = ux === q.L ? q.W : q.L; } y += q.H; add(cx + (q.sx || 0), cy + (q.sy || 0), w, d, y); });
    for (const c of p.side || []) { const G = sideGrid(c); const w = Math.min(c.w, G.na * G.cl), d = Math.min(c.d, G.nb * G.cw); add(cx + c.dx, cy + c.dy, w, d, c.z + G.layers * c.H); }
    for (const c of p.cart) {
      if (c.off) y += c.off;
      const A = c.fw ?? a, B = c.fd ?? b, X = cx + (c.fx || 0), Y = cy + (c.fy || 0);
      if (c.volOnly) { y += c.h; add(X, Y, A, B, y); continue; }
      let cl = c.L, cw = c.W, na = Math.floor(A / cl), nb = Math.floor(B / cw);
      if (Math.floor(A / c.W) * Math.floor(B / c.L) > na * nb) { cl = c.W; cw = c.L; na = Math.floor(A / cl); nb = Math.floor(B / cw); }
      const layers = Math.ceil(c.n / Math.max(1, na * nb)); y += layers * c.H; add(X, Y, Math.max(1, na) * cl, Math.max(1, nb) * cw, y);
    }
  }
  for (const dk of U.decks || []) dk.slots.forEach((t: any[], k: number) => { const h = t.reduce((s: number, q: any) => s + q.H, dk.z); add(dk.x0 + k * dk.a + dk.a / 2, dk.y0 + dk.b / 2, dk.a, dk.b, h); });
  return out;
}
export type FreeBox = { x0: number; y0: number; w: number; d: number; z: number; h: number; cbm: number; floor: boolean };
/** Every empty region worth looking at (floor gaps, gaps beside stacks, under the step, stack tops), as boxes:
 *  greedily take the biggest box that fits under the contour, mark it used, repeat. */
export function freeBoxes(U: any, minSide = 15, minCbm = 0.02): FreeBox[] {
  const T = U.T, Y = U.Y, clr = U.clr || 0, F = footprints(U);
  const xs = new Set<number>([0, X]), ys = new Set<number>([0, Y]);
  const r = (v: number) => Math.round(v * 10) / 10;
  for (const f of F) { xs.add(r(Math.max(0, f.x0))); xs.add(r(Math.min(X, f.x1))); ys.add(r(Math.max(0, f.y0))); ys.add(r(Math.min(Y, f.y1))); }
  for (const z of T.z || []) for (let v = 0; v <= 400; v += 10) { if (T.ax === "y") { if (v >= z[2] && v <= z[3]) ys.add(v); } else if (v >= z[0] && v <= z[1]) xs.add(v); }
  const gx = [...xs].filter((v) => v >= 0 && v <= X).sort((a, b) => a - b), gy = [...ys].filter((v) => v >= 0 && v <= Y).sort((a, b) => a - b);
  const nx = gx.length - 1, ny = gy.length - 1;
  const top: number[][] = [], cap: number[][] = [];
  for (let i = 0; i < nx; i++) { top.push([]); cap.push([]);
    const mx = (gx[i] + gx[i + 1]) / 2;
    for (let j = 0; j < ny; j++) { const my = (gy[j] + gy[j + 1]) / 2; let t = 0;
      for (const f of F) if (mx > f.x0 && mx < f.x1 && my > f.y0 && my < f.y1 && f.top > t) t = f.top;
      top[i].push(t); cap[i].push(E.minCeil(T, gx[i], gx[i + 1], gy[j], gy[j + 1]) - clr); } }
  const out: FreeBox[] = [];
  for (let it = 0; it < 16; it++) {
    let best: any = null;
    const cmx = new Array(ny), cmn = new Array(ny);
    for (let i0 = 0; i0 < nx; i0++) { cmx.fill(0); cmn.fill(1e9);
      for (let i1 = i0; i1 < nx; i1++) { const w = gx[i1 + 1] - gx[i0];
        for (let j = 0; j < ny; j++) { if (top[i1][j] > cmx[j]) cmx[j] = top[i1][j]; if (cap[i1][j] < cmn[j]) cmn[j] = cap[i1][j]; }
        if (w < minSide) continue;
        for (let j0 = 0; j0 < ny; j0++) { let b = 0, c = 1e9;
          for (let j1 = j0; j1 < ny; j1++) { if (cmx[j1] > b) b = cmx[j1]; if (cmn[j1] < c) c = cmn[j1]; const h = c - b; if (h < minSide) break;
            const d = gy[j1 + 1] - gy[j0]; if (d < minSide) continue; const v = w * d * h;
            // ưu tiên khối dùng được: lớp mỏng dưới 80 cm bị giảm điểm, kẻo một lớp mỏng rộng che mất chỗ trống đủ đặt cả kiện
            const sc = v * Math.min(1, h / 80); if (!best || sc > best.sc) best = { sc, v, i0, i1, j0, j1, b, c }; } } } }
    if (!best || best.v / 1e6 < minCbm) break;
    const { i0, i1, j0, j1, b, c } = best;
    out.push({ x0: gx[i0], y0: gy[j0], w: r(gx[i1 + 1] - gx[i0]), d: r(gy[j1 + 1] - gy[j0]), z: r(b), h: r(c - b), cbm: best.v / 1e6, floor: b < 1 });
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { if (b - top[i][j] >= minSide) cap[i][j] = Math.min(cap[i][j], b); else top[i][j] = Math.max(top[i][j], c); }
  }
  return out;
}
