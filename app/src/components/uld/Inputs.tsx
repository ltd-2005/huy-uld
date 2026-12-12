import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, X as XIcon, ClipboardPaste, RotateCcw, Trash2 } from "lucide-react";
import { CT, TYPES, blank, parse, dimsOk, rowKind, DEMO, type State, type Row } from "@/lib/plan";
import { f2, nf, sectionSVG } from "@/lib/draw";

type P = { S: State; set: (f: (s: State) => State) => void; onDemo: () => void };

export function RowsEditor({ S, set, onDemo }: P) {
  const [paste, setPaste] = useState(""); const [msg, setMsg] = useState(""); const [open, setOpen] = useState(false);
  const upd = (i: number, k: keyof Row, v: any) => set((s) => { const rows = s.rows.slice(); rows[i] = { ...rows[i], [k]: v }; return { ...s, rows }; });
  let pcs = 0, kg = 0, vol = 0, np = 0, nc = 0;
  for (const r of S.rows) { const n = +r.pcs || 0; pcs += n; kg += +r.kg || 0; const dv = r.type !== "cbm" && dimsOk(r) ? (r.L * r.W * r.H * n) / 1e6 : 0; vol += +r.vol || dv; if (rowKind(r) === "pal") np += n; else nc += n; }
  const doPaste = (rep: boolean) => {
    const rs = parse(paste); if (!rs.length) { setMsg("Không đọc được dòng nào."); return; }
    set((s) => ({ ...s, rows: rep || (s.rows.length === 1 && !s.rows[0].hb && !s.rows[0].pcs) ? rs : [...s.rows, ...rs] }));
    setMsg(`Đã thêm ${rs.length} dòng.`); setPaste("");
  };
  const num = (r: Row, i: number, k: keyof Row, w: string, ph?: string, off?: boolean, need?: boolean) => (
    <td className={`px-1 py-1 ${w}`}><input className={"tbl-in mono" + (off ? " opacity-40" : "") + (need ? " !border-[hsl(var(--glow))] ring-1 ring-[hsl(var(--glow)/.45)]" : "")} type="number" step="any" min="0" value={off ? "" : (r[k] as any)} disabled={off} placeholder={off ? "–" : ph} aria-label={String(k)} onChange={(e) => upd(i, k, e.target.value)} /></td>
  );
  return (
    <div>
      <div className="overflow-x-auto -mx-1">
        <table className="w-full min-w-[1220px] text-[15px]">
          <thead><tr className="text-left text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
            <th className="w-7 px-1 py-2 text-right">#</th><th className="px-1">HB</th><th className="px-1">MB</th><th className="px-1 text-right">PCS</th><th className="px-1 text-right">Weight kg</th><th className="px-1 text-right">Vol. CBM</th><th className="px-1 text-right">L</th><th className="px-1 text-right">W</th><th className="px-1 text-right">H</th><th className="px-1">Loại</th><th className="px-1" title="Giá gỗ kê dưới chồng hàng">Giá</th><th className="px-1" title="Không tách: mọi kiện của HB đi chung một mâm. Được tách: xếp mix thoải mái">Tách HB</th><th className="px-1 text-center" title="Không cho chồng hàng lên trên">Không chồng</th><th className="w-9"></th>
          </tr></thead>
          <tbody>
            {S.rows.map((r, i) => (
              <tr key={i} className="border-t border-border/70">
                <td className="px-1 text-right text-[12px] text-muted-foreground mono">{i + 1}</td>
                <td className="px-1 py-1"><input className="tbl-in font-medium" value={r.hb} aria-label="HB" onChange={(e) => upd(i, "hb", e.target.value)} /></td>
                <td className="px-1 py-1 w-[86px]"><input className="tbl-in" value={r.mb} aria-label="MB" onChange={(e) => upd(i, "mb", e.target.value)} /></td>
                {num(r, i, "pcs", "w-[72px]")}{num(r, i, "kg", "w-[100px]")}
                {num(r, i, "vol", "w-[96px]", r.type === "cbm" ? "nhập CBM" : dimsOk(r) ? f2((r.L * r.W * r.H * (+r.pcs || 0)) / 1e6) : "", false, r.type === "cbm" && !(+r.vol > 0))}
                {num(r, i, "L", "w-[80px]", "", r.type === "cbm")}{num(r, i, "W", "w-[80px]", "", r.type === "cbm")}{num(r, i, "H", "w-[80px]", "", r.type === "cbm")}
                <td className="px-1 py-1 w-[150px]"><select className="tbl-in" value={r.type} aria-label="Loại" onChange={(e) => upd(i, "type", e.target.value)}><option value="auto">Tự động</option><option value="pal">Pallet</option><option value="ctn">Carton</option><option value="cbm">CTN theo CBM</option></select></td>
                <td className="px-1 py-1 w-[124px]"><select className="tbl-in" value={r.skid ?? "8"} aria-label="Giá gỗ" onChange={(e) => upd(i, "skid", e.target.value)}><option value="8">Giá gỗ 8</option><option value="15">Giá gỗ 15</option><option value="0">Không giá</option></select></td>
                <td className="px-1 py-1 w-[140px]"><select className="tbl-in" value={r.split ? "1" : "0"} aria-label="Tách HB" onChange={(e) => { const v = e.target.value === "1"; const hb = r.hb.trim(); set((s) => ({ ...s, rows: s.rows.map((x, k) => (k === i || (hb && x.hb.trim() === hb) ? { ...x, split: v } : x)) })); }}><option value="0">Không tách</option><option value="1">Được tách</option></select></td>
                <td className="px-1 text-center"><Checkbox checked={r.ns} onCheckedChange={(v) => upd(i, "ns", !!v)} aria-label="Không chồng" className="h-5 w-5" /></td>
                <td className="px-1"><Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-destructive" aria-label="Xóa dòng" onClick={() => set((s) => { const rows = s.rows.filter((_, k) => k !== i); return { ...s, rows: rows.length ? rows : [blank()] }; })}><XIcon className="h-4 w-4" /></Button></td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr className="border-t-2 border-border text-[14px] font-semibold">
            <td></td><td colSpan={2} className="px-1 py-2 text-muted-foreground">Tổng</td><td className="px-2 text-right mono">{nf(pcs)}</td><td className="px-2 text-right mono">{nf(kg)}</td><td className="px-2 text-right mono">{f2(vol)}</td><td colSpan={8} className="px-2 text-muted-foreground font-normal">{np} pallet, {nc} carton</td>
          </tr></tfoot>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => set((s) => ({ ...s, rows: [...s.rows, blank()] }))}><Plus className="h-4 w-4" />Thêm dòng</Button>
        <Button variant="secondary" onClick={() => setOpen((o) => !o)} aria-expanded={open}><ClipboardPaste className="h-4 w-4" />Dán từ Excel</Button>
        <Button variant="ghost" onClick={onDemo}><RotateCcw className="h-4 w-4" />Nạp ví dụ</Button>
        <Button variant="ghost" onClick={() => set((s) => ({ ...s, rows: [blank()] }))}><Trash2 className="h-4 w-4" />Xóa hết</Button>
      </div>
      {open && (
        <div className="mt-3 rounded-lg border border-dashed border-border p-3">
          <p className="mb-2 text-sm text-muted-foreground">Mỗi dòng một HB, cột theo thứ tự: HB, PCS, Weight, Vol, L, W, H, MB (MB không bắt buộc). Cách nhau bằng Tab, dấu chấm phẩy hoặc khoảng trắng; kích thước gõ 120x100x69 cũng được.</p>
          <Textarea value={paste} onChange={(e) => setPaste(e.target.value)} className="min-h-[110px] mono text-sm" placeholder={"HB1\t7\t1260\t5.8\t120\t100\t69\tMB1\nHB8\t2\t30\t0.15\t49x39x40\tMB3"} />
          <div className="mt-2 flex flex-wrap items-center gap-2"><Button size="sm" onClick={() => doPaste(false)}>Thêm vào bảng</Button><Button size="sm" variant="secondary" onClick={() => doPaste(true)}>Thay toàn bộ bảng</Button><span className="text-sm text-muted-foreground">{msg}</span></div>
        </div>
      )}
      <p className="mt-3 text-sm text-muted-foreground">Loại "Tự động": có kích thước và cạnh dài từ 80 cm là pallet, còn lại là carton. Chọn Loại "CTN theo CBM" thì chỉ cần nhập Vol (PCS và Weight không bắt buộc), web xếp phần CBM đó vào chỗ trống còn dư của các mâm. Cột Giá: chiều cao giá gỗ (8 hoặc 15 cm) được cộng vào chồng, kê dưới kiện nằm dưới cùng; chọn Không giá cho kiện không cần kê. Cột Tách HB: "Không tách" thì mọi kiện của HB đó đi chung một mâm; "Được tách" thì kiện của HB được chia ra nhiều mâm và xếp mix thoải mái. MB chỉ để ghi chú, không ràng buộc cách xếp.</p>
    </div>
  );
}

export function UldEditor({ S, set }: Omit<P, "onDemo">) {
  const u = (i: number, k: string, v: any) => set((s) => { const ulds = s.ulds.slice(); ulds[i] = { ...ulds[i], [k]: v }; if (k === "type") ulds[i].max = CT[v].kg; return { ...s, ulds }; });
  const o = (k: string, v: any) => set((s) => ({ ...s, opt: { ...s.opt, [k]: v } }));
  const total = S.ulds.reduce((a, x) => a + (+x.qty || 0), 0);
  return (
    <div className="space-y-5">
      <div>
        <div className="grid grid-cols-[minmax(0,1.3fr)_80px_minmax(0,1fr)_36px] gap-2 pb-1 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground"><span>Contour</span><span>Số mâm</span><span>Tải tối đa kg</span><span></span></div>
        {S.ulds.map((x, i) => (
          <div key={i} className="mb-2 grid grid-cols-[minmax(0,1.3fr)_80px_minmax(0,1fr)_36px] items-center gap-2">
            <select className="tbl-in" value={x.type} aria-label="Contour" onChange={(e) => u(i, "type", e.target.value)}>{TYPES.map((t) => <option key={t} value={t}>{CT[t].name}</option>)}</select>
            <input className="tbl-in mono" type="number" min="0" step="1" value={x.qty} aria-label="Số mâm" onChange={(e) => u(i, "qty", e.target.value)} />
            <input className="tbl-in mono" type="number" min="0" step="10" value={x.max} aria-label="Tải tối đa" onChange={(e) => u(i, "max", e.target.value)} />
            <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-destructive" aria-label="Xóa" onClick={() => set((s) => ({ ...s, ulds: s.ulds.filter((_, k) => k !== i) }))}><XIcon className="h-4 w-4" /></Button>
          </div>
        ))}
        <div className="flex items-center justify-between"><Button variant="secondary" size="sm" onClick={() => set((s) => ({ ...s, ulds: [...s.ulds, { type: "Q6", qty: 1, max: 6800 }] }))}><Plus className="h-4 w-4" />Thêm loại mâm</Button><span className="text-sm text-muted-foreground">Tổng {total} mâm</span></div>
      </div>
      <div className="grid grid-cols-2 gap-3 border-t pt-4">
        <label className="grid gap-1 text-[13px] font-semibold text-muted-foreground">Cách trần thêm (cm)<input className="tbl-in mono" type="number" min="0" value={S.opt.clr} onChange={(e) => o("clr", +e.target.value)} /></label>
        <label className="grid gap-1 text-[13px] font-semibold text-muted-foreground">Hiệu suất hàng chỉ có Vol (%)<input className="tbl-in mono" type="number" min="30" max="100" value={S.opt.eff} onChange={(e) => o("eff", +e.target.value)} /></label>
        <div className="col-span-2 grid gap-1 text-[13px] font-semibold text-muted-foreground">Kiện tiêu chuẩn để tính chỗ trống (L × W × H)
          <div className="grid grid-cols-3 gap-2">{[0, 1, 2].map((k) => <input key={k} className="tbl-in mono" type="number" aria-label={"LWH"[k]} value={S.opt.std[k]} onChange={(e) => { const std = S.opt.std.slice(); std[k] = +e.target.value; o("std", std); }} />)}</div></div>
        <label className="col-span-2 flex items-center gap-3 text-[15px]"><Checkbox checked={S.opt.oneMB} onCheckedChange={(v) => o("oneMB", !!v)} className="h-5 w-5" />Mỗi mâm chỉ chứa một MB</label>
      </div>
      <p className="text-sm text-muted-foreground">Chiều cao giá gỗ đã tính theo từng dòng ở bảng hàng; ô Cách trần thêm chỉ dùng khi muốn chừa thêm khoảng trống. Kiện tiêu chuẩn tính trên giá 8. Tải tối đa mặc định 6.800 kg (main deck) và 4.600 kg (W2) chỉ là gợi ý, chỉnh theo máy bay và vị trí thực tế.</p>
    </div>
  );
}

export function Contours({ S }: { S: State }) {
  const used = [...new Set(S.ulds.map((u) => u.type))]; const all = [...used, ...TYPES.filter((t) => !used.includes(t))];
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {all.map((t) => { const T = CT[t]; const g = sectionSVG(T, S.opt.clr || 0); return (
        <figure key={t} className="rounded-lg border bg-[hsl(var(--field))] p-3">
          <figcaption className="mb-1 flex items-center gap-2 font-display text-lg font-semibold">{T.name}{used.includes(t) && <span className="rounded-full bg-accent px-2 text-xs font-medium text-accent-foreground">đang dùng</span>}</figcaption>
          <svg viewBox={g.vb} className="w-full" role="img" aria-label={`Mặt cắt ${T.name}`} dangerouslySetInnerHTML={{ __html: g.s }} />
          <p className="mt-1 text-[13px] text-muted-foreground">{T.desc} Đường đứt đỏ là giới hạn sau khi chừa {S.opt.clr} cm.</p>
        </figure>); })}
    </div>
  );
}
export { DEMO };
