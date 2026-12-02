import type { AirticketClaimState } from "@payroll/engine";
import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { formatDate } from "../i18n/format";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit/tone";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { atEnabled } from "./state";
import { useW, type WordKey } from "./words";
import s from "./airticket.module.css";

const STATE: Record<AirticketClaimState, { key: WordKey; tone: KitTone }> = {
  "waiting-manager": { key: "sWaitingManager", tone: "info" },
  "waiting-hr": { key: "sWaitingHr", tone: "info" },
  "waiting-finance": { key: "sWaitingFinance", tone: "info" },
  "ready-to-book": { key: "sReady", tone: "accent" },
  booked: { key: "sBooked", tone: "positive" },
  declined: { key: "sDeclined", tone: "neutral" } };

export function StateWord(p: { state: AirticketClaimState }) {
  const w = useW();
  const v = STATE[p.state];
  return <StatusChip tone={v.tone} quiet>{w(v.key)}</StatusChip>;
}

export function useDay(): (iso: string) => string {
  const { lang } = useLocale();
  return (iso) => formatDate(iso, lang);
}

/** The standard wall: a heading and one line, with a way on for HR. */
export function Wall(p: { title: string }) {
  const w = useW();
  const { state } = useDemo();
  const hr = state.role === "hr" || state.role === "gm";
  return (
    <div className={tp.page}>
      <PageHead title={p.title} />
      <Card as="section" pad="md" container labelledBy="at-off-title">
        <SectionHeader level={2} id="at-off-title"
          title={w("offTitle")} />
        <p className={s.muted}>{w("offBody")}{hr ? ` ${w("offHr")}` : ""}</p>
        {hr && <p><a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("airticket", "setup")}>{w("goSetup")}</a></p>}
      </Card>
    </div>
  );
}

/** A page that needs the allowance on, and a role that sees pay. */
export function Guard(p: { title: string; children: ReactNode }) {
  const w = useW();
  const { state } = useDemo();
  if (state.role === "it") {
    return (
      <div className={tp.page}>
        <PageHead title={p.title} />
        <p className={s.muted}>{w("outside")}</p>
      </div>
    );
  }
  if (!atEnabled(state)) return <Wall title={p.title} />;
  return <>{p.children}</>;
}
