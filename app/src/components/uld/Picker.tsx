import { useState } from "react";
import { ChevronDown, RotateCcw, Ship } from "lucide-react";
import { Stepper } from "@/components/uld/db";
import { CT, TYPES, TEMPLATES, contourCBM, cargoTotals, type State } from "@/lib/plan";
import { sectionSVG } from "@/lib/draw";
import { cn } from "@/lib/utils";

type P = { S: State; set: (f: (s: State) => State) => void };

export function UldPicker({ S, set }: P) {
  const [sel, setSel] = useState<string>(() => (S.ulds.find((u) => +u.qty > 0)?.type) || "MDNH");
  const get = (t: string) => S.ulds.find((u) => u.type === t);
  const qty = (t: string) => +(get(t)?.qty || 0);
  const upd = (t: string, k: "qty" | "max", v: any) => set((s) => {
    const ulds = s.ulds.slice(); const i = ulds.findIndex((u) => u.type === t);
    if (i < 0) ulds.push({ type: t, qty: 0, max: CT[t].kg, [k]: v } as any); else ulds[i] = { ...ulds[i], [k]: v };
    return { ...s, ulds };
  });
  const o = (k: string, v: any) => set((s) => ({ ...s, opt: { ...s.opt, [k]: v } }));
  const T = CT[sel]; const g = sectionSVG(T, S.opt.clr || 0); const u = get(sel);
  const chosen = TYPES.filter((t) => qty(t) > 0);
  const total = chosen.reduce((a, t) => a + qty(t), 0);
  const [more, setMore] = useState(false);
  const apply = (q: Record<string, number>) => set((s) => ({ ...s, ulds: TYPES.map((t) => ({ type: t, qty: q[t] || 0, max: CT[t].kg })) }));
  const isTpl = (q: Record<string, number>) => TYPES.every((t) => qty(t) === (q[t] || 0));
  const clr = S.opt.clr || 0;
  const cap = chosen.reduce((a, t) => a + qty(t) * contourCBM(t, clr), 0);
  const capKg = chosen.reduce((a, t) => a + qty(t) * (+(get(t)?.max ?? CT[t].kg) || 0), 0);
  const cg = cargoTotals(S.rows);
  // kiện "Không chồng" và pallet cao >=120 vừa W2 (cao 163) được ưu tiên vào W2
  const w2On = S.ulds.some((u) => (u.type === "W2" || u.type === "W2S") && +u.qty > 0);
  const toW2 = S.rows.reduce((a, r) => { const H = +r.H || 0, sk = r.skid === "" || r.skid == null ? 8 : +r.skid || 0, n = +r.pcs || 0; if (!n || !H || r.type === "cbm" || r.type === "ctn" || (r.type !== "pal" && Math.max(+r.L || 0, +r.W || 0) < 80)) return a; if (H + sk > 163 - (S.opt.clr || 0)) return a; if (r.ns) a.ns += n; else if (H >= 120) a.tall += n; return a; }, { ns: 0, tall: 0 });
  const f2 = (v: number) => v.toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const fill = cap ? cg.cbm / cap : 0;
  const hint = !total ? "" : cg.cbm > cap ? "Hàng nhiều hơn dung tích các mâm đã chọn, chắc chắn thiếu chỗ." : fill > 0.8 ? "Hàng chiếm trên 80% dung tích, dễ bị thiếu chỗ vì khó xếp kín." : capKg && cg.kg > capKg ? "Hàng nặng hơn tổng tải các mâm, sẽ thiếu tải." : "";
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="label mr-1">Mẫu nhanh</span>
          {TEMPLATES.map((tp) => { const n = Object.values(tp.q).reduce((a, b) => a + b, 0), on = isTpl(tp.q); return (
            <button key={tp.name} type="button" onClick={() => apply(tp.q)} aria-pressed={on} title={TYPES.filter((t) => tp.q[t]).map((t) => `${tp.q[t]} ${CT[t].name}`).join(" · ")}
              className={cn("btn btn-line", on && "!border-ink bg-hover font-semibold")}><Ship />{tp.name}<span className="num text-mut">{n}</span></button>); })}
          <button type="button" className="btn btn-ghost" onClick={() => apply({})} disabled={!total}><RotateCcw />Đặt lại mâm</button>
        </div>
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-line pb-1.5"><h2 className="text-[13px] font-semibold text-ink-2">Loại mâm<span className="font-normal text-mut"> · {total ? `đã chọn ${total}` : "chưa chọn"}</span></h2></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-3">
          {TYPES.map((t) => { const G0 = sectionSVG(CT[t], 0); const G = { vb: G0.vb, s: G0.s.replace(/<text[^>]*>[^<]*<\/text>/g, "").replace(/stroke-dasharray="5 4"/g, 'opacity="0"').replace(/stroke-width="1.6"/g, 'stroke-width="6"') }; const q = qty(t); return (
            <div key={t} className={cn("card flex flex-col p-3", sel === t && "!border-acc bg-acc-soft !shadow-none", q > 0 && sel !== t && "!border-[var(--line-strong)]")}>
              <button type="button" onClick={() => setSel(t)} aria-pressed={sel === t} aria-label={`Xem ${CT[t].name}`} className="press -m-1 rounded-lg p-1 text-left">
                <svg viewBox={G.vb} className="h-14 w-full" aria-hidden="true" dangerouslySetInnerHTML={{ __html: G.s }} />
                <span className="mt-2 block display text-[15px] font-semibold">{CT[t].name}</span>
                <span className="num block text-[12px] text-mut">cao {CT[t].top} · {CT[t].kg.toLocaleString("vi-VN")} kg{CT[t].Y !== 244 ? ` · đế ${CT[t].Y}` : ""}</span>
              </button>
              <div className="mt-2.5 flex items-center justify-between rounded-lg border border-[var(--field-line)] bg-surface">
                <button type="button" className="press px-2.5 py-1 text-[16px] text-ink-2 hover:bg-hover disabled:opacity-40" aria-label={`Bớt 1 ${CT[t].name}`} disabled={!q} onClick={() => upd(t, "qty", Math.max(0, q - 1))}>−</button>
                <input className="num w-10 bg-transparent py-1 text-center text-[15px] font-semibold outline-none" type="text" inputMode="numeric" placeholder="0" value={q ? String(q) : ""} aria-label={`Số mâm ${CT[t].name}`}
                  onFocus={(e) => { setSel(t); e.currentTarget.select(); }} onClick={(e) => e.currentTarget.select()} onChange={(e) => upd(t, "qty", Math.max(0, Math.min(99, parseInt(e.target.value.replace(/\D/g, "") || "0", 10))))} />
                <button type="button" className="press px-2.5 py-1 text-[16px] text-ink-2 hover:bg-hover" aria-label={`Thêm 1 ${CT[t].name}`} onClick={() => { upd(t, "qty", q + 1); setSel(t); }}>+</button>
              </div>
            </div>); })}
        </div>
        {total > 0 && cg.cbm > 0 && <div className="mt-4 rounded-xl border border-line p-3.5">
          <div className="flex items-baseline justify-between gap-2 text-[13.5px]"><span className="text-ink-2">Hàng so với dung tích mâm</span><span className="num font-semibold text-ink">{f2(cg.cbm)} / {f2(cap)} CBM</span></div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sunken"><div className={cn("h-full rounded-full", fill > 1 ? "bg-pen" : fill > 0.8 ? "bg-[#c98a12]" : "bg-good")} style={{ width: `${Math.min(100, fill * 100)}%` }} /></div>
          {cg.kg > 0 && <div className="mt-2 flex items-baseline justify-between gap-2 text-[13px] text-ink-2"><span>Tải</span><span className="num">{cg.kg.toLocaleString("vi-VN")} / {capKg.toLocaleString("vi-VN")} kg</span></div>}
          {hint && <p className="mt-2 text-[13px] text-pen">{hint}</p>}
        </div>}
        <p className="mt-4 text-[13.5px] text-ink-2">{total ? <>Sẽ dùng <b className="num font-semibold text-ink">{total}</b> mâm: {chosen.map((t) => `${qty(t)} ${CT[t].name}`).join(" · ")}.</> : <span className="text-mut">Chưa chọn mâm nào. Bấm một loại rồi tăng số lượng.</span>}</p>
        {w2On && (toW2.ns > 0 || toW2.tall > 0) && <p className="mt-1 text-[13.5px] text-ink-2">Ưu tiên xếp vào W2: {[toW2.ns && `${toW2.ns} kiện Không chồng`, toW2.tall && `${toW2.tall} pallet cao từ 120`].filter(Boolean).join(" và ")} (vừa chiều cao W2).</p>}
      </div>
      <div className="card self-start p-5 lg:sticky lg:top-20">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="display text-[24px] font-semibold leading-none">{T.name}</h3><span className="num text-[12.5px] text-mut">cao {T.top} · đế 318×{T.Y}</span></div>
        <svg viewBox={g.vb} className="my-4 w-full" role="img" aria-label={`Mặt cắt ${T.name}`} dangerouslySetInnerHTML={{ __html: g.s }} />
        <p className="text-[13px] text-ink-2">{T.desc} Hình vẽ đúng tỉ lệ: trái là nhìn dọc cạnh {T.Y}, phải là nhìn dọc cạnh 318 (viền là chỗ cao nhất, nét chấm là mép thấp nếu có).</p>
        <div className="mt-5 grid grid-cols-2 gap-4">
          <div><span className="label mb-1 block">Số mâm</span><Stepper value={qty(sel)} onChange={(v) => upd(sel, "qty", v)} label={`Số mâm ${T.name}`} /></div>
          <label className="block"><span className="label mb-1 block">Tải tối đa mỗi mâm (kg)</span><input className="field num" type="number" min="0" step="10" value={u ? u.max : T.kg} onChange={(e) => upd(sel, "max", e.target.value)} /></label>
        </div>
        <div className="mt-6">
          <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more} className="flex w-full items-center gap-1.5 border-b border-line pb-1.5 text-[13px] font-semibold text-ink-2 hover:text-ink">
            <ChevronDown size={15} className={cn("text-mut", !more && "-rotate-90")} />Thiết lập chung</button>
          {more && <div className="rise pt-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><span className="label mb-1 block">Cách trần thêm (cm)</span><input className="field num" type="number" min="0" value={S.opt.clr} onChange={(e) => o("clr", +e.target.value)} /></label>
              <label className="block"><span className="label mb-1 block">Hiệu suất hàng CBM (%)</span><input className="field num" type="number" min="30" max="100" value={S.opt.eff} onChange={(e) => o("eff", +e.target.value)} /></label>
              <div className="col-span-2"><span className="label mb-1 block">Kiện chuẩn để tính chỗ trống (L × W × H)</span>
                <div className="grid grid-cols-3 gap-2">{[0, 1, 2].map((k) => <input key={k} className="field num" type="number" aria-label={"LWH"[k]} value={S.opt.std[k]} onChange={(e) => { const std = S.opt.std.slice(); std[k] = +e.target.value; o("std", std); }} />)}</div></div>
            </div>
            <p className="mt-3 text-[12px] text-mut">Pallet cao từ 120 cm và kiện Không chồng mà vừa W2 được ưu tiên đưa vào W2. Sau đó ưu tiên mỗi Q7 (và Q7-T) không quá 3 kiện cao, trừ khi phải mở thêm mâm. Giá gỗ tính theo từng dòng hàng.</p>
          </div>}
        </div>
      </div>
    </div>
  );
}
