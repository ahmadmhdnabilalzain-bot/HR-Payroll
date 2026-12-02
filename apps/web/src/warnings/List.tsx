import { use } from "react";
import { loadTimeSource } from "../demo/data/time-load";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import { TONE } from "./CasePage";
import { KIT_TONE } from "./chip";
import { ruleWord, rungWord } from "./letter";
import { STATUS_KEY, visibleCases } from "./model";
import { groundKey } from "./SickRaise";
import { sickT } from "./sickWords";
import { allSuggestions } from "./suggest";
import s from "./warnings.module.css";

/**
 * `#/warnings`: HR's page (and the General manager's, to read). First
 * what the attendance rules suggest (only when a rule is on), then the
 * cases HR has booked or decided. Rules are all off until HR turns them
 * on in the settings, so a fresh page says so and links there.
 */
export function WarningsList() {
  const { lang, t } = useLocale();
  const say = sickT(lang);
  const { data, state } = useDemo();
  const time = use(loadTimeSource()).data;
  const nm = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  const day = (iso: string): string => formatDate(iso, lang);
  const suggestions = allSuggestions(data, state, time);
  const cases = visibleCases(data, state);
  const on = state.warnSettings.rules.some((r) => r.enabled);
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="wl-h">
      <PageHead id="wl-h" title={t("warnings.title")}
        lede={t("warnings.lede")} actions={(
          <>
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("warnings", "sick")}>
              {say("openList")}</a>
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("warnings", "settings")}>
              {t("warnings.settings")}</a>
          </>)} />
      <Card as="section" labelledBy="wl-rules" pad="md" className={s.block}>
        <SectionHeader level={2} id="wl-rules"
          title={t("warnings.rulesNow")} />
        <Card container pad="none" variant="flat">
        <ul className={s.cardList} data-testid="warn-rules-now">
          {state.warnSettings.rules.map((r) => (
            <li key={r.id} className={s.cardRow}>
              <a href={hrefOf("warnings", "settings")}>
                {ruleWord(r.id, lang)}</a>
              <span className={s.lineEnd}>{r.enabled
                ? t("warnings.ruleOn", { n: r.threshold,
                  days: r.windowDays }) : t("warnings.ruleOff")}</span>
            </li>))}
        </ul>
        </Card>
      </Card>
      <Card as="section" labelledBy="wl-sugg" pad="md" className={s.block}
        informational={suggestions.length === 0}>
        <SectionHeader level={2} id="wl-sugg"
          title={t("warnings.suggestedTitle")} />
        {suggestions.length === 0 ? (
          <p className={s.muted} data-testid="warn-none">
            {on ? t("warnings.suggestedNone") : t("warnings.rulesOff")}</p>
        ) : (
          <Card container pad="none" variant="flat">
          <ul className={s.cardList} data-testid="warn-suggestions">
            {suggestions.map((g) => (
              <li key={g.id} className={s.cardRow}>
                <a href={hrefOf("warnings", "suggest", g.id)}>
                  {nm(g.employeeId)}</a>
                <span className={s.lineEnd}>{t("warnings.suggestLine",
                  { rule: ruleWord(g.ruleId, lang), count: g.facts.length,
                    step: rungWord(g.rung, lang),
                    day: day(g.lastDate) })}</span>
              </li>))}
          </ul>
          </Card>)}
      </Card>
      <Card as="section" labelledBy="wl-cases" pad="md" className={s.block}>
        <SectionHeader level={2} id="wl-cases"
          title={t("warnings.casesTitle")} />
        {cases.length === 0 ? (
          <p className={s.muted}>{t("warnings.casesNone")}</p>
        ) : (
          <Card container pad="none" variant="flat">
          <ul className={s.cardList} data-testid="warn-cases">
            {cases.map((k) => (
              <li key={k.id} className={s.cardRow}>
                <a href={hrefOf("warnings", k.id)}>
                  {`${nm(k.employeeId)} · ${k.reference}`}</a>
                <span className={s.lineEnd}>
                  {`${k.sick === undefined ? rungWord(k.rung, lang)
                    : say("listLine", { ground: say(groundKey(
                      k.sick.ground)) })} · ${day(k.bookedOn)}`}</span>
                <StatusChip tone={KIT_TONE[TONE[k.status]]}>
                  {t(STATUS_KEY[k.status])}</StatusChip>
              </li>))}
          </ul>
          </Card>)}
      </Card>
      <PageFoot />
    </section>
  );
}
