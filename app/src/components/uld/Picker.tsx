import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Stepper } from "@/components/uld/db";
import { CT, TYPES, type State } from "@/lib/plan";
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
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-line pb-1.5"><h2 className="text-[13px] font-semibold text-ink-2">Loại mâm<span className="font-normal text-mut"> · {total ? `đã chọn ${total}` : "chưa chọn"}</span></h2></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-3">
          {TYPES.map((t) => { const G0 = sectionSVG(CT[t], 0); const G = { vb: G0.vb, s: G0.s.replace(/<text[^>]*>[^<]*<\/text>/g, "").replace(/stroke-dasharray="5 4"/g, 'opacity="0"').replace(/stroke-width="1.6"/g, 'stroke-width="6"') }; const q = qty(t); return (
            <button key={t} onClick={() => setSel(t)} aria-pressed={sel === t}
              className={cn("card press p-3 text-left", sel === t && "!border-acc bg-acc-soft !shadow-none")}>
              <svg viewBox={G.vb} className="h-14 w-full" aria-hidden="true" dangerouslySetInnerHTML={{ __html: G.s }} />
              <div className="mt-2 flex items-center justify-between gap-1"><span className="display text-[15px] font-semibold">{CT[t].name}</span>
                {q > 0 && <span className="num rounded-full bg-ink px-2 text-[12px] font-semibold text-bg">×{q}</span>}</div>
              <span className="num text-[12px] text-mut">cao {CT[t].top} · {CT[t].kg.toLocaleString("vi-VN")} kg{CT[t].Y !== 244 ? ` · đế ${CT[t].Y}` : ""}</span>
            </button>); })}
        </div>
        <p className="mt-4 text-[13.5px] text-ink-2">{total ? <>Sẽ dùng <b className="num font-semibold text-ink">{total}</b> mâm: {chosen.map((t) => `${qty(t)} ${CT[t].name}`).join(" · ")}.</> : <span className="text-mut">Chưa chọn mâm nào. Bấm một loại rồi tăng số lượng.</span>}</p>
      </div>
      <div className="card self-start p-5 lg:sticky lg:top-20">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="display text-[24px] font-semibold leading-none">{T.name}</h3><span className="num text-[12.5px] text-mut">cao {T.top} · đế 318×{T.Y}</span></div>
        <svg viewBox={g.vb} className="my-4 w-full" role="img" aria-label={`Mặt cắt ${T.name}`} dangerouslySetInnerHTML={{ __html: g.s }} />
        <p className="text-[13px] text-ink-2">{T.desc} Hình trái là mặt cắt theo cạnh {T.Y}, hình phải theo cạnh 318.</p>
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
            <p className="mt-3 text-[12px] text-mut">Pallet cao từ 120 cm mà vừa W2 được ưu tiên đưa vào W2. Sau đó ưu tiên mỗi Q7 (và Q7-T) không quá 3 kiện cao, trừ khi phải mở thêm mâm. Giá gỗ tính theo từng dòng hàng.</p>
          </div>}
        </div>
      </div>
    </div>
  );
}
