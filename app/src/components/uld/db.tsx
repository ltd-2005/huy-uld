import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Pen-drawn checkbox. */
export function Tick({ checked, onChange, label, size = 18, color = "var(--acc)", round }: { checked: boolean; onChange: () => void; label: string; size?: number; color?: string; round?: boolean }) {
  const was = useRef(checked); const [pop, setPop] = useState(false);
  useEffect(() => { if (checked && !was.current) setPop(true); was.current = checked; }, [checked]);
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} title={label} onAnimationEnd={() => setPop(false)}
      onClick={(e) => { e.stopPropagation(); onChange(); }}
      className={cn("press relative inline-flex shrink-0 items-center justify-center border-[1.5px]", round ? "rounded-full" : "rounded-[5px]", pop && "tick-pop")}
      style={{ width: size, height: size, borderColor: checked ? color : "var(--line-strong)", background: checked ? color : "transparent" }}>
      {checked && <svg viewBox="0 0 16 16" width={size - 4} height={size - 4} fill="none" aria-hidden="true">
        <path d="M3.5 8.5l3 3 6-7" stroke="var(--surface)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="pen-stroke" style={{ ["--len" as string]: 16 }} /></svg>}
    </button>
  );
}

function Wheel({ d, fresh }: { d: number; fresh: boolean }) {
  const [shown, setShown] = useState(fresh ? 0 : d);
  useEffect(() => {
    if (shown === d) return;
    let b = 0; const a = requestAnimationFrame(() => (b = requestAnimationFrame(() => setShown(d))));
    return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
  }, [d, shown]);
  return <span className="roll-cell"><span className="invisible">{d}</span>
    <span className="roll-wheel" style={{ transform: `translate3d(0, ${-shown * 10}%, 0)` }}>
      {"0123456789".split("").map((x) => <span key={x}>{x}</span>)}</span></span>;
}
/** Odometer text: digits roll, matched from the right so units stay put. */
export function RollingText({ text, className }: { text: string; className?: string }) {
  const [mounted, setMounted] = useState(false); useEffect(() => setMounted(true), []);
  const chars = Array.from(text), n = chars.length;
  return <span className={cn("roll num", className)}><span className="sr-only">{text}</span>
    <span aria-hidden="true">{chars.map((c, i) => /\d/.test(c) ? <Wheel key={`d${n - i}`} d={+c} fresh={mounted} /> : <span key={`c${n - i}${c}`}>{c}</span>)}</span></span>;
}

/** Segmented control. */
export function Segmented<T extends string | number>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: [T, ReactNode][]; label: string }) {
  return (
    <div className="inline-flex flex-wrap rounded-[10px] bg-hover p-[3px]" role="tablist" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={String(v)} type="button" role="tab" aria-selected={value === v} onClick={() => onChange(v)}
          className={cn("press relative rounded-[7px] px-2.5 py-1 text-[13px]", value === v ? "bg-surface font-medium text-ink shadow-card" : "text-mut hover:text-ink")}>{l}</button>
      ))}
    </div>
  );
}

/** Small grey section title over a hairline, quiet action on the right. */
export function Section({ id, title, meta, action, children, className }: { id?: string; title: ReactNode; meta?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("mb-10 scroll-mt-4", className)}>
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-line pb-1.5">
        <h2 className="text-[13px] font-semibold text-ink-2">{title}{meta != null && <span className="font-normal text-mut"> · {meta}</span>}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Two-click confirm for destructive actions (no browser dialogs). */
export function ConfirmButton({ onConfirm, children, className }: { onConfirm: () => void; children: ReactNode; className?: string }) {
  const [arm, setArm] = useState(false);
  useEffect(() => { if (!arm) return; const t = setTimeout(() => setArm(false), 2400); return () => clearTimeout(t); }, [arm]);
  return <button type="button" className={cn("btn btn-ghost", arm ? "btn-danger" : "text-pen", className)} onClick={() => { if (arm) { setArm(false); onConfirm(); } else setArm(true); }}>{arm ? "Bấm lần nữa để xóa" : children}</button>;
}

export function Stepper({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-[var(--field-line)] bg-surface">
      <button type="button" className="press px-3 py-1.5 text-[16px] text-ink-2 hover:bg-hover" aria-label="Bớt" onClick={() => onChange(Math.max(0, value - 1))}>−</button>
      <input className="num w-12 bg-transparent py-1.5 text-center text-[16px] font-semibold outline-none" type="text" inputMode="numeric" placeholder="0" value={value ? String(value) : ""} aria-label={label}
        onFocus={(e) => e.currentTarget.select()} onClick={(e) => e.currentTarget.select()} onChange={(e) => onChange(Math.max(0, Math.min(99, parseInt(e.target.value.replace(/\D/g, "") || "0", 10))))} />
      <button type="button" className="press px-3 py-1.5 text-[16px] text-ink-2 hover:bg-hover" aria-label="Thêm" onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}
