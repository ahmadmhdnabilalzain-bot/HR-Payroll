/**
 * The overlap detector, shared by the route walk (overlap.spec.ts) and
 * its fixture self-tests (overlap-detector.spec.ts). `scan` runs in the
 * page: Playwright sends the function text, so it must stay
 * self-contained (no closure over this module).
 *
 * A control is a visible button, link, input, select or textarea of at
 * least 2 px in each direction. It is skipped when it is hidden
 * (checkVisibility: display, visibility, opacity, a closed details, a
 * hidden tab panel), inert or aria-hidden, or when a scroller it sits in
 * has scrolled it out of view. Findings, each with a group:
 *
 *  - overlap: two controls whose boxes meet by more than 2 px in both
 *    directions, neither box contains the other, they are not nested in
 *    the DOM, and the top element at the meeting point belongs to one of
 *    them (so the overlap is drawn and clickable, not an empty corner of
 *    an inline box). Checked after scrolling the meeting point into view.
 *  - covered: a control whose centre, after it is scrolled into view
 *    below the sticky header, is hit-tested to an element that is not the
 *    control, nor its descendant, nor its ancestor.
 *  - nested: an interactive control inside another link or button. An
 *    accessibility defect, reported on its own.
 *  - cut-off: a control whose box runs past the left or right edge of
 *    the viewport, unless a scrollable ancestor inside the viewport holds
 *    it.
 *
 * Group "pill" is a finding in which one side is the floating context
 * pill (data-testid="context-pill"); every other finding is "other".
 * Coordinates in `box` are page coordinates (scroll 0 at the top).
 */
export interface Found {
  kind: "overlap" | "covered" | "nested" | "cut-off";
  group: "pill" | "other";
  a: string;
  b: string;
  box: [number, number, number, number];
}

