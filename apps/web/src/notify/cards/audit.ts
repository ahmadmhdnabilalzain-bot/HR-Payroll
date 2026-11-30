import { audit, type AuditDef } from "../../kernel/define";
import type { CardsAction } from "./state";

const TYPES: Record<CardsAction["type"], true> = { "ncards-setting": true,
  "ncards-test": true, "ncards-decision": true, "ncards-settle": true };

/** One line per action. Names the tool, target name and reference, never
 * the person asked about or what the decision is. */
export const cardsAudit = (): AuditDef => audit<CardsAction>(TYPES,
  (a, c) => {
    const subject = (id: string, label: string) => ({ kind: "setting",
      id, label });
    if (a.type === "ncards-setting") {
      const s = a.settings;
      return c.make("setup.chat-cards-setting", "setup",
        subject("chat-cards", "Chat cards"), `${c.who} saved the chat ` +
        `cards setting: ${s.on ? "on" : "off"}, ${s.tool}, target ` +
        `${s.target}, ${s.kinds.length} kinds.`);
    }
    if (a.type === "ncards-settle") {
      return c.make("setup.chat-cards-settled", "setup",
        subject(a.reference, a.reference), `Demo webhook delivery ` +
        `${a.reference} settled: ${a.state}.`);
    }
    if (!c.s.notifyCards.settings.on) return null;
    const p = a.post;
    return c.make("setup.chat-cards-posted", "setup",
      subject(p.reference, p.reference), `${c.who} posted ` +
      `${p.decisionId === null ? "a test card" : "a decision card"} ` +
      `${p.reference} to the demo webhook (${p.tool}, ${p.target}).`);
  });
