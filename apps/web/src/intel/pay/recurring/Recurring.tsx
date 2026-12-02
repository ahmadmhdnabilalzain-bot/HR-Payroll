import {
  FINDER_BASIS,
  findRecurring,
  FINDING_WORD,
  recurringLines,
  SOURCE_WORD,
  type Finding,
} from "../data";
import { addDays, fils } from "@payroll/engine";
import { useMemo, useState } from "react";
import { useDemo } from "../../../demo/state";
import { nextTaskId } from "../../../demo/tasks-state";
import { useLocale } from "../../../i18n/LocaleProvider";
import type { T } from "../../../i18n/t";
import type { PdfDoc } from "../../../pdf/types";
import { DownloadDoc } from "../../../ui/DownloadDoc";
import { Money } from "../../../ui/Money";
import { Empty, PageHead } from "../../../ui/templates";
import { canAct, seesPerson } from "../access";
import { Basis, Btn, Chip, Guard, ipHref, NotAvailable }
  from "../parts";
import { Card } from "../../../ui/kit";
import { Block, Figures } from "../Blocks";
import k from "../blocks.module.css";
import {
  FileText, HandCoins, Receipt, ShieldCheck,
} from "../../../ui/kit/icons";
import { ofKind, useIp } from "../store";
import s from "../ip.module.css";

/**
 * `#/intel-pay/recurring`: recurring payable and card lines against
 * active staff, leavers and the fleet. Each finding opens its own page
 * with next steps as tasks (cancel, reassign, ask the supplier). The
 * finder cancels nothing and contacts no supplier.
 */
export function Recurring() {
  return <Guard page="recurring"><List /></Guard>;
}

function useFindings(): { all: Finding[]; open: Finding[];
  dismissed: Set<string> } {
  const { c, settings, log } = useIp();
  return useMemo(() => {
    const all = findRecurring(c, settings.priceJumpBps);
    const dismissed = new Set(ofKind(log, "finding-dismiss")
      .map((e) => e.findingId));
    return { all, open: all.filter((f) => !dismissed.has(f.id)),
      dismissed };
  }, [c, settings.priceJumpBps, log]);
}

function List() {
  const ip = useIp();
  const { t } = useLocale();
  const { all, open, dismissed } = useFindings();
  const persons = seesPerson(ip.viewer);
  const [showAll, setShowAll] = useState(false);
  const shown = (showAll ? all : open).filter((f) => persons ||
    f.personId === null);
  const total = fils(open.reduce((n, f) => n + f.monthly, 0n));
  return (
    <section className={s.page} aria-labelledby="ip-rec">
      <PageHead id="ip-rec" title={t("swIntelPay.pageRecurring")}
        state={open.length === 0 ? { word: t("swW2E.depUpToDate"),
          tone: "success" } : { word: t("swW2E.recOpen",
          { n: String(open.length) }), tone: "warning" }}
        lede={t("swIntelPay.recLede")}
        actions={<DownloadDoc filename="recurring-charges"
          doc={() => recDoc(t, open, ip.c, persons)} />} />
      <Figures items={[
        { icon: Receipt, label: t("swIntelPay.recOpenFindings"),
          value: String(open.length) },
        { icon: HandCoins, label: t("swIntelPay.recAtStake"),
          value: <Money value={total} size="lg" /> },
        { icon: FileText, label: t("swIntelPay.recLinesLooked"),
          value: String(recurringLines(ip.c)
          .length) },
        { icon: ShieldCheck, label: t("swIntelPay.recDismissed"),
          value: String(dismissed.size) }]} />
      {persons ? null : <p className={s.muted}>
        {t("swIntelPay.recFinanceSeat")}</p>}
      <ul className={k.cardList}>
        {shown.map((f) => (
          <Card variant="flat" as="li" key={f.id} pad="md">
            <div className={s.cardHead}>
              <h2 className={s.cardTitle}><a href={ipHref("finding", f.id)}>
                {f.title}</a></h2>
              <span className={s.row}><Chip>{FINDING_WORD[f.kind]}</Chip>
                <Chip>{SOURCE_WORD[f.source]}</Chip>
                {dismissed.has(f.id)
                ? <Chip>{t("swIntelPay.recDismissed")}</Chip> : null}
              </span>
            </div>
            <p className={s.muted}>{f.why} <Money value={f.monthly}
              size="sm" /> {t("swIntelPay.recAMonth")}</p>
          </Card>))}
      </ul>
      {shown.length === 0 ? <Empty compact title={t("swW2E.recNoOpenTitle")}
        why={t("swW2E.recNoOpenWhy")} /> : null}
      <div className={s.actions}>
        <Btn label={showAll ? t("swIntelPay.recHide")
          : t("swIntelPay.recShow")}
          onClick={() => setShowAll(!showAll)} />
      </div>
      <Basis>{FINDER_BASIS}</Basis>
    </section>
  );
}

/** `#/intel-pay/finding/<id>`: the item page of one finding. */
export function FindingPage(p: { id: string }) {
  return <Guard page="finding"><Item id={p.id} /></Guard>;
}

