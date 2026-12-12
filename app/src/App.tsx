import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Loader2, ArrowRight, ArrowLeft, ClipboardList, Boxes, Sparkles, Moon, Sun, LayoutGrid, Box, Rows3, ListChecks, RotateCw } from "lucide-react";
import { load, save, runPlan, DEMO, type State } from "@/lib/plan";
import { prepare, PAL } from "@/lib/draw";
import { installSmoothWheel, scrollToSection, ms as msd } from "@/lib/motion";
import { RowsEditor } from "@/components/uld/Inputs";
import { UldPicker } from "@/components/uld/Picker";
import { Viewer3D } from "@/components/uld/Viewer";
import { Summary, Warnings, UldCard, Tables } from "@/components/uld/Results";
import { Segmented, Section } from "@/components/uld/db";
import { cn } from "@/lib/utils";

const RES: [string, string, any][] = [["tong-quan", "Tổng quan", LayoutGrid], ["mo-phong", "Mô phỏng 3D", Box], ["tung-mam", "Từng mâm", Rows3], ["doi-chieu", "Đối chiếu", ListChecks]];

function NavItem({ active, icon: Icon, label, meta, onClick }: { active?: boolean; icon: any; label: string; meta?: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-current={active ? "page" : undefined}
      className={cn("press nav-item relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-left text-[14px]", active ? "bg-surface font-medium text-ink shadow-card" : "text-ink-2 hover:bg-hover hover:text-ink")}>
      <Icon size={16} strokeWidth={active ? 2 : 1.8} className={cn("relative shrink-0", active && "text-acc")} />
      {meta != null && <span className="num order-last ml-auto text-[12px] font-normal text-mut">{meta}</span>}
      <span className="relative truncate">{label}</span>
    </button>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-2 px-2 py-1.5">
      <span className="relative grid h-6 w-6 place-items-center rounded-[6px] bg-acc text-[13px] font-bold text-white dark:text-[#191918]">U<span className="absolute -right-[2px] -top-[2px] h-[7px] w-[7px] rounded-full bg-[#F6BF26]" /></span>
      <span className="display text-[17px] font-semibold">Xếp tải ULD</span>
    </div>
  );
}

const isDark = () => document.documentElement.classList.contains("dark");
function setTheme(d: boolean) {
  const h = document.documentElement; h.classList.add("theme-fade"); h.classList.toggle("dark", d); h.setAttribute("data-theme", d ? "dark" : "light");
  try { localStorage.setItem("uld.theme", d ? "dark" : "light"); } catch { /* blocked */ }
  setTimeout(() => h.classList.remove("theme-fade"), msd(400));
}

