import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Box, Copy, Check } from "lucide-react";
import { elevSVG, topSVG, laneLimit, f1, f2, nf, planText, esc } from "@/lib/draw";
import { dimsOk, type State } from "@/lib/plan";
import { cn } from "@/lib/utils";

const Svg = ({ g, label }: { g: { vb: string; s: string }; label: string }) => <svg viewBox={g.vb} className="block h-auto w-full" role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: g.s }} />;

export function Summary({ r, std }: { r: any; std: number[] }) {
  const placedP = r.Us.reduce((s: number, U: any) => s + U.pos.reduce((a: number, p: any) => a + p.stack.length, 0), 0);
  const placedC = r.Us.reduce((s: number, U: any) => s + U.pos.reduce((a: number, p: any) => a + p.cart.reduce((b: number, c: any) => b + (c.fluid ? 0 : c.n), 0), 0), 0) + (r.fluidN || 0) - r.unC.filter((c: any) => c.fluid).length;
  const kg = r.Us.reduce((s: number, U: any) => s + U.kg, 0);
  const items: [string, string, string][] = [
    [`${r.used}/${r.Us.length}`, "mâm có hàng", ""],
    [`${placedP}/${r.palTotal}`, "pallet đã xếp", placedP < r.palTotal ? "bad" : ""],
    [`${placedC}/${r.ctnTotal}`, "carton / hàng Vol", placedC < r.ctnTotal ? "bad" : ""],
    [String(r.std), `chỗ cho kiện TC ${std.join("×")}`, "ok"],
    [nf(kg), "kg đã xếp", ""],
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map(([v, l, c], i) => (
        <div key={i} className="rise rounded-xl border bg-card px-4 py-3" style={{ animationDelay: `${i * 60}ms` }}>
          <b className={cn("block font-display text-[34px] font-semibold leading-none mono", c === "bad" ? "text-destructive" : c === "ok" ? "text-[hsl(var(--ok))]" : "text-primary")}>{v}</b>
          <span className="text-[13px] text-muted-foreground">{l}</span>
        </div>
      ))}
    </div>
  );
}
export function Warnings({ r }: { r: any }) {
  const w: string[] = [];
  if (!r.Us.length) w.push("Chưa chọn mâm nào.");
  for (const b of r.bad) w.push(`${b.hb}${b.n ? ` (${b.n} kiện)` : ""}: ${b.why}.`);
  const ug: Record<string, { n: number; p: any }> = {};
  for (const p of r.unP) { const k = `${p.hb} ${p.L}×${p.W}×${p.H}`; ug[k] = ug[k] || { n: 0, p }; ug[k].n++; }
  const maxH = Math.max(0, ...r.Us.flatMap((U: any) => U.pos.map((p: any) => p.hmax)));
  for (const k in ug) { const { n, p } = ug[k]; w.push(`Chưa xếp được ${n} pallet ${k}${p.H > maxH ? ` (cao hơn giới hạn contour ${f1(maxH)})` : " (hết chỗ hoặc vượt tải)"}.`); }
  for (const c of r.unC) w.push(`Chưa xếp được ${c.fluid ? f2(c.n * c.v) + " CBM" : c.n + " carton"} ${c.hb} (không còn đủ CBM hoặc chiều cao).`);
  if (r.brk && r.brk.length) w.push(`HB không được tách nhưng không vừa một mâm nên phải chia ra nhiều mâm: ${r.brk.join(", ")}.`);
  if (!w.length) return null;
  return <div className="rounded-xl border border-l-4 border-l-destructive bg-card px-4 py-3"><h3 className="font-semibold">Cần chú ý</h3><ul className="ml-5 mt-1 list-disc text-[15px]">{w.map((x, i) => <li key={i}>{x}</li>)}</ul></div>;
}
export function UldCard({ U, i, col, std, onShow }: { U: any; i: number; col: (h: string) => string; std: number[]; onShow: (i: number) => void }) {
  const free = U.cap - U.pv - U.cv;
  return (
    <section className="rise rounded-xl border bg-card p-4 shadow-sm" style={{ animationDelay: `${Math.min(i, 6) * 70}ms` }} aria-label={U.name}>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="font-display text-2xl font-semibold">{U.name}</h2>
        {U.mbs.map((m: string) => <span key={m} className="rounded-full bg-primary px-2.5 py-0.5 text-[12px] font-semibold text-primary-foreground">{m}</span>)}
        {!U.has && <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[12px] font-semibold text-muted-foreground">Trống</span>}
        <span className="text-[14px] text-muted-foreground">{U.hbs.join(", ")}</span>
        <span className="flex-1" />
        <Button size="sm" variant="secondary" onClick={() => onShow(i)}><Box className="h-4 w-4" />Xem 3D</Button>
      </div>
      <div className="grid gap-3 md:grid-cols-[repeat(auto-fit,minmax(280px,1fr))]">
        <figure className="rounded-lg border bg-[hsl(var(--field))] p-2.5"><figcaption className="mb-1 text-[13px] font-semibold">Nhìn từ trên</figcaption><Svg g={topSVG(U, col)} label="Nhìn từ trên" /></figure>
        {U.y0s.map((_: any, j: number) => <figure key={j} className="rounded-lg border bg-[hsl(var(--field))] p-2.5"><figcaption className="mb-1 text-[13px] font-semibold">Dãy {j + 1} · giới hạn {f1(laneLimit(U, j))}</figcaption><Svg g={elevSVG(U, j, col, std)} label={`Hình chiếu dãy ${j + 1}`} /></figure>)}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-muted-foreground">
        <span>Khối lượng <b className={cn("mono text-foreground", U.kg > U.max && "text-destructive")}>{nf(U.kg)}</b> / {nf(U.max)} kg</span>
        <span>Contour <b className="mono text-foreground">{f2(U.cap)}</b> CBM</span><span>Pallet <b className="mono text-foreground">{f2(U.pv)}</b></span><span>Carton <b className="mono text-foreground">{f2(U.cv)}</b></span>
        <span>CBM còn dư <b className="mono text-[hsl(var(--ok))]">{f2(free)}</b></span><span>Kiện TC <b className="mono text-foreground">{U.std}</b></span>
      </div>
    </section>
  );
}
export function Tables({ r, S, colors }: { r: any; S: State; colors: Record<string, string> }) {
  const [copied, setCopied] = useState(false);
  const hbm = new Map<string, { n: number; mb: string; dims: string[] }>();
  S.rows.forEach((rw) => { const k = (rw.hb || "").trim(); const pc = rw.type === "cbm" && !(+rw.pcs > 0) && +rw.vol > 0 ? 1 : +rw.pcs; if (!k || !(pc > 0)) return; if (!hbm.has(k)) hbm.set(k, { n: 0, mb: rw.mb, dims: [] }); const o = hbm.get(k)!; o.n += pc; o.dims.push(rw.type !== "cbm" && dimsOk(rw) ? `${rw.L}×${rw.W}×${rw.H} ×${rw.pcs}` : `${rw.vol || 0} CBM ×${pc}`); });
  const txt = planText(r);
  const th = "px-2 py-2 text-left text-[12px] font-semibold uppercase tracking-wide text-muted-foreground";
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="rounded-xl border bg-card p-4"><h2 className="mb-2 font-display text-xl font-semibold">CBM từng mâm</h2>
        <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-[14px]"><thead><tr><th className={th}>Mâm</th><th className={th + " text-right"}>Contour</th><th className={th + " text-right"}>Pallet</th><th className={th + " text-right"}>Dư sau pallet</th><th className={th + " text-right"}>Carton</th><th className={th + " text-right"}>Dư cuối</th><th className={th + " text-right"}>Kg</th><th className={th + " text-right"}>TC</th></tr></thead>
          <tbody>{r.Us.map((U: any) => <tr key={U.id} className="border-t"><td className="px-2 py-1.5 font-medium">{U.name}</td>{[U.cap, U.pv, U.cap - U.pv, U.cv, U.cap - U.pv - U.cv].map((v: number, k: number) => <td key={k} className="px-2 text-right mono">{f2(v)}</td>)}<td className="px-2 text-right mono">{nf(U.kg)}</td><td className="px-2 text-right mono">{U.std}</td></tr>)}</tbody></table></div>
        <p className="mt-2 text-[13px] text-muted-foreground">Dung tích contour tính trên đế đã trừ {S.opt.clr} cm cách trần. Carton ưu tiên mâm đã có cùng HB, rồi tới mâm còn nhiều CBM dư nhất; đặt lên đầu chồng còn khe trước, sau đó mới tới ô trống.</p>
      </section>
      <section className="rounded-xl border bg-card p-4"><h2 className="mb-2 font-display text-xl font-semibold">Đối chiếu số kiện theo HB</h2>
        <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-[14px]"><thead><tr><th className={th}>HB</th><th className={th}>MB</th><th className={th + " text-right"}>Kiện</th><th className={th + " text-right"}>Đã xếp</th><th className={th}>Ở mâm</th></tr></thead>
          <tbody>{[...hbm].map(([k, o]) => { let n = 0, cf = 0; const where: string[] = []; for (const U of r.Us) { let c = 0; for (const p of U.pos) { c += p.stack.filter((q: any) => q.hb === k).length; for (const ct of p.cart) if (ct.hb === k) { if (ct.fluid) cf += ct.cbm || 0; else c += ct.n; } } if (c || cf) { n += c; where.push(`${U.name} (${[c ? c : "", cf ? f2(cf) + " CBM" : ""].filter(Boolean).join(" + ")})`); } cf = 0; } if (r.Us.some((U: any) => U.pos.some((p: any) => p.cart.some((ct: any) => ct.hb === k && ct.fluid))) && !r.unC.some((u: any) => u.hb === k && u.fluid)) n += 1;
            return <tr key={k} className="border-t" title={o.dims.join(", ")}><td className="px-2 py-1.5 font-medium"><span className="mr-1.5 inline-block h-3 w-3 rounded-sm align-[-1px]" style={{ background: colors[k] }} />{k}</td><td className="px-2">{o.mb}</td><td className="px-2 text-right mono">{o.n}</td><td className={cn("px-2 text-right mono font-semibold", n === o.n ? "text-[hsl(var(--ok))]" : "text-destructive")}>{n}{n === o.n ? " ✓" : ""}</td><td className="px-2 text-[13px] text-muted-foreground">{where.join(", ")}</td></tr>; })}</tbody></table></div>
      </section>
      <section className="rounded-xl border bg-card p-4 xl:col-span-2">
        <div className="mb-2 flex items-center justify-between gap-2"><h2 className="font-display text-xl font-semibold">Phương án dạng chữ</h2>
          <Button size="sm" variant="secondary" onClick={async () => { try { await navigator.clipboard.writeText(txt); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* blocked */ } }}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? "Đã chép" : "Sao chép"}</Button></div>
        <pre className="max-h-[320px] overflow-auto rounded-lg bg-[hsl(var(--field))] p-3 text-[13px] mono" dangerouslySetInnerHTML={{ __html: esc(txt) }} />
      </section>
    </div>
  );
}
