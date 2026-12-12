import { useState } from "react";
import { RollingText } from "@/components/uld/db";
import { Box, Copy, Check, AlertCircle } from "lucide-react";
import { deckItems, elevSVG, topSVG, laneLimit, f1, f2, nf, planText, esc } from "@/lib/draw";
import { dimsOk, type State } from "@/lib/plan";
import { cn } from "@/lib/utils";

const Svg = ({ g, label }: { g: { vb: string; s: string }; label: string }) => <svg viewBox={g.vb} className="block h-auto w-full" role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: g.s }} />;

export function Summary({ r, std }: { r: any; std: number[] }) {
  const placedP = r.Us.reduce((s: number, U: any) => s + U.pos.reduce((a: number, p: any) => a + p.stack.length, 0) + deckItems(U).length, 0);
  const placedC = r.Us.reduce((s: number, U: any) => s + U.pos.reduce((a: number, p: any) => a + p.cart.reduce((b: number, c: any) => b + (c.fluid ? 0 : c.n), 0), 0), 0) + (r.fluidN || 0) - r.unC.filter((c: any) => c.fluid).length;
  const kg = r.Us.reduce((s: number, U: any) => s + U.kg, 0);
  const items: [string, string, string][] = [
    [`${r.used}/${r.Us.length}`, "Mâm có hàng", ""],
    [`${placedP}/${r.palTotal}`, "Pallet đã xếp", placedP < r.palTotal ? "bad" : ""],
    [`${placedC}/${r.ctnTotal}`, "Carton, hàng CBM", placedC < r.ctnTotal ? "bad" : ""],
    [String(r.std), `Chỗ kiện ${std.join("×")}`, "ok"],
    [nf(kg), "Kg đã xếp", ""],
  ];
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3 lg:grid-cols-5 [&>*:last-child]:col-span-2 lg:[&>*:last-child]:col-span-1">
      {items.map(([v, l, c], i) => (
        <div key={i} className="bg-surface px-5 py-4">
          <div className="label">{l}</div>
          <RollingText text={v} className={cn("mt-1 block text-[26px] font-semibold leading-tight", c === "bad" ? "text-pen" : c === "ok" ? "text-good" : "text-ink")} />
        </div>
      ))}
    </div>
  );
}
export function Warnings({ r }: { r: any }) {
  const w: string[] = [];
  if (!r.Us.length) w.push("Chưa chọn mâm nào.");
  for (const b of r.bad) w.push(`${b.hb}${b.n ? ` (${b.n} kiện)` : ""}: ${b.why}.`);
  if (r.brk && r.brk.length) w.push(`HB không được tách nhưng không vừa một mâm nên phải chia ra nhiều mâm: ${r.brk.join(", ")}.`);
  const why: any[] = r.why || [];
  if (!w.length && !why.length) return null;
  const tag: Record<string, [string, string]> = { kg: ["Thiếu tải", "bg-pen text-white"], space: ["Thiếu chỗ", "bg-ink text-bg"], mix: ["Lệch mâm", "border border-pen text-pen"] };
  return (
    <div className="rise mt-4 rounded-xl bg-pen-soft px-4 py-3 text-[13.5px] text-pen">
      <div className="mb-1.5 flex items-center gap-2 font-semibold"><AlertCircle size={15} />Cần chú ý</div>
      {why.length > 0 && <ul className="mb-1 space-y-2.5">{why.map((x, i) => (
        <li key={i} className="rounded-lg bg-surface/70 px-3 py-2 text-ink">
          <div className="flex flex-wrap items-center gap-1.5 font-medium">{x.title}{[...new Set(x.R.map((y: any) => y.k))].map((k: any) => <span key={k} className={cn("rounded-full px-2 py-[1px] text-[11px] font-semibold", tag[k][1])}>{tag[k][0]}</span>)}</div>
          <ul className="mt-1 ml-5 list-disc space-y-0.5 text-[13px] text-ink-2">{x.R.map((y: any, k: number) => <li key={k}>{y.t}</li>)}</ul>
        </li>))}</ul>}
      {w.length > 0 && <ul className="ml-6 list-disc space-y-0.5">{w.map((x, i) => <li key={i}>{x}</li>)}</ul>}
    </div>
  );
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
      <div className="grid gap-3 md:grid-cols-[repeat(auto-fit,minmax(280px,1fr))]">
        <figure className="rounded-xl bg-sunken p-3"><figcaption className="label mb-1.5">Nhìn từ trên</figcaption><Svg g={topSVG(U, col)} label="Nhìn từ trên" /></figure>
        {U.y0s.map((_: any, j: number) => <figure key={j} className="rounded-xl bg-sunken p-3"><figcaption className="label mb-1.5">Dãy {j + 1} · cao tối đa <span className="num">{f1(laneLimit(U, j))}</span>{(U.decks || []).filter((d: any) => d.j === j).map((d: any) => <span key={d.y0} className="text-acc"> · tầng xoay tới <span className="num">{f1(d.c)}</span></span>)}</figcaption><Svg g={elevSVG(U, j, col, std)} label={`Hình chiếu dãy ${j + 1}`} /></figure>)}
      </div>
      <p className="mt-3 text-[13px] text-mut">
        Tải <b className={cn("num font-semibold", U.kg > U.max ? "text-pen" : "text-ink")}>{nf(U.kg)}</b> / <span className="num">{nf(U.max)}</span> kg · Contour <b className="num font-semibold text-ink">{f2(U.cap)}</b> CBM · Pallet <b className="num font-semibold text-ink">{f2(U.pv)}</b> · Carton <b className="num font-semibold text-ink">{f2(U.cv)}</b> · còn dư <b className="num font-semibold text-good">{f2(free)}</b> CBM · <b className="num font-semibold text-ink">{U.std}</b> chỗ kiện chuẩn{(U.decks || []).map((d: any) => <span key={d.j + '-' + d.y0}> · Dãy {d.j + 1} có tầng xoay ngang <b className="num font-semibold text-ink">{d.slots.flat().length}</b> kiện (đặt {d.a}×{d.b}, cách mép {f1(d.y0)} cm, trần ở đó {f1(d.c)})</span>)}
      </p>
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
        <p className="mt-3 text-[12px] text-mut">Dung tích contour tính trên đế đã trừ {S.opt.clr} cm cách trần. Carton ưu tiên mâm đã có cùng HB, rồi tới mâm còn nhiều CBM dư nhất; đặt lên đầu chồng còn khe trước, sau đó mới tới ô trống.</p>
      </section>
      <section className="card p-4"><h3 className="display mb-3 text-[17px] font-semibold">Số kiện theo HB</h3>
        <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-[14px]"><thead><tr><th className={th}>HB</th><th className={th}>MB</th><th className={th + " text-right"}>Kiện</th><th className={th + " text-right"}>Đã xếp</th><th className={th}>Ở mâm</th></tr></thead>
          <tbody>{[...hbm].map(([k, o]) => { let n = 0, cf = 0; const where: string[] = []; for (const U of r.Us) { let c = 0; c += deckItems(U).filter((q: any) => q.hb === k).length; for (const p of U.pos) { c += p.stack.filter((q: any) => q.hb === k).length; for (const ct of p.cart) if (ct.hb === k) { if (ct.fluid) cf += ct.cbm || 0; else c += ct.n; } } if (c || cf) { n += c; where.push(`${U.name} (${[c ? c : "", cf ? f2(cf) + " CBM" : ""].filter(Boolean).join(" + ")})`); } cf = 0; } if (r.Us.some((U: any) => U.pos.some((p: any) => p.cart.some((ct: any) => ct.hb === k && ct.fluid))) && !r.unC.some((u: any) => u.hb === k && u.fluid)) n += 1;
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