function Item(p: { id: string }) {
  const ip = useIp();
  const { t } = useLocale();
  const { dispatch, state } = useDemo();
  const { all, dismissed } = useFindings();
  const f = all.find((x) => x.id === p.id);
  const [why, setWhy] = useState("");
  if (f === undefined || (f.personId !== null &&
    !seesPerson(ip.viewer))) return <NotAvailable />;
  const made = ofKind(ip.log, "finding-task").filter((e) =>
    e.findingId === f.id);
  const dis = ofKind(ip.log, "finding-dismiss").find((e) =>
    e.findingId === f.id);
  const act = canAct(ip.viewer) && ip.viewer.role === "hr";
  const personas = ip.data.people.personas();
  const make = (step: Finding["steps"][number]): void => {
    const taskId = nextTaskId(state);
    dispatch({ type: "task-assign", draft: {
      title: `${step.label}: ${f.title}`,
      assigneeId: step.owner === "it" ? personas.itId : personas.hrId,
      assignerId: ip.viewer.me, dueDate: addDays(ip.today, 7),
      linkedTo: null, createdBy: ip.viewer.me, createdOn: ip.today,
      note: `${step.text} Nothing is cancelled automatically.` } });
    ip.step({ kind: "finding-task", findingId: f.id, step: step.id,
      taskId }, "Task made");
  };
  return (
    <section className={s.page} aria-labelledby="ip-find">
      <PageHead id="ip-find" title={f.title} lede={f.why}
        back={{ label: t("swIntelPay.pageRecurring"),
          href: ipHref("recurring") }}
        badge={dismissed.has(f.id)
          ? <Chip>{t("swIntelPay.recDismissed")}</Chip> : null} />
      <Figures items={[{ label: t("swIntelPay.recAtStake"), value: <Money
        value={f.monthly} size="lg" /> },
      { label: t("swIntelPay.recKind"), value: FINDING_WORD[f.kind] },
      { label: t("swIntelPay.recSupplier"), value: f.supplier }]} />
      <Block id="ip-find-ev" title={t("swIntelPay.recLines")}>
        <div className={k.scroll}>
          <table className={s.table}>
            <caption className="visually-hidden">
              {t("swIntelPay.recEvidence")}</caption>
            <thead><tr><th scope="col">{t("swIntelPay.recColMonth")}</th>
              <th scope="col">{t("swIntelPay.recColBilled")}</th>
              <th scope="col">{t("swIntelPay.recColRef")}</th>
              <th scope="col" className={s.num}>
                {t("swIntelPay.recColAmount")}</th></tr></thead>
            <tbody>
              {f.evidence.map((l) => (
                <tr key={l.id}><td>{l.month}</td><td>{l.billedOn}</td>
                  <td>{l.ref}</td><td className={s.num}><Money
                    value={l.amount} size="sm" /></td></tr>))}
            </tbody>
          </table>
        </div>
      </Block>
      <Block id="ip-find-steps" title={t("swIntelPay.recNextSteps")}
        lede={t("swIntelPay.recNextStepsLede")}>
        <ul className={k.cardList}>
          {f.steps.map((st) => {
            const done = made.find((e) => e.step === st.id);
            return (
              <Card variant="flat" as="li" key={st.id} pad="md">
                <div className={s.cardHead}>
                  <h3 className={s.cardTitle}>{st.label}</h3>
                  {done === undefined ? null
                    : <Chip>{t("swIntelPay.taskMade")}</Chip>}
                </div>
                <p className={s.muted}>{st.text}</p>
                <div className={s.actions}>
                  {done === undefined ? <Btn kind="primary"
                    label={t("swIntelPay.recMakeTask")} disabled={!act}
                    onClick={() => make(st)} />
                    : <Btn label={t("swIntelPay.recTakeTaskBack")}
                      disabled={!act} onClick={() => ip.undo(done.seq)} />}
                </div>
              </Card>);
          })}
        </ul>
      </Block>
      <Block id="ip-find-dis" title={t("swIntelPay.recNotProblem")}>
        {dis === undefined ? (
          <div className={s.form}>
            <div className={s.field}><label htmlFor="ip-dis-why">
              {t("swIntelPay.liabReason")}</label>
              <input id="ip-dis-why" className={s.input} value={why}
                onChange={(e) => setWhy(e.target.value)} /></div>
            <Btn label={t("swIntelPay.recDismissReason")} disabled={!act ||
              why.trim() === ""} onClick={() => ip.step({
              kind: "finding-dismiss", findingId: f.id, reason: why.trim() },
            "Dismissed")} />
          </div>) : (
          <div className={s.row}>
            <span>{t("swIntelPay.recDismissedWhy",
              { reason: dis.reason })}</span>
            {act ? <Btn label={t("swIntelPay.undo")}
              onClick={() => ip.undo(dis.seq)} /> : null}
          </div>)}
      </Block>
    </section>
  );
}

function recDoc(t: T, open: readonly Finding[],
  c: { employees: unknown[] }, persons: boolean): PdfDoc {
  void c;
  return { kind: "report", landscape: true,
    title: t("swIntelPay.pageRecurring"),
    sections: [{ table: { columns: [t("swIntelPay.recColFinding"),
      t("swIntelPay.recKind"), t("swIntelPay.recSupplier"),
      t("swIntelPay.recEachMonth")], rows: open.filter((f) => persons
        || f.personId === null)
      .map((f) => [f.title, FINDING_WORD[f.kind], f.supplier,
        { fils: f.monthly }]) } },
    { heading: t("swIntelPay.basis"), paragraphs: [FINDER_BASIS] }] };
}
