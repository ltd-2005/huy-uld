import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Viewer } from "@/lib/viewer3d";
import { cn } from "@/lib/utils";

export function Viewer3D({ r, cur, setCur, col, std, colors }: { r: any; cur: number; setCur: (i: number) => void; col: (h: string) => string; std: number[]; colors: Record<string, string> }) {
  const cv = useRef<HTMLCanvasElement>(null); const V = useRef<Viewer | null>(null);
  const [tip, setTip] = useState(""); const [gap, setGap] = useState(0); const [hull, setHull] = useState(true); const [sd, setSd] = useState(true); const [err, setErr] = useState(false);
  useEffect(() => {
    try { V.current = new Viewer(cv.current!); } catch { setErr(true); }
    return () => { V.current?.dispose(); V.current = null; };
  }, []);
  useEffect(() => {
    const v = V.current; if (!v || !r || !r.Us[cur]) return;
    v.dark = document.documentElement.classList.contains("dark");
    v.show(r.Us[cur], { col, std, onPick: setTip }); v.setExplode(gap); setTip("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r, cur]);
  useEffect(() => { V.current?.setExplode(gap); }, [gap]);
  useEffect(() => { if (V.current) { V.current.showHull = hull; V.current.showStd = sd; V.current.applyToggles(); } }, [hull, sd]);
  const U = r?.Us[cur];
  const hbs: string[] = U ? U.hbs : [];
  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <div><h2 className="font-display text-2xl font-semibold leading-none">Mô phỏng 3D</h2><p className="mt-1 text-[13px] text-muted-foreground">{U ? `${U.name}${U.mbs.length ? " · " + U.mbs.join(", ") : ""} · ${U.has ? "chạm vào kiện để xem" : "mâm trống"}` : "Đang tính…"}</p></div>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Chọn mâm">
          {r?.Us.map((u: any, i: number) => (
            <button key={i} role="tab" aria-selected={i === cur} onClick={() => setCur(i)} className={cn("h-9 rounded-full border px-3 text-[13px] font-semibold transition-colors", i === cur ? "border-primary bg-primary text-primary-foreground" : "bg-secondary hover:border-primary", !u.has && i !== cur && "opacity-60")}>{u.name}</button>
          ))}
        </div>
      </div>
      <div className="stage relative h-[min(60vh,560px)] min-h-[340px]">
        {err ? <p className="p-6 text-sm">Trình duyệt này không chạy được WebGL. Các hình 2D bên dưới vẫn dùng được.</p> : <canvas ref={cv} className="block h-full w-full cursor-grab active:cursor-grabbing" aria-label="Mô hình 3D, kéo để xoay, cuộn để phóng to" />}
        {tip && <div className="pointer-events-none absolute bottom-3 left-3 max-w-[min(360px,80%)] rounded-lg border bg-card/95 px-3 py-2 text-sm shadow-lg" dangerouslySetInnerHTML={{ __html: tip }} />}
        <div className="pointer-events-none absolute right-3 top-3 flex max-w-[45%] flex-wrap justify-end gap-x-3 gap-y-1 text-[12px]">
          {hbs.map((h) => <span key={h} className="inline-flex items-center gap-1 rounded bg-card/80 px-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: colors[h] }} />{h}</span>)}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t px-4 py-3 text-sm">
        <div className="flex flex-wrap gap-1.5">{[["iso", "Góc 3D"], ["top", "Từ trên"], ["front", "Cạnh 318"], ["side", `Cạnh ${U ? U.Y : 244}`]].map(([k, l]) => <Button key={k} size="sm" variant="secondary" onClick={() => V.current?.view(k)}>{l}</Button>)}</div>
        <label className="flex items-center gap-3 text-muted-foreground">Tách tầng<Slider className="w-32" min={0} max={40} step={1} value={[gap]} onValueChange={(v) => setGap(v[0])} aria-label="Tách tầng" /></label>
        <label className="flex items-center gap-2 text-muted-foreground"><Switch checked={hull} onCheckedChange={setHull} />Contour</label>
        <label className="flex items-center gap-2 text-muted-foreground"><Switch checked={sd} onCheckedChange={setSd} />Chỗ kiện TC</label>
      </div>
      <p className="border-t px-4 py-2 text-[13px] text-muted-foreground">Kéo để xoay, cuộn hoặc chụm 2 ngón để phóng to, chuột phải hoặc 2 ngón để dời.</p>
    </div>
  );
}
