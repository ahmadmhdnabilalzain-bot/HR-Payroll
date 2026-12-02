import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import type { T } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { FilterList, KeyValues, RecordTabs } from "../../ui/templates";
import { Card } from "../../ui/kit";
import { visaRows, type VisaRow } from "./model";
import { NotFound } from "./Outside";
import s from "./papers.module.css";
import { Stack, Status } from "./Status";
import { usePapers } from "./usePapers";
import { VISA_STATUS } from "./words";

const LIST = hrefOf("people", "papers", "visas");

/** P42: visa and Emirates ID cases. */
export function Visas() {
  const p = usePapers();
  const { t } = useLocale();
  const rows = visaRows(p.data, p.state);
  return (
    <Card pad="sm">
      <FilterList title={t("swRequests.visaTitle")}
        lede={t("swRequests.visaLede")}
        rows={rows} rowKey={(v) => v.id}
        searchText={(v) => `${v.kind} ${p.nameOf(v.employeeId)}`}
        rowHref={(v) => hrefOf("people", "papers", "visas", v.id)}
        segments={[
          { id: "open", label: t("swRequests.visaSegOpen"), match: (v) =>
            v.status !== "completed" },
          { id: "done", label: t("swRequests.wordDone"), match: (v) =>
            v.status === "completed" },
          { id: "all", label: t("swRequests.segAll"), match: () => true },
        ]}
        columns={[
          { key: "k", label: t("swRequests.visaColCase"), render: (v) => (
            <Stack main={v.kind} sub={p.nameOf(v.employeeId)} />) },
          { key: "e", label: t("swRequests.visaColExpires"), render: (v) =>
            v.expiresOn === null ? "" : p.when(v.expiresOn) },
          { key: "n", label: t("swRequests.visaColNext"), render: (v) =>
            v.next === null ? t("swRequests.wordNone") : v.next.label },
          { key: "s", label: t("swRequests.colStatus"), render: (v) => {
            const [word, tone] = VISA_STATUS[v.status];
            return <Status word={word} tone={tone} />;
          } },
        ]}
        empty={t("swRequests.visaEmpty")} />
    </Card>
  );
}

function stageWhen(p: ReturnType<typeof usePapers>, g: VisaRow["stages"][0],
  t: T): string {
  if (g.step !== null) return p.byLine(t("swRequests.wordDone"), g.step);
  if (g.done) {
    return g.date === null ? t("swRequests.wordDone") : p.when(g.date);
  }
  return g.date === null ? t("swRequests.visaNotBooked")
    : t("swRequests.visaBookedFor", { date: p.when(g.date) });
}

/** One case: its steps, and the next one to mark done. */
export function VisaRecord(props: { id: string }) {
  const p = usePapers();
  const { t } = useLocale();
  const v = visaRows(p.data, p.state).find((x) => x.id === props.id);
  if (v === undefined) {
    return <NotFound what="case" back={t("swRequests.visaBack")} href={LIST} />;
  }
  const [word] = VISA_STATUS[v.status];
  const start = v.status === "to-start";
  const next = v.next;
  const actions = start ? (
    <button type="button" className={`${b.btn} ${b.primary}`}
      onClick={() => p.record(v.id, "in-progress",
        t("swRequests.visaStarted"), v.startStep)}>
      {t("swRequests.visaStartRenewal")}</button>
  ) : next !== null ? (
    <button type="button" className={`${b.btn} ${b.primary}`}
      onClick={() => p.record(`${v.id}#${String(next.index)}`, "done",
        t("swRequests.visaStepDone", { label: next.label }), null)}>
      {t("swRequests.visaMarkDone", { label: next.label })}</button>
  ) : undefined;
  return (
    <RecordTabs title={v.kind}
      back={{ label: t("swRequests.visaBack"), href: LIST }}
      lede={`${p.nameOf(v.employeeId)}, ${p.roleOf(v.employeeId)}`}
      stats={[{ label: t("swRequests.colStatus"), value: word },
        { label: t("swRequests.visaColExpires"), value:
          v.expiresOn === null ? t("swRequests.visaNotSet")
            : p.when(v.expiresOn) },
        { label: t("swRequests.visaDaysLeft"), value:
          v.daysLeft === null ? t("swRequests.wordNone")
            : String(v.daysLeft) }]}
      actions={actions}
      tabs={[
        { id: "steps", label: t("swRequests.visaTabSteps"), render: () => (
          <Card pad="none" informational><ol className={s.steps}>
            {v.stages.map((g) => (
              <li key={g.index}>
                <span className={s.dot} aria-hidden="true"
                  data-tone={g.done ? "ok" : g === next ? "info"
                    : "quiet"} />
                <span>{g.label}</span>
                <span className={s.stepWhen}>{stageWhen(p, g, t)}</span>
              </li>
            ))}
          </ol></Card>) },
        { id: "details", label: t("swRequests.tabDetails"), render: () => (
          <div className={s.block}>
            <Card pad="md" container>
              <KeyValues items={[
                { label: t("swRequests.colPerson"),
                  value: <a className={s.link}
                  href={hrefOf("people", v.employeeId)}>
                  {p.nameOf(v.employeeId)}</a> },
                { label: t("swRequests.visaKvFees"), value: v.feesNote },
              ]} />
            </Card>
          </div>) },
      ]} />
  );
}
