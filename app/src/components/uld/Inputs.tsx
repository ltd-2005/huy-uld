import { Fragment, useState } from "react";
import { Plus, X as XIcon, ClipboardPaste, RotateCcw, ChevronDown } from "lucide-react";
import { blank, parse, num as toNum, dimsOk, rowKind, type State, type Row } from "@/lib/plan";
import { f2, nf } from "@/lib/draw";
import { Tick, ConfirmButton } from "@/components/uld/db";
import { cn } from "@/lib/utils";

// table columns in paste order: a block copied from Excel fills rightwards and downwards from the cell it is pasted into
const COLS: (keyof Row)[] = ["hb", "mb", "pcs", "kg", "vol", "L", "W", "H"];
const DIMS = /^(\d+(?:[.,]\d+)?)\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*[x×*]\s*(\d+(?:[.,]\d+)?)$/i;

type P = { S: State; set: (f: (s: State) => State) => void; onDemo: () => void };

export function RowsEditor({ S, set, onDemo }: P) {
  const [paste, setPaste] = useState(""); const [msg, setMsg] = useState(""); const [open, setOpen] = useState(false); const [ex, setEx] = useState<number | null>(null); const [pasted, setPasted] = useState("");
  const upd = (i: number, k: keyof Row, v: any) => set((s) => { const rows = s.rows.slice(); rows[i] = { ...rows[i], [k]: v }; return { ...s, rows }; });
  let pcs = 0, kg = 0, vol = 0, np = 0, nc = 0;
  for (const r of S.rows) { const n = +r.pcs || 0; pcs += n; kg += +r.kg || 0; const dv = r.type !== "cbm" && dimsOk(r) ? (r.L * r.W * r.H * n) / 1e6 : 0; vol += +r.vol || dv; if (rowKind(r) === "pal") np += n; else nc += n; }
  const doPaste = (rep: boolean) => {
    const rs = parse(paste); if (!rs.length) { setMsg("Không đọc được dòng nào. Kiểm tra lại thứ tự cột nhé."); return; }
    set((s) => ({ ...s, rows: rep || (s.rows.length === 1 && !s.rows[0].hb && !s.rows[0].pcs) ? rs : [...s.rows, ...rs] }));
    setMsg(`Đã thêm ${rs.length} dòng.`); setPaste("");
  };
  const num = (r: Row, i: number, k: keyof Row, w: string, ph?: string, off?: boolean, need?: boolean) => (
    <td className={cn("px-1 py-1", w)}><input {...cell(i, k)} className={cn("tbl-in", off && "opacity-40", need && "need")} type="number" step="any" min="0" value={off ? "" : (r[k] as any)} disabled={off} placeholder={off ? "–" : ph} aria-label={String(k)} onChange={(e) => upd(i, k, e.target.value)} /></td>
  );
  const th = "label px-1 pb-2 pt-3 font-semibold";
  const pasteAt = (i: number, col: keyof Row, e: React.ClipboardEvent<HTMLInputElement>) => {
    const t = e.clipboardData.getData("text").replace(/\r/g, "").replace(/\n+$/, "");
    if (!/[\n\t]/.test(t)) return; // one value: let the input take it as usual
    e.preventDefault();
    const lines = t.split("\n"); const c0 = COLS.indexOf(col);
    set((s) => {
      const rows = s.rows.slice();
      lines.forEach((ln, k) => {
        while (rows.length <= i + k) rows.push(blank());
        const r: any = { ...rows[i + k] }; let c = c0;
        for (const raw of ln.split("\t")) {
          if (c >= COLS.length) break; const v = raw.trim(); const key = COLS[c]; const m = v.match(DIMS);
          if (m && c <= COLS.indexOf("L")) { c = Math.max(c, COLS.indexOf("L")); [r.L, r.W, r.H] = [toNum(m[1]), toNum(m[2]), toNum(m[3])]; c += 3; continue; }
          if (key === "hb" || key === "mb") r[key] = v; else { const n = toNum(v); r[key] = n === null ? "" : n; }
          c++;
        }
        rows[i + k] = r;
      });
      return { ...s, rows };
    });
    setPasted(`Đã dán ${lines.length} dòng từ ô ${String(col).toUpperCase()} dòng ${i + 1}.`);
  };
  // Enter moves down the same column, like Excel; a new row is added at the bottom
  const enterDown = (i: number, col: keyof Row, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return; e.preventDefault();
    if (i + 1 >= S.rows.length) set((s) => ({ ...s, rows: [...s.rows, blank()] }));
    requestAnimationFrame(() => (document.querySelector(`[data-cell="${i + 1}-${String(col)}"]`) as HTMLInputElement | null)?.focus());
  };
  const cell = (i: number, col: keyof Row) => ({ "data-cell": `${i}-${String(col)}`, onPaste: (e: React.ClipboardEvent<HTMLInputElement>) => pasteAt(i, col, e), onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => enterDown(i, col, e) });
  const setSplit = (i: number, v: boolean) => { const hb = S.rows[i].hb.trim(); set((s) => ({ ...s, rows: s.rows.map((x, k) => (k === i || (hb && x.hb.trim() === hb) ? { ...x, split: v } : x)) })); };
  const setAll = (k: "skid" | "split", v: any) => set((s) => ({ ...s, rows: s.rows.map((x) => ({ ...x, [k]: v })) }));
  const TYPE_L: Record<string, string> = { auto: "Tự động", pal: "Pallet", ctn: "Carton", cbm: "CTN theo CBM" };
  // only what differs from the defaults (tự động, giá gỗ 8, không tách, cho chồng) is spelled out
  const optSummary = (r: Row) => [r.type !== "auto" && TYPE_L[r.type], String(r.skid ?? "8") !== "8" && (String(r.skid) === "0" ? "Không giá" : `Giá ${r.skid}`), r.split && "Được tách", r.ns && "Không chồng"].filter(Boolean) as string[];
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button className="btn btn-line" onClick={() => set((s) => ({ ...s, rows: [...s.rows, blank()] }))}><Plus />Thêm dòng</button>
        <button className={cn("btn btn-line", open && "bg-hover")} onClick={() => setOpen((o) => !o)} aria-expanded={open}><ClipboardPaste />Dán từ Excel</button>
        <label className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13.5px] text-ink-2">Cả bảng:
          <select className="field h-[34px] w-auto py-0 text-[13.5px]" value="" aria-label="Đặt giá gỗ cho mọi dòng" onChange={(e) => e.target.value !== "" && setAll("skid", e.target.value)}>
            <option value="">Giá gỗ…</option><option value="8">Giá gỗ 8</option><option value="15">Giá gỗ 15</option><option value="0">Không giá</option></select>
          <select className="field h-[34px] w-auto py-0 text-[13.5px]" value="" aria-label="Đặt tách HB cho mọi dòng" onChange={(e) => e.target.value !== "" && setAll("split", e.target.value === "1")}>
            <option value="">Tách HB…</option><option value="0">Không tách</option><option value="1">Được tách</option></select></label>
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
      <p className="mb-2 text-[13.5px] text-ink-2">Nhập theo cột: copy một hoặc nhiều cột trong Excel, bấm vào ô đầu tiên cần điền rồi dán (Ctrl+V); bảng tự thêm dòng. Enter để xuống ô dưới.{pasted && <span className="ml-2 font-medium text-good">{pasted}</span>}</p>
      <div className="card overflow-x-auto px-3">
        <table className="w-full min-w-[880px] text-[14px]">
          <thead><tr className="border-b border-line text-left">
            <th className={cn(th, "w-7 text-right")}>#</th><th className={cn(th, "sticky left-0 z-[1] w-[120px] min-w-[120px] bg-surface md:w-[200px]")}>HB</th><th className={th}>MB</th><th className={cn(th, "text-right")}>PCS</th><th className={cn(th, "text-right")}>Kg</th><th className={cn(th, "text-right")}>CBM</th>
            <th className={cn(th, "text-right")}>L</th><th className={cn(th, "text-right")}>W</th><th className={cn(th, "text-right")}>H</th><th className={cn(th, "w-[260px] pl-5")} title="Loại kiện, giá gỗ, tách HB, không chồng">Tùy chọn</th><th className="w-9"></th>
          </tr></thead>
          <tbody>
            {S.rows.map((r, i) => { const sm = optSummary(r); const on = ex === i; return (<Fragment key={i}>
              <tr className={cn("group border-b border-line hover:bg-hover/50", on && "border-b-0 bg-hover/50")}>
                <td className="num px-1 text-right text-[12px] text-mut">{i + 1}</td>
                <td className="sticky left-0 z-[1] bg-surface px-1 py-1"><input {...cell(i, "hb")} className="tbl-in font-medium" value={r.hb} aria-label="HB" placeholder="HB" onChange={(e) => upd(i, "hb", e.target.value)} /></td>
                <td className="w-[84px] px-1 py-1"><input {...cell(i, "mb")} className="tbl-in" value={r.mb} aria-label="MB" onChange={(e) => upd(i, "mb", e.target.value)} /></td>
                {num(r, i, "pcs", "w-[68px]")}{num(r, i, "kg", "w-[92px]")}
                {num(r, i, "vol", "w-[88px]", r.type === "cbm" ? "nhập CBM" : dimsOk(r) ? f2((r.L * r.W * r.H * (+r.pcs || 0)) / 1e6) : "", false, r.type === "cbm" && !(+r.vol > 0))}
                {num(r, i, "L", "w-[72px]", "", r.type === "cbm")}{num(r, i, "W", "w-[72px]", "", r.type === "cbm")}{num(r, i, "H", "w-[72px]", "", r.type === "cbm")}
                <td className="min-w-[180px] py-1 pl-4 pr-1"><button type="button" onClick={() => setEx(on ? null : i)} aria-expanded={on} className={cn("press flex h-9 w-full items-center gap-1.5 rounded-md px-2 text-left text-[13.5px] hover:bg-hover", sm.length ? "font-medium text-ink" : "text-mut")}>
                  <span className="truncate">{sm.length ? sm.join(" · ") : "Mặc định"}</span><ChevronDown size={14} className={cn("ml-auto shrink-0 text-mut", on && "rotate-180")} /></button></td>
                <td className="px-1"><button className="press inline-flex h-8 w-8 items-center justify-center rounded-full text-mut opacity-40 hover:bg-hover hover:text-pen group-hover:opacity-100" aria-label="Xóa dòng" onClick={() => set((s) => { const rows = s.rows.filter((_, k) => k !== i); return { ...s, rows: rows.length ? rows : [blank()] }; })}><XIcon size={15} /></button></td>
              </tr>
              {on && <tr className="border-b border-line bg-hover/50"><td colSpan={11} className="px-1 pb-3 pt-1 md:pl-9">
                <div className="sticky left-0 flex max-w-[calc(100vw-56px)] flex-wrap items-end gap-x-4 gap-y-3 md:max-w-none">
                  <label className="block w-[160px]"><span className="label mb-1 block">Loại</span><select className="field" value={r.type} onChange={(e) => upd(i, "type", e.target.value)}><option value="auto">Tự động</option><option value="pal">Pallet</option><option value="ctn">Carton</option><option value="cbm">CTN theo CBM</option></select></label>
                  <label className="block w-[140px]"><span className="label mb-1 block">Giá gỗ</span><select className="field" value={r.skid ?? "8"} onChange={(e) => upd(i, "skid", e.target.value)}><option value="8">Giá gỗ 8</option><option value="15">Giá gỗ 15</option><option value="0">Không giá</option></select></label>
                  <label className="block w-[150px]"><span className="label mb-1 block">Tách HB</span><select className="field" value={r.split ? "1" : "0"} onChange={(e) => setSplit(i, e.target.value === "1")}><option value="0">Không tách</option><option value="1">Được tách</option></select></label>
                  <span className="flex h-[38px] items-center gap-2 text-[14px]"><Tick checked={!!r.ns} onChange={() => upd(i, "ns", !r.ns)} label="Không chồng" />Không cho chồng lên trên</span>
                  <button type="button" className="btn btn-ghost ml-auto" onClick={() => setEx(null)}>Xong</button>
                </div></td></tr>}
            </Fragment>); })}
          </tbody>
          <tfoot><tr className="border-t border-line-strong text-[13.5px]">
            <td></td><td colSpan={2} className="px-1 py-2.5 font-semibold text-ink-2">Tổng</td><td className="num px-2 text-right font-semibold">{nf(pcs)}</td><td className="num px-2 text-right font-semibold">{nf(kg)}</td><td className="num px-2 text-right font-semibold">{f2(vol)}</td><td colSpan={5} className="px-2 text-mut"><span className="num">{np}</span> pallet · <span className="num">{nc}</span> carton</td>
          </tr></tfoot>
        </table>
      </div>
      <ul className="mt-4 max-w-[900px] space-y-1 text-[12.5px] text-mut">
        <li><b className="font-medium text-ink-2">Tùy chọn.</b> Mặc định là Tự động, giá gỗ 8, không tách HB, cho chồng. Bấm vào ô để đổi từng dòng, hoặc dùng "Cả bảng" để đổi mọi dòng một lần.</li>
        <li><b className="font-medium text-ink-2">Loại.</b> "Tự động": có kích thước và cạnh dài từ 80 cm là pallet, còn lại là carton. "CTN theo CBM" chỉ cần nhập CBM, web rải vào chỗ trống còn dư.</li>
        <li><b className="font-medium text-ink-2">Giá.</b> Chiều cao giá gỗ (8 hoặc 15 cm) được cộng vào chồng, kê dưới kiện dưới cùng. Chọn "Không giá" cho kiện không cần kê.</li>
        <li><b className="font-medium text-ink-2">Tách HB.</b> "Không tách" thì mọi kiện của HB đi chung một mâm; "Được tách" thì xếp mix thoải mái. MB chỉ để ghi chú.</li>
      </ul>
    </div>
  );
}
