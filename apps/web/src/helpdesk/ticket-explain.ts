import { count, text, type Explanation } from "../components/explain";
import type { Ticket } from "./model";
import type { Mail, MailVerdict, Suggestion } from "./rules";
import type { Desk } from "./useDesk";
import type { WordKey } from "./words";

/** The drawer for one suggested article: words and the scoring rule. */
export function suggestExplain(desk: Desk, sg: Suggestion,
  id: string): Explanation {
  const { say } = desk;
  return {
    id, title: say("tk.sg.ex.title"), subject: sg.article.title[desk.lang],
    summary: say("tk.sg.ex.summary"),
    result: { label: say("tk.sg.ex.score"), value: count(sg.score,
      String(sg.score)) },
    inputs: [{ label: say("tk.sg.ex.words"), value: text(
      sg.matched.join(", ")), from: say("tk.sg.ex.from") }],
    rules: [1, 2].map((n) => ({
      text: say(`tk.sg.ex.rule${String(n)}` as WordKey),
      status: "convention" as const, statusLabel: null,
      citation: say("tk.sg.ex.from") })),
    steps: [{ text: say("tk.sg.ex.step", { n: sg.matched.length,
      score: sg.score }) }],
    notComputed: [say("tk.sg.ex.left")], scope: say("tk.ex.scope"),
  };
}

/** One half of `routedBy` ("word:card", "default", "chosen") in words. */
function part(desk: Desk, p: string, what: WordKey): string {
  const { say } = desk;
  const w = say(what);
  if (p.startsWith("word:")) {
    return say("tk.why.word", { w: p.slice(5), what: w });
  }
  return say(p === "chosen" ? "tk.why.chosen" : "tk.why.default",
    { what: w });
}

/** Why this queue and priority: from the ticket's own `routedBy`. */
export function routedExplain(desk: Desk, t: Ticket): Explanation {
  const { say } = desk;
  const [q = "default", pr = "default"] = t.routedBy.split("|");
  return {
    id: `hd-route-${t.id}`, title: say("tk.why.title"), subject: t.ref,
    summary: say("tk.why.summary"),
    result: { label: say("tk.why.result"), value: text(
      `${desk.queueName(t.queueId)} · ${say(`core.pr.${t.priority}` as
        WordKey)}`) },
    inputs: [{ label: say("tk.why.subject"), value: text(t.subject),
      from: say("tk.why.from") }],
    rules: [1, 2, 3].map((n) => ({
      text: say(`tk.why.rule${String(n)}` as WordKey),
      status: "convention" as const, statusLabel: null,
      citation: say("tk.why.setup") })),
    steps: [{ text: part(desk, q, "tk.why.queue") },
      { text: part(desk, pr, "tk.why.priority") }],
    notComputed: [say("tk.why.left")], scope: say("tk.ex.scope"),
  };
}

/** The drawer on the e-mail preview: the rules, then what they did. */
export function mailExplain(desk: Desk, m: Mail, v: MailVerdict,
  result: string, steps: string[]): Explanation {
  const { say } = desk;
  const why = v.kind === "ignored" ? say(`intake.why.${v.why}` as WordKey)
    : v.kind === "reply" ? say("intake.why.reply", { ref: v.ref })
      : say("intake.why.new");
  return {
    id: "hd-intake-mail", title: say("intake.ex.title"),
    subject: m.subject === "" ? say("intake.ex.nosubject") : m.subject,
    summary: say("intake.ex.summary"),
    result: { label: say("intake.ex.result"), value: text(result) },
    inputs: [{ label: say("intake.ex.from"), value: text(m.from === ""
      ? say("core.none") : m.from), from: say("intake.ex.pasted") }],
    rules: [1, 2, 3, 4].map((n) => ({
      text: say(`intake.ex.rule${String(n)}` as WordKey),
      status: "convention" as const, statusLabel: null,
      citation: say("tk.why.setup") })),
    steps: [{ text: why }, ...steps.map((x) => ({ text: x }))],
    notComputed: [say("intake.ex.left")], scope: say("tk.ex.scope"),
  };
}
