import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, Play, ArrowRight, ArrowLeft, Check } from "lucide-react";
import { load, save, runPlan, DEMO, type State } from "@/lib/plan";
import { prepare, PAL } from "@/lib/draw";
import { RowsEditor } from "@/components/uld/Inputs";
import { UldPicker } from "@/components/uld/Picker";
import { Viewer3D } from "@/components/uld/Viewer";
import { Summary, Warnings, UldCard, Tables } from "@/components/uld/Results";

function Mark() {
  return (
    <svg viewBox="0 0 160 110" className="hidden h-auto w-[150px] md:block" aria-hidden="true">
      <path d="M8 100V40L48 14H152V100Z" fill="none" stroke="#5b6b80" strokeWidth="3" />
      <rect x="14" y="58" width="40" height="40" fill="#5aa4f5" /><rect x="14" y="38" width="40" height="18" fill="#9cc8ff" />
      <rect x="58" y="30" width="40" height="68" fill="#ffffff" stroke="#9aa7b7" /><rect x="102" y="22" width="44" height="40" fill="#5aa4f5" />
      <rect x="102" y="64" width="44" height="34" fill="#9cc8ff" /><rect x="2" y="100" width="156" height="7" rx="2" fill="#6f7d8f" />
    </svg>
  );
}

export default function App() {
  const [S, setS] = useState<State>(load);
  const [R, setR] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [stale, setStale] = useState(false);
  const [cur, setCur] = useState(0);
  const [ms, setMs] = useState("");
  const [step, setStep] = useState(1);
  const resRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const set = useCallback((f: (s: State) => State) => setS((s) => { const n = f(s); save(n); return n; }), []);
  useEffect(() => { if (R) setStale(true); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [S]);

  const colors = useMemo(() => { const c: Record<string, string> = {}; let k = 0; for (const r of S.rows) { const h = (r.hb || "").trim(); if (h && !(h in c)) c[h] = PAL[k++ % PAL.length]; } return c; }, [S.rows]);
  const col = useCallback((h: string) => colors[h] || "#7b8796", [colors]);

  const run = useCallback(async (st: State) => {
    setBusy(true);
    const r = prepare(await runPlan({ rows: st.rows, ulds: st.ulds, opt: { ...st.opt, budget: 1200 } }));
    setR(r); setBusy(false); setStale(false);
    setMs(`Đã thử ${r.iters} cách sắp xếp trong ${(r.ms / 1000).toFixed(1)} giây, chọn phương án ít mâm nhất và còn nhiều chỗ nhất.`);
    setCur((c) => (r.Us[c] && r.Us[c].has ? c : Math.max(0, r.Us.findIndex((U: any) => U.has))));
  }, []);
  const showU = (i: number) => { setCur(i); viewRef.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); };
  const demo = () => { const n: State = { ...S, rows: JSON.parse(JSON.stringify(DEMO)), ulds: [{ type: "MDNH", qty: 5, max: 2100 }] }; set(() => n); };
  const propose = async () => { setStep(3); await run(S); requestAnimationFrame(() => resRef.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" })); };
  const nRows = S.rows.filter((r) => (r.hb || "").trim() && +r.pcs > 0).length;
  const nUld = S.ulds.reduce((a, u) => a + (+u.qty || 0), 0);
  const STEPS: [number, string, string][] = [[1, "Điền hàng", nRows ? `${nRows} dòng HB` : "chưa có"], [2, "Chọn mâm", nUld ? `${nUld} mâm` : "chưa chọn"], [3, "Đề xuất", R ? `${R.used}/${R.Us.length} mâm dùng` : "chưa chạy"]];
  const std = S.opt.std;

  return (
    <div className="min-h-screen">
      <header className="hdr">
        <div className="mx-auto flex max-w-[1400px] items-end justify-between gap-6 px-[max(4vw,16px)] pb-6 pt-8">
          <div>
            <p className="hdr-tag mb-2 mono text-[12px] font-semibold tracking-[.12em]">PMC 318 × 244 · MDNH · Q6 · Q7 · Q7-T · A1 · A2 · Q5 · W2</p>
            <h1 className="font-display text-[clamp(34px,5vw,58px)] font-semibold leading-[.95] tracking-[-.01em]">Đề xuất xếp tải ULD</h1>
            <p className="hdr-sub mt-3 max-w-[66ch] text-[16px]">Nhập HB và số mâm, trang tự ghép chồng pallet theo chiều cao contour (tính cả giá gỗ kê dưới), rồi xếp carton vào chỗ CBM còn dư. Đơn vị cm, kg, CBM; dữ liệu chỉ nằm trong trình duyệt của bạn.</p>
          </div>
          <Mark />
        </div>
        <div className="silver-rule" />
      </header>

      <main className="mx-auto max-w-[1400px] space-y-5 px-[max(4vw,16px)] py-6">
        <section className="rounded-xl border bg-card shadow-sm">
          <ol className="steps grid grid-cols-3 border-b" aria-label="Các bước">
            {STEPS.map(([n, l, sub]) => (
              <li key={n}><button onClick={() => (n === 3 ? propose() : setStep(n))} aria-current={step === n ? "step" : undefined}
                className={"flex w-full items-center gap-3 px-3 py-3 text-left transition-colors sm:px-5 " + (step === n ? "" : "hover:bg-muted")}>
                <span className={"step-n grid h-8 w-8 shrink-0 place-items-center rounded-full text-[14px] font-bold mono " + (step === n ? "bg-primary text-primary-foreground" : step > n ? "bg-[hsl(var(--ok))] text-white" : "bg-secondary text-muted-foreground")}>{step > n ? <Check className="h-4 w-4" /> : n}</span>
                <span className="min-w-0"><span className="block font-semibold leading-tight">{l}</span><span className="block truncate text-[12px] text-muted-foreground">{sub}</span></span>
              </button></li>
            ))}
          </ol>
          <div className="p-4 sm:p-5">
            {step === 1 && <>
              <RowsEditor S={S} set={set} onDemo={demo} />
              <div className="mt-4 flex justify-end"><Button size="lg" className="h-11 px-6 text-[15px] font-semibold" onClick={() => setStep(2)} disabled={!nRows}>Tiếp: chọn mâm<ArrowRight className="h-4 w-4" /></Button></div>
            </>}
            {step === 2 && <>
              <UldPicker S={S} set={set} />
              <div className="mt-5 flex flex-wrap justify-between gap-2">
                <Button variant="secondary" size="lg" className="h-11" onClick={() => setStep(1)}><ArrowLeft className="h-4 w-4" />Quay lại hàng</Button>
                <Button size="lg" className="h-11 px-6 text-[15px] font-semibold" onClick={propose} disabled={busy || !nUld || !nRows}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}Đề xuất phương án</Button>
              </div>
            </>}
            {step === 3 && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[15px]">{busy ? "Đang thử các phương án…" : stale ? "Dữ liệu đã đổi so với kết quả bên dưới." : ms}</p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => setStep(1)}>Sửa hàng</Button>
                  <Button variant="secondary" onClick={() => setStep(2)}>Sửa mâm</Button>
                  <Button onClick={propose} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}Tính lại</Button>
                </div>
              </div>
            )}
          </div>
        </section>

        {R && step === 3 && (
          <div ref={resRef} className={"scroll-mt-4 " + (busy ? "opacity-60 transition-opacity" : "transition-opacity")} aria-busy={busy}>
                        <div className="space-y-5">
              <Summary r={R} std={std} />
              <Warnings r={R} />
              <div ref={viewRef} className="scroll-mt-4"><Viewer3D r={R} cur={cur} setCur={setCur} col={col} std={std} colors={colors} /></div>
              {R.Us.map((U: any, i: number) => <UldCard key={U.id + "-" + R.ms} U={U} i={i} col={col} std={std} onShow={showU} />)}
              <Tables r={R} S={S} colors={colors} />
            </div>
          </div>
        )}
      </main>
      <footer className="mx-auto max-w-[1400px] px-[max(4vw,16px)] pb-10 text-[13px] text-muted-foreground">Phương án là đề xuất theo heuristic; kiểm tra lại trước khi build-up. Q7 hiểu là bậc ở một bên; phần cánh W2 chưa tính chỗ.</footer>
    </div>
  );
}
