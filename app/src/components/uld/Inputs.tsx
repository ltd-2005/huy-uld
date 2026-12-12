import { useState } from "react";
import { Plus, X as XIcon, ClipboardPaste, RotateCcw } from "lucide-react";
import { blank, parse, dimsOk, rowKind, type State, type Row } from "@/lib/plan";
import { f2, nf } from "@/lib/draw";
import { Tick, ConfirmButton } from "@/components/uld/db";
import { cn } from "@/lib/utils";

type P = { S: State; set: (f: (s: State) => State) => void; onDemo: () => void };

export function RowsEditor({ S, set, onDemo }: P) {
  const [paste, setPaste] = useState(""); const [msg, setMsg] = useState(""); const [open, setOpen] = useState(false);
  const upd = (i: number, k: keyof Row, v: any) => set((s) => { const rows = s.rows.slice(); rows[i] = { ...rows[i], [k]: v }; return { ...s, rows }; });
  let pcs = 0, kg = 0, vol = 0, np = 0, nc = 0;
  for (const r of S.rows) { const n = +r.pcs || 0; pcs += n; kg += +r.kg || 0; const dv = r.type !== "cbm" && dimsOk(r) ? (r.L * r.W * r.H * n) / 1e6 : 0; vol += +r.vol || dv; if (rowKind(r) === "pal") np += n; else nc += n; }
  const doPaste = (rep: boolean) => {
    const rs = parse(paste); if (!rs.length) { setMsg("Không đọc được dòng nào. Kiểm tra lại thứ tự cột nhé."); return; }
    set((s) => ({ ...s, rows: rep || (s.rows.length === 1 && !s.rows[0].hb && !s.rows[0].pcs) ? rs : [...s.rows, ...rs] }));
    setMsg(`Đã thêm ${rs.length} dòng.`); setPaste("");
  };
  const num = (r: Row, i: number, k: keyof Row, w: string, ph?: string, off?: boolean, need?: boolean) => (
    <td className={cn("px-1 py-1", w)}><input className={cn("tbl-in", off && "opacity-40", need && "need")} type="number" step="any" min="0" value={off ? "" : (r[k] as any)} disabled={off} placeholder={off ? "–" : ph} aria-label={String(k)} onChange={(e) => upd(i, k, e.target.value)} /></td>
  );
  const th = "label px-1 pb-2 pt-3 font-semibold";
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button className="btn btn-line" onClick={() => set((s) => ({ ...s, rows: [...s.rows, blank()] }))}><Plus />Thêm dòng</button>
        <button className={cn("btn btn-line", open && "bg-hover")} onClick={() => setOpen((o) => !o)} aria-expanded={open}><ClipboardPaste />Dán từ Excel</button>
        <span className="flex-1" />
        <button className="btn btn-ghost" onClick={onDemo}><RotateCcw />Nạp ví dụ</button>
        <ConfirmButton onConfirm={() => set((s) => ({ ...s, rows: [blank()] }))}>Xóa hết</ConfirmButton>
      </div>
      {open && (
        <div className="card rise mb-4 p-4">
          <p className="mb-2 text-[13px] text-ink-2">Mỗi dòng một HB, cột theo thứ tự HB, PCS, Weight, Vol, L, W, H, MB (MB có thể bỏ). Cách nhau bằng Tab, chấm phẩy hoặc khoảng trắng; kích thước gõ 120x100x69 cũng được.</p>
          <textarea value={paste} onChange={(e) => setPaste(e.target.value)} className="field num min-h-[110px] text-[13.5px]" placeholder={"HB1\t7\t1260\t5.8\t120\t100\t69\tMB1\nHB8\t2\t30\t0.15\t49x39x40\tMB3"} />
          <div className="mt-2 flex flex-wrap items-center gap-2"><button className="btn btn-primary" onClick={() => doPaste(false)}>Thêm vào bảng</button><button className="btn btn-line" onClick={() => doPaste(true)}>Thay cả bảng</button><span className="text-[12.5px] text-mut">{msg}</span></div>
        </div>
      )}
      <div className="card overflow-x-auto px-3">
        <table className="w-full min-w-[1180px] text-[14px]">
          <thead><tr className="border-b border-line text-left">
            <th className={cn(th, "w-7 text-right")}>#</th><th className={th}>HB</th><th className={th}>MB</th><th className={cn(th, "text-right")}>PCS</th><th className={cn(th, "text-right")}>Kg</th><th className={cn(th, "text-right")}>CBM</th>
            <th className={cn(th, "text-right")}>L</th><th className={cn(th, "text-right")}>W</th><th className={cn(th, "text-right")}>H</th><th className={th}>Loại</th>
            <th className={th} title="Giá gỗ kê dưới chồng hàng">Giá</th><th className={th} title="Không tách: mọi kiện của HB đi chung một mâm">Tách HB</th><th className={cn(th, "text-center")} title="Không cho chồng hàng lên trên">Không chồng</th><th className="w-9"></th>
          </tr></thead>
          <tbody>
            {S.rows.map((r, i) => (
              <tr key={i} className="group border-b border-line last:border-b-0 hover:bg-hover/50">
                <td className="num px-1 text-right text-[12px] text-mut">{i + 1}</td>
                <td className="px-1 py-1"><input className="tbl-in font-medium" value={r.hb} aria-label="HB" placeholder="HB" onChange={(e) => upd(i, "hb", e.target.value)} /></td>
                <td className="w-[84px] px-1 py-1"><input className="tbl-in" value={r.mb} aria-label="MB" onChange={(e) => upd(i, "mb", e.target.value)} /></td>
                {num(r, i, "pcs", "w-[68px]")}{num(r, i, "kg", "w-[92px]")}
                {num(r, i, "vol", "w-[88px]", r.type === "cbm" ? "nhập CBM" : dimsOk(r) ? f2((r.L * r.W * r.H * (+r.pcs || 0)) / 1e6) : "", false, r.type === "cbm" && !(+r.vol > 0))}
                {num(r, i, "L", "w-[72px]", "", r.type === "cbm")}{num(r, i, "W", "w-[72px]", "", r.type === "cbm")}{num(r, i, "H", "w-[72px]", "", r.type === "cbm")}
                <td className="w-[146px] px-1 py-1"><select className="tbl-in" value={r.type} aria-label="Loại" onChange={(e) => upd(i, "type", e.target.value)}><option value="auto">Tự động</option><option value="pal">Pallet</option><option value="ctn">Carton</option><option value="cbm">CTN theo CBM</option></select></td>
                <td className="w-[118px] px-1 py-1"><select className="tbl-in" value={r.skid ?? "8"} aria-label="Giá gỗ" onChange={(e) => upd(i, "skid", e.target.value)}><option value="8">Giá gỗ 8</option><option value="15">Giá gỗ 15</option><option value="0">Không giá</option></select></td>
                <td className="w-[126px] px-1 py-1"><select className="tbl-in" value={r.split ? "1" : "0"} aria-label="Tách HB" onChange={(e) => { const v = e.target.value === "1"; const hb = r.hb.trim(); set((s) => ({ ...s, rows: s.rows.map((x, k) => (k === i || (hb && x.hb.trim() === hb) ? { ...x, split: v } : x)) })); }}><option value="0">Không tách</option><option value="1">Được tách</option></select></td>
                <td className="px-1 text-center"><Tick checked={!!r.ns} onChange={() => upd(i, "ns", !r.ns)} label="Không chồng" /></td>
                <td className="px-1"><button className="press inline-flex h-8 w-8 items-center justify-center rounded-full text-mut opacity-40 hover:bg-hover hover:text-pen group-hover:opacity-100" aria-label="Xóa dòng" onClick={() => set((s) => { const rows = s.rows.filter((_, k) => k !== i); return { ...s, rows: rows.length ? rows : [blank()] }; })}><XIcon size={15} /></button></td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr className="border-t border-line-strong text-[13.5px]">
            <td></td><td colSpan={2} className="px-1 py-2.5 font-semibold text-ink-2">Tổng</td><td className="num px-2 text-right font-semibold">{nf(pcs)}</td><td className="num px-2 text-right font-semibold">{nf(kg)}</td><td className="num px-2 text-right font-semibold">{f2(vol)}</td><td colSpan={8} className="px-2 text-mut"><span className="num">{np}</span> pallet · <span className="num">{nc}</span> carton</td>
          </tr></tfoot>
        </table>
      </div>
      <ul className="mt-4 max-w-[900px] space-y-1 text-[12.5px] text-mut">
        <li><b className="font-medium text-ink-2">Loại.</b> "Tự động": có kích thước và cạnh dài từ 80 cm là pallet, còn lại là carton. "CTN theo CBM" chỉ cần nhập CBM, web rải vào chỗ trống còn dư.</li>
        <li><b className="font-medium text-ink-2">Giá.</b> Chiều cao giá gỗ (8 hoặc 15 cm) được cộng vào chồng, kê dưới kiện dưới cùng. Chọn "Không giá" cho kiện không cần kê.</li>
        <li><b className="font-medium text-ink-2">Tách HB.</b> "Không tách" thì mọi kiện của HB đi chung một mâm; "Được tách" thì xếp mix thoải mái. MB chỉ để ghi chú.</li>
      </ul>
    </div>
  );
}
