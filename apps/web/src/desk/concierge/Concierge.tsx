import { useLocale } from "../../i18n/LocaleProvider";
import { useMemo, useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { areasFor, routeOf } from "../../nav/registry";
import { seatOf } from "../../nav/seats";
import type { MessageKey } from "../../i18n/t";
import { deskOn } from "../flags";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit";
import { RowChevron, RowLink } from "../../ui/RowLink";
import { TREES } from "../data";
import { useDeskLite } from "../ctx";
import { Basis, Page } from "../ui";
import s from "./Concierge.module.css";
import { ask, type Place } from "./model";

const EXAMPLES = ["How many leave days do I have", "Where is my payslip",
  "I need a salary certificate", "Who is on leave next week",
  "Renew a visa"];

/** Where each section sits, in the words the bar uses. */
const WHERE: Record<string, MessageKey> = {
  people: "swDesk.conciergeWherePeople", time: "swDesk.conciergeWhereTime",
  pay: "swDesk.conciergeWherePay",
  reports: "swDesk.conciergeWhereReports",
  setup: "swDesk.conciergeWhereSetup",
  requests: "swDesk.conciergeWhereRequests",
  me: "swDesk.conciergeWhereMe", home: "swDesk.conciergeWhereHome" };

/**
 * `#/desk/concierge`: say what you want in a few words and the page
 * points to the screens that fit, from the screens your seat can open.
 * It answers nothing itself and changes nothing; when no screen fits it
 * says so. The same words work in the search box and the command
 * palette, which can also run an action.
 */
export function Concierge(_p: { rest: string[] }) {
  const { t } = useLocale();
  const c = useDeskLite();
  const { state } = useDemo();
  const [text, setText] = useState("");
  const places = useMemo((): Place[] => {
    const seat = seatOf(state);
    const nav = { data: c.d, state };
    const out: Place[] = areasFor(seat).map((a) => {
      const r = routeOf(a, nav);
      return { id: a.id, label: a.label.en, words: a.keywords ?? "",
        href: hrefOf(r.section, ...(r.rest ?? [])),
        where: a.section in WHERE ? t(WHERE[a.section]!) : a.section };
    });
    if (deskOn("desk-trees")) {
      out.push(...TREES.map((q): Place => ({ id: `tree.${q.id}`,
        label: q.title, words: q.lede,
        href: hrefOf("desk", "trees", q.id),
        where: t("swDesk.conciergeWhereQuestions") })));
    }
    return out;
  }, [c.d, state, t]);
  const hits = ask(text, places);
  return (
    <Page id="concierge" title={t("swDesk.conciergeTitle")}
      state={{ word: text.trim() === "" ? t("swW2F.conciergeReady")
        : hits.length === 0 ? t("swW2F.conciergeNoMatch")
          : t("swW2F.conciergeFound", { count: String(hits.length) }) }}
      lede={t("swDesk.conciergeLede")}>
      <Card container>
        <form className={s.form} onSubmit={(e) => e.preventDefault()}>
          <label className={s.field}>{t("swDesk.conciergeField")}
            <input className={s.input} type="search" value={text}
              maxLength={120} onChange={(e) => setText(e.target.value)} />
          </label>
          <div className={s.examples}
            aria-label={t("swDesk.conciergeExamples")}>
            {EXAMPLES.map((x) => (
              <button key={x} type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setText(x)}>{x}</button>))}
          </div>
        </form>
      </Card>
      {text.trim() !== "" && hits.length === 0 && (
        <Card variant="tinted" tone="attention">
          <p className={s.none} role="status">{t("swDesk.conciergeNone")}</p>
        </Card>)}
      {hits.length > 0 && (
        <Card container pad="none">
          <ul className={s.rows} aria-label={t("swDesk.conciergePlaces")}>
            {hits.map((h) => (
              <li key={h.place.id} className={s.item}>
                <RowLink href={h.place.href} className={s.link}>
                  <span className={s.title}>{h.place.label}</span>
                  <span className={s.meta}>{t("swDesk.conciergeMatched", {
                    where: h.place.where,
                    words: h.matched.join(", ") })}</span>
                  <RowChevron />
                </RowLink>
              </li>))}
          </ul>
        </Card>)}
      <Basis>{t("swDesk.conciergeBasis")}</Basis>
    </Page>
  );
}
