import { chainFor } from "../../asks/model";
import { hrefOf } from "../../demo/route";
import { TREES, type Tree, type TreeEnd, type TreeNode, type TreeOption }
  from "../data";
import type { DeskCtx, Viewer } from "../ctx";

export const IDEA = "desk-trees";

/** Anyone signed in may ask a question; nothing here shows pay. */
export const mayOpen = (_v: Viewer): boolean => true;

export const treeById = (id: string): Tree | undefined =>
  TREES.find((t) => t.id === id);

/** Where the answers so far have led: a question, or an end. */
export type Step =
  | { kind: "ask"; node: TreeNode }
  | { kind: "end"; end: TreeEnd }
  | { kind: "broken"; why: string };

/** Walk a tree with the option indexes the person picked so far. */
export function walk(tree: Tree, picks: readonly number[]): Step {
  let node = tree.nodes.find((n) => n.id === tree.start);
  for (const i of picks) {
    if (node === undefined) return { kind: "broken", why: "No such step." };
    const opt: TreeOption | undefined = node.options[i];
    if (opt === undefined) return { kind: "broken", why: "No such answer." };
    if (opt.next === null) {
      return opt.end === undefined ? { kind: "broken",
        why: "This answer has no end." } : { kind: "end", end: opt.end };
    }
    node = tree.nodes.find((n) => n.id === opt.next);
  }
  return node === undefined ? { kind: "broken", why: "No such step." }
    : { kind: "ask", node };
}

/** The questions and answers on the way, for the trail on screen. */
export function trail(tree: Tree, picks: readonly number[])
  : { ask: string; answer: string }[] {
  const out: { ask: string; answer: string }[] = [];
  let node = tree.nodes.find((n) => n.id === tree.start);
  for (const i of picks) {
    const opt = node?.options[i];
    if (node === undefined || opt === undefined) break;
    out.push({ ask: node.ask, answer: opt.label });
    node = opt.next === null ? undefined
      : tree.nodes.find((n) => n.id === opt.next);
  }
  return out;
}

export interface Answer {
  title: string;
  /** Plain lines, each read from the company's own records. */
  lines: string[];
  /** Where to go next, or null. */
  link: { label: string; href: string } | null;
  /** Where the words came from. */
  source: string;
}

/** The answer an end gives, read from the company's own data. */
export function answerOf(c: DeskCtx, end: TreeEnd): Answer {
  if (end.kind === "words") {
    const link = end.link === "me-requests"
      ? { label: "Open the request catalogue", href: hrefOf("me", "ask") }
      : end.link === "policies"
        ? { label: "Open the policies", href: hrefOf("me", "policies") }
        : end.link === "time-off"
          ? { label: "Open time off", href: hrefOf("time-off") } : null;
    return { title: "Ask HR", lines: [end.text], link,
      source: "Written by the company for this tree." };
  }
  if (end.kind === "leave") {
    const t = c.d.people.leaveTypes().find((x) => x.id === end.leaveType);
    if (t === undefined) {
      return { title: "Ask HR", lines: ["This leave type is not set up " +
        "in your company."], link: null,
      source: "Not found in the company's leave types." };
    }
    const r = t.rule;
    const lines = [r.text.en,
      t.paid ? "It is paid leave." : "It is unpaid leave.",
      ...(r.maxDays === null ? [] : [`The most you can take at once is ${
        String(r.maxDays)} ${r.basis === "working" ? "working"
        : "calendar"} days.`]),
      ...(r.noticeDays > 0 ? [`Give ${String(r.noticeDays)} days' notice.`]
        : []),
      ...(r.proof === null ? [] : [`Proof: ${r.proof.en}`]),
      ...(r.onlyFor === null ? [] : ["The company's rule limits who may " +
        "take it; the request form checks it for you."])];
    return { title: t.name.en, lines,
      link: { label: "Ask for this leave", href: hrefOf("me", "leave") },
      source: `The company's leave rule (${r.source.en}).` };
  }
  const tpl = c.d.signing.templates.find((x) => x.signing ===
    end.signing);
  if (tpl === undefined) {
    return { title: "Ask HR", lines: ["This letter is not in the " +
      "catalogue."], link: null, source: "Not found in the catalogue." };
  }
  const chain = chainFor(c.d, c.s, tpl.signing, c.viewer.me);
  return { title: tpl.name, lines: [`Signed by: ${c.d.signing
    .chainText(chain)}.`, tpl.showsPay ? "The letter shows pay."
    : "The letter shows no pay."],
  link: { label: "Ask for this letter", href: hrefOf("me", "ask") },
  source: "The company's letter catalogue and its who-signs table." };
}
