import { ResignCard } from "../resign/Status";
import { useState } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import type { RequestGroup } from "../demo/data/signing-types";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { itRows, TONE } from "../it/model";
import { Card } from "../ui/kit";
import { Empty, PageFoot, PageHead, StatusPill } from "../ui/templates";
import {
  askHref,
  askRows,
  chainFor,
  mayRequest,
  STATE_TONE,
  templatesOf,
} from "./model";
import { longDate } from "./parts";
import s from "./asks.module.css";

const ORDER: RequestGroup[] = ["letters", "access", "it", "money",
  "time", "hiring"];

/**
 * "Request something": every letter and request the viewer may ask
 * for, as cards grouped by intent, each with the chain it follows and
 * the time it takes; then the viewer's own requests and where each one
 * stands. Nothing to type: a card opens a form of drop-downs only.
 */
export function Catalogue() {
  const { data, state } = useDemo();
  const { t: tr } = useLocale();
  const [q, setQ] = useState("");
  const me = personFor(data, state.role);
  const want = q.trim().toLowerCase();
  const shown = templatesOf(data, state).filter((t) =>
    mayRequest(data, t, me) && (want === "" ||
      `${t.name} ${t.summary}`.toLowerCase().includes(want)));
  const mine = askRows(state).filter((a) => a.employeeId === me);
  const it = new Map(itRows(data, state).map((r) => [r.id, r]));
  const open = mine.filter((a) => a.progress.state === "waiting" ||
    a.progress.state === "returned").length;
  return (
    <div className={`${s.page} ${s.frame}`}>
      <PageHead title={tr("swMisc.asksRequestSomething")}
        state={open > 0 ? { word: tr("swW2F.asksOpenN",
          { count: String(open) }), tone: "warning" }
          : { word: mine.length === 0 ? tr("swW2F.asksNoneSent")
            : tr("swW2F.asksAllSettled") }}
        lede={tr("swMisc.asksLede")} />
      <input type="search" className={s.search} value={q}
        aria-label={tr("swMisc.asksSearch")}
        placeholder={tr("swMisc.asksSearch")}
        onChange={(e) => setQ(e.target.value)} />
      {ORDER.map((g) => {
        const list = shown.filter((t) => t.group === g);
        if (list.length === 0) return null;
        return (
          <section key={g} className={s.group}
            aria-labelledby={`ask-g-${g}`}>
            <h2 id={`ask-g-${g}`} className={s.groupTitle}>
              {data.signing.groupText[g]}</h2>
            <ul className={s.cards}>
              {list.map((t) => {
                const ch = chainFor(data, state, t.signing, me);
                return (
                  <li key={t.id}>
                    <Card href={t.signing === "access"
                      ? hrefOf("me", "access-request")
                      : hrefOf("me", "ask", "new", t.id)} pad="md">
                      <span className={s.cardStack}>
                        <span className={s.cardName}>{t.name}</span>
                        <span className={s.muted}>{t.summary}</span>
                        <span className={s.route}>{routeText(data, ch,
                          t.turnaroundDays)}</span>
                      </span>
                    </Card>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {shown.length === 0 && (
        <p className={s.muted}>{tr("swMisc.asksNoMatch")}</p>)}
      {(want === "" || "resignation notice leaving".includes(want)) &&
        <ResignCard />}
      <section className={s.group} aria-labelledby="ask-mine">
        <h2 id="ask-mine"
          className={s.groupTitle}>{tr("swMisc.asksYourRequests")}</h2>
        {mine.length === 0 ? (
          <Empty compact title={tr("swMisc.asksNothingSent")} />
        ) : (
          <Card container pad="none" variant="flat">
          <ul className={s.mine}>
            {mine.map((a) => (
              <li key={a.id}>
                <a className={s.mineRow} href={askHref(data, state, a)}>
                  <span>
                    <span className={s.cardName}>{a.name}</span>
                    <span className={s.muted}>{" "}{tr("swMisc.asksSentOn",
                      { date: longDate(a.sentOn) })}</span>
                  </span>
                  <StatusPill tone={it.has(a.id) ? TONE[it.get(a.id)!.view]
                    : STATE_TONE[a.progress.state]}>
                    {it.has(a.id) ? it.get(a.id)!.viewText
                      : a.stepText === "" ? a.statusText
                        : `${a.stepText}: ${a.statusText}`}</StatusPill>
                </a>
              </li>
            ))}
          </ul>
          </Card>
        )}
      </section>
      <PageFoot />
    </div>
  );
}

/** The card's route line, with the template's own time if it has one. */
export function routeText(data: ReturnType<typeof useDemo>["data"],
  ch: Parameters<ReturnType<typeof useDemo>["data"]["signing"][
    "chainText"]>[0], days: number | null): string {
  const text = data.signing.chainText(ch);
  return days === null ? text
    : text.replace(/about \d+ working days?$/, `about ${days} working ` +
      (days === 1 ? "day" : "days"));
}
