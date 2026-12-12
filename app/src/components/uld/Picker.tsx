import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Minus, Plus } from "lucide-react";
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
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div>
        <p className="mb-3 text-sm text-muted-foreground">Bấm vào một loại mâm để xem hình dạng contour, rồi điền số lượng.</p>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
          {TYPES.map((t) => { const G0 = sectionSVG(CT[t], 0); const G = { vb: G0.vb, s: G0.s.replace(/<text[^>]*>[^<]*<\/text>/g, "").replace(/stroke-dasharray="5 4"/g, 'opacity="0"').replace(/stroke-width="1.6"/g, 'stroke-width="7"') }; const q = qty(t); return (
            <button key={t} onClick={() => setSel(t)} aria-pressed={sel === t}
              className={cn("relative rounded-xl border bg-[hsl(var(--field))] p-2.5 text-left transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", sel === t && "border-primary ring-2 ring-primary/40")}>
              <svg viewBox={G.vb} className="h-16 w-full" aria-hidden="true" dangerouslySetInnerHTML={{ __html: G.s }} />
              <div className="mt-1 flex items-center justify-between gap-1"><span className="font-display text-[17px] font-semibold">{CT[t].name}</span>
                {q > 0 && <span className="rounded-full bg-primary px-2 text-[12px] font-bold text-primary-foreground mono">×{q}</span>}</div>
              <span className="text-[12px] text-muted-foreground mono">cao {CT[t].top}{CT[t].Y !== 244 ? ` · đế ${CT[t].Y}` : ""}</span>
            </button>); })}
        </div>
        <div className="mt-4 rounded-lg border border-dashed p-3 text-[15px]">
          {total ? <>Đã chọn <b className="mono">{total}</b> mâm: {chosen.map((t) => `${qty(t)} ${CT[t].name}`).join(", ")}</> : <span className="text-muted-foreground">Chưa chọn mâm nào.</span>}
        </div>
      </div>
      <div className="rounded-xl border p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="font-display text-3xl font-semibold">{T.name}</h3><span className="text-sm text-muted-foreground mono">cao {T.top} · đế 318×{T.Y}</span></div>
        <svg viewBox={g.vb} className="my-3 w-full" role="img" aria-label={`Mặt cắt ${T.name}`} dangerouslySetInnerHTML={{ __html: g.s }} />
        <p className="text-[14px] text-muted-foreground">{T.desc} Hình trái: mặt cắt theo cạnh {T.Y}; hình phải: theo cạnh 318.</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="grid gap-1 text-[13px] font-semibold text-muted-foreground">Số mâm {T.name}
            <div className="flex items-center gap-1.5">
              <Button variant="secondary" size="icon" className="h-10 w-10 shrink-0" aria-label="Bớt" onClick={() => upd(sel, "qty", Math.max(0, qty(sel) - 1))}><Minus className="h-4 w-4" /></Button>
              <input className="tbl-in mono text-center text-lg" type="number" min="0" step="1" value={u ? u.qty : 0} aria-label={`Số mâm ${T.name}`} onChange={(e) => upd(sel, "qty", e.target.value)} />
              <Button variant="secondary" size="icon" className="h-10 w-10 shrink-0" aria-label="Thêm" onClick={() => upd(sel, "qty", qty(sel) + 1)}><Plus className="h-4 w-4" /></Button>
            </div></div>
          <label className="grid gap-1 text-[13px] font-semibold text-muted-foreground">Tải tối đa mỗi mâm (kg)<input className="tbl-in mono" type="number" min="0" step="10" value={u ? u.max : T.kg} onChange={(e) => upd(sel, "max", e.target.value)} /></label>
        </div>
        <details className="mt-4 border-t pt-3">
          <summary className="cursor-pointer text-[14px] font-semibold text-primary">Thiết lập chung</summary>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="grid gap-1 text-[13px] font-semibold text-muted-foreground">Cách trần thêm (cm)<input className="tbl-in mono" type="number" min="0" value={S.opt.clr} onChange={(e) => o("clr", +e.target.value)} /></label>
            <label className="grid gap-1 text-[13px] font-semibold text-muted-foreground">Hiệu suất hàng chỉ có Vol (%)<input className="tbl-in mono" type="number" min="30" max="100" value={S.opt.eff} onChange={(e) => o("eff", +e.target.value)} /></label>
            <div className="col-span-2 grid gap-1 text-[13px] font-semibold text-muted-foreground">Kiện tiêu chuẩn để tính chỗ trống (L × W × H)
              <div className="grid grid-cols-3 gap-2">{[0, 1, 2].map((k) => <input key={k} className="tbl-in mono" type="number" aria-label={"LWH"[k]} value={S.opt.std[k]} onChange={(e) => { const std = S.opt.std.slice(); std[k] = +e.target.value; o("std", std); }} />)}</div></div>
          </div>
          <p className="mt-2 text-[13px] text-muted-foreground">Pallet cao từ 120 cm (không chồng đôi được) mà vừa W2 sẽ được ưu tiên đưa vào W2 nếu có chọn W2; tiếp theo ưu tiên mỗi Q7 (và Q7-T) không quá 3 kiện cao từ 120 cm; nếu giữ được vậy mà phải mở thêm mâm thì web vẫn xếp hơn 3 kiện cao vào Q7. Giá gỗ đã tính theo từng dòng hàng. Tải tối đa hiện là số gợi ý, sửa được cho từng loại mâm.</p>
        </details>
      </div>
    </div>
  );
}
