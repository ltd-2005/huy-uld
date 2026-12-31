import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { X } from "./plan";
import { esc, f1, f2, nf, upX, sideGrid, freeBoxes } from "./draw";

type Opts = { col: (h: string) => string; std: number[]; onPick: (html: string) => void };
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

export class Viewer {
  ren: THREE.WebGLRenderer; scene = new THREE.Scene(); cam: THREE.OrthographicCamera; F = 300; curView = "iso"; showFree = false; ctl: OrbitControls;
  grp = new THREE.Group(); boxG = new THREE.BoxGeometry(1, 1, 1); edgeG: THREE.EdgesGeometry; lineM: THREE.LineBasicMaterial;
  mats = new Map<string, THREE.Material>(); hl: THREE.LineSegments; raf = 0; vis = true; t0 = 0; animating = false;
  explodeGap = 0; showHull = true; showStd = true; U: any = null; o!: Opts; reduce: boolean; dpr: number; dprMove: number; slowT: any = 0;
  ro: ResizeObserver; io: IntersectionObserver; camAnim: any = null; dark = false; shown = false;
  constructor(public cvs: HTMLCanvasElement) {
    const coarse = matchMedia("(hover: none), (pointer: coarse)").matches;
    const low = coarse || (navigator.hardwareConcurrency || 8) <= 4 || ((navigator as any).deviceMemory || 8) <= 4;
    this.reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.dpr = Math.min(devicePixelRatio || 1, low ? 1.5 : 2); this.dprMove = Math.min(this.dpr, low ? 0.85 : 1.15);
    this.ren = new THREE.WebGLRenderer({ canvas: cvs, antialias: !low, alpha: true, powerPreference: "high-performance" });
    this.ren.setPixelRatio(this.dpr);
    // Orthographic: true proportions in every view (no perspective shrink), like the 2D drawings.
    this.cam = new THREE.OrthographicCamera(-this.F, this.F, this.F, -this.F, -6000, 8000);
    this.cam.position.set(-470, 400, 420);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x9a978e, 1.6));
    const d1 = new THREE.DirectionalLight(0xffffff, 1.5); d1.position.set(260, 520, 340); this.scene.add(d1);
    const d2 = new THREE.DirectionalLight(0xffffff, 0.5); d2.position.set(-300, 200, -300); this.scene.add(d2);
    this.edgeG = new THREE.EdgesGeometry(this.boxG);
    this.lineM = new THREE.LineBasicMaterial({ color: 0x26251f, transparent: true, opacity: 0.3 });
    this.hl = new THREE.LineSegments(this.edgeG, new THREE.LineBasicMaterial({ color: 0xc8412b, depthTest: false, transparent: true }));
    this.hl.renderOrder = 9; this.hl.visible = false; this.scene.add(this.hl);
    this.scene.add(this.grp);
    this.ctl = new OrbitControls(this.cam, cvs);
    this.ctl.enableDamping = !this.reduce; this.ctl.dampingFactor = 0.09; this.ctl.minZoom = 0.35; this.ctl.maxZoom = 8; this.ctl.zoomSpeed = 1.2;
    this.ctl.maxPolarAngle = Math.PI / 2; this.ctl.target.set(0, 90, 0); this.ctl.update();
    this.ctl.addEventListener("change", () => this.req());
    this.ctl.addEventListener("start", () => this.speed(true));
    this.ctl.addEventListener("end", () => this.speed(false));
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(cvs);
    this.io = new IntersectionObserver((es) => { this.vis = es[0].isIntersecting; if (this.vis) this.req(); }); this.io.observe(cvs);
    document.addEventListener("visibilitychange", this.onVis);
    let down: { x: number; y: number } | null = null;
    cvs.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
    cvs.addEventListener("pointerup", (e) => { if (down && Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) < 6) this.pick(e); down = null; });
  }
  onVis = () => { if (!document.hidden) this.req(); };
  speed(on: boolean) {
    clearTimeout(this.slowT);
    if (on) { if (this.ren.getPixelRatio() !== this.dprMove) { this.ren.setPixelRatio(this.dprMove); this.size(); } }
    else this.slowT = setTimeout(() => { this.ren.setPixelRatio(this.dpr); this.size(); }, 220);
  }
  size() { const w = this.cvs.clientWidth, h = this.cvs.clientHeight; if (!w || !h) return; this.ren.setSize(w, h, false); const a = w / h; this.cam.left = -this.F * a; this.cam.right = this.F * a; this.cam.top = this.F; this.cam.bottom = -this.F; this.cam.updateProjectionMatrix(); this.req(); }
  get aspect() { const w = this.cvs.clientWidth, h = this.cvs.clientHeight; return w && h ? w / h : 1.6; }
  req() { if (!this.raf) this.raf = requestAnimationFrame(this.frame); }
  frame = (now: number) => {
    this.raf = 0; if (!this.vis || document.hidden) return;
    let more = false;
    if (this.animating) {
      const t = (now - this.t0) / 1000; let done = true;
      this.grp.children.forEach((m) => { const u = m.userData; if (u.ty === undefined) return; const k = Math.min(1, Math.max(0, (t - u.delay) / 0.5)); if (k < 1) done = false; m.position.y = u.ty + this.explodeGap * u.lv + (1 - ease(k)) * 70; });
      if (done) this.animating = false; else more = true;
    }
    if (this.camAnim) {
      const a = this.camAnim; const k = this.reduce ? 1 : Math.min(1, (now - a.t0) / 650); const e = ease(k);
      this.cam.position.lerpVectors(a.p0, a.p1, e); this.ctl.target.lerpVectors(a.q0, a.q1, e); this.cam.zoom = a.z0 + (a.z1 - a.z0) * e; this.cam.updateProjectionMatrix();
      if (k >= 1) this.camAnim = null; else more = true;
    }
    if (this.ctl.update()) more = true;
    this.ren.render(this.scene, this.cam);
    if (more) this.req();
  };
  mat(c: string, op = 1) {
    const k = c + op; let m = this.mats.get(k);
    if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0.04, transparent: op < 1, opacity: op }); this.mats.set(k, m); }
    return m;
  }
  clear() {
    this.hl.visible = false;
    this.grp.traverse((m: any) => { if (m.userData.own) { m.geometry?.dispose(); m.material?.dispose?.(); } if (m.userData.lab) { m.material.map?.dispose(); m.material.dispose(); } });
    this.scene.remove(this.grp); this.grp = new THREE.Group(); this.scene.add(this.grp);
  }
  addBox(cx: number, cy: number, cz: number, w: number, h: number, d: number, color: string, lv: number, delay: number, info: string, op = 1) {
    const m = new THREE.Mesh(this.boxG, this.mat(color, op)); m.scale.set(w, h, d); m.position.set(cx, cy, cz);
    m.userData = { lv, ty: cy, delay, info }; this.grp.add(m);
    const e = new THREE.LineSegments(this.edgeG, this.lineM); e.scale.copy(m.scale); e.position.copy(m.position); e.userData = { lv, ty: cy, delay }; this.grp.add(e);
  }
  hull(U: any) {
    const T = U.T, Y = U.Y, sh = new THREE.Shape(); const len = T.ax === "x" ? X : Y;
    const fn = T.ax === "x" ? (u: number) => T.c(u, Y / 2) : (u: number) => T.c(X / 2, u);
    sh.moveTo(0, 0); for (let u = 0; u <= len; u += 2) sh.lineTo(Math.min(u, len), fn(Math.min(u, len))); sh.lineTo(len, 0); sh.lineTo(0, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: T.ax === "x" ? Y : X, bevelEnabled: false, steps: 1 });
    const M = new THREE.Matrix4();
    if (T.ax === "x") M.set(1, 0, 0, -X / 2, 0, 1, 0, 0, 0, 0, 1, -Y / 2, 0, 0, 0, 1); else M.set(0, 0, 1, -X / 2, 0, 1, 0, 0, 1, 0, 0, -Y / 2, 0, 0, 0, 1);
    g.applyMatrix4(M);
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x2f4fb5, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }));
    const ed = new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), new THREE.LineBasicMaterial({ color: this.dark ? 0x8fa6f2 : 0x2f4fb5, transparent: true, opacity: 0.6 }));
    mesh.userData = { own: 1, hull: 1 }; ed.userData = { own: 1, hull: 1 }; this.grp.add(mesh, ed);
  }
  show(U: any, o: Opts, animate = true) {
    this.U = U; this.o = o; this.clear();
    const Y = U.Y, sx = -X / 2, sz = -Y / 2;
    const base = new THREE.Mesh(new THREE.BoxGeometry(X + 4, 5, Y + 4), new THREE.MeshStandardMaterial({ color: 0xd9d7d1, metalness: 0.1, roughness: 0.7 }));
    base.position.y = -2.5; base.userData = { own: 1 }; this.grp.add(base);
    this.hull(U);
    const [sL, sW, sH] = o.std; const col = o.col;
    const order = [...U.pos].sort((a: any, b: any) => a.j - b.j || a.i - b.i);
    order.forEach((p: any, pi: number) => {
      let y = 0, lv = 0; const a = p.oa, b = p.ob, cx = sx + p.ox + a / 2, cz = sz + p.oy + b / 2;
      const dl = () => (animate && !this.reduce ? lv * 0.16 + pi * 0.045 : 0);
      const sk0 = p.stack.length ? p.stack[0].sk || 0 : (p.cart[0] && p.cart[0].sk) || 0;
      if (sk0) { for (const k of [-1, 0, 1]) this.addBox(cx, sk0 / 2, cz + k * (b / 2 - 8), a - 2, sk0, 12, "#9a6b3f", 0, dl(), `Giá gỗ ${sk0} cm · vị trí ${p.j + 1}-${p.i + 1}`); y += sk0; }
      p.stack.forEach((q: any, k: number) => {
        let w = a, d = b; if (k) { const ux = upX(q, p); w = ux; d = ux === q.L ? q.W : q.L; }
        this.addBox(cx + (q.sx || 0), y + q.H / 2, cz + (q.sy || 0), w - 0.6, q.H - 0.4, d - 0.6, col(q.hb), lv, dl(),
          `<b>${esc(q.hb)}</b>${q.mb ? " · " + esc(q.mb) : ""}<br>${q.L}×${q.W}×${f1(q.H)} cm · ${nf(q.kg)} kg<br>Vị trí ${p.j + 1}-${p.i + 1}, tầng ${k + 1}${q.ns ? " · không chồng" : ""}`);
        y += q.H; lv++;
      });
      for (const c of p.side || []) {
        const G = sideGrid(c), im = new THREE.InstancedMesh(this.boxG, this.mat(col(c.hb), 0.92), c.n);
        im.userData = { lv: 1, ty: 0, delay: dl(), info: c.pal ? `<b>${esc(c.hb)}</b>${c.mb ? " · " + esc(c.mb) : ""}<br>${c.L}×${c.W}×${f1(c.H)} cm · ${nf(c.kg || 0)} kg<br>Đặt cạnh, vị trí ${p.j + 1}-${p.i + 1}` : `<b>${esc(c.hb)}</b> · carton ${c.L}×${c.W}×${c.H}<br>${c.n} kiện ${c.top ? "trên đầu chồng" : "đặt cạnh"}, vị trí ${p.j + 1}-${p.i + 1}` };
        const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(G.cl - 1.2, c.H - 1, G.cw - 1.2);
        const ox = cx + c.dx - Math.min(c.w, G.na * G.cl) / 2, oz = cz + c.dy - Math.min(c.d, G.nb * G.cw) / 2;
        for (let t = 0; t < c.n; t++) { const L2 = Math.floor(t / G.per), r2 = t % G.per, ia = r2 % G.na, ib = Math.floor(r2 / G.na);
          m4.compose(new THREE.Vector3(ox + G.cl * (ia + 0.5), c.z + c.H * (L2 + 0.5), oz + G.cw * (ib + 0.5)), q4, s3); im.setMatrixAt(t, m4); }
        this.grp.add(im);
      }
      for (const c of p.cart) {
        if (c.off) y += c.off;
        const A = c.fw ?? a, B = c.fd ?? b, X = cx + (c.fx || 0), Z = cz + (c.fy || 0);
        if (c.volOnly) { this.addBox(X, y + c.h / 2, Z, A - 2, c.h - 0.4, B - 2, col(c.hb), lv, dl(), `<b>${esc(c.hb)}</b> · hàng theo CBM<br>${c.fluid ? "" : c.n + " kiện · "}${f2(c.cbm || 0)} CBM`, 0.55); y += c.h; lv++; continue; }
        let cl = c.L, cw = c.W, na = Math.floor(A / cl), nb = Math.floor(B / cw);
        if (Math.floor(A / c.W) * Math.floor(B / c.L) > na * nb) { cl = c.W; cw = c.L; na = Math.floor(A / cl); nb = Math.floor(B / cw); }
        const per = Math.max(1, na * nb), layers = Math.ceil(c.n / per);
        const im = new THREE.InstancedMesh(this.boxG, this.mat(col(c.hb), 0.92), c.n);
        im.userData = { lv, ty: 0, delay: dl(), info: `<b>${esc(c.hb)}</b> · carton ${c.L}×${c.W}×${c.H}<br>${c.n} kiện trên vị trí ${p.j + 1}-${p.i + 1}` };
        const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(cl - 1.2, c.H - 1, cw - 1.2);
        for (let t = 0; t < c.n; t++) { const L2 = Math.floor(t / per), r2 = t % per, ia = r2 % na, ib = Math.floor(r2 / na);
          m4.compose(new THREE.Vector3(X - (na * cl) / 2 + cl * (ia + 0.5), y + c.H * (L2 + 0.5), Z - (nb * cw) / 2 + cw * (ib + 0.5)), q4, s3); im.setMatrixAt(t, m4); }
        this.grp.add(im); y += layers * c.H; lv += layers;
      }
      if (p.std) {
        const cwid = p.x1 - p.x0;
        const w = p.stack.length ? Math.min(a, sL <= a + 2 ? sL : sW) : Math.min(cwid, sL <= cwid ? sL : sW); const d = w === sL ? sW : sL;
        // ô sàn trống rộng: lưới kiện chuẩn theo cả hai chiều; trên đầu chồng: một cột
        const na = p.stack.length ? 1 : Math.max(1, Math.floor(a / w)), nb = p.stack.length ? 1 : Math.max(1, Math.floor(b / d));
        const y00 = y;
        for (let ia = 0; ia < na; ia++) for (let ib = 0; ib < nb; ib++) { y = y00; const ex = cx - (na * w) / 2 + w * (ia + 0.5), ez = cz - (nb * d) / 2 + d * (ib + 0.5);
        for (let k = 0; k < (p.stdL ?? p.std); k++) {
          const e = new THREE.LineSegments(this.edgeG, new THREE.LineDashedMaterial({ color: this.dark ? 0x8d897f : 0x8a877e, dashSize: 6, gapSize: 4 }));
          e.userData = { own: 1, std: 1, lv, ty: y + sH / 2, delay: dl() + 0.2 };
          e.scale.set(w - 2, sH - 1, d - 2); e.position.set(ex, y + sH / 2, ez); e.computeLineDistances(); this.grp.add(e); y += sH;
        } }
        lv += p.stdL ?? p.std;
      }
    });
    // every empty region (floor gaps, beside stacks, under the step, stack tops) as boxes with D×R×C
    freeBoxes(U).forEach((fb, k) => {
      const cx = sx + fb.x0 + fb.w / 2, cz = sz + fb.y0 + fb.d / 2, fy = fb.z + fb.h / 2, lvF = 0;
      const info = `<b>Khoảng trống ${k + 1}</b>${fb.floor ? " · từ sàn" : ` · từ độ cao ${f1(fb.z)} cm`}<br>${f1(fb.w)}×${f1(fb.d)}×${f1(fb.h)} cm · ${f2(fb.cbm)} CBM`;
      const m = new THREE.Mesh(this.boxG, this.freeMat()); m.scale.set(fb.w - 2, fb.h - 1.5, fb.d - 2); m.position.set(cx, fy, cz);
      m.userData = { free: 1, lv: lvF, ty: fy, delay: 0.3, info }; m.renderOrder = 2; this.grp.add(m);
      const e = new THREE.LineSegments(this.edgeG, this.freeLine()); e.scale.copy(m.scale); e.position.copy(m.position); e.computeLineDistances();
      e.userData = { free: 1, lv: lvF, ty: fy, delay: 0.3 }; this.grp.add(e);
      const t = this.label(`${f1(fb.w)}×${f1(fb.d)}×${f1(fb.h)}`); t.position.set(cx, fy, cz); t.userData = { free: 1, lab: 1, lv: lvF, ty: fy, delay: 0.3 }; this.grp.add(t);
    });
    // tầng xoay: upper row turned 90° to sit under the higher part of the contour
    (U.decks || []).forEach((dk: any, di: number) => dk.slots.forEach((t: any[], k: number) => {
      let y = dk.z; const cx = sx + dk.x0 + k * dk.a + dk.a / 2, cz = sz + dk.y0 + dk.b / 2;
      const lv0 = 1 + Math.max(0, ...U.pos.filter((p: any) => p.j === dk.j).map((p: any) => p.stack.length));
      t.forEach((q: any, L: number) => {
        this.addBox(cx, y + q.H / 2, cz, dk.a - 0.6, q.H - 0.4, dk.b - 0.6, col(q.hb), lv0 + L, animate && !this.reduce ? 0.5 + Math.min(di, 8) * 0.1 + k * 0.06 + L * 0.16 : 0,
          `<b>${esc(q.hb)}</b>${q.mb ? " · " + esc(q.mb) : ""}<br>${q.L}×${q.W}×${f1(q.H)} cm · ${nf(q.kg)} kg<br>Tầng trên: đặt ${dk.a}×${dk.b} ở độ cao ${f1(dk.z)}, cách mép trái ${f1(dk.x0)}, cách cạnh trước ${f1(dk.y0)} cm, trần ở đó ${f1(dk.c)}`);
        y += q.H; });
    }));
    for (const b of U.stdBox || []) {
      const e = new THREE.LineSegments(this.edgeG, new THREE.LineDashedMaterial({ color: this.dark ? 0x8d897f : 0x8a877e, dashSize: 6, gapSize: 4 }));
      e.userData = { own: 1, std: 1, lv: 2, ty: b.z + sH / 2, delay: 0.6 }; e.scale.set(b.a - 2, sH - 1, b.b - 2);
      e.position.set(sx + b.x0 + b.a / 2, b.z + sH / 2, sz + b.y0 + b.b / 2); e.computeLineDistances(); this.grp.add(e);
    }
    this.applyToggles();
    this.t0 = performance.now(); this.animating = true;
    if (!this.reduce && animate) this.grp.children.forEach((m) => { if (m.userData.ty !== undefined) m.position.y = m.userData.ty + 70; });
    const first = !this.shown; this.shown = true;
    this.size(); this.view(first ? "iso" : this.curView, first);
    this.req();
  }
  applyToggles() { this.grp.children.forEach((m) => { if (m.userData.hull) m.visible = this.showHull; if (m.userData.std) m.visible = this.showStd; if (m.userData.free) m.visible = this.showFree; }); this.req(); }
  fm: THREE.Material | null = null; fl: THREE.Material | null = null; fdk: boolean | null = null;
  freeKeep() { if (this.fdk !== this.dark) { this.fm?.dispose(); this.fl?.dispose(); this.fm = this.fl = null; this.fdk = this.dark; } }
  freeMat() { this.freeKeep(); return (this.fm ||= new THREE.MeshBasicMaterial({ color: this.dark ? 0x6cc597 : 0x2e7a55, transparent: true, opacity: this.dark ? 0.1 : 0.08, depthWrite: false })); }
  freeLine() { this.freeKeep(); return (this.fl ||= new THREE.LineDashedMaterial({ color: this.dark ? 0x6cc597 : 0x2e7a55, dashSize: 5, gapSize: 3, transparent: true, opacity: 0.9 })); }
  label(txt: string) {
    const fs = 30, pad = 14, c = document.createElement("canvas"), g = c.getContext("2d")!;
    const font = `600 ${fs}px "Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif`; g.font = font;
    const w = Math.ceil(g.measureText(txt).width) + pad * 2, h = fs + 18; c.width = w; c.height = h;
    g.font = font; g.fillStyle = this.dark ? "rgba(32,32,32,.92)" : "rgba(255,255,255,.94)";
    const r = h / 2; g.beginPath(); g.moveTo(r, 0); g.lineTo(w - r, 0); g.arc(w - r, r, r, -Math.PI / 2, Math.PI / 2); g.lineTo(r, h); g.arc(r, r, r, Math.PI / 2, Math.PI * 1.5); g.fill();
    g.fillStyle = this.dark ? "#6cc597" : "#2e7a55"; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText(txt, w / 2, h / 2 + 1);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    const k = 0.42; sp.scale.set(w * k, h * k, 1); sp.renderOrder = 10; return sp;
  }
  setExplode(g: number) { this.explodeGap = g; this.hl.visible = false; this.grp.children.forEach((m) => { const u = m.userData; if (u.ty !== undefined) m.position.y = u.ty + u.lv * g; }); this.req(); }
  view(k: string, instant = false) {
    this.curView = k;
    const top = this.U ? this.U.T.top : 244, Y = this.U ? this.U.Y : 244;
    const t: any = { iso: [-0.75, 1.05], top: [0, 0.001], front: [0, Math.PI / 2], side: [Math.PI / 2, Math.PI / 2] }[k];
    const [th, ph] = t, d = 1200; const q1 = new THREE.Vector3(0, top / 2, 0);
    const dir = new THREE.Vector3(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th));
    const p1 = dir.clone().multiplyScalar(d).add(q1);
    // fit: project the contour's bounding box on the view plane
    const o = new THREE.Object3D(); o.position.copy(p1); o.up.set(0, 1, 0); o.lookAt(q1); o.updateMatrixWorld();
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(o.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(o.quaternion);
    let ex = 0, ey = 0;
    for (const x of [-X / 2, X / 2]) for (const y of [0, top]) for (const z of [-Y / 2, Y / 2]) { const v = new THREE.Vector3(x, y, z).sub(q1); ex = Math.max(ex, Math.abs(v.dot(right))); ey = Math.max(ey, Math.abs(v.dot(up))); }
    const z1 = Math.min((this.F * this.aspect) / (ex * 1.16), this.F / (ey * 1.2));
    this.camAnim = { t0: instant ? -1e9 : performance.now(), p0: this.cam.position.clone(), p1, q0: this.ctl.target.clone(), q1, z0: this.cam.zoom, z1 }; this.req();
  }
  pick(e: PointerEvent) {
    const r = this.cvs.getBoundingClientRect();
    const v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(v, this.cam);
    const hits = rc.intersectObjects(this.grp.children.filter((m: any) => (m.isMesh || m.isInstancedMesh) && m.userData.info && m.visible), false);
    const hit = hits.find((h) => !h.object.userData.free) || hits[0];
    this.o?.onPick(hit ? hit.object.userData.info : "");
    if (hit) {
      const m4 = new THREE.Matrix4();
      if ((hit.object as any).isInstancedMesh) { (hit.object as THREE.InstancedMesh).getMatrixAt(hit.instanceId!, m4); m4.premultiply(hit.object.matrixWorld); } else m4.copy(hit.object.matrixWorld);
      m4.decompose(this.hl.position, this.hl.quaternion, this.hl.scale); this.hl.scale.addScalar(1.5); this.hl.visible = true;
    } else this.hl.visible = false;
    this.req();
  }
  dispose() {
    cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); document.removeEventListener("visibilitychange", this.onVis);
    this.clear(); this.ctl.dispose(); this.ren.dispose();
  }
}
