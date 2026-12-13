import { useMemo, useState } from "react";
import { Copy, Check, ArrowRight, ListPlus } from "lucide-react";
import { splitDims, blank, type State, type Row } from "@/lib/plan";
import { cn } from "@/lib/utils";

const f2 = (v: number) => v.toLocaleString("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function DimSplit({ S, set, onDone }: { S: State; set: (f: (s: State) => State) => void; onDone: () => void }) {
  const [txt, setTxt] = useState("");
  const [pre, setPre] = useState("HB");
  const [start, setStart] = useState("1");
  const [skid, setSkid] = useState("0");
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const [arm, setArm] = useState(false);
  const rows = useMemo(() => splitDims(txt, pre.trim(), Math.max(0, parseInt(start, 10) || 1)), [txt, pre, start]);
  const ok = rows.filter((r) => !r.bad), bad = rows.length - ok.length;
  const hbs = new Set(ok.map((r) => r.hb)).size, pcs = ok.reduce((a, r) => a + r.n, 0), cbm = ok.reduce((a, r) => a + (r.L * r.W * r.H * r.n) / 1e6, 0);
  const toRows = (): Row[] => ok.map((r) => ({ ...blank(), hb: r.hb, pcs: r.n, L: r.L, W: r.W, H: r.H, skid }));
  const hasData = S.rows.some((r) => (r.hb || "").trim() || r.L || r.pcs);
  const put = (append: boolean) => { const nr = toRows(); set((s) => ({ ...s, rows: append ? [...s.rows.filter((r) => (r.hb || "").trim() || r.L || r.pcs), ...nr] : nr })); onDone(); };
  const copy = async () => {
    const t = ok.map((r) => [r.hb, "", r.n, "", "", r.L, r.W, r.H].join("\t")).join("\n");
    try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); }
    setCopied(true); setTimeout(() => setCopied(false), 1600);
    setMsg(`Đã copy ${ok.length} dòng theo cột HB, MB, PCS, Kg, CBM, L, W, H. Dán vào ô HB đầu tiên của bảng nhập hàng hoặc Excel.`);
  };
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <section className="card p-4">
        <label className="label mb-1.5 block" htmlFor="dim-src">Dim dán vào, mỗi dòng một HB</label>
        <textarea id="dim-src" value={txt} onChange={(e) => { setTxt(e.target.value); setMsg(""); }} spellCheck={false}
          placeholder={"120.00*100.00*120.00*1PLT\n(38.2*7.2*68)*1\n120.00*100.00*117.00/86.00*55.00*52.00\nHB123 120x100x93 2PLT"}
          className="field mono min-h-[420px] resize-y font-mono text-[13.5px] leading-[1.6]" />
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1"><span className="label">Tên HB</span><input className="field w-[90px]" value={pre} onChange={(e) => setPre(e.target.value)} /></label>
          <label className="flex flex-col gap-1"><span className="label">Bắt đầu từ số</span><input className="field w-[90px]" inputMode="numeric" value={start} onChange={(e) => setStart(e.target.value)} /></label>
          <label className="flex flex-col gap-1"><span className="label">Giá gỗ</span>
            <select className="field w-[130px]" value={skid} onChange={(e) => setSkid(e.target.value)}><option value="0">Không giá</option><option value="8">Giá 8 cm</option><option value="15">Giá 15 cm</option></select></label>
          {txt && <button type="button" className="btn btn-ghost" onClick={() => setTxt("")}>Xóa</button>}
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-mut">Nhận được dạng 120*100*120*2PLT, (38.2*7.2*68)*1, (80cm*65cm*26.66cm)*1, 120 x 84 x 105x1. Nhiều loại kiện trên một dòng nối bằng dấu phẩy, + / ; hoặc dấu cách; dấu x × *; chữ cm được bỏ qua. Số lẻ dùng dấu chấm (dấu phẩy luôn là dấu ngăn kiện). Không ghi số kiện thì tính 1. Chữ ở đầu dòng (vd HB123) được dùng làm tên HB.</p>
      </section>
      <section className="card p-4">
        {rows.length > 0 && <p className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-ink-2">
          <span><b className="num text-ink">{hbs}</b> HB</span><span><b className="num text-ink">{ok.length}</b> dòng</span><span><b className="num text-ink">{pcs}</b> kiện</span><span><b className="num text-ink">{f2(cbm)}</b> CBM</span>
          {bad > 0 && <span className="text-pen"><b className="num">{bad}</b> dòng không đọc được</span>}</p>}
        <div className="max-h-[560px] overflow-auto rounded-[10px] border border-line">
          <table className="w-full border-collapse text-[14px]">
            <thead className="sticky top-0 bg-sunken text-[13px] text-ink-2"><tr>
              <th className="px-3 py-2 text-left font-medium">HB</th><th className="px-3 py-2 text-right font-medium">PCS</th><th className="px-3 py-2 text-right font-medium">L cm</th><th className="px-3 py-2 text-right font-medium">W cm</th><th className="px-3 py-2 text-right font-medium">H cm</th><th className="px-3 py-2 text-right font-medium">CBM</th><th className="px-3 py-2 text-left font-medium">Dòng gốc</th></tr></thead>
            <tbody>{rows.map((r, i) => r.bad
              ? <tr key={i} className="border-t border-[var(--field-line)] bg-pen-soft text-pen"><td className="px-3 py-1.5">{r.hb}</td><td colSpan={5} className="px-3 py-1.5">Không đọc được dim ở dòng này</td><td className="max-w-[240px] truncate px-3 py-1.5 font-mono text-[12.5px]" title={r.src}>{r.src}</td></tr>
              : <tr key={i} className={cn("border-t", r.first ? "border-[var(--line-strong)]" : "border-line")}>
                  <td className="whitespace-nowrap px-3 py-1.5">{r.hb}</td><td className="num px-3 py-1.5 text-right">{r.n}</td><td className="num px-3 py-1.5 text-right">{r.L}</td><td className="num px-3 py-1.5 text-right">{r.W}</td><td className="num px-3 py-1.5 text-right">{r.H}</td>
                  <td className="num px-3 py-1.5 text-right">{f2((r.L * r.W * r.H * r.n) / 1e6)}</td><td className="max-w-[240px] truncate px-3 py-1.5 font-mono text-[12.5px] text-mut" title={r.src}>{r.first ? r.src : ""}</td></tr>)}</tbody>
          </table>
          {!rows.length && <p className="px-4 py-12 text-center text-[14px] text-mut">Dán dim vào ô bên trái, bảng sẽ hiện ở đây.</p>}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {hasData
            ? <><button type="button" className={cn("btn btn-lg", arm ? "btn-danger" : "btn-primary")} disabled={!ok.length} onBlur={() => setArm(false)} onClick={() => (arm ? put(false) : setArm(true))}><ArrowRight />{arm ? "Bấm lần nữa để thay bảng" : "Thay bảng nhập hàng"}</button>
                <button type="button" className="btn btn-line btn-lg" disabled={!ok.length} onClick={() => put(true)}><ListPlus />Thêm vào cuối bảng</button></>
            : <button type="button" className="btn btn-primary btn-lg" disabled={!ok.length} onClick={() => put(false)}><ArrowRight />Đưa vào bảng nhập hàng</button>}
          <button type="button" className="btn btn-line btn-lg" disabled={!ok.length} onClick={copy}>{copied ? <Check /> : <Copy />}Copy cho Excel</button>
        </div>
        <p className="mt-2 min-h-[20px] text-[13.5px] text-good" role="status">{msg}</p>
      </section>
    </div>
  );
}
