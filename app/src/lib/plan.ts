import { engineFactory } from "@/engine/engine.js";

export const E = engineFactory();
export const X: number = E.X;
export const CT: Record<string, any> = E.CT;
export const TYPES = Object.keys(CT);

export type Row = { hb: string; mb: string; pcs: any; kg: any; vol: any; L: any; W: any; H: any; type: "auto" | "pal" | "ctn" | "cbm"; ns: boolean; skid?: any; split?: boolean };
export type UldDef = { type: string; qty: any; max: any };
export type Opt = { clr: number; eff: number; std: number[]; oneMB?: boolean };
export type State = { rows: Row[]; ulds: UldDef[]; opt: Opt; v2?: number; v3?: number; v4?: number };

let worker: Worker | null | undefined;
function mkWorker(): Worker | null {
  try {
    const src = `const E=(${engineFactory.toString()})();onmessage=e=>{const r=E.plan(e.data);for(const x of [r,...(r.alts||[])])for(const U of x.Us){U.T=null;U.groups=[...U.groups]}postMessage(r)}`;
    return new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
  } catch {
    return null;
  }
}
export const fix = (r: any) => {
  for (const x of [r, ...(r.alts || [])]) for (const U of x.Us) { U.T = CT[U.type]; U.groups = new Set(U.groups); }
  return r;
};
export function runPlan(input: any): Promise<any> {
  if (worker === undefined) worker = mkWorker();
  const data = JSON.parse(JSON.stringify(input));
  return new Promise((res) => {
    const local = () => setTimeout(() => res(fix(E.plan(data))), 20);
    if (!worker) return local();
    worker.onmessage = (e) => res(fix(e.data));
    worker.onerror = () => { worker = null; local(); };
    worker.postMessage(data);
  });
}

export const blank = (): Row => ({ hb: "", mb: "", pcs: "", kg: "", vol: "", L: "", W: "", H: "", type: "auto", ns: false, skid: "8" });
const D = (hb: string, mb: string, pcs: number, kg: number, L: number, W: number, H: number): Row => ({ hb, mb, pcs, kg, vol: "", L, W, H, type: "auto", ns: false, skid: "8" });
export const DEMO: Row[] = [
  D("HB1", "MB1", 7, 1260, 120, 100, 69), D("HB2", "MB1", 5, 1600, 120, 100, 110.6), D("HB3", "MB1", 5, 1600, 120, 100, 110.6),
  D("HB4", "MB1", 2, 640, 120, 100, 110.6), D("HB13", "MB1", 5, 1600, 120, 100, 110.6), D("HB12", "MB2", 7, 1260, 120, 100, 69),
  D("HB14", "MB2", 5, 1500, 120, 100, 109), D("HB5", "MB3", 2, 600, 120, 100, 109), D("HB6", "MB3", 1, 310, 120, 100, 110.6),
  D("HB7", "MB3", 1, 330, 120, 100, 114), D("HB8", "MB3", 1, 260, 120, 100, 94), D("HB9", "MB3", 2, 640, 120, 100, 111.4),
  D("HB10", "MB3", 1, 220, 120, 100, 79), D("HB11", "MB3", 1, 300, 110, 110, 112), D("HB8", "MB3", 2, 30, 49, 39, 40),
];
export const DEF: State = { rows: DEMO, ulds: [{ type: "MDNH", qty: 5, max: 2100 }], opt: { clr: 0, eff: 85, std: [120, 100, 116] }, v2: 1, v3: 1, v4: 1 };

const KEY = "uldPlanner.v1";
export function load(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    if (s && s.rows && s.ulds && s.opt) { if (!s.v2) { s.v2 = 1; s.opt.clr = 0; s.rows.forEach((r: Row) => { if (r.skid === undefined) r.skid = "8"; }); } if (!s.v4) { s.v4 = 1; s.ulds.forEach((u: UldDef) => { if (u.type === "Q5" && +u.max === 6800) u.max = 2600; }); } if (!s.v3) { s.v3 = 1; s.ulds.forEach((u: UldDef) => { if (CT[u.type] && (+u.max === 6800 || +u.max === 4600)) u.max = CT[u.type].kg; }); } return s; }
  } catch { /* storage blocked */ }
  return JSON.parse(JSON.stringify(DEF));
}
export function save(s: State) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } }

