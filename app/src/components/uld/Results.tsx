import { useState } from "react";
import { RollingText } from "@/components/uld/db";
import { Box, Copy, Check, AlertCircle, CircleCheck, Plus, ChevronRight, Loader2 } from "lucide-react";
import { deckItems, elevSVG, topSVG, laneLimit, f1, f2, nf, planText, esc, freeBoxes } from "@/lib/draw";
import { dimsOk, type State } from "@/lib/plan";
import { cn } from "@/lib/utils";

const Svg = ({ g, label }: { g: { vb: string; s: string }; label: string }) => <svg viewBox={g.vb} className="block h-auto w-full" role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: g.s }} />;

export function Summary({ r, std }: { r: any; std: number[] }) {
  const placedP = r.Us.reduce((s: number, U: any) => s + U.pos.reduce((a: number, p: any) => a + p.stack.length + (p.side || []).filter((c: any) => c.pal).length, 0) + deckItems(U).length, 0);
  const placedC = r.Us.reduce((s: number, U: any) => s + U.pos.reduce((a: number, p: any) => a + p.cart.reduce((b: number, c: any) => b + (c.fluid ? 0 : c.n), 0) + (p.side || []).reduce((b: number, c: any) => b + (c.pal ? 0 : c.n), 0), 0), 0) + (r.fluidN || 0) - r.unC.filter((c: any) => c.fluid).length;
  const kg = r.Us.reduce((s: number, U: any) => s + U.kg, 0);
  const items: [string, string, string][] = [
    [`${r.used}/${r.Us.length}`, "Mâm có hàng", ""],
    [`${placedP}/${r.palTotal}`, "Pallet đã xếp", placedP < r.palTotal ? "bad" : ""],
    [`${placedC}/${r.ctnTotal}`, "Carton, hàng CBM", placedC < r.ctnTotal ? "bad" : ""],
    [String(r.std), `Chỗ kiện ${std.join("×")}`, "ok"],
    [nf(kg), "Kg đã xếp", ""],
  ];
  // CBM còn trống (Đạt 2026-12-17: một dòng ở đầu trang kết quả)
  const cap = r.Us.reduce((a: number, U: any) => a + (U.cap || 0), 0), load = r.Us.reduce((a: number, U: any) => a + (U.pv || 0) + (U.cv || 0), 0);
  const has = r.Us.filter((U: any) => U.has), freeHas = has.reduce((a: number, U: any) => a + Math.max(0, U.cap - U.pv - U.cv), 0);
  const empty = r.Us.length - has.length, freeEmpty = r.Us.filter((U: any) => !U.has).reduce((a: number, U: any) => a + (U.cap || 0), 0);
  return (<div>
    <p className="mb-3 text-[15px] text-ink-2">Còn trống <b className="num text-[17px] font-semibold text-good">{f2(Math.max(0, cap - load))}</b> CBM trên tổng <span className="num">{f2(cap)}</span> CBM contour
      <span className="text-mut"> · đã xếp <span className="num">{f2(load)}</span> CBM ({cap ? Math.round((load / cap) * 100) : 0}%) · mâm đang có hàng còn <span className="num">{f2(freeHas)}</span> CBM{empty ? <> · {empty} mâm trống <span className="num">{f2(freeEmpty)}</span> CBM</> : null}</span></p>
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3 lg:grid-cols-5 [&>*:last-child]:col-span-2 lg:[&>*:last-child]:col-span-1">
      {items.map(([v, l, c], i) => (
        <div key={i} className="bg-surface px-5 py-4">
          <div className="label">{l}</div>
          <RollingText text={v} className={cn("mt-1 block text-[26px] font-semibold leading-tight", c === "bad" ? "text-pen" : c === "ok" ? "text-good" : "text-ink")} />
        </div>
      ))}
    </div></div>
  );
}
/** One-line answer for step 3: is everything on, and if not, what to do next */
export function Verdict({ r, onAdd, addLabel, busy }: { r: any; onAdd?: () => void; addLabel?: string; busy?: boolean }) {
  const byHb = new Map<string, number>(); for (const p of r.unP || []) byHb.set(p.hb, (byHb.get(p.hb) || 0) + 1);
  const nP = (r.unP || []).length;
  const ctn = (r.unC || []).map((c: any) => (c.fluid ? `${f2(c.n * c.v)} CBM ${c.hb}` : `${c.n} carton ${c.hb}`));
  const placedP = r.palTotal - nP;
  if (!nP && !ctn.length) return (
    <div className="mb-6 flex items-start gap-3 rounded-xl bg-good-soft px-4 py-3.5 text-good">
      <CircleCheck size={20} className="mt-0.5 shrink-0" />
      <p className="text-[16px] font-semibold text-ink">Xếp đủ <span className="num">{placedP}/{r.palTotal}</span> pallet{r.ctnTotal ? " và toàn bộ carton" : ""} trên <span className="num">{r.used}</span> mâm. Còn <span className="num text-good">{r.std}</span> chỗ kiện chuẩn.</p>
    </div>);
  const needKg = (r.unP || []).reduce((a: number, p: any) => a + (+p.kg || 0), 0) + (r.unC || []).reduce((a: number, c: any) => a + (+c.kg || 0) * (c.fluid ? 0 : c.n), 0);
  const freeKg = r.Us.reduce((a: number, U: any) => a + Math.max(0, U.max - U.kg), 0);
  const ks = new Set<string>((r.why || []).flatMap((x: any) => x.R.map((y: any) => y.k)));
  const why = [ks.has("kg") && `thiếu tải: cần thêm ${nf(needKg)} kg, các mâm chỉ còn dư ${nf(freeKg)} kg`, ks.has("space") && "thiếu chỗ trên mâm", ks.has("mix") && "chỗ trống và tải dư nằm ở các mâm khác nhau"].filter(Boolean);
  const parts = [nP ? `${nP} pallet (${[...byHb].map(([h, n]) => `${h} ×${n}`).join(", ")})` : "", ctn.join(", ")].filter(Boolean);
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border border-[color-mix(in_oklab,var(--pen)_40%,transparent)] bg-pen-soft px-4 py-3.5">
      <AlertCircle size={20} className="shrink-0 self-start text-pen sm:self-center" />
      <div className="min-w-[220px] flex-1">
        <p className="text-[16px] font-semibold text-ink">Còn {parts.join(" và ")} chưa xếp được.</p>
        {why.length > 0 && <p className="mt-0.5 text-[14px] text-ink-2">Lý do: {why.join("; ")}.</p>}
      </div>
      {onAdd && <button className="btn btn-primary btn-lg w-full sm:w-auto" onClick={onAdd} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Plus />}{addLabel}</button>}
    </div>);
}
export function Warnings({ r }: { r: any }) {
  const w: string[] = [];
  if (!r.Us.length) w.push("Chưa chọn mâm nào.");
  for (const b of r.bad) w.push(`${b.hb}${b.n ? ` (${b.n} kiện)` : ""}: ${b.why}.`);
  const brk = r.brk && r.brk.length ? `HB để "Không tách" nhưng không vừa một mâm nên đã chia ra nhiều mâm: ${r.brk.join(", ")}.` : "";
  const why: any[] = r.why || [];
  if (!w.length && !why.length && !brk) return null;
  const tag: Record<string, [string, string]> = { kg: ["Thiếu tải", "bg-pen text-white"], space: ["Thiếu chỗ", "bg-ink text-bg"], mix: ["Lệch mâm", "border border-pen text-pen"] };
  return (
    <div className="mt-4 space-y-3">
      {w.length > 0 && <div className="rounded-xl bg-pen-soft px-4 py-3 text-[14px] text-ink">
        <div className="mb-1 flex items-center gap-2 font-semibold text-pen"><AlertCircle size={15} />Cần kiểm tra lại dữ liệu</div>
        <ul className="ml-6 list-disc space-y-0.5">{w.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
      {brk && <p className="flex items-start gap-2 rounded-xl bg-sunken px-4 py-2.5 text-[14px] text-ink-2"><AlertCircle size={15} className="mt-[3px] shrink-0" />{brk}</p>}
      {why.length > 0 && <details className="group rounded-xl border border-line bg-surface px-4 py-2.5 text-[14px]">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 font-medium text-ink-2 hover:text-ink [&::-webkit-details-marker]:hidden">
          <ChevronRight size={16} className="transition-transform group-open:rotate-90" />Xem lý do chi tiết từng lô ({why.length})</summary>
        <ul className="mt-2 space-y-3 pb-1">{why.map((x, i) => (
          <li key={i}>
            <div className="flex flex-wrap items-center gap-1.5 font-medium text-ink">{x.title}{[...new Set(x.R.map((y: any) => y.k))].map((k: any) => <span key={k} className={cn("rounded-full px-2 py-[1px] text-[12px] font-semibold", tag[k][1])}>{tag[k][0]}</span>)}</div>
            <ul className="mt-1 ml-5 list-disc space-y-0.5 text-[13.5px] text-ink-2">{x.R.map((y: any, k: number) => <li key={k}>{y.t}</li>)}</ul>
          </li>))}</ul>
      </details>}
    </div>
  );
}
function Meter({ label, v, max, unit, fmt }: { label: string; v: number; max: number; unit: string; fmt: (n: number) => string }) {
  const pc = max > 0 ? Math.min(100, (v / max) * 100) : 0; const over = v > max + 1e-6;
  return (
    <div className="min-w-[160px] flex-1">
      <div className="flex items-baseline justify-between gap-2 text-[13px]"><span className="text-ink-2">{label}</span>
        <span className="num"><b className={cn("font-semibold", over ? "text-pen" : "text-ink")}>{fmt(v)}</b><span className="text-mut"> / {fmt(max)} {unit}</span></span></div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--line)]" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(v * 100) / 100}>
        <div className={cn("h-full rounded-full", over ? "bg-pen" : pc >= 97 ? "bg-ink" : "bg-acc")} style={{ width: `${pc}%` }} /></div>
    </div>);
}
export function UldCard({ U, i, col, std, onShow }: { U: any; i: number; col: (h: string) => string; std: number[]; onShow: (i: number) => void }) {
  const free = U.cap - U.pv - U.cv;
  return (
    <section className={cn("card rise p-4 md:p-5", !U.has && "opacity-70")} style={{ animationDelay: `${Math.min(i, 6) * 50}ms` }} aria-label={U.name}>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h3 className="display text-[20px] font-semibold">{U.name}</h3>
        {!U.has && <span className="chip">Trống</span>}
        <span className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-ink-2">{U.hbs.map((h: string) => <span key={h} className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: col(h) }} />{h}</span>)}</span>
        <span className="flex-1" />
        {U.has && <button className="btn btn-line" onClick={() => onShow(i)}><Box />Xem 3D</button>}
      </div>
      {U.has && <div className="mb-4 flex flex-wrap gap-x-6 gap-y-3">
        <Meter label="Tải" v={U.kg} max={+U.max} unit="kg" fmt={nf} />
        <Meter label="Thể tích" v={U.pv + U.cv} max={U.cap} unit="CBM" fmt={f2} />
        <div className="flex items-end gap-4 text-[13px] text-ink-2"><span>Còn dư <b className="num font-semibold text-good">{f2(free)}</b> CBM</span><span><b className="num font-semibold text-ink">{U.std}</b> chỗ kiện chuẩn</span></div>
      </div>}
      <div className="grid gap-3 md:grid-cols-[repeat(auto-fit,minmax(280px,1fr))]">
        <figure className="rounded-xl bg-sunken p-3"><figcaption className="label mb-1.5">Nhìn từ trên{(U.decks || []).length > 0 && " · tầng dưới"}</figcaption><Svg g={topSVG(U, col)} label="Nhìn từ trên" /></figure>
        {(U.decks || []).length > 0 && <figure className="rounded-xl bg-sunken p-3"><figcaption className="label mb-1.5">Nhìn từ trên · tầng trên</figcaption><Svg g={topSVG(U, col, "up")} label="Nhìn từ trên, tầng trên" /></figure>}
        {U.rows.map((_: any, j: number) => <figure key={j} className="rounded-xl bg-sunken p-3"><figcaption className="label mb-1.5">Dãy {j + 1} · cao tối đa <span className="num">{f1(laneLimit(U, j))}</span></figcaption><Svg g={elevSVG(U, j, col, std)} label={`Hình chiếu dãy ${j + 1}`} /></figure>)}
      </div>
      {U.has && (() => { const fb = freeBoxes(U); return fb.length > 0 && <div className="mt-3 text-[13px] text-ink-2">
        <span className="font-medium text-ink">Khoảng trống còn lại</span> <span className="text-mut">(dài 318 × rộng {U.Y} × cao, cm)</span>
        <ul className="mt-1.5 flex flex-wrap gap-1.5">{fb.map((f, k) => <li key={k} className="num rounded-md border border-[color-mix(in_oklab,var(--good)_45%,transparent)] bg-good-soft px-2 py-0.5 text-ink" title={`Cách mép trái ${f1(f.x0)} cm, cách cạnh trước ${f1(f.y0)} cm`}>
          <b className="font-semibold">{f1(f.w)}×{f1(f.d)}×{f1(f.h)}</b> <span className="text-ink-2">{f.floor ? "từ sàn" : `trên ${f1(f.z)}`} · {f2(f.cbm)} CBM</span></li>)}</ul></div>; })()}
      {U.has && <p className="mt-3 text-[13px] text-ink-2">Pallet <b className="num font-semibold text-ink">{f2(U.pv)}</b> CBM · Carton <b className="num font-semibold text-ink">{f2(U.cv)}</b> CBM · Contour <span className="num">{f2(U.cap)}</span> CBM{(U.decks || []).length > 0 && <span> · <b className="num font-semibold text-ink">{deckItems(U).length}</b> kiện nằm ở tầng trên</span>}</p>}
    </section>
  );
}
export function Tables({ r, S, colors }: { r: any; S: State; colors: Record<string, string> }) {
  const [copied, setCopied] = useState(false);
  const hbm = new Map<string, { n: number; mb: string; dims: string[] }>();
  S.rows.forEach((rw) => { const k = (rw.hb || "").trim(); const pc = rw.type === "cbm" && !(+rw.pcs > 0) && +rw.vol > 0 ? 1 : +rw.pcs; if (!k || !(pc > 0)) return; if (!hbm.has(k)) hbm.set(k, { n: 0, mb: rw.mb, dims: [] }); const o = hbm.get(k)!; o.n += pc; o.dims.push(rw.type !== "cbm" && dimsOk(rw) ? `${rw.L}×${rw.W}×${rw.H} ×${rw.pcs}` : `${rw.vol || 0} CBM ×${pc}`); });
  const txt = planText(r);
  const th = "label px-2 pb-2 text-left";
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="card p-4"><h3 className="display mb-3 text-[17px] font-semibold">CBM từng mâm</h3>
        <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-[14px]"><thead><tr><th className={th}>Mâm</th><th className={th + " text-right"}>Contour</th><th className={th + " text-right"}>Pallet</th><th className={th + " text-right"}>Dư sau pallet</th><th className={th + " text-right"}>Carton</th><th className={th + " text-right"}>Dư cuối</th><th className={th + " text-right"}>Kg</th><th className={th + " text-right"}>TC</th></tr></thead>
          <tbody>{r.Us.map((U: any) => <tr key={U.id} className="border-t border-line hover:bg-hover"><td className="px-2 py-1.5 font-medium">{U.name}</td>{[U.cap, U.pv, U.cap - U.pv, U.cv, U.cap - U.pv - U.cv].map((v: number, k: number) => <td key={k} className="px-2 text-right num">{f2(v)}</td>)}<td className="px-2 text-right num">{nf(U.kg)}</td><td className="px-2 text-right num">{U.std}</td></tr>)}</tbody></table></div>
        <p className="mt-3 text-[12px] text-mut">Dung tích contour tính trên đế đã trừ {S.opt.clr} cm cách trần. Carton ưu tiên mâm đã có cùng HB, rồi tới mâm còn nhiều CBM dư nhất; lấp khe bên cạnh kiện nhỏ trước, rồi lên đầu chồng còn khe, sau đó mới tới ô trống. Pallet và carton đều giữ nguyên chiều cao, chỉ xoay dài/rộng.</p>
      </section>
      <section className="card p-4"><h3 className="display mb-3 text-[17px] font-semibold">Số kiện theo HB</h3>
        <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-[14px]"><thead><tr><th className={th}>HB</th><th className={th}>MB</th><th className={th + " text-right"}>Kiện</th><th className={th + " text-right"}>Đã xếp</th><th className={th}>Ở mâm</th></tr></thead>
          <tbody>{[...hbm].map(([k, o]) => { let n = 0, cf = 0; const where: string[] = []; for (const U of r.Us) { let c = 0; c += deckItems(U).filter((q: any) => q.hb === k).length; for (const p of U.pos) { c += p.stack.filter((q: any) => q.hb === k).length; for (const ct of p.cart) if (ct.hb === k) { if (ct.fluid) cf += ct.cbm || 0; else c += ct.n; } for (const ct of p.side || []) if (ct.hb === k) c += ct.n; } if (c || cf) { n += c; where.push(`${U.name} (${[c ? c : "", cf ? f2(cf) + " CBM" : ""].filter(Boolean).join(" + ")})`); } cf = 0; } if (r.Us.some((U: any) => U.pos.some((p: any) => p.cart.some((ct: any) => ct.hb === k && ct.fluid))) && !r.unC.some((u: any) => u.hb === k && u.fluid)) n += 1;
            return <tr key={k} className="border-t border-line hover:bg-hover" title={o.dims.join(", ")}><td className="px-2 py-1.5 font-medium"><span className="mr-2 inline-block h-2 w-2 rounded-full align-[1px]" style={{ background: colors[k] }} />{k}</td><td className="px-2">{o.mb}</td><td className="px-2 text-right num">{o.n}</td><td className={cn("px-2 text-right num font-semibold", n === o.n ? "text-good" : "text-pen")}>{n}{n === o.n ? " ✓" : ""}</td><td className="px-2 text-[12.5px] text-mut">{where.join(", ")}</td></tr>; })}</tbody></table></div>
      </section>
      <section className="card p-4 xl:col-span-2">
        <div className="mb-2 flex items-center justify-between gap-2"><h3 className="display text-[17px] font-semibold">Phương án dạng chữ</h3>
          <button className="btn btn-line" onClick={async () => { try { await navigator.clipboard.writeText(txt); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* blocked */ } }}>{copied ? <Check /> : <Copy />}{copied ? "Đã chép" : "Sao chép"}</button></div>
        <pre className="num max-h-[320px] overflow-auto rounded-xl bg-sunken p-3 font-sans text-[13px] leading-relaxed text-ink-2" dangerouslySetInnerHTML={{ __html: esc(txt) }} />
      </section>
    </div>
  );
}
/** Switch between the mixes the engine kept: all as good as plan 1 (same leftovers), different stacking. */
export function Plans({ plans, cur, onPick }: { plans: any[]; cur: any; onPick: (p: any) => void }) {
  const left = (r: any) => {
    const m = new Map<string, number>();
    for (const p of r.unP || []) { const k = `${p.hb} ${p.L}×${p.W}×${p.H}`; m.set(k, (m.get(k) || 0) + 1); }
    const out = [...m].map(([k, n]) => (n > 1 ? `${k} ×${n}` : k));
    for (const c of r.unC || []) out.push(c.fluid ? `${f2(c.n * c.v)} CBM ${c.hb}` : `${c.n} carton ${c.hb}`);
    return out;
  };
  const stacks = (r: any) => { const m = new Map<string, number>(); for (const U of r.Us) for (const q of U.pos) if (q.stack.length) { const k = U.type + ":" + q.stack.map((z: any) => z.hb + ":" + z.H).join("+"); m.set(k, (m.get(k) || 0) + 1); } return m; };
  const base = stacks(plans[0]);
  const diff = (r: any) => { let d = 0; for (const [k, n] of stacks(r)) d += Math.max(0, n - (base.get(k) || 0)); return d; };
  return (
    <div className="mb-4">
      <p className="label mb-2">{plans.length} phương án mix tốt ngang nhau, khác cách chồng; bấm để xem từng cách</p>
      <div role="radiogroup" aria-label="Phương án" className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {plans.map((r, i) => {
          const on = r === cur, l = left(r), nP = r.palTotal - (r.unP || []).length;
          return (
            <button key={i} role="radio" aria-checked={on} onClick={() => onPick(r)}
              className={"rounded-xl border px-3.5 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 " + (on ? "border-ink bg-card shadow-[inset_0_0_0_1px_var(--ink)]" : "border-[var(--field-line)] hover:bg-[color-mix(in_oklab,var(--ink)_5%,transparent)]")}>
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-[15px] font-semibold text-ink">Phương án {i + 1}{i === 0 ? " · tốt nhất" : ""}</span>
                <span className="num text-[13px] text-ink-2">{nP}/{r.palTotal} pallet</span>
              </span>
              <span className="mt-1 block text-[13.5px] leading-snug text-ink-2">{l.length ? <>Thừa: {l.join(", ")}</> : "Xếp đủ hết"}{i > 0 ? ` · đổi ${diff(r)} chồng so với PA 1` : ""}</span>
            </button>);
        })}
      </div>
    </div>);
}
