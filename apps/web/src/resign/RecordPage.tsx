import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { DownloadPdf } from "../pdf";
import { Card } from "../ui/kit";
import { KeyValues, RecordTabs, type StatusTone } from "../ui/templates";
import { Decide } from "./Decide";
import {
  EstimateTab,
  LeaverTab,
  NoticeTab,
  SettleTab,
  settlementHref,
} from "./Leaving";
import { useLife } from "./life-words";
import { resignationPdf } from "./pdf";
import {
  settleWhen,
  statusText,
  stepText,
  visibleRows,
  type Row,
} from "./model";
import b from "../ui/button.module.css";
import s from "./resign.module.css";

const TONE: Record<Row["progress"]["phase"], StatusTone> = {
  waiting: "warn", accepted: "done", declined: "stop",
  withdrawn: "neutral" };

/**
 * `#/resign/<id>`: one resignation: where it stands, the letter as it
 * was sent (with its PDF), who signs and what happened. The same
 * record serves a resignation an employee sent and an ending HR
 * recorded (which has no letter).
 */
export function ResignRecord(p: { id: string; tab?: string }) {
  const { lang, t } = useLocale();
  const W = useLife();
  const [own, setOwn] = useState(p.tab ?? "");
  const { data, state } = useDemo();
  const r = visibleRows(data, state).find((x) => x.id === p.id);
  const back = { label: t("resign.listTitle"), href: hrefOf("resign") };
  if (r === undefined) {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <Card informational pad="md">
          <p role="status">{t("resign.notFound")}</p>
        </Card>
        <p><a href={back.href}>{back.label}</a></p>
      </section>
    );
  }
  const nm = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  const day = (iso: string): string => formatDate(iso, lang);
  const pr = r.progress;
  const verdictWord = (v: string): string => v === "withdrawn"
    ? t("resign.withdrawn") : v === "declined" ? t("resign.declined")
      : t("resign.signedOff");
  const history = [{ when: day(r.sentOn), what: t("resign.sentBy",
    { name: nm(r.by) }) },
  ...pr.marks.map((m) => ({ when: day(m.on), what: t("resign.markBy",
    { word: verdictWord(m.verdict), name: nm(m.by) }) }))];
  return (
    <RecordTabs title={t("resign.recordTitle", { name: r.name })}
      {...(own === "" ? {} : { tab: own })} onTab={setOwn}
      lede={`${r.jobText} · ${r.reference}`} back={back}
      status={{ word: statusText(data, r, t), tone: TONE[pr.phase] }}
      stats={[
        { label: t("resign.lastDay"), value: day(r.lastDay) },
        { label: t("resign.noticePeriod"),
          value: t("resign.days", { count: r.noticeDays }) },
        ...(r.payBy === "" ? [] : [{ label: t("resign.payBy"),
          value: day(r.payBy) }])]}
      next={pr.phase === "waiting" ? `${stepText(r, t)}. ${t(
        "resign.nextLine", { name: nm(pr.current!.personId) })} ${settleWhen(
        r, t)}` :
        statusText(data, r, t)}
      actions={(
        <>
          <Decide row={r} />
          {pr.phase === "accepted" && (
            <a className={`${b.btn} ${b.secondary}`}
              href={settlementHref(r)} onClick={() => setOwn("settlement")}>
              {W.openSettlement}</a>)}
          {r.letter !== null && (
            <DownloadPdf doc={() => resignationPdf(data, r)}
              filename={`resignation-${r.reference}.pdf`} />
          )}
        </>
      )}
      history={history}
      tabs={[
        { id: "letter", label: t("resign.tabLetter"), render: () =>
          r.letter === null ? (
            <KeyValues items={[
              { label: t("resign.lastDay"), value: day(r.lastDay) },
              { label: t("resign.reasonLabel"), value: r.reason === ""
                ? t("resign.noReason") : r.reason },
              { label: t("resign.recordedBy"), value: nm(r.by) }]} />
          ) : (
            <Card informational pad="md" className={s.block}>
              <pre className={s.letter} data-testid="resign-sent-letter">
                {r.letter}</pre>
              <p className={s.muted}>{r.edited ? t("resign.letterEdited")
                : t("resign.letterPrepared")}</p>
            </Card>
          ) },
        { id: "chain", label: t("resign.whoSigns"), render: () => (
          <Card informational pad="md">
            <ol className={s.steps}>
              {r.chain.map((c) => {
                const m = pr.signed.find((x) => x.order === c.order);
                const now = pr.current?.order === c.order;
                const stop = pr.phase === "declined" && pr.last?.order ===
                  c.order;
                return (
                  <li key={c.order} className={s.step}
                    data-state={m !== undefined ? "done" : stop ? "stop"
                      : now ? "now" : "next"}>
                    <span className={s.mark} aria-hidden="true">
                      {c.order}</span>
                    <span className={s.stepBody}>
                      <span className={s.stepName}>{nm(c.personId)}</span>
                      <span className={s.muted}>
                        {c.verb === "accept" ? t("resign.stepAccept")
                          : t("resign.stepSignOff")}
                        {m !== undefined ? ` · ${day(m.on)}` : stop
                          ? ` · ${t("resign.declined")}` : now
                            ? ` · ${t("resign.waitingNow")}` : ""}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </Card>
        ) },
        { id: "notice", label: W.changeTitle, render: () =>
          <NoticeTab row={r} /> },
        ...(pr.phase !== "accepted" ? [] : [
          { id: "leaving", label: W.tabLeaving, render: () =>
            <LeaverTab row={r} /> },
          { id: "settlement", label: W.tabSettlement, render: () =>
            <SettleTab row={r} /> }]),
        ...(pr.phase !== "waiting" ? [] : [
          { id: "settlement", label: W.tabSettlement, render: () =>
            <EstimateTab row={r} /> }])]} />
  );
}
