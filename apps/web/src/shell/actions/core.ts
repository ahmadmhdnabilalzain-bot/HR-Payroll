import { activeCaseFor, assignedPro, caseHref } from "../../pro/model";
import { approvalBlockedBy, runPhase } from "../../demo/derive";
import { docHref } from "../../docs/href";
import type { DocKind } from "../../docs/types";
import { formatMonthName } from "../../i18n/format";
import { mayOpen } from "../../nav/registry";
import { seatOf } from "../../nav/seats";
import { templatesOf, mayRequest } from "../../asks/model";
import { dayView, meOf, todayOf } from "../../clock/model";
import {
  expiryFor,
  isHr,
  renewalDraft,
  type ExpiryView,
} from "../../people/expiry/model";
import { canSeePay, personFor, visibleIds } from "../../demo/time-off";
import { densityKey, readDensity, writeDensity, type Density }
  from "../../prefs/density";
import { findNamed, type Named, type Query } from "./text";
import type { ActionCtx, ActionDef, Offer } from "./types";
import { salaryFile } from "../../tenant/say";
import { checksInInApp } from "../../hrflags/workmode";
import { scheduleMeeting } from "./meeting";
import { groupViewAction } from "../../entities/a-palette";

/** Words that carry no meaning of their own in a typed request. */
const FILLER = ["the", "a", "an", "of", "for", "to", "with", "my", "please",
  "s", "me", "us", "net", "pay", "salary"];

const MONTHS = ["january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december"];

/** A paper's name as people say it, and the words that point at it. */
export const PAPERS: { kind: ExpiryView["kind"]; name: string;
  words: string[] }[] = [
  { kind: "residence-visa", name: "residence visa",
    words: ["visa", "residence", "residency"] },
  { kind: "emirates-id", name: "Emirates ID",
    words: ["emirates", "eid"] },
  { kind: "passport", name: "passport", words: ["passport"] },
  { kind: "labour-card", name: "labour card",
    words: ["labour", "labor", "card"] },
  { kind: "medical-insurance", name: "medical insurance",
    words: ["insurance", "medical", "health"] },
];

const paperWords = PAPERS.flatMap((p) => p.words);

/** Everyone the viewer may see, as names a query can point at. */
export function peopleNamed(ctx: ActionCtx): (Named & { name: string })[] {
  return visibleIds(ctx.data, ctx.state).flatMap((id) => {
    const p = ctx.data.people.person(id);
    return p === null || p.status === "left" ? []
      : [{ id, name: p.name[ctx.lang],
        names: [p.name.en, p.name.ar] }];
  });
}

/** Which paper a query names, or null. */
export function paperIn(q: Query): (typeof PAPERS)[number] | null {
  const hit = PAPERS.find((p) => q.has(...p.words));
  return hit ?? null;
}

const MORE = ["id"];

/** The words left once an action's own words and filler are removed. */
const leftOver = (q: Query, own: string[]): string[] =>
  q.rest(...own, ...FILLER, ...paperWords, ...MORE);

const sees = (ctx: ActionCtx, section: Parameters<typeof mayOpen>[1]):
  boolean => mayOpen(seatOf(ctx.state), section);

// -- run the month's pay ---------------------------------------------

const STEP_BY_PHASE = { "bank-details": "fix", approve: "approve",
  file: "pay", declined: "review" } as const;

const RUN_WORDS = ["run", "start", "open", "do", "process", "go"];
const PAY_WORDS = ["pay", "payroll", "salaries", "salary"];

export const runPay: ActionDef = {
  id: "run-pay",
  examples: ["Run October pay"],
  can: (c) => sees(c, { section: "pay-run", rest: [] }),
  offers(c, q) {
    if (!q.has(...RUN_WORDS) || !q.has(...PAY_WORDS)) return [];
    const ym = c.data.headline().runMonth;
    const month = formatMonthName(ym, c.lang);
    const named = MONTHS.find((m) => q.words.includes(m));
    if (named !== undefined && named !== month.toLowerCase()) return [];
    const phase = runPhase(c.data, c.state);
    const step = STEP_BY_PHASE[phase];
    const held = approvalBlockedBy(c.data, c.state).length;
    const why = phase === "bank-details"
      ? `${held} ${held === 1 ? "person still needs" : "people still need"} ` +
        "bank details"
      : phase === "approve" ? "it is waiting for sign-off"
        : phase === "file" ? `it is signed off; the ${salaryFile()} is next`
          : "it was sent back to HR";
    return [{ key: "run-pay", icon: "arrowEnd", changesState: false,
      score: 200, title: `Run ${month} pay`,
      preview: `Opens the ${month} pay run at the ${step} step: ${why}.`,
      run: () => c.go("pay-run", step) }];
  },
};

