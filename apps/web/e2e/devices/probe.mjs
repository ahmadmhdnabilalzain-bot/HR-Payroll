/**
 * The in-page measurement. `probe` runs inside the page (Playwright
 * serialises the function), so it uses nothing from this module: only
 * the browser's own globals. It reads, never changes, the page, and
 * returns plain data for every per-page check. The checks that need no
 * page (viewport-fit, the :hover scan) live in css-scan.mjs.
 *
 * Offenders carry a short selector, the box, and a text hint, so the
 * report can name them without a screenshot.
 */
export function probe(limits) {
  const iw = window.innerWidth;
  const ih = window.innerHeight;
  const slack = limits.slack;
  const cap = (list, n) => list.slice(0, n);

  const sel = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += `#${el.id}`;
    const cls = typeof el.className === "string"
      ? el.className.trim().split(/\s+/).filter(Boolean) : [];
    if (cls.length > 0) {
      s += "." + cls.slice(0, 2).map((c) => c.replace(/_[A-Za-z0-9-]{5,}$/,
        "")).join(".");
    }
    if (el.tagName === "INPUT") {
      s += `[${el.type}${el.name ? `:${el.name}` : ""}]`;
    }
    const label = el.getAttribute("aria-label")
      || el.getAttribute("placeholder")
      || (el.textContent || "").replace(/\s+/g, " ").trim();
    if (label) s += ` "${label.slice(0, 28)}"`;
    return s;
  };
  const box = (r) => [Math.round(r.left), Math.round(r.top),
    Math.round(r.width), Math.round(r.height)];

  const shown = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1) return false;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none") return false;
    if (Number(cs.opacity) === 0) return false;
    if (typeof el.checkVisibility === "function"
      && !el.checkVisibility()) return false;
    return true;
  };
  const inertTree = (el) => !!el.closest("[inert],[aria-hidden=true]");

  // 1. horizontal page scroll
  const de = document.documentElement;
  const hscroll = {
    scrollWidth: de.scrollWidth, bodyScrollWidth: document.body.scrollWidth,
    innerWidth: iw, over: Math.max(de.scrollWidth,
      document.body.scrollWidth) > iw + slack,
  };

  // 2. cut off at an edge, outside intentionally scrollable regions
  const edge = [];
  const all = Array.from(document.body.querySelectorAll("*"))
    .filter((e) => !/^(SCRIPT|STYLE|LINK|META|HEAD|PATH|DEFS)$/i
      .test(e.tagName) && !(e instanceof SVGElement
      && e.ownerSVGElement !== null));
  for (const el of all) {
    const r = el.getBoundingClientRect();
    if (r.right <= iw + slack && r.left >= -slack) continue;
    if (!shown(el) || inertTree(el)) continue;
    let held = false;
    for (let a = el.parentElement; a && a !== document.body
      && a !== de; a = a.parentElement) {
      if (getComputedStyle(a).overflowX === "visible") continue;
      const ar = a.getBoundingClientRect();
      if (ar.right <= iw + slack && ar.left >= -slack) {
        held = true;
        break;
      }
    }
    if (!held) edge.push(el);
  }
  const edgeSet = new Set(edge);
  const cutoff = edge.filter((e) => !edgeSet.has(e.parentElement))
    .map((e) => ({ sel: sel(e), box: box(e.getBoundingClientRect()) }));

  // 3. tap targets: interactive elements, 44 x 44 css px
  const interactive = "a[href],button,input:not([type=hidden]),select,"
    + "textarea,summary,[role=button],[role=link],[role=tab],"
    + "[role=menuitem],[role=menuitemradio],[role=menuitemcheckbox],"
    + "[role=checkbox],[role=switch],[role=radio],[role=option],"
    + "[role=combobox],[tabindex]:not([tabindex='-1'])";
  const inProse = (el) => {
    if (el.tagName !== "A") return false;
    if (getComputedStyle(el).display !== "inline") return false;
    const p = el.parentElement;
    if (p === null) return false;
    return Array.from(p.childNodes).some((n) => n.nodeType === 3
      && n.textContent.trim().length > 1);
  };
  const reach = (el, r) => {
    const m = limits.tap / 2 - 1;
    const pts = [[r.left + r.width / 2 - m, r.top + r.height / 2 - m],
      [r.left + r.width / 2 + m, r.top + r.height / 2 - m],
      [r.left + r.width / 2 - m, r.top + r.height / 2 + m],
      [r.left + r.width / 2 + m, r.top + r.height / 2 + m]]
      .filter(([x, y]) => x >= 0 && y >= 0 && x < iw && y < ih);
    return pts.length > 0 && pts.every(([x, y]) => {
      const hit = document.elementFromPoint(x, y);
      return hit !== null && (el.contains(hit) || hit.contains(el)
        && hit.closest(interactive) === el);
    });
  };
  const tapView = [];
  const tapPage = [];
  for (const el of document.querySelectorAll(interactive)) {
    if (el.disabled || el.getAttribute("aria-disabled") === "true") continue;
    if (inertTree(el) || el.parentElement?.closest(interactive)
      && el.tagName !== "INPUT") continue;
    let r = el.getBoundingClientRect();
    if (el.tagName === "INPUT" && /^(checkbox|radio)$/.test(el.type)) {
      const lab = el.closest("label") || (el.labels && el.labels[0]);
      if (lab) r = lab.getBoundingClientRect();
    }
    if (r.width <= 1 || r.height <= 1 || !shown(el)) continue;
    if (inProse(el)) continue;
    const small = r.width < limits.tap - 0.5 || r.height < limits.tap - 0.5;
    if (!small || reach(el, r)) continue;
    const rec = { sel: sel(el), box: box(r) };
    tapPage.push(rec);
    if (r.bottom > 0 && r.top < ih && r.right > 0 && r.left < iw) {
      tapView.push(rec);
    }
  }

  // 4. form inputs under 16 px zoom the page on iOS
  const inputFont = [];
  const fields = "input:not([type=checkbox]):not([type=radio])"
    + ":not([type=range]):not([type=hidden]):not([type=button])"
    + ":not([type=submit]):not([type=reset]):not([type=file])"
    + ":not([type=color]):not([type=image]),select,textarea,"
    + "[contenteditable=true]";
  for (const el of document.querySelectorAll(fields)) {
    if (!shown(el) || inertTree(el)) continue;
    const px = parseFloat(getComputedStyle(el).fontSize);
    if (px < limits.inputFont) {
      inputFont.push({ sel: sel(el), px,
        box: box(el.getBoundingClientRect()) });
    }
  }

  // 5. fixed bottom bars and the safe-area inset (CSSOM, not computed:
  // an emulated device resolves env(safe-area-inset-bottom) to 0).
  const holders = new Set();
  const rules = [];
  const walk = (list) => {
    for (const r of Array.from(list)) {
      try {
        if (r.type === 4 && !matchMedia(r.conditionText
          || r.media.mediaText).matches) continue;
        if (r.type === 12 && !CSS.supports(r.conditionText)) continue;
        if (r.type === 1 && r.cssText.includes("safe-area-inset-bottom")) {
          rules.push(r);
          for (const m of r.cssText.matchAll(/(--[\w-]+)\s*:[^;]*safe-area/g)) {
            holders.add(m[1]);
          }
        }
        if (r.cssRules && r.type !== 1) walk(r.cssRules);
      } catch (e) { /* a rule the engine cannot read */ }
    }
  };
  for (const sh of Array.from(document.styleSheets)) {
    try { walk(sh.cssRules); } catch (e) { /* cross-origin sheet */ }
  }
  const usesInset = (r) => r.cssText.includes("safe-area-inset-bottom")
    || Array.from(holders).some((h) => r.cssText.includes(`var(${h}`));
  const guarded = (bar) => rules.some((r) => {
    if (!usesInset(r)) return false;
    try {
      return bar.matches(r.selectorText) || bar.querySelector(r.selectorText)
        !== null;
    } catch (e) { return false; }
  });
  const bars = [];
  for (const el of all) {
    const cs = getComputedStyle(el);
    if (cs.position !== "fixed" && cs.position !== "sticky") continue;
    if (!shown(el) || inertTree(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom < ih - 2 || r.bottom > ih + 2 || r.width < iw * 0.4) continue;
    bars.push({ sel: sel(el), box: box(r), ok: guarded(el) });
  }

  // 7. AED amounts: clipped by an ancestor, ellipsised, or split
  const amounts = [];
  const money = /\bAED\b|د\.إ|\b\d{1,3}(?:,\d{3})+(?:\.\d{2})?\b/;
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n !== null; n = tw.nextNode()) {
    const el = n.parentElement;
    if (el === null || !money.test(n.textContent)) continue;
    if (/^(SCRIPT|STYLE)$/.test(el.tagName) || !shown(el)
      || inertTree(el)) continue;
    const rg = document.createRange();
    rg.selectNodeContents(n);
    const rr = rg.getBoundingClientRect();
    let why = null;
    for (let a = el, i = 0; a && a !== document.body && i < 8;
      a = a.parentElement, i++) {
      const cs = getComputedStyle(a);
      if (cs.overflowX === "visible" || /auto|scroll/.test(cs.overflowX)) {
        continue;
      }
      const ar = a.getBoundingClientRect();
      if (a.scrollWidth > a.clientWidth + 1
        && (rr.right > ar.right + 0.5 || rr.left < ar.left - 0.5)) {
        why = "clipped";
        break;
      }
      if (cs.textOverflow === "ellipsis" && a.scrollWidth
        > a.clientWidth + 1) {
        why = "ellipsis";
        break;
      }
    }
    if (why === null && (rr.right > iw + slack || rr.left < -slack)
      && !el.closest("[style*='overflow'],[class*='scroll']")) {
      why = "off-screen";
    }
    if (why === null && limits.covered && rr.width > 0
      && rr.top >= 0 && rr.bottom <= ih && rr.left >= 0 && rr.right <= iw) {
      const hit = document.elementFromPoint(rr.left + rr.width / 2,
        rr.top + rr.height / 2);
      if (hit !== null && !el.contains(hit) && !hit.contains(el)) {
        why = `covered by ${sel(hit)}`;
      }
    }
    if (why === null) {
      const re =/\d[\d,]*(?:\.\d+)?/g;
      for (let m = re.exec(n.textContent); m !== null;
        m = re.exec(n.textContent)) {
        if (m[0].length < 4) continue;
        const t = document.createRange();
        t.setStart(n, m.index);
        t.setEnd(n, m.index + m[0].length);
        const tops = new Set(Array.from(t.getClientRects())
          .map((q) => Math.round(q.top / 4)));
        if (tops.size > 1) why = "split across lines";
      }
    }
    if (why !== null) {
      amounts.push({ sel: sel(el), why,
        text: n.textContent.trim().slice(0, 30) });
    }
  }

  // sideways scrollers that hide a control beyond their edge (listed for
  // review: a chip rail is fine, a header that hides the menu is not)
  const scrollers = [];
  for (const el of all) {
    const cs = getComputedStyle(el);
    if (!/auto|scroll/.test(cs.overflowX)
      || el.scrollWidth <= el.clientWidth + 1 || !shown(el)) continue;
    const ar = el.getBoundingClientRect();
    const hidden = Array.from(el.querySelectorAll(interactive)).filter((c) => {
      const r = c.getBoundingClientRect();
      return r.width > 1 && (r.right > ar.right + 1 || r.left < ar.left - 1);
    });
    if (hidden.length > 0) {
      scrollers.push({ sel: sel(el), hidden: hidden.length,
        first: sel(hidden[0]) });
    }
  }

  // page state: what is on screen, so a guard redirect is not measured
  const h1 = document.querySelector("main h1, h1");
  const boot = document.getElementById("boot-fallback");
  const state = {
    hash: location.hash,
    h1: h1 ? h1.textContent.trim().slice(0, 60) : "",
    textLength: document.body.innerText.length,
    boot: boot !== null && getComputedStyle(boot).visibility === "visible"
      && boot.offsetParent !== null,
    dir: de.dir, lang: de.lang,
  };
  const media = {
    hoverNone: matchMedia("(hover: none)").matches,
    coarse: matchMedia("(pointer: coarse)").matches,
  };
  return { iw, ih, hscroll, cutoff: cap(cutoff, 12), tap: cap(tapView, 40),
    tapPage: cap(tapPage, 80), tapCount: tapView.length,
    tapPageCount: tapPage.length, inputFont: cap(inputFont, 12),
    bars, amounts: cap(amounts, 12), scrollers: cap(scrollers, 8), state,
    media };
}
