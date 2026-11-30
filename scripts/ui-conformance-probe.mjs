/**
 * The rules of the D page template, measured on a drawn screen
 * (LEDGER 24cq and 24cr; docs/design/concepts/D/RATIONALE.md). Used by
 * scripts/ui-conformance.mjs (every routed screen in a browser) and by
 * tests/unit/ui-conformance.test.ts (the same rules on a fragment).
 *
 * `probe` runs inside the page, so it must stay one self-contained
 * function: no imports, no outer names. It returns, per rule id, true
 * (kept), false (broken) or null (nothing on the screen to judge).
 * `detail` says what broke, for the report.
 */

/** Rule ids and the words the report uses. Order is the report order. */
export const CHECKS = [
  { id: "head", label: "Page header (title in the shared head)" },
  { id: "crumbs", label: "Breadcrumb, each segment a link" },
  { id: "state", label: "One state word in the head" },
  { id: "primary", label: "At most one primary action in the head" },
  { id: "title", label: "Title at the 28 token" },
  { id: "rows", label: "Rows use Row/RowLink (no bespoke clickable blocks)" },
  { id: "flat", label: "Hairline rules: no shadow cards or gradients" },
  { id: "empty", label: "Designed Empty and Filtered-empty states" },
  { id: "buttons", label: "D button family (verb and object, no raw buttons)" },
  { id: "numerals", label: "Numerals: every amount through Money" },
  { id: "sidetab", label: "No side-tab accent borders" },
];

