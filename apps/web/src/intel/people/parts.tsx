import type { ReactNode } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import { hrefOf } from "../../demo/route";
import b from "../../ui/button.module.css";
import { PageHead, type HeaderState } from "../../ui/templates";
import { StatTile, StatusChip } from "../../ui/kit";
import type { KitTone } from "../../ui/kit/tone";
import s from "./intel.module.css";

export const ihref = (...rest: string[]): string => hrefOf("intel", ...rest);

export { s as css };

/** A page that does not exist, or that this person may not open. It
 * says the same for both, and shows nothing personal. */
export function NotAvailable(p: { why?: string }) {
  const { t } = useLocale();
  return (
    <section className={s.page} aria-labelledby="ip-na">
      <PageHead id="ip-na" title={t("swIntelPeople.naTitle")}
        lede={p.why ?? t("swIntelPeople.naLede")}
        back={{ label: t("swIntelPeople.naBackHome"),
          href: hrefOf("home") }} />
      <p><a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}>
        {t("swIntelPeople.naGoHome")}</a></p>
    </section>
  );
}

/** Summary figures, one StatTile each. */
export function Strip(p: { items: readonly [string, string | number][] }) {
  return (
    <ul className={s.strip}>
      {p.items.map(([label, v]) => (
        <li key={label}>
          <StatTile label={label} value={v} />
        </li>))}
    </ul>
  );
}

const TONE: Record<"done" | "open" | "warn" | "off", KitTone> = {
  done: "positive", open: "info", warn: "attention", off: "neutral" };

/** A state in words, with a mark (never colour alone). */
export function Mark(p: { state: "done" | "open" | "warn" | "off";
  children: ReactNode }) {
  return <StatusChip tone={TONE[p.state]} quiet>{p.children}</StatusChip>;
}

export function Notice(p: { title?: string; strong?: boolean;
  children: ReactNode; label?: string }) {
  return (
    <div className={`${s.notice} ${p.strong === true ? s.noticeStrong : ""}`}
      role="note" aria-label={p.label}>
      {p.title !== undefined && <strong>{p.title}</strong>}
      <span>{p.children}</span>
    </div>
  );
}

export function Bar(p: { label: string; value: number; of: number;
  text: string }) {
  const pct = p.of <= 0 ? 0 : Math.round(100 * p.value / p.of);
  return (
    <div className={s.bar}>
      <span>{p.label}</span>
      <span className={s.barTrack} aria-hidden="true">
        <span className={s.barFill} style={{ display: "block",
          inlineSize: `${pct}%` }} />
      </span>
      <span>{p.text}</span>
    </div>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];

/** "12 Oct 2026" from an ISO date (the same in every browser). */
export function dayText(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${Number(d)} ${MONTHS[Number(m) - 1] ?? ""} ${y ?? ""}`;
}

/** The frame of a page outside the shell: the company's name and the
 * page, nothing else (no navigation, no other data). */
export function OutsideFrame(p: { company: string; sub: string;
  /** A page title in the shared head (the company moves to its line). */
  title?: string; state?: HeaderState; children: ReactNode }) {
  return (
    <div className={s.outside}>
      {p.title !== undefined ? (
        <PageHead id="outside-h" title={p.title} state={p.state}
          lede={`${p.company}. ${p.sub}`} />
      ) : <header>
        <h1 className={s.outsideName}>{p.company}</h1>
        <p className={s.muted}>{p.sub}</p>
      </header>}
      <main className={s.outsideMain}>{p.children}</main>
    </div>
  );
}

/** Which `#/intel/...` pages open without the app's shell. */
export const OUTSIDE_PAGES: readonly string[] = ["report", "answer",
  "share"];
export const isOutside = (rest: readonly string[]): boolean =>
  OUTSIDE_PAGES.includes(rest[0] ?? "");

/** The demo's clock as epoch milliseconds: nine in the morning, Dubai
 * time, on the demo's day. The demo never reads the wall clock. */
export const demoMs = (today: string, plusMs = 0): number =>
  Date.parse(`${today}T09:00:00+04:00`) + plusMs;
