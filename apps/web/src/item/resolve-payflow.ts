import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import { seesNames } from "../otherpay/access";
import { stateOf, waitingSeat, type OtherPayment }
  from "../otherpay/model";
import { sayIn as otherSay } from "../otherpay/words";
import { CHAINS } from "../payrun/flow/chain";
import { runView, type RunView } from "../payrun/flow/view";
import { salaryFile } from "../tenant/say";
import type { Ctx, Fact, ItemModel, Resolver } from "./types";
import { sayIn, type Say } from "./words-payflow";

/**
 * The item pages of the pay run's steps (`#/item/run-step/<step>`) and
 * of one Other payment (`#/item/other-payment/<id>`): what it is, who
 * owns it now, since when, how to move it on, and its history. Pure
 * models like the others in src/item/. Words carry no amount, account
 * or reference; the pages they link to show those.
 */
export const RUN_STEPS = ["prepared", "finance", "final", "file", "sent",
  "result", "close"] as const;
export type RunStep = typeof RUN_STEPS[number];
export const isRunStep = (x: string): x is RunStep =>
  (RUN_STEPS as readonly string[]).includes(x);

interface Step {
  done: boolean;
  by: string | null;
  on: string | null;
  /** The person who acts on it now, or null. */
  owner: string | null;
  ownerWord: "hr" | "finance" | "gm";
  /** True when an earlier step is not done yet. */
  later: boolean;
  sentBack: boolean;
  href: string;
  rec: "rec.check" | "rec.approve" | "rec.pay";
}

const nm = (d: DemoData, id: string | null, lang: "en" | "ar"): string =>
  id === null ? "" : d.people.person(id)?.name[lang] ?? "";

function stepOf(d: DemoData, v: RunView, k: RunStep): Step {
  const f = v.flow;
  const hr = d.people.personas().hrId;
  const first = v.signs[0] ?? null;
  const last = v.signs[v.signs.length - 1] ?? null;
  const approve = hrefOf("pay-run", "approve");
  const pay = hrefOf("pay-run", "pay");
  const base = { sentBack: false, href: pay, rec: "rec.pay" as const };
  switch (k) {
    case "prepared": return { ...base, done: first !== null,
      by: first?.by ?? null, on: first?.on ?? null, owner: v.maker,
      ownerWord: "hr", later: false, href: approve, rec: "rec.approve" };
    case "finance": {
      const c = v.check;
      return { ...base, done: c?.verdict === "checked",
        by: c?.by ?? null, on: c?.on ?? null,
        owner: v.holder === "" ? null : v.holder, ownerWord: "finance",
        later: false, sentBack: c?.verdict === "sent-back",
        href: hrefOf("pay-run", "check"), rec: "rec.check" };
    }
    case "final": return { ...base, done: v.signedOff,
      by: last?.by ?? null, on: v.signedOff ? last?.on ?? null : null,
      owner: v.checker, ownerWord: "gm", later: v.financeWaiting,
      href: approve, rec: "rec.approve" };
    case "file": return { ...base, done: f.file !== null,
      by: f.file?.by ?? null, on: f.file?.on ?? null, owner: hr,
      ownerWord: "hr", later: !v.signedOff };
    case "sent": return { ...base, done: f.submit !== null,
      by: f.submit?.by ?? null, on: f.submit?.on ?? null, owner: hr,
      ownerWord: "hr", later: f.file === null };
    case "result": return { ...base, done: f.result !== null,
      by: f.result?.by ?? null, on: f.result?.on ?? null, owner: hr,
      ownerWord: "hr", later: f.submit === null };
    case "close": return { ...base, done: f.close !== null,
      by: f.close?.by ?? null, on: f.close?.on ?? null, owner: v.checker,
      ownerWord: "gm", later: f.result === null };
  }
}

const hows = (say: Say, k: RunStep): string[] =>
  [say(`s.${k}.how1`), say(`s.${k}.how2`), say(`s.${k}.how3`)];

const day = (iso: string): string => iso.slice(0, 10);