// paste parser
export function num(t: string): number | null {
  t = t.trim();
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, ""); else t = t.replace(",", ".");
  return /^-?\d*\.?\d+$/.test(t) ? +t : null;
}
// số thập phân chỉ dùng dấu chấm: dấu phẩy luôn là dấu ngăn giữa các kiện ("120*100*98*1,90*50*41.5*1")
const DN = "(\\d+(?:\\.\\d+)?)", DS = "\\s*[*xX×]\\s*";
const DRE = `\\(?\\s*${DN}${DS}${DN}${DS}${DN}(?:\\s*\\))?(?:(?:\\s*[*xX×=@]\\s*|\\s+)(\\d+)(?!\\.\\d)(?!\\s*[*xX×]\\s*\\d)\\s*(?:plts?|pallets?|pcs|pkgs?|ctns?|cartons?|kiện|thùng)?(?![A-Za-z])|\\s*(?:plts?|pcs|ctns?)(?![A-Za-z]))?`;
/** các kiện trong một dòng dim thô: "120*100*98*1,90*50*41.5*1", "(80cm*65cm*26.66cm)*1", "120 x 84 x 105x1, 90 x 50 x 75x1",
 * "120*100*120+86*55*86", "120.00*100.00*55.00*1PLT", "(115*100*118)*4"; không ghi số kiện thì là 1 */
export function dimPieces(raw: string) {
  const line = raw.replace(/\t/g, " ").replace(/(\d)\s*cms?\b/gi, "$1").replace(/[✕✖]/g, "*").trim();
  const re = new RegExp(DRE, "gi"); const ps: { L: number; W: number; H: number; n: number; has: boolean }[] = []; let m: RegExpExecArray | null, first = -1;
  while ((m = re.exec(line))) { if (first < 0) first = m.index; ps.push({ L: +m[1], W: +m[2], H: +m[3], n: m[4] ? +m[4] : 1, has: !!m[4] }); }
  const rest = line.replace(new RegExp(DRE, "gi"), " ").replace(/[\s,;+/&]+/g, "");
  return { line, ps, first, whole: ps.length > 0 && rest === "" };
}
/** "120*100*120*2PLT", "(38.2*7.2*68)*1", "120*100*120*2/86*55*86": pieces of one HB, count defaults to 1 */
export function parseDimList(t: string): { L: number; W: number; H: number; n: number; has: boolean }[] | null {
  const d = dimPieces(t); return d.whole ? d.ps : null;
}
export function parse(txt: string): Row[] {
  const out: Row[] = []; let ln = 0;
  for (let line of txt.split(/\r?\n/)) {
    line = line.trim(); if (!line) continue; ln++;
    const dl = parseDimList(line);
    if (dl) { for (const d of dl) { const r = blank(); r.hb = `HB${ln}`; r.pcs = d.n; r.L = d.L; r.W = d.W; r.H = d.H; out.push(r); } continue; }
    let tk = line.includes("\t") ? line.split("\t") : line.includes(";") ? line.split(";") : line.split(/\s+/);
    tk = tk.map((s) => s.trim());
    const ex: any[] = [];
    for (const t of tk) {
      const m = t.match(/^(\d+(?:[.,]\d+)?)\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*[x×*]\s*(\d+(?:[.,]\d+)?)$/i);
      if (m) ex.push(num(m[1]), num(m[2]), num(m[3])); else ex.push(t);
    }
    const hb = String(ex[0]);
    if (/^(hb|house)/i.test(hb) && ex.slice(1).every((x) => typeof x === "string" && num(x) === null)) continue;
    const nums: any[] = []; let mb = "";
    for (const t of ex.slice(1)) { const v = typeof t === "number" ? t : t === "" ? "" : num(t); if (v === null) { if (!mb) mb = t; } else nums.push(v); }
    const r = blank(); r.hb = hb; r.mb = mb;
    if (nums.length >= 6) [r.pcs, r.kg, r.vol, r.L, r.W, r.H] = nums;
    else if (nums.length === 5) [r.pcs, r.kg, r.L, r.W, r.H] = nums;
    else if (nums.length === 3) [r.pcs, r.kg, r.vol] = nums;
    else if (nums.length === 2) [r.pcs, r.kg] = nums;
    else if (nums.length === 1) r.pcs = nums[0];
    if (r.vol === 0) r.vol = "";
    out.push(r);
  }
  return out;
}
export const dimsOk = (r: Row) => +r.L > 0 && +r.W > 0 && +r.H > 0;
export const rowKind = (r: Row) => (r.type === "cbm" ? "ctn" : r.type === "auto" ? (dimsOk(r) && Math.max(+r.L, +r.W) >= 80 ? "pal" : "ctn") : r.type);

