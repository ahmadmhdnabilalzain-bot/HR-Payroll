import { useLocale } from "../../i18n/LocaleProvider";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { personFor } from "../../demo/time-off";
import {
  Card, SectionHeader, StatTile, StatusChip,
} from "../../ui/kit";
import { Clock, ListChecks, Mail } from "../../ui/kit/icons";
import { addDaysIso, useDesk } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, useDo } from "../ui";
import s from "./Courier.module.css";
import { queueDoc, runSheetDoc } from "./doc";
import { ACTION_WORD, IDEA, jobsOf, readyToSend, stepEntry, stepWord,
  type Job } from "./model";
import { PAPER_STEPS } from "../data";

/**
 * `#/desk/courier`: letters that need a wet-ink original, from signed
 * to delivered. Each step is ticked by a person in order (printed,
 * signed in ink, stamped, sent, delivered). The run sheet lists what a
 * courier or the office carries; "Mark all as sent" moves them on in
 * one step. The letter's contents never appear here.
 */
export function Courier(p: { rest: string[] }) {
  const { t } = useLocale();
  const c = useDesk();
  const { state } = useDemo();
  const act = useDo();
  const jobs = jobsOf(c, state);
  const [id] = p.rest;
  const shown = id === undefined ? jobs : jobs.filter((j) => j.id === id);
  const ready = readyToSend(jobs);
  const day = (iso: string): string => formatDate(iso, "en");
  const sendAll = (): void => act.logMany(ready.map((j) => ({ idea: IDEA,
    kind: "paper-step", ref: j.id, data: { step: "sent" } })),
  t("swDesk.courierToastSent", { count: ready.length }));
  const bookRun = (): void => {
    act.book({ title: `Courier run: ${String(ready.length)} ` +
      `${ready.length === 1 ? "original" : "originals"}`,
    assigneeId: personFor(c.d, "hr"), dueDate: addDaysIso(c.asOf, 1),
    note: ready.map((j) => `${j.title} to ${j.destination}`).join("; ") },
    { idea: IDEA, kind: "run-book", ref: "run" },
    t("swDesk.courierToastRun"));
  };
  const late = jobs.filter((j) => j.state === "late").length;
  return (
    <Page id="courier" title={t("swDesk.courierTitle")}
      state={late > 0 ? { word: t("swW2F.courierLateN",
        { count: String(late) }), tone: "danger" }
        : ready.length > 0 ? { word: t("swW2F.courierReadyN",
          { count: String(ready.length) }) }
          : { word: t("swW2F.courierUpToDate"), tone: "success" }}
      lede={t("swDesk.courierLede")}
      {...(id === undefined ? {} : { back: { label:
        t("swDesk.courierTitle"),
        href: hrefOf("desk", "courier") } })}
      actions={<DownloadDoc filename="paper-letters"
        doc={() => queueDoc(c, jobs)} />}>
      <div className={s.totals}>
        <StatTile flat icon={Mail} label={t("swDesk.courierStatQueue")}
          value={jobs.filter((j) => j.state !== "delivered").length} />
        <StatTile flat icon={Clock} tone="attention"
          label={t("swDesk.courierStatLate")}
          value={jobs.filter((j) => j.state === "late").length} />
        <StatTile flat icon={ListChecks}
          label={t("swDesk.courierStatReady")} value={ready.length} />
      </div>
      {id === undefined && ready.length > 0 && (
        <Card as="section" labelledBy="courier-ready" container>
          <SectionHeader id="courier-ready"
            title={t("swDesk.courierStatReady")} />
          <p className={s.meta}>{t("swDesk.courierReadyNote",
            { count: ready.length })}</p>
          <div className={s.actions}>
            {!c.viewer.readOnly && (
              <>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={sendAll}>
                  {t("swDesk.courierMarkAll")}</button>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={bookRun}>
                  {t("swDesk.courierBookRun")}</button>
              </>)}
            <DownloadDoc filename="paper-run-sheet"
              doc={() => runSheetDoc(c, ready)} />
          </div>
        </Card>)}
      {shown.length === 0 ? (
        <p className={s.muted}>{t("swDesk.courierEmpty")}</p>
      ) : (
        <ul className={s.list} aria-label={t("swDesk.courierTitle")}>
          {shown.map((j) => <JobCard key={j.id} j={j} day={day} />)}
        </ul>)}
      <Basis>{t("swDesk.courierBasis")}</Basis>
    </Page>
  );
}

function JobCard(p: { j: Job; day(iso: string): string }) {
  const { j } = p;
  const { t } = useLocale();
  const c = useDesk();
  const act = useDo();
  const entry = stepEntry(j);
  return (
    <Card as="li" container>
      <SectionHeader
        title={<a href={itemHref("desk", deskItemId("courier", j.id))}>
          {j.title}</a>}
        action={<StatusChip tone={j.state === "delivered" ? "positive"
          : j.state === "late" ? "attention" : "info"}>
          {j.state === "delivered"
            ? t("swDesk.courierDelivered") : j.state === "late"
              ? t("swDesk.courierStatLate") : t("swDesk.courierStatQueue")}
        </StatusChip>} />
      <p className={s.meta}>{t(j.by === "hand" ? "swDesk.courierMetaHand"
        : "swDesk.courierMetaCourier", { name: c.name(j.employeeId),
        dest: j.destination, signer: j.signer,
        due: p.day(j.dueOn) })}</p>
      <ol className={s.steps} aria-label={t("swDesk.courierSteps")}>
        {PAPER_STEPS.map((x) => {
          const hit = j.done.find((d) => d.step === x.id);
          return (
            <li key={x.id}>
              <StatusChip tone={hit !== undefined ? "positive" : "neutral"}
                quiet>
                {hit === undefined ? x.word : `${x.word} ${p.day(hit.on)}`}
              </StatusChip>
            </li>);
        })}
      </ol>
      {entry !== null && !c.viewer.readOnly && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.log(entry, `${stepWord(entry.data.step)}.`)}>
            {ACTION_WORD[entry.data.step]}</button>
        </div>)}
    </Card>
  );
}
