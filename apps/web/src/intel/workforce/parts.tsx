import type { ReactNode } from "react";
import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { PageHead } from "../../ui/templates";
import { moduleOn } from "./flags";
import type { ModuleId } from "./types";
import { STATUS_WORD } from "./rules";
import type { SourceStatus } from "../../components/explain";
import type { CheckState } from "./whatif";
import s from "./intel.module.css";

export const href = (...rest: string[]): string => hrefOf("intel", ...rest);

export interface TabDef { id: string; label: string; module: ModuleId | null;
  show: boolean }

/** The module's own page links; hidden modules show none. */
export function Tabs(p: { current: string; tabs: TabDef[] }) {
  const { t } = useLocale();
  const tabs = p.tabs.filter((x) => x.show &&
    (x.module === null || moduleOn(x.module)));
  if (tabs.length < 2) return null;
  return (
    <nav aria-label={t("swIntelGov.wfName")}>
      <ul className={s.tabs}>
        {tabs.map((x) => (
          <li key={x.id}>
            <a className={s.tab} href={href(x.id)}
              {...(p.current === x.id ? { "aria-current": "page" as const }
                : {})}>{x.label}</a>
          </li>))}
      </ul>
    </nav>
  );
}

/** One page that says why: the module is off, or the page is not theirs. */
export function Closed(p: { off: boolean }) {
  const { t } = useLocale();
  return (
    <section className={s.page} aria-labelledby="intel-closed">
      <PageHead id="intel-closed" title={p.off ? t("swIntelGov.wfClosedOff")
        : t("swIntelGov.govNotAvailTitle")}
      lede={p.off ? t("swIntelGov.wfClosedLede")
        : t("swIntelGov.govNotAvailLede")}
      back={{ label: t("swIntelGov.govHome"), href: hrefOf("home") }} />
      <p><a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}>
        {t("swIntelGov.govGoHome")}</a></p>
    </section>
  );
}

export function Strip(p: { items: [string, ReactNode][] }) {
  return (
    <ul className={s.strip}>
      {p.items.map(([label, value]) => (
        <li key={label} className={s.stat}>
          <span className={s.statValue}>{value}</span>
          <span className={s.statLabel}>{label}</span>
        </li>))}
    </ul>
  );
}

export function StatusMark(p: { status: SourceStatus }) {
  return (
    <span className={s.mark}>{STATUS_WORD[p.status]}</span>
  );
}

const STATE_WORD: Record<CheckState, MessageKey> = {
  entered: "swIntelGov.wfStEntered", missing: "swIntelGov.wfStMissing",
  required: "swIntelGov.wfStRequired", info: "swIntelGov.wfStNote",
  blocked: "swIntelGov.wfStBlocked" };

export function StateMark(p: { state: CheckState }) {
  const { t } = useLocale();
  const strong = p.state === "missing" || p.state === "blocked";
  return (
    <span className={`${s.mark} ${strong ? s.markStrong : ""}`}>
      {t(STATE_WORD[p.state])}</span>
  );
}
