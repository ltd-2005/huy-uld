import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Loader2, ArrowRight, ArrowLeft, ClipboardList, Boxes, PackageCheck, Calculator, History, Moon, Sun, LayoutGrid, Box, Rows3, ListChecks, RotateCw, Scissors } from "lucide-react";
import { load, save, runPlan, DEMO, CT, loadHist, pushHist, clearHist, fix, type State, type Hist } from "@/lib/plan";
import { prepare, PAL } from "@/lib/draw";
import { installSmoothWheel, scrollToSection, ms as msd } from "@/lib/motion";
import { RowsEditor } from "@/components/uld/Inputs";
import { DimSplit } from "@/components/uld/DimSplit";
import { UldPicker } from "@/components/uld/Picker";
import { Viewer3D } from "@/components/uld/Viewer";
import { Summary, Warnings, UldCard, Tables, Verdict, Plans } from "@/components/uld/Results";
import { Segmented, Section, ConfirmButton } from "@/components/uld/db";
import { cn } from "@/lib/utils";

const RES: [string, string, any][] = [["tong-quan", "Tổng quan", LayoutGrid], ["mo-phong", "Mô phỏng 3D", Box], ["tung-mam", "Từng mâm", Rows3], ["doi-chieu", "Đối chiếu", ListChecks]];