export function probe() {
  const checks = {};
  const detail = {};
  const fail = (id, why) => {
    checks[id] = false;
    (detail[id] ??= []).push(why);
  };
  const main = document.querySelector("main") ?? document.body;
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== "hidden" && cs.display !== "none";
  };
  const label = (el) => (el.getAttribute("aria-label") ||
    el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40);

  // --- head -------------------------------------------------------
  const head = main.querySelector("header[data-d=head]");
  const h1 = main.querySelector("h1");
  checks.head = head !== null && h1 !== null && head.contains(h1);
  if (!checks.head) detail.head = ["no shared head"];
  if (head === null) {
    for (const id of ["crumbs", "state", "primary", "title"]) {
      checks[id] = false;
      detail[id] = ["no shared head"];
    }
  } else {
    // Under group tabs the tabs say where you are (PageHead).
    if (head.getAttribute("data-tabs") === "true") {
      checks.crumbs = true;
    } else {
      const items = [...head.querySelectorAll("nav ol li")];
      const links = items.filter((li) => li.querySelector("a[href]"));
      // Every segment before the current page is a link.
      checks.crumbs = items.length > 0 && links.length >= items.length - 1;
      if (!checks.crumbs) detail.crumbs = ["no breadcrumb links"];
    }
    checks.state = head.querySelector("[data-d=state]") !== null;
    if (!checks.state) detail.state = ["no state word"];
    const prim = [...head.querySelectorAll("[class*=_primary_]")]
      .filter(shown);
    checks.primary = prim.length <= 1;
    if (!checks.primary) detail.primary = [`${prim.length} primary`];
    const px = h1 === null ? 0 : parseFloat(getComputedStyle(h1).fontSize);
    checks.title = px === 28;
    if (!checks.title) detail.title = [`${px}px`];
  }

  // --- rows -------------------------------------------------------
  checks.rows = true;
  const SKIP = "a,button,summary,label,input,select,textarea,option," +
    "[data-rowlink],[data-row],[data-href],[role=tab],[role=button]," +
    "[role=link]," +
    "[role=menuitem],[role=option],[role=switch],[role=checkbox]," +
    "[role=radio],[role=treeitem],[role=columnheader],[role=cell]";
  for (const el of main.querySelectorAll("*")) {
    if (!shown(el) || el.matches(SKIP) || el.closest(SKIP)) continue;
    if (el.closest("[aria-hidden=true]")) continue;
    if (getComputedStyle(el).cursor === "pointer") {
      fail("rows", `${el.tagName.toLowerCase()} "${label(el)}"`);
      if ((detail.rows ?? []).length >= 3) break;
    }
  }

  // --- flat -------------------------------------------------------
  checks.flat = true;
  for (const el of main.querySelectorAll("*")) {
    if (!shown(el)) continue;
    const cs = getComputedStyle(el);
    // A bar thinner than 8 px is a rule or a progress line, not a card.
    if (el.getBoundingClientRect().height < 8) continue;
    if (cs.boxShadow !== "none" && !el.matches(":focus-visible")) {
      fail("flat", `shadow on ${el.tagName.toLowerCase()} "${label(el)}"`);
    } else if (/gradient/.test(cs.backgroundImage)) {
      fail("flat", `gradient on ${el.tagName.toLowerCase()}`);
    }
    if ((detail.flat ?? []).length >= 3) break;
  }

  // --- empty ------------------------------------------------------
  const emptyRe = new RegExp("^(nothing|no [a-z]|none\\b|all clear|" +
    "there (is|are) no|you have no|no one|nobody)", "i");
  let sawEmpty = false;
  checks.empty = true;
  for (const el of main.querySelectorAll("p,span,div,li,h2,h3")) {
    if (!shown(el) || el.closest("[aria-hidden=true]")) continue;
    // A cell that says "None" is a value, not an empty state.
    if (el.closest("td,th,dd,[role=cell]")) continue;
    if (el.closest("[class*=_emptyState_]")) { sawEmpty = true; continue; }
    const own = [...el.childNodes].filter((n) => n.nodeType === 3)
      .map((n) => n.textContent ?? "").join(" ").replace(/\s+/g, " ")
      .trim();
    if (own.split(" ").length >= 3 && own.length < 120 &&
      emptyRe.test(own)) {
      sawEmpty = true;
      fail("empty", `"${own.slice(0, 40)}"`);
      if ((detail.empty ?? []).length >= 3) break;
    }
  }
  if (!sawEmpty) checks.empty = null;

  // --- buttons ----------------------------------------------------
  checks.buttons = true;
  const raw = [];
  for (const el of main.querySelectorAll("button")) {
    if (!shown(el) || el.closest("[aria-hidden=true]")) continue;
    const cls = el.getAttribute("class") ?? "";
    if (/_btn_|_chip_|_seg|_tab/.test(cls)) continue;
    if (el.matches("[role],[aria-haspopup],[aria-pressed],[aria-expanded]," +
      "[data-rowlink],[data-row]")) continue;
    if (el.closest("[role=tablist],[role=menu],[role=listbox],[role=group]," +
      "[role=radiogroup],[role=toolbar],[data-rowlink]")) continue;
    if (label(el) === "") continue;
    raw.push(label(el));
  }
  if (raw.length > 0) fail("buttons", `raw button "${raw[0]}"` +
    (raw.length > 1 ? ` +${raw.length - 1}` : ""));
  for (const el of main.querySelectorAll("[class*=_btn_][class*=_primary_]")) {
    if (!shown(el)) continue;
    const words = label(el).split(/\s+/).filter(Boolean);
    // A primary says verb plus object: "Approve leave", not "Approve".
    if (words.length === 1 && !/[0-9]/.test(words[0])) {
      fail("buttons", `one-word primary "${words[0]}"`);
      break;
    }
  }

  // --- numerals ---------------------------------------------------
  checks.numerals = true;
  const amount = new RegExp("(\\bAED\\b\\s*[−-]?\\d)|" +
    "(\\d{1,3}(,\\d{3})+\\.\\d{2}\\b)|(\\d+\\.\\d{2}\\s*AED)");
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n !== null; n = walker.nextNode()) {
    const text = n.textContent ?? "";
    const p = n.parentElement;
    if (p === null || !amount.test(text)) continue;
    if (p.closest("[class*=_money_],script,style,option,textarea,input," +
      "[aria-hidden=true],svg,[contenteditable],pre,code")) continue;
    // A sentence with a figure in it is copy (masked through
    // useMaskText); a short run of text with a figure is an amount.
    if (text.trim().split(/\s+/).length > 6) continue;
    if (!shown(p)) continue;
    fail("numerals", `"${text.replace(/\s+/g, " ").trim().slice(0, 40)}"`);
    if ((detail.numerals ?? []).length >= 3) break;
  }

  // --- sidetab ----------------------------------------------------
  checks.sidetab = true;
  for (const el of document.querySelectorAll("main *")) {
    if (!shown(el)) continue;
    const cs = getComputedStyle(el);
    const w = {
      l: parseFloat(cs.borderLeftWidth) || 0,
      r: parseFloat(cs.borderRightWidth) || 0,
      t: parseFloat(cs.borderTopWidth) || 0,
      b: parseFloat(cs.borderBottomWidth) || 0,
    };
    const one = (a, rest) => a >= 2 && rest.every((x) => x === 0);
    if (one(w.l, [w.r, w.t, w.b]) || one(w.r, [w.l, w.t, w.b])) {
      fail("sidetab", `${el.tagName.toLowerCase()} "${label(el)}"`);
      if ((detail.sidetab ?? []).length >= 3) break;
    }
  }
  return { checks, detail };
}
