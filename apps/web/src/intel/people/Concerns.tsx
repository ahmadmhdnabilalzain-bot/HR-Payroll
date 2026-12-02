import { useState } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import { createT, type MessageKey } from "../../i18n/t";
import { WHISTLE_CATEGORIES, WHISTLE_DEMO_NOTICE } from "./data";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Card } from "../../ui/kit";
import { Empty, PageHead } from "../../ui/templates";
import { canSeeCase, speakerOf } from "./access";
import { concernDoc } from "./docs";
import { css as s, dayText, ihref, Mark, NotAvailable, Notice, Strip }
  from "./parts";
import { useStore } from "./store";
import { useIntel, type Intel } from "./useIntel";
import { whistlePort, whistleStore, type Case, type Level, type Speaker }
  from "./whistle";

const WORD: Record<Speaker, MessageKey> = {
  reporter: "swIntelPeople.concernsWordReporter",
  hr: "swIntelPeople.concernsWordHr",
  reviewer: "swIntelPeople.concernsWordReviewer",
  gm: "swIntelPeople.concernsWordGm",
  chair: "swIntelPeople.concernsWordChair" };
const LEVEL: Record<Level, MessageKey> = {
  reviewer: "swIntelPeople.concernsLevelReviewer",
  gm: "swIntelPeople.concernsLevelGm",
  chair: "swIntelPeople.concernsLevelChair" };
const STATUS: Record<Case["status"], MessageKey> = {
  new: "swIntelPeople.concernsMarkNew",
  open: "swIntelPeople.concernsMarkOpen",
  closed: "swIntelPeople.concernsMarkClosed" };
/** Audit entries are kept in English whatever the screen language. */
const EN = createT("en");
const catWord = (id: string): string =>
  WHISTLE_CATEGORIES.find((c) => c.id === id)?.label ?? id;

/**
 * `#/intel/concerns[/<case>]`: the people who answer concerns. HR and
 * the independent reviewer (a seat set by the company) see every case;
 * the General manager sees a case once it is passed up. Responder
 * actions are written to the audit trail as a role doing a thing to "a
 * concern case": never the text, never anything about the reporter.
 */
export function ConcernsPage(p: { id?: string | undefined }) {
  const i = useIntel();
  const { t } = useLocale();
  const state = useStore(whistleStore);
  const grant = i.is.settings.reviewerGrant;
  if (!i.is.settings.flags.whistle || i.viewer.role === "it") {
    return <NotAvailable />;
  }
  const mine = state.cases.filter((c) => canSeeCase(i.viewer, c.level,
    grant));
  if (p.id !== undefined) {
    const c = mine.find((x) => x.id === p.id);
    return c === undefined ? <NotAvailable /> : <CasePage i={i} c={c} />;
  }
  if (speakerOf(i.viewer, grant) === null && mine.length === 0) {
    return <NotAvailable />;
  }
  const nNew = mine.filter((c) => c.status === "new").length;
  const nOpen = mine.filter((c) => c.status === "open").length;
  const where = t("swIntelPeople.concernsWhereBody").split("{link}");
  return (
    <section className={s.page} aria-labelledby="cn-h">
      <PageHead id="cn-h" title={t("swIntelPeople.concernsTitle")}
        state={nNew > 0 ? { word: t("swW2A.concernsStateNew", { n: nNew }),
          tone: "warning" }
          : nOpen > 0 ? { word: t("swW2A.concernsStateOpen", { n: nOpen }) }
            : { word: t("swW2A.concernsStateAllClosed"), tone: "success" }}
        lede={t("swIntelPeople.concernsLede")}
        back={{ label: t("swIntelPeople.concernsBackPeople"),
          href: "#/s/people" }} />
      <p className={s.banner} role="note">{WHISTLE_DEMO_NOTICE}</p>
      <Strip items={[[t("swIntelPeople.concernsStatCases"), mine.length],
        [t("swIntelPeople.concernsStatusNew"), nNew],
        [t("swIntelPeople.concernsStatusOpen"), nOpen],
        [t("swIntelPeople.concernsStatusClosed"),
          mine.filter((c) => c.status === "closed").length]]} />
      <Card pad="none" informational>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">
            {t("swIntelPeople.concernsCaption")}</caption>
          <thead><tr>
            <th scope="col">{t("swIntelPeople.concernsColCase")}</th>
            <th scope="col">{t("swIntelPeople.concernsColAbout")}</th>
            <th scope="col">{t("swIntelPeople.concernsColOpened")}</th>
            <th scope="col">{t("swIntelPeople.concernsColStatus")}</th>
            <th scope="col">{t("swIntelPeople.concernsColWith")}</th>
          </tr></thead>
          <tbody>
            {mine.map((c) => (
              <tr key={c.id}>
                <td><a className={s.link} href={ihref("concerns", c.id)}>
                  {c.id}</a></td>
                <td>{catWord(c.category)}</td>
                <td>{dayText(c.createdOn)}</td>
                <td className={s.statusCell}>
                  <span className={s.rowBreak} aria-hidden="true" />
                  <Mark state={c.status === "closed" ? "done"
                    : c.status === "new" ? "warn" : "open"}>
                    {t(STATUS[c.status])}</Mark>
                </td>
                <td>{t(LEVEL[c.level])}</td>
              </tr>))}
          </tbody>
        </table>
      </div>
      </Card>
      {mine.length === 0 && <Empty compact
        title={t("swW2A.concernsEmptyTitle")}
        why={t("swW2A.concernsEmptyWhy")} />}
      <Notice title={t("swIntelPeople.concernsWhereTitle")}>
        {where[0]}<a className={s.link} href={ihref("report")}>
        {t("swIntelPeople.concernsWhereLink")}</a>{where[1]}</Notice>
    </section>
  );
}