export function scan(): Found[] {
  const SEL = "button,a[href],input:not([type=hidden]),select,textarea";
  const PILL = "[data-testid='context-pill']";
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  window.scrollTo(0, 0);
  const out: Found[] = [];

  const shown = (e: Element): boolean => {
    const cv = (e as HTMLElement).checkVisibility;
    return typeof cv === "function"
      ? cv.call(e, { visibilityProperty: true, opacityProperty: true })
      : true;
  };
  const words = (e: Element): string => {
    const h = e as HTMLElement;
    const raw = e.getAttribute("aria-label") ?? h.innerText ??
      e.getAttribute("value") ?? e.getAttribute("name") ?? "";
    return raw.replace(/\s+/g, " ").trim().slice(0, 40);
  };
  const cls = (e: Element): string => {
    const c = e.getAttribute("class") ?? "";
    return c.split(/\s+/)[0] ?? "";
  };
  // The nearest few ancestors' first class names: where the control is
  // drawn from (a template or a page's own module), for the report.
  const via = (e: Element): string => {
    const names: string[] = [];
    for (let p = e.parentElement; p !== null && names.length < 3;
      p = p.parentElement) {
      const c = cls(p);
      if (c !== "") names.push(c);
    }
    return names.join(" < ");
  };
  const label = (e: Element): string =>
    `${e.tagName.toLowerCase()} "${words(e)}" [${via(e)}]`;
  const pillOf = (e: Element): boolean => e.closest(PILL) !== null;
  const group = (x: Element, y: Element): "pill" | "other" =>
    pillOf(x) || pillOf(y) ? "pill" : "other";
  const union = (a: DOMRect, b: DOMRect): [number, number, number,
    number] => [Math.min(a.left, b.left), Math.min(a.top, b.top) +
    window.scrollY, Math.max(a.right, b.right), Math.max(a.bottom,
    b.bottom) + window.scrollY];
  const inside = (a: DOMRect, b: DOMRect): boolean =>
    a.left - 0.5 <= b.left && a.top - 0.5 <= b.top &&
    a.right + 0.5 >= b.right && a.bottom + 0.5 >= b.bottom;
  const meet = (a: DOMRect, b: DOMRect): [number, number] => [
    Math.min(a.right, b.right) - Math.max(a.left, b.left),
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top),
  ];
  const clippedAt = (e: Element, x: number, y: number): boolean => {
    for (let s = e.parentElement; s !== null; s = s.parentElement) {
      const o = getComputedStyle(s);
      if (!/(auto|scroll|hidden|clip)/.test(o.overflowX + o.overflowY)) {
        continue;
      }
      const sr = s.getBoundingClientRect();
      if (x < sr.left || x > sr.right || y < sr.top || y > sr.bottom) {
        return true;
      }
    }
    return false;
  };
  const related = (top: Element, c: Element): boolean =>
    c.contains(top) || top.contains(c);

  // The sticky or fixed band at the top: content under it is not in view.
  let headerBottom = 0;
  for (const e of Array.from(document.querySelectorAll("*"))) {
    const p = getComputedStyle(e).position;
    if (p !== "sticky" && p !== "fixed") continue;
    const r = e.getBoundingClientRect();
    if (r.height > 0 && r.top <= 1 && r.top >= -1 && shown(e)) {
      headerBottom = Math.max(headerBottom, r.bottom);
    }
  }
  const inView = (r: DOMRect): boolean =>
    r.top >= headerBottom - 0.5 && r.bottom <= vh + 0.5 &&
    r.left >= -0.5 && r.right <= vw + 0.5;
  // Brings an element into the middle of the view (below the header).
  const bringIn = (e: Element): DOMRect => {
    let r = e.getBoundingClientRect();
    if (!inView(r)) {
      e.scrollIntoView({ block: "center", inline: "nearest" });
      r = e.getBoundingClientRect();
    }
    return r;
  };
  // True when a scroller that holds the element has scrolled it away.
  const scrolledOut = (e: Element, r: DOMRect): boolean => {
    for (let s = e.parentElement; s !== null; s = s.parentElement) {
      const ov = getComputedStyle(s);
      if (!/(auto|scroll)/.test(ov.overflowX + ov.overflowY)) continue;
      const sr = s.getBoundingClientRect();
      const [w, h] = meet(r, sr);
      if (w <= 2 || h <= 2) return true;
    }
    return false;
  };

  type C = { el: Element; r: DOMRect; label: string };
  const cands: C[] = [];
  for (const el of Array.from(document.querySelectorAll(SEL))) {
    if (!shown(el)) continue;
    if (el.closest("[inert],[aria-hidden='true']") !== null) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    if (scrolledOut(el, r)) continue;
    cands.push({ el, r, label: label(el) });
  }

  // Nested: an interactive control inside another link or button.
  for (const c of cands) {
    const host = c.el.parentElement?.closest("a[href],button");
    if (host === null || host === undefined) continue;
    out.push({ kind: "nested", group: group(host, c.el),
      a: `${host.tagName.toLowerCase()} "${words(host)}"`, b: c.label,
      box: union(host.getBoundingClientRect(), c.r) });
  }

  // Overlap: boxes meet (page coordinates at scroll 0), neither contains
  // the other, and the meeting point is drawn on one of the two.
  const pairs = new Set<string>();
  const keyOf = (i: number, j: number): string => `${i}:${j}`;
  for (let i = 0; i < cands.length; i++) {
    for (let j = i + 1; j < cands.length; j++) {
      const A = cands[i]!;
      const B = cands[j]!;
      if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
      const [w, h] = meet(A.r, B.r);
      if (w <= 2 || h <= 2) continue;
      if (inside(A.r, B.r) || inside(B.r, A.r)) continue;
      // Scroll the meeting point to the middle, then ask what is drawn.
      // A.r and B.r are page coordinates (taken at scroll 0).
      const cy = (Math.max(A.r.top, B.r.top) +
        Math.min(A.r.bottom, B.r.bottom)) / 2;
      window.scrollTo(0, Math.max(0, cy - vh / 2));
      const ra = A.el.getBoundingClientRect();
      const rb = B.el.getBoundingClientRect();
      const [w2, h2] = meet(ra, rb);
      if (w2 <= 2 || h2 <= 2) continue;
      const px = (Math.max(ra.left, rb.left) +
        Math.min(ra.right, rb.right)) / 2;
      const py = (Math.max(ra.top, rb.top) +
        Math.min(ra.bottom, rb.bottom)) / 2;
      if (px < 0 || px > vw || py < headerBottom || py > vh) continue;
      // A control clipped by a scroller at this point is not drawn there.
      if (clippedAt(A.el, px, py) || clippedAt(B.el, px, py)) continue;
      const top = document.elementFromPoint(px, py);
      if (top === null) continue;
      if (!related(top, A.el) && !related(top, B.el)) continue;
      pairs.add(keyOf(i, j));
      out.push({ kind: "overlap", group: group(A.el, B.el),
        a: A.label, b: B.label, box: union(ra, rb) });
    }
  }

  // Covered: the centre of a control, brought into view, is hit-tested
  // to something else. A control already reported as an overlap with
  // that thing is not counted twice.
  for (let i = 0; i < cands.length; i++) {
    const c = cands[i]!;
    const r = bringIn(c.el);
    if (!inView(r)) continue;
    const px = (r.left + r.right) / 2;
    const py = (r.top + r.bottom) / 2;
    // Clipped by a scroller at its centre: nothing there to cover.
    if (clippedAt(c.el, px, py)) continue;
    const top = document.elementFromPoint(px, py);
    if (top === null || related(top, c.el)) continue;
    const cover = top.closest(SEL);
    if (cover !== null && cover !== c.el) {
      const j = cands.findIndex((d) => d.el === cover);
      if (j >= 0 && (pairs.has(keyOf(Math.min(i, j), Math.max(i, j))))) {
        continue;
      }
      out.push({ kind: "covered", group: group(c.el, cover),
        a: c.label, b: label(cover), box: union(r, cover
          .getBoundingClientRect()) });
    } else {
      out.push({ kind: "covered", group: group(c.el, top),
        a: c.label, b: `${top.tagName.toLowerCase()} ` +
          `"${words(top)}" [${via(top)}]`,
        box: union(r, top.getBoundingClientRect()) });
    }
  }

  // Cut-off: past the viewport's left or right edge at scroll 0.
  window.scrollTo(0, 0);
  for (const c of cands) {
    const r = c.el.getBoundingClientRect();
    if (r.left >= -0.5 && r.right <= vw + 0.5) continue;
    let held = false;
    for (let s = c.el.parentElement; s !== null; s = s.parentElement) {
      if (!/(auto|scroll)/.test(getComputedStyle(s).overflowX)) continue;
      const sr = s.getBoundingClientRect();
      if (sr.left >= -0.5 && sr.right <= vw + 0.5) { held = true; break; }
    }
    if (!held) {
      out.push({ kind: "cut-off", group: group(c.el, c.el),
        a: c.label, b: "viewport edge",
        box: [r.left, r.top, r.right, r.bottom] });
    }
  }
  window.scrollTo(0, 0);
  return out;
}
