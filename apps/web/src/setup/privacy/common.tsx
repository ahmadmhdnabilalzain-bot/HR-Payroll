import type { ReactNode } from "react";
import type { T } from "../../i18n/t";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { StatusChip, type KitTone } from "../../ui/kit";
import { actorOf } from "../rules/actor";
import { usePrivacy } from "./load";
import { personFor } from "../../demo/time-off";
import { removalDefault } from "./policy";
import { policyOn } from "./removal";
import { privacyValue, type PrivacyStamp } from "./state";

export type Tone = "ok" | "warn" | "danger" | "none";

const TONE: Record<Tone, KitTone> = { ok: "positive",
  warn: "attention", danger: "critical", none: "neutral" };

/** A status: the word on its tone's chip (never colour alone). */
export function Status(p: { tone: Tone; children: ReactNode }) {
  return <StatusChip tone={TONE[p.tone]}>{p.children}</StatusChip>;
}

/** The source, the current choices and who is acting. */
export function usePrivacyView() {
  const src = usePrivacy();
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const actor = actorOf(data, state);
  const months: Record<string, number> = {};
  for (const c of src.categories) {
    months[c.id] = privacyValue(state.privacyEdits, `months:${c.id}`) ??
      c.sampleMonths;
  }
  const days = privacyValue(state.privacyEdits, "days") ?? src.defaultDays;
  const canEdit = state.role === "hr" || state.role === "gm";
  const stamp = (): PrivacyStamp => ({ who: actor.who, role: actor.role,
    on: actor.on });
  const stampText = (x: PrivacyStamp): string =>
    `${x.who}, ${x.role}, ${formatDate(x.on, lang)}`;
  // Removal on request (24dc): off unless the client's policy says on.
  const removalOn = policyOn(state.removalLog, removalDefault());
  const meId = personFor(data, state.role);
  const nameOf = (id: string): string =>
    data.people.person(id)?.name.en ?? id;
  return { src, data, state, dispatch, lang, months, days, canEdit, stamp,
    stampText, removalOn, meId, nameOf };
}

export type PrivacyView = ReturnType<typeof usePrivacyView>;

export const monthsText = (n: number, t: T): string => n === 0
  ? t("swSetup.privMonthsLeaving")
  : t("swSetup.privMonthsAfter", { count: n });
