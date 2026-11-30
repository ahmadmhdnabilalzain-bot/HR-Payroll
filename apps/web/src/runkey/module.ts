// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import {
  decide,
  RUNKEY_INITIAL,
  reduceRunKey,
  type RunKeyAction,
  type RunKeySlice,
} from "../payrun/runkey/key";

declare module "../demo/state" {
  interface DemoState extends RunKeySlice {}
  interface ActionMap { runkey: RunKeyAction }
  interface SectionMap { runkey: true }
}

const TYPES: Record<RunKeyAction["type"], true> = { "runkey-create": true,
  "runkey-void": true, "runkey-sign-off": true };

const KIND = { created: "pay-run.created", repeat: "pay-run.repeat-absorbed",
  exists: "pay-run.repeat-absorbed", conflict: "pay-run.key-conflict" } as
  const;

const AREAS: readonly Area[] = [
  { id: "pay.start-run", section: "pay", group: "month",
    label: { en: "Start a run", ar: "بدء مسيّر رواتب" },
    status: "live", archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: { section: "runkey" },
    keywords: "start create pay run twice double click retry request " +
      "key repeat safe period already exists void" },
];

/**
 * Repeat-safe pay-run creation (PAY-033): the same run cannot be made
 * twice. Every create carries a derived request key; a repeat is
 * absorbed, opened for the person and written to the audit trail.
 */
export default defineModule({
  id: "runkey",
  sections: ["runkey"],
  slices: () => [
    slice<RunKeyAction>({ id: "runkey", initial: RUNKEY_INITIAL,
      types: TYPES, reduce: reduceRunKey }),
  ],
  areas: () => [{ group: "runkey", areas: AREAS }],
  audit: () => [audit<RunKeyAction>(TYPES, (a, c) => {
    const subject = (id: string) => ({ kind: "pay-run", id, label: id });
    if (a.type === "runkey-void") {
      return c.make("pay-run.voided", "pay", subject(a.id),
        `${c.who} voided pay run ${a.id}. Its period is free again.`);
    }
    if (a.type === "runkey-sign-off") {
      return c.make("pay-run.signed-off", "pay", subject(a.id),
        `${c.who} signed off pay run ${a.id}.`);
    }
    const o = decide(c.s.runKey, a);
    const tail = o.kind === "created" ? `created pay run ${o.runId} for ` +
      `${a.period}.` : o.kind === "conflict" ? `sent key ${a.key} again ` +
      `with another body; refused, nothing created.` : `asked again for ` +
      `${a.period} (key ${a.key}); absorbed, pay run ${o.runId} opened.`;
    return c.make(KIND[o.kind], "pay", subject(o.runId),
      `${c.who} ${tail}`);
  })],
});
