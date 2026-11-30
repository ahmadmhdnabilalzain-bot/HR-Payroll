/*
 * In-page overlay for the recordings: a visible cursor and click ripples.
 * Injected with addInitScript. It lives in a manual popover so it stays
 * above modal dialogs (the top layer); it is re-promoted while a dialog
 * is open. Physical left/top and dir="ltr", so the Arabic chapter does
 * not flip it. The page's own pointer events are untouched
 * (pointer-events: none).
 */
(() => {
  if (window.__tvOverlay) return;
  const state = { x: 960, y: 540, visible: false };
  let host, cursor, layer;

  const build = () => {
    host = document.createElement("div");
    host.setAttribute("popover", "manual");
    host.setAttribute("dir", "ltr");
    host.setAttribute("aria-hidden", "true");
    host.style.cssText = "all:unset;position:fixed;left:0;top:0;width:0;height:0;" +
      "overflow:visible;pointer-events:none;z-index:2147483647;background:none;border:0;";
    layer = document.createElement("div");
    layer.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;";
    cursor = document.createElement("div");
    cursor.style.cssText = "position:fixed;left:0;top:0;width:32px;height:32px;" +
      "pointer-events:none;will-change:transform;opacity:0;transition:opacity .2s;" +
      "filter:drop-shadow(0 2px 3px rgba(0,0,0,.35));";
    cursor.innerHTML = '<svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M5 3 L5 24.5 L10.6 19.6 L14.4 28 L18.2 26.3 L14.5 18 L21.8 17.6 Z" ' +
      'fill="#10151c" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/></svg>';
    host.append(layer, cursor);
    document.documentElement.append(host);
    promote();
    place();
  };

  const promote = () => {
    if (!host) return;
    try {
      if (host.matches(":popover-open")) host.hidePopover();
      host.showPopover();
    } catch { /* popover unsupported: z-index alone */ }
  };

  const place = () => {
    if (!cursor) return;
    cursor.style.transform = `translate(${state.x - 5}px, ${state.y - 3}px)`;
    cursor.style.opacity = state.visible ? "1" : "0";
  };

  const ripple = (x, y) => {
    if (!layer) return;
    const r = document.createElement("div");
    r.style.cssText = `position:fixed;left:${x - 8}px;top:${y - 8}px;width:16px;height:16px;` +
      "border-radius:50%;border:3px solid #10151c;box-shadow:0 0 0 2px #fff;" +
      "pointer-events:none;opacity:.9;";
    layer.append(r);
    const a = r.animate([
      { transform: "scale(.4)", opacity: 0.95 },
      { transform: "scale(4.2)", opacity: 0 },
    ], { duration: 650, easing: "cubic-bezier(.2,.7,.3,1)" });
    a.onfinish = () => r.remove();
    promote();
  };

  const start = () => {
    build();
    addEventListener("mousemove", (e) => {
      state.x = e.clientX; state.y = e.clientY; state.visible = true; place();
    }, true);
    addEventListener("mousedown", (e) => ripple(e.clientX, e.clientY), true);
    // A modal dialog opens after the cursor: lift the cursor above it.
    new MutationObserver(promote).observe(document.documentElement,
      { childList: true, subtree: true, attributes: true, attributeFilter: ["open"] });
    setInterval(() => {
      if (document.querySelector("dialog[open]")) promote();
    }, 250);
  };

  window.__tvOverlay = {
    set(x, y, visible = true) { state.x = x; state.y = y; state.visible = visible; place(); },
    hide() { state.visible = false; place(); },
    ripple,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else start();
})();