// -- renew a paper ----------------------------------------------------

/** A paper a person holds: the register's role records are no document. */
type PaperRow = ExpiryView & { kind: DocKind };
const isPaper = (r: ExpiryView): r is PaperRow =>
  r.kind !== "regulated-role";

function rowsFor(c: ActionCtx, q: Query, own: string[]): PaperRow[] {
  const paper = paperIn(q);
  const left = leftOver(q, own);
  const who = findNamed(left, peopleNamed(c)).map((x) => x.item.id);
  if (who.length === 0 || (left.length === 0)) return [];
  return expiryFor(c.data, c.state).filter((r) => r.employeeId !== null &&
    who.includes(r.employeeId) && (paper === null || r.kind === paper.kind))
    .filter(isPaper);
}

const kindName = (r: ExpiryView): string => r.display.kind.toLowerCase();

export const renewPaper: ActionDef = {
  id: "renew-paper",
  examples: ["Renew Ahmad's visa"],
  can: (c) => isHr(seatOf(c.state)),
  offers(c, q) {
    if (!q.has("renew", "renewal", "extend")) return [];
    return rowsFor(c, q, ["renew", "renewal", "extend"]).map((r): Offer => {
      const started = r.renewal !== null || r.renewalCase !== null;
      const name = r.holderName;
      if (started) {
        return { key: `renew:${r.id}`, icon: "file", changesState: false,
          score: 150, title: `Open ${name}'s ${kindName(r)} renewal`,
          preview: "A renewal is already under way for this paper; this " +
            "opens it.", run: () => c.go("people", "papers", "expiring") };
      }
      return { key: `renew:${r.id}`, icon: "file", changesState: true,
        score: 150, title: `Renew ${name}'s ${kindName(r)}`,
        preview: `Starts a renewal task for the ${kindName(r)} that ends ` +
          `${r.display.expires} (${r.display.when.toLowerCase()}), and ` +
          `tells ${name}. You can undo it.`,
        run: () => {
          const draft = renewalDraft(c.data, c.state, r);
          c.dispatch({ type: "expiry-renew", draft });
          return { message: `Renewal started for ${name}'s ` +
            `${kindName(r)}.`, undo: () => c.dispatch({
            type: "expiry-unrenew", rowId: r.id }) };
        } };
    });
  },
};

// -- share a paper with the PRO --------------------------------------

export const sharePro: ActionDef = {
  id: "share-pro",
  examples: ["Share Ahmad's passport with PRO"],
  can: (c) => c.state.role === "hr",
  offers(c, q) {
    if (!q.has("share", "send", "give") || !q.has("pro")) return [];
    const pro = assignedPro(c.data, c.state);
    return rowsFor(c, q, ["share", "send", "give", "pro"]).flatMap(
      (r): Offer[] => {
        const name = r.holderName;
        const open = activeCaseFor(c.data, c.state, r.id);
        if (open !== undefined) {
          return [{ key: `pro:${r.id}`, icon: "file", changesState: false,
            score: 150, title: `Open ${name}'s ${kindName(r)} PRO case`,
            preview: "This paper is already with the PRO; this opens " +
              "the case.",
            run: () => { location.hash = caseHref(open.case.id); } }];
        }
        if (pro === null) return [];
        return [{ key: `pro:${r.id}`, icon: "file", changesState: false,
          score: 150, title: `Share ${name}'s ${kindName(r)} with the PRO`,
          preview: `Opens the case package for ${pro.name} to review. ` +
            "Nothing is sent until you press Send to PRO.",
          run: () => c.host({ kind: "share-pro", rowId: r.id }) }];
      });
  },
};

// -- ask for a letter -------------------------------------------------

