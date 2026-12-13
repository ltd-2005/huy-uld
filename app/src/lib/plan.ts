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
    const src = `const E=(${engineFactory.toString()})();onmessage=e=>{const r=E.plan(e.data);for(const U of r.Us){U.T=null;U.groups=[...U.groups]}postMessage(r)}`;
    return new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
  } catch {
    return null;
  }
}
const fix = (r: any) => {
  for (const U of r.Us) { U.T = CT[U.type]; U.groups = new Set(U.groups); }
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
export function parse(txt: string): Row[] {
  const out: Row[] = [];
  for (let line of txt.split(/\r?\n/)) {
    line = line.trim(); if (!line) continue;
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
