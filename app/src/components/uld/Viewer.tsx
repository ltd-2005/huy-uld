import { useEffect, useRef, useState } from "react";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Viewer } from "@/lib/viewer3d";
import { cn } from "@/lib/utils";

export function Viewer3D({ r, cur, setCur, col, std, colors }: { r: any; cur: number; setCur: (i: number) => void; col: (h: string) => string; std: number[]; colors: Record<string, string> }) {
  const cv = useRef<HTMLCanvasElement>(null); const V = useRef<Viewer | null>(null);
  const [tip, setTip] = useState(""); const [gap, setGap] = useState(0); const [hull, setHull] = useState(true); const [sd, setSd] = useState(true); const [fr, setFr] = useState(false); const [err, setErr] = useState(false); const [dk, setDk] = useState(() => document.documentElement.classList.contains("dark"));
  useEffect(() => { const o = new MutationObserver(() => setDk(document.documentElement.classList.contains("dark"))); o.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] }); return () => o.disconnect(); }, []);
  useEffect(() => {
    try { V.current = new Viewer(cv.current!); } catch { setErr(true); }
    return () => { V.current?.dispose(); V.current = null; };
  }, []);
  useEffect(() => {
    const v = V.current; if (!v || !r || !r.Us[cur]) return;
    v.dark = document.documentElement.classList.contains("dark");
    v.show(r.Us[cur], { col, std, onPick: setTip }); v.setExplode(gap); setTip("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r, cur, dk]);
  useEffect(() => { V.current?.setExplode(gap); }, [gap]);
  useEffect(() => { if (V.current) { V.current.showHull = hull; V.current.showStd = sd; V.current.showFree = fr; V.current.applyToggles(); } }, [hull, sd, fr]);
  const U = r?.Us[cur];
  const hbs: string[] = U ? U.hbs : [];
  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-line px-3 py-2.5" role="tablist" aria-label="Chọn mâm">
        {r?.Us.map((u: any, i: number) => (
          <button key={i} role="tab" aria-selected={i === cur} onClick={() => setCur(i)} className={cn("chip press !py-1 !text-[13px]", !u.has && i !== cur && "opacity-50")}>{u.name}</button>
        ))}
      </div>
      <div className="stage relative h-[min(60vh,560px)] min-h-[340px]">
        {err ? <p className="p-6 text-[13.5px] text-mut">Trình duyệt này không chạy được WebGL. Các hình 2D bên dưới vẫn dùng được.</p> : <canvas ref={cv} className="block h-full w-full cursor-grab active:cursor-grabbing" aria-label="Mô hình 3D, kéo để xoay, cuộn để phóng to" />}
        {tip && <div className="pointer-events-none absolute bottom-3 left-3 max-w-[min(360px,80%)] rounded-xl border border-line bg-surface px-3 py-2 text-[13px] text-ink-2 shadow-pop" dangerouslySetInnerHTML={{ __html: tip }} />}
        <div className="pointer-events-none absolute right-3 top-3 flex max-w-[50%] flex-wrap justify-end gap-x-3 gap-y-1 text-[12px] text-ink-2">
          {hbs.map((h) => <span key={h} className="inline-flex items-center gap-1.5 rounded-full bg-surface/85 px-2 py-0.5"><span className="h-2 w-2 rounded-full" style={{ background: colors[h] }} />{h}</span>)}
        </div>
        {U && !U.has && <p className="pointer-events-none absolute left-3 top-3 text-[13px] text-mut">Mâm này trống.</p>}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line bg-sunken px-3 py-2.5 text-[13px]">
        <div className="flex flex-wrap gap-1">{[["iso", "Góc 3D"], ["top", "Từ trên"], ["front", "Cạnh 318"], ["side", `Cạnh ${U ? U.Y : 244}`]].map(([k, l]) => <button key={k} className="btn btn-ghost !px-2.5 !py-1 !text-[13px]" onClick={() => V.current?.view(k)}>{l}</button>)}</div>
        <label className="flex items-center gap-3 text-ink-2">Tách tầng<Slider className="w-28" min={0} max={40} step={1} value={[gap]} onValueChange={(v) => setGap(v[0])} aria-label="Tách tầng" /></label>
        <label className="flex items-center gap-2 text-ink-2"><Switch checked={hull} onCheckedChange={setHull} />Contour</label>
        <label className="flex items-center gap-2 text-ink-2"><Switch checked={sd} onCheckedChange={setSd} />Chỗ kiện chuẩn</label>
        <label className="flex items-center gap-2 text-ink-2"><Switch checked={fr} onCheckedChange={setFr} />Khoảng trống (dim)</label>
        <span className="ml-auto hidden text-[12px] text-mut lg:inline">Kéo để xoay · cuộn để phóng to · chuột phải để dời</span>
      </div>
    </div>
  );
}