export const requestLetter: ActionDef = {
  id: "request-letter",
  examples: ["Request a salary certificate"],
  can: (c) => sees(c, { section: "me", rest: ["ask"] }),
  offers(c, q) {
    if (!q.has("request", "ask", "need", "get", "want", "order")) return [];
    const me = personFor(c.data, c.state.role);
    const left = q.rest("request", "ask", "need", "get", "want", "order",
      "letter", ...FILLER);
    if (left.length === 0) return [];
    const list = templatesOf(c.data, c.state).filter((t) =>
      mayRequest(c.data, t, me) && t.signing !== "access");
    return findNamed(left, list.map((t) => ({ id: t.id,
      names: [t.name] }))).map((f): Offer => {
      const t = list.find((x) => x.id === f.item.id)!;
      return { key: `ask:${t.id}`, icon: "file", changesState: false,
        score: 120 + f.score, title: `Request: ${t.name}`,
        preview: `Opens the ${t.name.toLowerCase()} form with your ` +
          "details filled in. It is sent only when you press Send.",
        run: () => c.go("me", "ask", "new", t.id) };
    });
  },
};

// -- log attendance ---------------------------------------------------------

export const clockIn: ActionDef = {
  id: "clock-in",
  examples: ["Log attendance"],
  can: (c) => sees(c, { section: "me", rest: ["clock"] }),
  offers(c, q) {
    if (!q.has("clock", "punch", "check", "attendance") ||
      !q.has("in", "start", "log")) return [];
    const v = dayView(c.data, c.state, meOf(c.data, c.state),
      todayOf(c.data));
    if (v.phase !== "not-in") return [];
    // Logging attendance in the app is for people who work from home.
    if (!checksInInApp(c.data, meOf(c.data, c.state))) return [];
    return [{ key: "clock-in", icon: "calendar", changesState: true,
      score: 200, title: "Log attendance",
      preview: `Records your start at ${c.state.clockNow}, with the ` +
        "same notice and checks as the clock page. You can take it back " +
        "for two minutes.", run: () => c.host({ kind: "clock-in" }) }];
  },
};

// -- explain a person's net pay --------------------------------------

export const explainNet: ActionDef = {
  id: "explain-net",
  examples: ["Explain Ahmad's net pay"],
  can: (c) => c.state.role === "hr" || c.state.role === "gm",
  offers(c, q) {
    if (!q.has("explain", "why", "breakdown")) return [];
    const left = q.rest("explain", "why", "breakdown", ...FILLER);
    return findNamed(left, peopleNamed(c)).filter((f) =>
      canSeePay(c.data, c.state, f.item.id) &&
      c.data.people.payslip(f.item.id) !== null).map((f): Offer => ({
      key: `explain:${f.item.id}`, icon: "info", changesState: false,
      score: 150 + f.score, title: `Explain ${f.item.name}'s net pay`,
      preview: "Opens the working for this month's net pay, line by line.",
      run: () => c.host({ kind: "explain-net", personId: f.item.id }) }));
  },
};

// -- open a person's document ----------------------------------------

export const openDocument: ActionDef = {
  id: "open-document",
  examples: ["Open Ahmad's passport"],
  can: () => true,
  offers(c, q) {
    if (!q.has("open", "show", "view") || paperIn(q) === null) return [];
    return rowsFor(c, q, ["open", "show", "view"]).map((r): Offer => ({
      key: `doc:${r.id}`, icon: "file", changesState: false,
      score: 140, title: `Open ${r.holderName}'s ${kindName(r)}`,
      preview: "Opens the document viewer. Identity numbers stay hidden " +
        "until you choose to show them, and each show is logged.",
      run: () => { location.hash = docHref(r.kind, r.id, "expiry"); } }));
  },
};

// -- density ----------------------------------------------------------

export const setDensityAction: ActionDef = {
  id: "density",
  examples: ["Compact rows", "Comfortable rows"],
  can: () => true,
  offers(c, q) {
    if (!q.has("density", "rows", "dense", "spacing")) return [];
    const want: Density | null = q.has("compact", "dense", "tight")
      ? "compact" : q.has("comfortable", "spacious", "loose")
        ? "comfortable" : null;
    if (want === null) return [];
    const key = densityKey(c.state.role, c.state.meId);
    return [{ key: `density:${want}`, icon: "eye", changesState: false,
      score: 130, title: `Use ${want} rows`,
      preview: `Lists, grids and tables use ${want} rows from now on, ` +
        "for you only.", run: () => {
        const before = readDensity(key);
        writeDensity(key, want);
        dispatchEvent(new Event("mubinflow:density"));
        return { message: `Rows are now ${want}.`, undo: () => {
          writeDensity(key, before);
          dispatchEvent(new Event("mubinflow:density"));
        } };
      } }];
  },
};

export const CORE_ACTIONS: ActionDef[] = [setDensityAction, runPay,
  renewPaper, sharePro, requestLetter, clockIn, explainNet, openDocument,
  scheduleMeeting, groupViewAction];
