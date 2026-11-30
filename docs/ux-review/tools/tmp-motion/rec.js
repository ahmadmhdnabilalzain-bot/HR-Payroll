// in-page recorder
(() => {
  const effOp = (el) => { let o = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
  let cls = [];
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) cls.push({ t: e.startTime, v: e.value, inp: e.hadRecentInput,
    src: (e.sources || []).slice(0, 3).map((s) => (s.node && s.node.nodeType === 1 ? (s.node.tagName + "." + String(s.node.className).slice(0, 30)) : "?") + " " + Math.round(s.previousRect.y) + ">" + Math.round(s.currentRect.y) + " h" + Math.round(s.previousRect.height) + ">" + Math.round(s.currentRect.height)) }); }).observe({ type: "layout-shift", buffered: false }); } catch {}
  window.__start = (watch, ms = 700) => {
    const t0 = performance.now(); const frames = []; let last = t0; let lt = [];
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) lt.push({ t: Math.round(e.startTime - t0), d: Math.round(e.duration) }); }).observe({ type: "longtask" }); } catch {}
    window.__res = null;
    const tick = () => {
      const now = performance.now();
      const el = document.querySelector(watch || "main h1");
      const r = el ? el.getBoundingClientRect() : null;
      const cur = document.querySelector("nav [aria-current='page']");
      frames.push({ t: +(now - t0).toFixed(1), d: +(now - last).toFixed(1), txt: el ? (el.innerText || el.getAttribute("aria-label") || "").slice(0, 30) : null,
        op: el ? +effOp(el).toFixed(2) : null, y: r ? Math.round(r.top) : null, x: r ? Math.round(r.left) : null,
        rail: cur ? cur.innerText.trim().slice(0, 14) : null, an: document.getAnimations().filter((a) => a.playState === "running").length });
      last = now;
      if (now - t0 < ms) requestAnimationFrame(tick);
      else window.__res = { t0, frames, cls: cls.filter((c) => c.t >= t0 - 1).map((c) => ({ ...c, t: Math.round(c.t - t0) })), lt };
    };
    requestAnimationFrame(tick);
  };
  window.__arm = (watch, ms) => { const on = () => { removeEventListener("click", on, true); removeEventListener("keydown", on, true); window.__start(watch, ms); };
    addEventListener("click", on, true); addEventListener("keydown", on, true); };
  // freeze: pause all animations at t ms after trigger and keep pausing new ones
  window.__freezeAt = (t) => { const on = () => { removeEventListener("click", on, true); removeEventListener("keydown", on, true); removeEventListener("hashchange", on, true);
      const t0 = performance.now();
      const go = () => { const hold = () => { for (const a of document.getAnimations()) { try { if (a.playState === "running") a.pause(); } catch {} } window.__frozen = performance.now() - t0; requestAnimationFrame(hold); }; hold(); };
      if (t <= 0) requestAnimationFrame(go); else setTimeout(go, t); };
    addEventListener("click", on, true); addEventListener("keydown", on, true); };
})();