const NEXT: Record<Level, Level | null> = { reviewer: "gm", gm: "chair",
  chair: null };

function CasePage(p: { i: Intel; c: Case }) {
  const { i, c } = p;
  const { t } = useLocale();
  const as = speakerOf(i.viewer, i.is.settings.reviewerGrant);
  const [text, setText] = useState("");
  const next = NEXT[c.level];
  const act = (code: string, phrase: string,
    run: () => Promise<boolean>): void => {
    void run().then(() => i.audit(`people.concern-${code}`,
      "A concern case", `The ${as === null ? "responder" : EN(WORD[as])} ` +
      `${phrase} a concern case.`));
  };
  return (
    <section className={s.page} aria-labelledby="cs-h">
      <PageHead id="cs-h" title={t("swIntelPeople.concernsCaseTitle",
          { id: c.id })}
        lede={t("swIntelPeople.concernsCaseLede", {
          category: catWord(c.category), date: dayText(c.createdOn),
          level: t(LEVEL[c.level]).toLowerCase() })}
        back={{ label: t("swIntelPeople.concernsTitle"),
          href: ihref("concerns") }}
        actions={<DownloadDoc doc={() => concernDoc(c)}
          filename={`concern-${c.id}`} />} />
      <p className={s.banner} role="note">{WHISTLE_DEMO_NOTICE}</p>
      <ul className={s.thread} aria-label={t("swIntelPeople.concernsThread")}>
        {c.thread.map((m, n) => (
          <Card as="li" key={n} variant={m.from === "reporter"
            ? "tinted" : "flat"} pad="sm">
            <span className={s.who}>{t("swIntelPeople.concernsWho", {
              who: t(WORD[m.from]), date: dayText(m.on) })}</span>
            <span>{m.text}</span>
          </Card>))}
      </ul>
      {as !== null && c.status !== "closed" && (
        <Card as="section" labelledBy="cs-reply">
          <form className={s.form} onSubmit={(e) => {
            e.preventDefault();
            if (text.trim() === "") return;
            act("replied", "replied on", () => whistlePort.respond(c.id,
              text.trim(), as, i.today));
            setText("");
          }}>
            <label className={s.field}>
              {t("swIntelPeople.concernsYourReply")}
              <textarea className={`${s.input} ${s.area}`} value={text}
                onChange={(e) => setText(e.target.value)} /></label>
            <div className={s.row}>
              <button type="submit" className={`${b.btn} ${b.primary}`}
                disabled={text.trim() === ""}>
                {t("swIntelPeople.concernsReply")}</button>
              {next !== null && <button type="button"
                className={`${b.btn} ${b.secondary}`}
                onClick={() => act("passed-up", "passed up", () =>
                  whistlePort.escalate(c.id, next, i.today, as))}>
                {t("swIntelPeople.concernsPass",
                  { level: t(LEVEL[next]).toLowerCase() })}</button>}
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => act("closed", "closed", () =>
                  whistlePort.close(c.id, i.today, as))}>
                {t("swIntelPeople.concernsClose")}</button>
            </div>
            <p className={s.muted}>{t("swIntelPeople.concernsPassHelp")}</p>
          </form>
        </Card>)}
    </section>
  );
}