function NavItem({ active, icon: Icon, label, meta, onClick, small }: { active?: boolean; icon: any; label: string; meta?: ReactNode; onClick: () => void; small?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-current={active ? "page" : undefined}
      className={cn("press nav-item relative flex items-center gap-2 whitespace-nowrap rounded-lg px-2.5 py-[6px] text-left", small ? "text-[13px]" : "text-[14px]", active ? "bg-surface font-medium text-ink shadow-card" : "text-ink-2 hover:bg-hover hover:text-ink")}>
      <Icon size={small ? 15 : 16} strokeWidth={active ? 2 : 1.8} className={cn("relative shrink-0", active && "text-acc")} />
      {meta != null && <span className="num order-last ml-0.5 text-[12px] font-normal text-mut">{meta}</span>}
      <span className="relative truncate">{label}</span>
    </button>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-2 px-2 py-1.5">
      <svg viewBox="0 0 64 64" className="h-6 w-6 shrink-0" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#2f4fb5"/><path d="M14 45V25l8-8h20l8 8v20" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinejoin="round"/><rect x="19" y="33" width="12" height="12" rx="1" fill="#fff"/><rect x="33" y="33" width="12" height="12" rx="1" fill="#fff"/><rect x="24" y="22" width="16" height="10" rx="1" fill="#F6BF26"/><rect x="9" y="45" width="46" height="5" rx="1.5" fill="#fff"/></svg>
      <span className="display hidden whitespace-nowrap text-[17px] font-semibold sm:inline">LOADING PLAN</span>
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
  const [plans, setPlans] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [stale, setStale] = useState(false);
  const [cur, setCur] = useState(0);
  const [iters, setIters] = useState("");
  const [step, setStep] = useState(1);
  const [dark, setDark] = useState(isDark);
  const [spy, setSpy] = useState(RES[0][0]);
  const [hist, setHist] = useState<Hist[]>(loadHist); const [hOpen, setHOpen] = useState(false); const hRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!hOpen) return; const f = (e: MouseEvent) => { if (hRef.current && !hRef.current.contains(e.target as Node)) setHOpen(false); }; const k = (e: KeyboardEvent) => { if (e.key === "Escape") setHOpen(false); }; addEventListener("mousedown", f); addEventListener("keydown", k); return () => { removeEventListener("mousedown", f); removeEventListener("keydown", k); }; }, [hOpen]);
  const lock = useRef<string | null>(null);
  const set = useCallback((f: (s: State) => State) => setS((s) => { const n = f(s); save(n); return n; }), []);
  const skipStale = useRef(false);
  useEffect(() => { if (skipStale.current) { skipStale.current = false; return; } if (R) setStale(true); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [S]);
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
    const raw = await runPlan({ rows: st.rows, ulds: st.ulds, opt: { ...st.opt, budget: 1200 } });
    { const nP = raw.palTotal - raw.unP.length, nC = (raw.unC || []).reduce((a: number, c: any) => a + (c.fluid ? 0 : c.n), 0);
      const ul = st.ulds.filter((u) => +u.qty > 0).map((u) => `${u.qty} ${CT[u.type].name}`).join(" + ");
      const hbs = new Set(st.rows.map((x) => (x.hb || "").trim()).filter(Boolean)).size;
      setHist(pushHist(st, raw, `${ul} · ${hbs} HB · ${nP}/${raw.palTotal} pallet${nC ? ` · thiếu ${nC} carton` : ""} · ${raw.std} chỗ kiện chuẩn`)); }
    const ps = [raw, ...(raw.alts || [])].map(prepare); const r = ps[0];
    setPlans(ps); setR(r); setBusy(false); setStale(false);
    setIters(`Đã thử ${r.iters.toLocaleString("vi-VN")} cách xếp trong ${(r.ms / 1000).toFixed(1)} giây.`);
    setCur((c) => (r.Us[c] && r.Us[c].has ? c : Math.max(0, r.Us.findIndex((U: any) => U.has))));
  }, []);
  const openHist = (h: Hist) => {
    skipStale.current = true; set(() => JSON.parse(JSON.stringify(h.S)));
    const raw = fix(JSON.parse(JSON.stringify(h.R))); const ps = [raw, ...(raw.alts || [])].map(prepare); const r = ps[0]; setPlans(ps); setR(r); setIters(`Mở lại lần tính lúc ${new Date(h.at).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}.`);
    setCur(Math.max(0, r.Us.findIndex((U: any) => U.has))); setHOpen(false); setStep(3); scrollTo({ top: 0 }); setStale(false);
  };
  const top = () => scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  const go = (n: number) => { setStep(n); top(); };
  const showU = (i: number) => { setCur(i); jump("mo-phong"); };
  const demo = () => set((s) => ({ ...s, rows: JSON.parse(JSON.stringify(DEMO)), ulds: [{ type: "MDNH", qty: 5, max: 2100 }] }));
  const propose = async () => { setStep(3); top(); await run(S); };
  // the type the user leans on most is the one to add when the plan comes up short
  const addType = S.ulds.filter((u) => +u.qty > 0).sort((a, b) => +b.qty - +a.qty)[0]?.type;
  const addOne = async () => { if (!addType) return; const n: State = { ...S, ulds: S.ulds.map((u) => (u.type === addType ? { ...u, qty: +u.qty + 1 } : u)) }; set(() => n); await run(n); };
  const nRows = S.rows.filter((r) => (r.hb || "").trim() && (+r.pcs > 0 || (r.type === "cbm" && +r.vol > 0))).length;
  const nUld = S.ulds.reduce((a, u) => a + (+u.qty || 0), 0);

  const head: Record<number, { eyebrow: string; title: string; lede: ReactNode; actions: ReactNode }> = {
    1: { eyebrow: "Bước 1 / 3", title: "Điền hàng", lede: "Mỗi dòng một HB với số kiện, cân nặng và kích thước. Dán thẳng từ Excel cũng được.",
      actions: <button className="btn btn-primary btn-lg" onClick={() => go(2)} disabled={!nRows}>Tiếp: chọn mâm<ArrowRight /></button> },
    2: { eyebrow: "Bước 2 / 3", title: "Chọn mâm", lede: "Bấm vào một loại mâm để xem hình dạng contour, rồi điền số lượng và tải tối đa.",
      actions: <><button className="btn btn-ghost" onClick={() => go(1)}><ArrowLeft />Hàng</button>
        <button className="btn btn-primary btn-lg" onClick={propose} disabled={busy || !nUld || !nRows}>{busy ? <Loader2 className="animate-spin" /> : <Calculator />}Đề xuất phương án</button></> },
    3: { eyebrow: "Bước 3 / 3", title: "Phương án xếp",
      lede: busy ? "Đang thử các cách xếp…" : R ? <>{stale && <span className="font-medium text-pen">Dữ liệu đã đổi, bấm Tính lại để cập nhật. </span>}<span className="text-mut">{iters}</span></> : "",
      actions: <><button className="btn btn-line" onClick={() => go(1)}>Sửa hàng</button><button className="btn btn-line" onClick={() => go(2)}>Sửa mâm</button>
        <button className="btn btn-primary" onClick={propose} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <RotateCw />}Tính lại</button></> },
    4: { eyebrow: "Công cụ", title: "Tách dim", lede: "Dán dim lẫn lộn, mỗi dòng một HB. Trang tách ra thành bảng HB, số kiện, dài, rộng, cao để đưa vào bảng nhập hàng hoặc copy sang Excel.",
      actions: <button className="btn btn-line" onClick={() => go(1)}><ArrowLeft />Bảng nhập hàng</button> },
  };
  const H = head[step];
  const stepMeta = [nRows || "–", nUld || "–", R ? `${R.used}/${R.Us.length}` : "–"];

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line bg-[color-mix(in_oklab,var(--bg)_88%,transparent)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1560px] items-center gap-3 px-4 py-2 md:gap-5 md:px-8">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Các bước">
            {([[1, "Điền hàng", ClipboardList], [2, "Chọn mâm", Boxes], [3, "Đề xuất", PackageCheck]] as [number, string, any][]).map(([n, l, I], k) =>
              <NavItem key={n} active={step === n} icon={I} label={l} meta={stepMeta[k]} onClick={() => (n === 3 ? (R ? go(3) : propose()) : go(n))} />)}
            <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />
            <NavItem active={step === 4} icon={Scissors} label="Tách dim" onClick={() => go(4)} />
          </nav>
          <div className="md:hidden"><Segmented label="Các bước" value={step} onChange={(n: number) => (n === 3 ? (R ? go(3) : propose()) : go(n))} options={[[1, "Hàng"], [2, "Mâm"], [3, "Đề xuất"], [4, "Dim"]]} /></div>
          <span className="flex-1" />
          {R && step === 3 && <nav className="hidden items-center gap-1 xl:flex" aria-label="Kết quả">
            {RES.map(([id, l, I]) => <NavItem key={id} small active={spy === id} icon={I} label={l} onClick={() => jump(id)} />)}
          </nav>}
          <div ref={hRef} className="relative">
            <button type="button" onClick={() => setHOpen((o) => !o)} aria-expanded={hOpen} className={cn("press inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13.5px] text-ink-2 hover:bg-hover hover:text-ink", hOpen && "bg-hover text-ink")}>
              <History size={16} strokeWidth={1.8} /><span className="hidden sm:inline">Lịch sử</span>{hist.length > 0 && <span className="num text-[12px] text-mut">{hist.length}</span>}</button>
            {hOpen && <div className="card fade-in absolute right-0 top-11 z-40 w-[min(420px,calc(100vw-24px))] p-2 shadow-[var(--shadow-pop)]">
              <div className="flex items-center justify-between px-2 pb-1.5 pt-1"><span className="text-[13px] font-semibold text-ink-2">5 lần tính gần nhất · lưu trên máy này</span>
                {hist.length > 0 && <ConfirmButton onConfirm={() => { clearHist(); setHist([]); }}>Xóa</ConfirmButton>}</div>
              {hist.length ? <ul>{hist.map((h) => <li key={h.at}><button type="button" onClick={() => openHist(h)} className="press block w-full rounded-lg px-2 py-2 text-left hover:bg-hover">
                <span className="num block text-[12.5px] text-mut">{new Date(h.at).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" })}</span>
                <span className="block text-[14px] text-ink">{h.title}</span></button></li>)}</ul>
                : <p className="px-2 py-3 text-[13.5px] text-ink-2">Chưa có lần tính nào. Mỗi lần bấm Đề xuất hoặc Tính lại sẽ được lưu ở đây.</p>}
            </div>}
          </div>
          <button type="button" onClick={() => setTheme(!dark)} aria-label={dark ? "Giao diện sáng" : "Giao diện tối"} title={dark ? "Giao diện sáng" : "Giao diện tối"}
            className="press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-hover hover:text-ink">{dark ? <Sun size={17} strokeWidth={1.8} /> : <Moon size={17} strokeWidth={1.8} />}</button>
        </div>
      </header>

      <main className="min-w-0 pb-10">
        <div className="mx-auto max-w-[1560px] px-4 pt-6 md:px-8 md:pt-8">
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
          {step === 4 && <div key="s4" className="rise"><DimSplit S={S} set={set} onDone={() => go(1)} /></div>}
          {step === 3 && (busy && !R ? <div className="flex items-center gap-2 py-16 text-mut"><Loader2 className="animate-spin" size={18} />Đang thử các cách xếp…</div> : R && (
            <div className={cn("transition-opacity", busy && "opacity-50")} aria-busy={busy}>
              {plans.length > 1 && <Plans plans={plans} cur={R} onPick={(p: any) => { setR(p); setCur(Math.max(0, p.Us.findIndex((U: any) => U.has))); }} />}
              <Verdict r={R} busy={busy} onAdd={addType ? addOne : undefined} addLabel={addType ? `Thêm 1 ${CT[addType].name} và tính lại` : ""} /><Section id="tong-quan" title="Tổng quan"><Summary r={R} std={S.opt.std} /><Warnings r={R} /></Section>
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
