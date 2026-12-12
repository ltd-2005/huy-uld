/** Daybook speed dial: durations are written at 1x and divided by SPEED. Keep equal to CSS --speed. */
export const SPEED = 1.5;
export const sec = (s: number) => s / SPEED;
export const ms = (m: number) => Math.round(m / SPEED);
export const EASE = [0.65, 0, 0.35, 1] as const;

const LERP = 0.15;
const isNotch = (e: WheelEvent) => e.deltaMode !== 0 || (Math.abs(e.deltaY) >= 40 && Number.isInteger(e.deltaY) && e.deltaX === 0);
function canScroll(el: Element, dir: number) {
  if (el !== document.scrollingElement) { const oy = getComputedStyle(el).overflowY; if (oy !== "auto" && oy !== "scroll" && oy !== "overlay") return false; }
  else if (getComputedStyle(document.documentElement).overflowY === "hidden" || getComputedStyle(document.body).overflowY === "hidden") return false;
  if (el.scrollHeight <= el.clientHeight + 1) return false;
  return dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0;
}
const CONTAINED = "contained";
function scrollerFor(t: EventTarget | null, dir: number): Element | typeof CONTAINED | null {
  let el = t instanceof Element ? t : null;
  while (el && el !== document.body && el !== document.documentElement) {
    if (el.tagName === "CANVAS") return CONTAINED; // the 3D view zooms with the wheel
    if (canScroll(el, dir)) return el;
    if (el.hasAttribute("data-scroll-contain")) return CONTAINED;
    el = el.parentElement;
  }
  const root = document.scrollingElement; return root && canScroll(root, dir) ? root : null;
}

let jumpCancel: (() => void) | null = null;
/** Mouse-wheel notches glide; trackpads, touch, pinch and shift-scroll stay native. Returns a cleanup. */
export function installSmoothWheel(): () => void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  let el: Element | null = null, pos = 0, to = 0, last = 0, lastPos = 0, raf = 0, lastWheel = 0, moved = false;
  const stop = () => { cancelAnimationFrame(raf); raf = 0; el = null; };
  const frame = (now: number) => {
    raf = 0;
    if (!el || !el.isConnected || Math.abs(el.scrollTop - lastPos) > 2) return stop();
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
    pos += (to - pos) * (1 - Math.exp(-60 * LERP * dt));
    const done = Math.abs(to - pos) < 0.5; if (done) pos = to;
    el.scrollTo({ top: pos, behavior: "instant" as ScrollBehavior }); lastPos = el.scrollTop;
    if (done) stop(); else raf = requestAnimationFrame(frame);
  };
  const onWheel = (e: WheelEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
    jumpCancel?.();
    if (!isNotch(e)) return;
    const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    const dir = Math.sign(delta), now = performance.now(), found = scrollerFor(e.target, dir);
    if (found === CONTAINED) return;
    let target = found;
    if (!moved && el && raf && now - lastWheel < 300 && Math.sign(to - pos) === dir && canScroll(el, dir)) target = el;
    lastWheel = now; moved = false;
    if (!target) return;
    e.preventDefault();
    if (el !== target || !raf) { cancelAnimationFrame(raf); raf = 0; el = target; pos = to = target.scrollTop; last = performance.now() - 1000 / 60; }
    to = Math.max(0, Math.min(target.scrollHeight - target.clientHeight, to + delta));
    lastPos = target.scrollTop;
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const cancel = () => { if (el) stop(); };
  let mx = -1, my = -1;
  const onMove = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; if (Math.abs(e.clientX - mx) + Math.abs(e.clientY - my) > 3) moved = true; mx = e.clientX; my = e.clientY; };
  const kill = () => { cancel(); jumpCancel?.(); };
  addEventListener("wheel", onWheel, { passive: false }); addEventListener("pointerdown", cancel, true);
  addEventListener("pointermove", onMove, { passive: true, capture: true });
  addEventListener("touchstart", kill, { passive: true, capture: true }); addEventListener("keydown", kill, true);
  return () => { stop(); removeEventListener("wheel", onWheel); removeEventListener("pointerdown", cancel, true);
    removeEventListener("pointermove", onMove, true); removeEventListener("touchstart", kill, true); removeEventListener("keydown", kill, true); };
}

function ease(x: number) {
  const [x1, y1, x2, y2] = [0.65, 0, 0.35, 1];
  const bx = (t: number) => 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t;
  const by = (t: number) => 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 24; i++) { t = (lo + hi) / 2; if (bx(t) < x) lo = t; else hi = t; }
  return by(t);
}
const OFFSET = 68;
const topOf = (id: string) => { const el = document.getElementById(id); return el ? Math.max(0, el.getBoundingClientRect().top + scrollY - OFFSET) : 0; };
/** Glide the window to a section on the app curve; any wheel, touch or key ends it. */
export function scrollToSection(id: string, onDone?: () => void) {
  jumpCancel?.();
  const from = scrollY, dist = Math.abs(topOf(id) - from);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || dist < 2) { scrollTo({ top: topOf(id), behavior: "instant" as ScrollBehavior }); onDone?.(); return; }
  const dur = ms(Math.min(800, 450 + dist * 0.05)), start = performance.now(); let raf = 0;
  const end = () => { cancelAnimationFrame(raf); jumpCancel = null; onDone?.(); };
  jumpCancel = end;
  const step = (now: number) => {
    const p = Math.min(1, (now - start) / dur);
    scrollTo({ top: from + (topOf(id) - from) * ease(p), behavior: "instant" as ScrollBehavior });
    if (p < 1) raf = requestAnimationFrame(step); else end();
  };
  raf = requestAnimationFrame(step);
}