// ---- history: the last 5 calculations, kept in this browser only ----
const HKEY = "uldPlanner.history";
export type Hist = { at: number; title: string; S: State; R: any };
export function loadHist(): Hist[] { try { const h = JSON.parse(localStorage.getItem(HKEY) || "[]"); return Array.isArray(h) ? h : []; } catch { return []; } }
export function pushHist(S: State, raw: any, title: string): Hist[] {
  const R = JSON.parse(JSON.stringify(raw, (k, v) => (k === "T" ? undefined : v instanceof Set ? [...v] : v)));
  let h = [{ at: Date.now(), title, S: JSON.parse(JSON.stringify(S)), R }, ...loadHist()].slice(0, 5);
  for (;;) { try { localStorage.setItem(HKEY, JSON.stringify(h)); break; } catch { if (h.length <= 1) break; h = h.slice(0, -1); } }
  return h;
}
export function clearHist() { try { localStorage.removeItem(HKEY); } catch { /* ignore */ } }

/** Loose dim splitter for the "Tách dim" tab: one HB per line, any number of L*W*H pieces per line,
 *  separators * x × X, optional brackets, optional count (*2, x2, =2, "2PLT"), text before the first piece = HB name. */
export type SplitRow = { hb: string; L: number; W: number; H: number; n: number; src: string; first: boolean; bad?: boolean };
export function splitDims(txt: string, pre = "HB", start = 1): SplitRow[] {
  const out: SplitRow[] = []; let k = 0;
  for (const raw of txt.split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const { line, ps: P, first } = dimPieces(raw); const ps = P.map(({ L, W, H, n }) => ({ L, W, H, n }));
    const name = first > 0 ? line.slice(0, first).replace(/[\s:;,\-–|(]+$/, "").trim() : "";
    const hb = name && /[A-Za-zÀ-ỹ0-9]/.test(name) ? name : `${pre}${start + k}`; k++;
    if (!ps.length) { out.push({ hb, L: 0, W: 0, H: 0, n: 0, src: raw.trim(), first: true, bad: true }); continue; }
    ps.forEach((p, i) => out.push({ hb, ...p, src: raw.trim(), first: i === 0 }));
  }
  return out;
}

/** ULD sets Đạt uses per aircraft (39 mâm each) */
export const TEMPLATES: { name: string; q: Record<string, number> }[] = [
  { name: "Tàu xịn", q: { Q7: 22, Q6: 5, A1: 1, A2: 1, Q7T: 1, W2: 9 } },
  { name: "Tàu đểu", q: { Q7: 20, Q6: 7, A1: 1, A2: 1, Q7T: 1, W2: 9 } },
];
const CV: Record<string, number> = {};
export const contourCBM = (t: string, clr = 0) => (CV[t + "|" + clr] ??= E.contourVol(CT[t], clr));
/** cargo volume and weight from the input rows */
export function cargoTotals(rows: Row[]) {
  let cbm = 0, kg = 0, pcs = 0;
  for (const r of rows) {
    const n = +r.pcs || 0, L = +r.L || 0, W = +r.W || 0, H = +r.H || 0;
    if (!(r.hb || "").trim() && !n) continue;
    cbm += L > 0 && W > 0 && H > 0 ? (L * W * H * n) / 1e6 : +r.vol || 0; kg += +r.kg || 0; pcs += n;
  }
  return { cbm, kg, pcs };
}
