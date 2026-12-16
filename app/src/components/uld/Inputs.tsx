import { Fragment, useEffect, useRef, useState } from "react";
import { Plus, X as XIcon, ClipboardPaste, RotateCcw, ChevronDown } from "lucide-react";
import { blank, parse, parseDimList, num as toNum, dimsOk, rowKind, type State, type Row } from "@/lib/plan";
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
  // ---- spreadsheet grid: click/drag/shift-click or click a header to select, Ctrl+C / Ctrl+V whole columns ----
  type Sel = { r0: number; c0: number; r1: number; c1: number };
  const [sel, setSel] = useState<Sel | null>(null);
  const drag = useRef(false); const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => { const up = () => { drag.current = false; }; addEventListener("mouseup", up); return () => removeEventListener("mouseup", up); }, []);
  const box = sel && { ra: Math.min(sel.r0, sel.r1), rb: Math.max(sel.r0, sel.r1), ca: Math.min(sel.c0, sel.c1), cb: Math.max(sel.c0, sel.c1) };
  const multi = !!box && (box.ra !== box.rb || box.ca !== box.cb);
  const inSel = (i: number, c: number) => !!box && i >= box.ra && i <= box.rb && c >= box.ca && c <= box.cb;
  const focusCell = (i: number, c: number) => { const go = () => { const el = document.querySelector(`[data-cell="${i}-${c}"]`) as HTMLInputElement | null; if (el) { el.focus(); el.select(); } return !!el; };
    if (!go()) requestAnimationFrame(() => { go(); }); };
  const NUMK = new Set<keyof Row>(["pcs", "kg", "vol", "L", "W", "H"]);
  const norm = (k: keyof Row, v: string) => { if (!NUMK.has(k)) return v; const t = v.trim(); if (!t) return ""; const n = toNum(t); return n === null ? t : n; };
  const pasteBlock = (i: number, c0: number, t: string) => {
    const lines = t.replace(/\r/g, "").replace(/\n+$/, "").split("\n");
    let added = 0;
    {
      const rows = S.rows.slice(); const out: Row[][] = [];
      lines.forEach((ln, k) => {
        const base: any = { ...(rows[i + k] || blank()) }; let c = c0; let extra: Row[] = [];
        for (const raw of ln.split("\t")) {
          if (c >= COLS.length) break; const v = raw.trim(); const m = v.match(DIMS);
          // "120*100*120*2PLT/86*55*86": one HB, several pieces; the count after the size is PCS (1 when a line has none)
          const dl = c <= COLS.indexOf("L") && /[*×x]/.test(v) ? parseDimList(v) : null;
          if (dl && dl.length === 1 && !dl[0].has && m) { c = Math.max(c, COLS.indexOf("L")); [base.L, base.W, base.H] = [toNum(m[1]), toNum(m[2]), toNum(m[3])]; if (!(+base.pcs > 0)) base.pcs = 1; c += 3; continue; }
          if (dl) { const [f, ...rest] = dl; Object.assign(base, { L: f.L, W: f.W, H: f.H, pcs: f.has || !(+base.pcs > 0) ? f.n : base.pcs, vol: "" });
            extra = rest.map((d) => ({ ...base, kg: "", L: d.L, W: d.W, H: d.H, pcs: d.n, vol: "" })); c = COLS.length; continue; }
          base[COLS[c]] = norm(COLS[c], v); c++;
        }
        if (!String(base.hb).trim()) { base.hb = `HB${i + k + 1}`; extra = extra.map((x) => ({ ...x, hb: base.hb })); }
        out.push([base, ...extra]); added += extra.length;
      });
      rows.splice(i, Math.min(lines.length, Math.max(0, rows.length - i)), ...out.flat());
      set((s) => ({ ...s, rows }));
    }
    setSel({ r0: i, c0, r1: i + lines.length - 1, c1: Math.min(COLS.length - 1, c0 + Math.max(...lines.map((l) => l.split("\t").length)) - 1) });
    setPasted(`Đã dán ${lines.length} dòng${added ? `, tách thêm ${added} dòng cho HB có nhiều loại kiện` : ""}.`);
  };
  const fillSel = (v: string) => box && set((s) => ({ ...s, rows: s.rows.map((r, i) => { if (i < box.ra || i > box.rb) return r; const n: any = { ...r }; for (let c = box.ca; c <= box.cb; c++) n[COLS[c]] = norm(COLS[c], v); return n; }) }));
  const onCopy = (e: React.ClipboardEvent) => {
    const el = e.target as HTMLInputElement;
    if (!box || (!multi && el.tagName === "INPUT" && el.selectionStart !== el.selectionEnd && !(el.selectionStart === 0 && el.selectionEnd === el.value.length))) return;
    const txt = S.rows.slice(box.ra, box.rb + 1).map((r) => COLS.slice(box.ca, box.cb + 1).map((k) => String(r[k] ?? "")).join("\t")).join("\n");
    e.clipboardData.setData("text/plain", txt); e.preventDefault();
    setPasted(`Đã copy ${(box.rb - box.ra + 1) * (box.cb - box.ca + 1)} ô.`);
  };
  const onPaste = (e: React.ClipboardEvent) => {
    if (!box) return; const t = e.clipboardData.getData("text");
    if (/[\n\t]/.test(t.replace(/[\r\n]+$/, ""))) { e.preventDefault(); pasteBlock(box.ra, box.ca, t); }
    else if (multi) { e.preventDefault(); fillSel(t.trim()); }
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (!sel || e.nativeEvent.isComposing) return;
    const el = e.target as HTMLInputElement; const isIn = el.tagName === "INPUT";
    if ((e.key === "Delete" || e.key === "Backspace") && (multi || !isIn)) { e.preventDefault(); fillSel(""); return; }
    const mv: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Enter: [1, 0] };
    const d = mv[e.key]; if (!d) return;
    if (isIn && !e.shiftKey && !multi && e.key === "ArrowLeft" && !(el.selectionStart === 0 && el.selectionEnd === 0) && el.selectionEnd !== el.value.length) return;
    if (isIn && !e.shiftKey && !multi && e.key === "ArrowRight" && el.selectionEnd !== el.value.length) return;
    e.preventDefault();
    const n = S.rows.length; let r = sel.r1 + d[0]; const c = Math.max(0, Math.min(COLS.length - 1, sel.c1 + d[1]));
    if (r >= n) { if (e.key !== "Enter") r = n - 1; else set((s) => ({ ...s, rows: [...s.rows, blank()] })); } r = Math.max(0, r);
    if (e.shiftKey && e.key !== "Enter") { setSel({ ...sel, r1: r, c1: c }); wrap.current?.focus(); }
    else { setSel({ r0: r, c0: c, r1: r, c1: c }); focusCell(r, c); }
  };
  const cellEv = (i: number, c: number) => ({
    "data-cell": `${i}-${c}`,
    onMouseDown: (e: React.MouseEvent) => { if (e.shiftKey && sel) { e.preventDefault(); setSel({ ...sel, r1: i, c1: c }); wrap.current?.focus(); } else { drag.current = true; setSel({ r0: i, c0: c, r1: i, c1: c }); } },
    onMouseEnter: () => { if (drag.current && sel && (sel.r1 !== i || sel.c1 !== c)) { setSel({ ...sel, r1: i, c1: c }); wrap.current?.focus(); } },
    onFocus: () => { if (!drag.current && !(sel && sel.r0 === i && sel.c0 === c && sel.r1 === i && sel.c1 === c)) setSel({ r0: i, c0: c, r1: i, c1: c }); },
  });
  const pickCol = (c: number) => { setSel({ r0: 0, c0: c, r1: S.rows.length - 1, c1: c }); wrap.current?.focus(); };
  const pickRow = (i: number) => { setSel({ r0: i, c0: 0, r1: i, c1: COLS.length - 1 }); wrap.current?.focus(); };
  const HEAD: [string, string][] = [["HB", ""], ["MB", ""], ["PCS", "kiện"], ["Kg", "tổng"], ["CBM", ""], ["L", "cm"], ["W", "cm"], ["H", "cm"]];
  const WID = ["w-[190px] min-w-[130px]", "w-[96px]", "w-[76px]", "w-[100px]", "w-[92px]", "w-[78px]", "w-[78px]", "w-[78px]"];
  const setSplit = (i: number, v: boolean) => { const hb = S.rows[i].hb.trim(); set((s) => ({ ...s, rows: s.rows.map((x, k) => (k === i || (hb && x.hb.trim() === hb) ? { ...x, split: v } : x)) })); };
  const setAll = (k: "skid" | "split" | "ns", v: any) => set((s) => ({ ...s, rows: s.rows.map((x) => ({ ...x, [k]: v })) }));
  const TYPE_L: Record<string, string> = { auto: "Tự động", pal: "Pallet", ctn: "Carton", cbm: "CTN theo CBM" };
  // only what differs from the defaults (tự động, giá gỗ 8, không tách, cho chồng) is spelled out
  const optSummary = (r: Row) => [r.type !== "auto" && TYPE_L[r.type], r.split && "Được tách"].filter(Boolean) as string[];
  const SKIDS: [string, string, string][] = [["8", "8", "Giá gỗ 8 cm"], ["15", "15", "Giá gỗ 15 cm"], ["0", "Không", "Không kê giá"]];
  const skidOf = (r: Row) => String(r.skid ?? "8");
  const nsAll = S.rows.length > 0 && S.rows.every((r) => r.ns);
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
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
          <p className="mb-2 text-[13px] text-ink-2">Mỗi dòng một HB, cột theo thứ tự HB, PCS, Weight, Vol, L, W, H, MB (MB có thể bỏ). Cách nhau bằng Tab, chấm phẩy hoặc khoảng trắng; kích thước gõ 120x100x69 cũng được. Cũng dán được cột kích thước kiểu 120*100*120*2PLT, (38.2*7.2*68)*1, nhiều loại kiện một HB nối bằng "/": mỗi dòng thành một HB.</p>
          <textarea value={paste} onChange={(e) => setPaste(e.target.value)} className="field num min-h-[110px] text-[13.5px]" placeholder={"HB1\t7\t1260\t5.8\t120\t100\t69\tMB1\nHB8\t2\t30\t0.15\t49x39x40\tMB3"} />
          <div className="mt-2 flex flex-wrap items-center gap-2"><button className="btn btn-primary" onClick={() => doPaste(false)}>Thêm vào bảng</button><button className="btn btn-line" onClick={() => doPaste(true)}>Thay cả bảng</button><span className="text-[12.5px] text-mut">{msg}</span></div>
        </div>
      )}
      <p className="mb-2 text-[13.5px] text-ink-2">Dùng như Excel: kéo chuột hoặc Shift+bấm để chọn vùng, bấm tên cột để chọn cả cột, rồi Ctrl+C / Ctrl+V. Dán một cột từ Excel vào ô đầu tiên là bảng tự điền xuống và thêm dòng. Mũi tên, Enter để di chuyển; Delete xóa vùng đã chọn.{pasted && <span className="ml-2 font-medium text-good">{pasted}</span>}</p>
      <div ref={wrap} tabIndex={-1} onCopy={onCopy} onPaste={onPaste} onKeyDown={onKey} className="sheet card overflow-x-auto outline-none">
        <table className="w-full min-w-[1040px] border-collapse text-[14px]">
          <thead><tr>
            <th className="sh-h w-10 text-right">#</th>
            {HEAD.map(([l, u], c) => <th key={l} className={cn("sh-h sh-pick", c >= 2 && "text-right", c === 0 && "sticky left-0 z-[2]", WID[c], box && c >= box.ca && c <= box.cb && "sh-on")} onMouseDown={(e) => { e.preventDefault(); pickCol(c); }} title={`Chọn cả cột ${l}`}>{l}{u && <span className="ml-1 font-normal text-mut">{u}</span>}</th>)}
            <th className="sh-h w-[150px]" title="Chiều cao giá gỗ kê dưới kiện, cộng vào chồng">Giá gỗ <span className="font-normal text-mut">cm</span></th>
            <th className="sh-h w-[58px] text-center" title="NST: không cho chồng gì lên trên kiện này"><span className="inline-flex items-center gap-1.5">NST<Tick size={15} checked={nsAll} onChange={() => setAll("ns", !nsAll)} label={nsAll ? "Bỏ NST cả bảng" : "NST cả bảng"} /></span></th>
            <th className="sh-h min-w-[140px]" title="Loại kiện, tách HB">Tùy chọn</th><th className="sh-h w-9"></th>
          </tr></thead>
          <tbody>
            {S.rows.map((r, i) => { const sm = optSummary(r); const on = ex === i; const cbm = r.type === "cbm"; return (<Fragment key={i}>
              <tr className="group">
                <td className={cn("sh-n sh-pick num", box && i >= box.ra && i <= box.rb && "sh-on")} onMouseDown={(e) => { e.preventDefault(); pickRow(i); }}>{i + 1}</td>
                {COLS.map((k, c) => { const off = cbm && (k === "L" || k === "W" || k === "H"); const ph = k === "vol" ? (cbm ? "nhập CBM" : dimsOk(r) ? f2((+r.L * +r.W * +r.H * (+r.pcs || 0)) / 1e6) : "") : "";
                  const act = sel && sel.r1 === i && sel.c1 === c;
                  return <td key={k} className={cn("sh-c", c === 0 && "sticky left-0 z-[1]", inSel(i, c) && "sh-sel", act && "sh-act", k === "vol" && cbm && !(+r.vol > 0) && "sh-need", off && "sh-off")}>
                    <input {...cellEv(i, c)} className={cn("sh-in", c >= 2 && "num text-right", c === 0 && "font-medium")} inputMode={c >= 2 ? "decimal" : undefined} autoComplete="off" spellCheck={false}
                      value={off ? "" : String(r[k] ?? "")} disabled={off} placeholder={off ? "–" : ph} aria-label={`${HEAD[c][0]} dòng ${i + 1}`}
                      onChange={(e) => upd(i, k, e.target.value)} onBlur={(e) => { const v = norm(k, e.target.value); if (v !== r[k]) upd(i, k, v); }} /></td>; })}
                <td className="sh-c px-1"><div role="radiogroup" aria-label={`Giá gỗ dòng ${i + 1}`} className="inline-flex rounded-[8px] bg-hover p-[2px]">
                  {SKIDS.map(([v, l, t]) => { const a = skidOf(r) === v; return <button key={v} type="button" role="radio" aria-checked={a} title={t} aria-label={t} onClick={() => upd(i, "skid", v)}
                    className={cn("press num rounded-[6px] px-2 py-[3px] text-[13px]", a ? "bg-surface font-semibold text-ink shadow-card" : "text-mut hover:text-ink")}>{l}</button>; })}</div></td>
                <td className="sh-c text-center"><span className="inline-flex h-8 items-center"><Tick size={17} checked={!!r.ns} onChange={() => upd(i, "ns", !r.ns)} label={`NST (không chồng) dòng ${i + 1}`} /></span></td>
                <td className="sh-c px-1"><button type="button" onClick={() => setEx(on ? null : i)} aria-expanded={on} className={cn("press flex h-8 w-full items-center gap-1.5 rounded-md px-2 text-left text-[13.5px] hover:bg-hover", sm.length ? "font-medium text-ink" : "text-mut")}>
                  <span className="truncate">{sm.length ? sm.join(" · ") : "Mặc định"}</span><ChevronDown size={14} className={cn("ml-auto shrink-0 text-mut", on && "rotate-180")} /></button></td>
                <td className="sh-c"><button className="press inline-flex h-8 w-8 items-center justify-center rounded-full text-mut opacity-40 hover:bg-hover hover:text-pen group-hover:opacity-100" aria-label="Xóa dòng" onClick={() => { setSel(null); set((s) => { const rows = s.rows.filter((_, k) => k !== i); return { ...s, rows: rows.length ? rows : [blank()] }; }); }}><XIcon size={15} /></button></td>
              </tr>
              {on && <tr className="bg-hover/50"><td colSpan={13} className="sh-c px-1 pb-3 pt-2 md:pl-12">
                <div className="sticky left-0 flex max-w-[calc(100vw-56px)] flex-wrap items-end gap-x-4 gap-y-3 md:max-w-none">
                  <label className="block w-[160px]"><span className="label mb-1 block">Loại</span><select className="field" value={r.type} onChange={(e) => upd(i, "type", e.target.value)}><option value="auto">Tự động</option><option value="pal">Pallet</option><option value="ctn">Carton</option><option value="cbm">CTN theo CBM</option></select></label>
                  <label className="block w-[150px]"><span className="label mb-1 block">Tách HB</span><select className="field" value={r.split ? "1" : "0"} onChange={(e) => setSplit(i, e.target.value === "1")}><option value="0">Không tách</option><option value="1">Được tách</option></select></label>
                  <button type="button" className="btn btn-ghost ml-auto" onClick={() => setEx(null)}>Xong</button>
                </div></td></tr>}
            </Fragment>); })}
            <tr><td className="sh-n"></td><td colSpan={12} className="sh-c"><button type="button" className="press flex h-8 w-full items-center gap-1.5 px-2 text-left text-[13.5px] text-ink-2 hover:bg-hover hover:text-ink" onClick={() => { set((s) => ({ ...s, rows: [...s.rows, blank()] })); focusCell(S.rows.length, 0); }}><Plus size={14} />Thêm dòng</button></td></tr>
          </tbody>
          <tfoot><tr className="text-[13.5px]">
            <td className="sh-f"></td><td colSpan={2} className="sh-f font-semibold text-ink-2">Tổng</td><td className="sh-f num text-right font-semibold">{nf(pcs)}</td><td className="sh-f num text-right font-semibold">{nf(kg)}</td><td className="sh-f num text-right font-semibold">{f2(vol)}</td><td colSpan={7} className="sh-f text-mut"><span className="num">{np}</span> pallet · <span className="num">{nc}</span> carton</td>
          </tr></tfoot>
        </table>
      </div>
      <ul className="mt-4 max-w-[900px] space-y-1 text-[12.5px] text-mut">
        <li><b className="font-medium text-ink-2">Tùy chọn.</b> Giá gỗ và NST chọn ngay trên dòng. Ô Tùy chọn (mặc định Tự động, không tách HB) bấm vào để đổi loại kiện và tách HB. "Cả bảng" và ô tick NST ở tiêu đề đổi mọi dòng một lần.</li>
        <li><b className="font-medium text-ink-2">Loại.</b> "Tự động": có kích thước và cạnh dài từ 80 cm là pallet, còn lại là carton. "CTN theo CBM" chỉ cần nhập CBM, web rải vào chỗ trống còn dư.</li>
        <li><b className="font-medium text-ink-2">Giá.</b> Chiều cao giá gỗ (8 hoặc 15 cm) được cộng vào chồng, kê dưới kiện dưới cùng. Chọn "Không" cho kiện không cần kê.</li>
        <li><b className="font-medium text-ink-2">NST.</b> Tick khi kiện không cho chồng gì lên trên (non-stack). Kiện NST vừa W2 được ưu tiên đưa vào W2.</li>
        <li><b className="font-medium text-ink-2">Tách HB.</b> "Không tách" thì mọi kiện của HB đi chung một mâm; "Được tách" thì xếp mix thoải mái. MB chỉ để ghi chú.</li>
      </ul>
    </div>
  );
}