/** One step of the pay run's chain or of the pay file's life. */
export const runStep: Resolver = (c, id) => {
  if (!isRunStep(id)) return null;
  const { d, s } = c;
  const lang = c.lang ?? "en";
  const say = sayIn(lang);
  const v = runView(d, s);
  // A two-seat chain has no Finance step: the page does not exist.
  if (id === "finance" && v.chain !== "hr-finance-gm") return null;
  const st = stepOf(d, v, id);
  const file = lang === "ar" ? "ملف الرواتب" : salaryFile();
  const title = say(`s.${id}.title`, { file });
  const who = st.ownerWord === "finance" && st.owner === null
    ? say("who.nobody") : say(`who.${st.ownerWord}`);
  const stateWord = st.done ? say("st.done") : st.sentBack
    ? say("st.sentBack") : st.later ? say("st.later")
      : say("st.waiting", { who });
  const facts: Fact[] = st.done && st.on !== null ? [{ label: title,
    value: say("f.step", { what: say("st.done"),
      name: nm(d, st.by, lang) }), iso: day(st.on) }] : [];
  if (id === "finance" && v.check?.verdict === "sent-back") {
    facts.push({ label: title, iso: day(v.check.on),
      value: say("f.sentBack", { name: nm(d, v.check.by, lang),
        why: v.check.reason }) });
  }
  return { type: "run-step", id, keys: ["run"], label: say("label.run"),
    title, what: say(`s.${id}.what`, { file }),
    why: say(`s.${id}.why`, { file }),
    since: st.done && st.on !== null ? { iso: day(st.on),
      word: say("since.done") } : { iso: d.payCalendar().asOf,
      word: say("since.run") },
    state: st.done ? "done" : "open", stateWord, personId: null,
    involves: [v.maker, v.checker, v.holder].filter((x) => x !== ""),
    ownerKey: "pay-run", ownerId: st.owner,
    ...(st.ownerWord === "hr" ? {} : { ownerLabel: who }),
    how: hows(say, id), fix: { kind: "steps" },
    record: { href: st.href, label: say(st.rec) }, pay: false, facts };
};

/** The person who holds the seat that acts next on an Other payment. */
function seatHolder(d: DemoData, v: RunView, seat: "hr" | "finance" | "gm")
  : string | null {
  const p = d.people.personas();
  if (seat === "hr") return p.hrId;
  if (seat === "gm") return p.gmId;
  return v.holder === "" ? null : v.holder;
}

const nextHow = (say: Say, x: OtherPayment, who: string): string[] => {
  switch (stateOf(x)) {
    case "draft": return [say("o.how.draft1"), say("o.how.draft2")];
    case "waiting": return [say("o.how.waiting1", { who }),
      say("o.how.waiting2")];
    case "signed-off": return [say("o.how.signed1"),
      say("o.how.signed2")];
    case "paid": return [say("o.how.paid1")];
    case "declined": return [say("o.how.declined1"),
      say("o.how.declined2")];
  }
};

/** One Other payment, by its id ("OP-0001"). */
export const otherPayment: Resolver = (c: Ctx, id) => {
  const { d, s } = c;
  const x = s.otherPay.items.find((y) => y.id === id);
  if (x === undefined) return null;
  const lang = c.lang ?? "en";
  const say = sayIn(lang);
  const os = otherSay(lang);
  const v = runView(d, s);
  const st = stateOf(x);
  const seat = waitingSeat(x) ?? (st === "signed-off" ? "hr" : null);
  const owner = seat === null ? null : seatHolder(d, v, seat);
  const who = seat === null ? "" : say(`who.${seat}`);
  const type = os(`type.${x.type}`);
  const note = x.note.trim();
  const names = seesNames(s);
  const title = say("o.title", { id: x.id, type, not: os("not.payroll") });
  const done = st === "paid" || st === "declined";
  const facts: Fact[] = [{ label: say("o.f.made", { name:
    nm(d, x.by, lang) }), value: type, iso: day(x.on) },
  ...x.signs.flatMap((sg, i): Fact[] => sg === null || i === 0 ? []
    : [{ label: say("o.f.step", { name: nm(d, sg.by, lang) }),
      value: os(`seat.${CHAINS[x.chain][i] ?? "hr"}`),
      iso: day(sg.on) }]),
  ...(x.declined === null ? [] : [{ label: say("o.f.declined",
    { name: nm(d, x.declined.by, lang), why: x.declined.reason }),
  value: os("st.declined"), iso: day(x.declined.on) }]),
  ...(x.paid === null ? [] : [{ label: say("o.f.paid",
    { name: nm(d, x.paid.by, lang) }), value: os("st.paid"),
  iso: day(x.paid.on) }])];
  return { type: "other-payment", id: x.id, label: say("label.other"),
    title, what: names ? say("o.what", { type, note,
      who: nm(d, x.payee, lang) }) : say("o.whatHidden", { type, note }),
    why: say("o.why"), since: { iso: day(x.on), word: say("since.made") },
    state: done ? "done" : "open", stateWord: os(`st.${st}`),
    personId: null, involves: [x.by, ...x.signs.flatMap((sg) =>
      sg === null ? [] : [sg.by]), ...(v.holder === "" ? [] : [v.holder])],
    ownerKey: null, ownerId: owner,
    ...(seat === null || seat === "hr" ? {} : { ownerLabel: who }),
    how: nextHow(say, x, who), fix: { kind: "steps" },
    record: { href: hrefOf("otherpay", x.id), label: say("rec.other") },
    pay: false, facts };
};