export default function App() {
  const [S, setS] = useState<State>(load);
  const [R, setR] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [stale, setStale] = useState(false);
  const [cur, setCur] = useState(0);
  const [iters, setIters] = useState("");
  const [step, setStep] = useState(1);
  const [dark, setDark] = useState(isDark);
  const [spy, setSpy] = useState(RES[0][0]);
  const lock = useRef<string | null>(null);
  const set = useCallback((f: (s: State) => State) => setS((s) => { const n = f(s); save(n); return n; }), []);
  useEffect(() => { if (R) setStale(true); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [S]);
  useEffect(() => installSmoothWheel(), []);
  useEffect(() => { const o = new MutationObserver(() => setDark(isDark())); o.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); return () => o.disconnect(); }, []);

  // scroll spy over the result sections
  useEffect(() => {
    if (!(R && step === 3)) return;
    let raf = 0;
    const calc = () => { raf = 0; if (lock.current) return; const line = innerHeight * 0.35; let a = RES[0][0];
      for (const [id] of RES) { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top <= line) a = id; }
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) a = RES[RES.length - 1][0];
      setSpy(a); };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    addEventListener("scroll", on, { passive: true }); addEventListener("resize", on); on();
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, [R, step]);
  const jump = (id: string) => { setSpy(id); lock.current = id; scrollToSection(id, () => { lock.current = null; }); };

  const colors = useMemo(() => { const c: Record<string, string> = {}; let k = 0; for (const r of S.rows) { const h = (r.hb || "").trim(); if (h && !(h in c)) c[h] = PAL[k++ % PAL.length]; } return c; }, [S.rows]);
  const col = useCallback((h: string) => colors[h] || "#8A877E", [colors]);

  const run = useCallback(async (st: State) => {
    setBusy(true);
    const r = prepare(await runPlan({ rows: st.rows, ulds: st.ulds, opt: { ...st.opt, budget: 1200 } }));
    setR(r); setBusy(false); setStale(false);
    setIters(`Đã thử ${r.iters.toLocaleString("vi-VN")} cách xếp trong ${(r.ms / 1000).toFixed(1)} giây.`);
    setCur((c) => (r.Us[c] && r.Us[c].has ? c : Math.max(0, r.Us.findIndex((U: any) => U.has))));
  }, []);
  const top = () => scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  const go = (n: number) => { setStep(n); top(); };
  const showU = (i: number) => { setCur(i); jump("mo-phong"); };
  const demo = () => set((s) => ({ ...s, rows: JSON.parse(JSON.stringify(DEMO)), ulds: [{ type: "MDNH", qty: 5, max: 2100 }] }));
  const propose = async () => { setStep(3); top(); await run(S); };
  const nRows = S.rows.filter((r) => (r.hb || "").trim() && (+r.pcs > 0 || (r.type === "cbm" && +r.vol > 0))).length;
  const nUld = S.ulds.reduce((a, u) => a + (+u.qty || 0), 0);

  const placedP = R ? R.Us.reduce((s: number, U: any) => s + U.pos.reduce((a: number, p: any) => a + p.stack.length, 0), 0) : 0;
  const head: Record<number, { eyebrow: string; title: string; lede: ReactNode; actions: ReactNode }> = {
    1: { eyebrow: "Bước 1 / 3", title: "Điền hàng", lede: "Mỗi dòng một HB với số kiện, cân nặng và kích thước. Dán thẳng từ Excel cũng được.",
      actions: <button className="btn btn-primary btn-lg" onClick={() => go(2)} disabled={!nRows}>Tiếp: chọn mâm<ArrowRight /></button> },
    2: { eyebrow: "Bước 2 / 3", title: "Chọn mâm", lede: "Bấm vào một loại mâm để xem hình dạng contour, rồi điền số lượng và tải tối đa.",
      actions: <><button className="btn btn-ghost" onClick={() => go(1)}><ArrowLeft />Hàng</button>
        <button className="btn btn-primary btn-lg" onClick={propose} disabled={busy || !nUld || !nRows}>{busy ? <Loader2 className="animate-spin" /> : <Sparkles />}Đề xuất phương án</button></> },
    3: { eyebrow: "Bước 3 / 3", title: "Phương án xếp",
      lede: busy ? "Đang thử các cách xếp…" : R ? <>{stale && <span className="text-pen">Dữ liệu đã đổi, bấm Tính lại để cập nhật. </span>}
        <b className="num font-semibold text-ink">{R.used}</b> trên {R.Us.length} mâm có hàng · <b className={cn("num font-semibold", placedP < R.palTotal ? "text-pen" : "text-ink")}>{placedP}/{R.palTotal}</b> pallet · còn <b className="num font-semibold text-good">{R.std}</b> chỗ kiện chuẩn. <span className="text-mut">{iters}</span></> : "",
      actions: <><button className="btn btn-line" onClick={() => go(1)}>Sửa hàng</button><button className="btn btn-line" onClick={() => go(2)}>Sửa mâm</button>
        <button className="btn btn-primary" onClick={propose} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <RotateCw />}Tính lại</button></> },
  };
  const H = head[step];
  const stepMeta = [nRows || "–", nUld || "–", R ? `${R.used}/${R.Us.length}` : "–"];

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-[200px] shrink-0 flex-col border-r border-line bg-sunken px-2.5 py-3 md:flex">
        <div className="mb-4"><Logo /></div>
        <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-3">
          <div className="px-2.5 pb-1 text-[11.5px] font-medium text-mut">Các bước</div>
          <nav className="flex flex-col gap-px" aria-label="Các bước">
            {([[1, "Điền hàng", ClipboardList], [2, "Chọn mâm", Boxes], [3, "Đề xuất", Sparkles]] as [number, string, any][]).map(([n, l, I], k) =>
              <NavItem key={n} active={step === n} icon={I} label={l} meta={stepMeta[k]} onClick={() => (n === 3 ? (R ? go(3) : propose()) : go(n))} />)}
          </nav>
          {R && step === 3 && <>
            <div className="px-2.5 pb-1 pt-5 text-[11.5px] font-medium text-mut">Kết quả</div>
            <nav className="flex flex-col gap-px" aria-label="Kết quả">
              {RES.map(([id, l, I]) => <NavItem key={id} active={spy === id} icon={I} label={l} onClick={() => jump(id)} />)}
            </nav>
          </>}
        </div>
        <div className="mt-auto flex flex-col gap-px">
          <button type="button" onClick={() => setTheme(!dark)} className="press nav-item flex items-center gap-2.5 rounded-lg px-2.5 py-[6px] text-[13.5px] text-ink-2 hover:bg-hover hover:text-ink">
            {dark ? <Sun size={16} strokeWidth={1.8} /> : <Moon size={16} strokeWidth={1.8} />}<span>{dark ? "Giao diện sáng" : "Giao diện tối"}</span></button>
          <p className="px-2.5 pt-2 text-[11.5px] leading-snug text-mut">Dữ liệu chỉ lưu trong trình duyệt này.</p>
        </div>
      </aside>

      <main className="min-w-0 flex-1 pb-10">
        <div className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-line bg-bg/90 px-4 py-2 backdrop-blur md:hidden">
          <Logo />
          <Segmented label="Các bước" value={step} onChange={(n: number) => (n === 3 ? (R ? go(3) : propose()) : go(n))} options={[[1, "Hàng"], [2, "Mâm"], [3, "Đề xuất"]]} />
        </div>
        <div className="mx-auto max-w-[1240px] px-4 pt-6 md:px-10 md:pt-8">
          <div key={step} className="rise mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div className="min-w-0">
              <div className="label mb-1.5">{H.eyebrow}</div>
              <h1 className="display title text-[34px] font-semibold md:text-[40px]">{H.title}</h1>
              <p className="mt-2 max-w-[680px] text-[15px] text-ink-2">{H.lede}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">{H.actions}</div>
          </div>

          {step === 1 && <div key="s1" className="rise"><RowsEditor S={S} set={set} onDemo={demo} /></div>}
          {step === 2 && <div key="s2" className="rise"><UldPicker S={S} set={set} /></div>}
          {step === 3 && (busy && !R ? <div className="flex items-center gap-2 py-16 text-mut"><Loader2 className="animate-spin" size={18} />Đang thử các cách xếp…</div> : R && (
            <div className={cn("transition-opacity", busy && "opacity-50")} aria-busy={busy}>
              <Section id="tong-quan" title="Tổng quan"><Summary r={R} std={S.opt.std} /><Warnings r={R} /></Section>
              <Section id="mo-phong" title="Mô phỏng 3D" meta={R.Us[cur]?.name}><Viewer3D r={R} cur={cur} setCur={setCur} col={col} std={S.opt.std} colors={colors} /></Section>
              <Section id="tung-mam" title="Từng mâm" meta={`${R.used} có hàng`}>
                <div className="space-y-4">{R.Us.map((U: any, i: number) => <UldCard key={U.id + "-" + R.ms} U={U} i={i} col={col} std={S.opt.std} onShow={showU} />)}</div>
              </Section>
              <Section id="doi-chieu" title="Đối chiếu"><Tables r={R} S={S} colors={colors} /></Section>
            </div>))}

          <p className="mt-10 border-t border-line pt-3 text-[12px] text-mut">Đây là phương án đề xuất, kiểm tra lại trước khi build-up. Q7 hiểu là bậc ở một bên; phần cánh W2 chưa tính chỗ.</p>
        </div>
      </main>
    </div>
  );
}
