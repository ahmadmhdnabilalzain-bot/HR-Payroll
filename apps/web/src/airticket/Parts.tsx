import type { AirticketClaimState } from "@payroll/engine";
import type { ReactNode } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { formatDate } from "../i18n/format";
import { PageHead } from "../ui/templates";
import { atEnabled } from "./state";
import { useW, type WordKey } from "./words";
import s from "./airticket.module.css";

const STATE: Record<AirticketClaimState, WordKey> = {
  "waiting-manager": "sWaitingManager", "waiting-hr": "sWaitingHr",
  "waiting-finance": "sWaitingFinance", "ready-to-book": "sReady",
  booked: "sBooked", declined: "sDeclined" };

export function StateWord(p: { state: AirticketClaimState }) {
  const w = useW();
  return <span className={s.state}>{w(STATE[p.state])}</span>;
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
    <div className={s.frame}>
      <PageHead title={p.title} />
      <h2 className={s.panelTitle}>{w("offTitle")}</h2>
      <p className={s.muted}>{w("offBody")}{hr ? ` ${w("offHr")}` : ""}</p>
      {hr && <p><a className={`${b.btn} ${b.secondary}`}
        href={hrefOf("airticket", "setup")}>{w("goSetup")}</a></p>}
    </div>
  );
}

/** A page that needs the allowance on, and a role that sees pay. */
export function Guard(p: { title: string; children: ReactNode }) {
  const w = useW();
  const { state } = useDemo();
  if (state.role === "it") {
    return (
      <div className={s.frame}>
        <PageHead title={p.title} />
        <p className={s.muted}>{w("outside")}</p>
      </div>
    );
  }
  if (!atEnabled(state)) return <Wall title={p.title} />;
  return <>{p.children}</>;
}
