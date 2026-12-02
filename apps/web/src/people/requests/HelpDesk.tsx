import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import { MessageButton } from "../../messages/MessageButton";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { FilterList, KeyValues, RecordTabs } from "../../ui/templates";
import { NotFound } from "../papers/Outside";
import { Stack } from "../papers/Status";
import { KitStatus } from "./KitStatus";
import { ticketNeedsHr, ticketRows } from "./model";
import s from "./requests.module.css";
import { Thread } from "./Thread";
import { useRequests } from "./useRequests";
import { TICKET_STATUS, waitText } from "./words";

const LIST = hrefOf("people", "requests", "helpdesk");

/** P37: tickets people sent to HR, with their status. */
export function HelpDesk() {
  const p = useRequests();
  const { t } = useLocale();
  const rows = ticketRows(p.data, p.state);
  return (
    <FilterList title={t("swRequests.hdTitle")}
      lede={t("swRequests.hdLede")}
      rows={rows} rowKey={(r) => r.id}
      searchText={(r) => `${r.subject} ${p.nameOf(r.employeeId)} ` +
        r.category}
      avatar={(r) => ({ id: r.employeeId, name: p.nameOf(r.employeeId) })}
      rowHref={(r) => hrefOf("people", "requests", "helpdesk", r.id)}
      segments={[
        { id: "todo", label: t("swRequests.hdSegNeedsReply"),
          match: ticketNeedsHr },
        { id: "wait", label: t("swRequests.hdSegWaitingPerson"),
          match: (r) => r.status === "waiting" },
        { id: "solved", label: t("swRequests.hdSolved"),
          match: (r) => r.status === "solved" },
        { id: "all", label: t("swRequests.segAll"), match: () => true },
      ]}
      columns={[
        { key: "t", label: t("swRequests.colRequest"), render: (r) => (
          <Stack main={r.subject} sub={`${r.id}, ${p.nameOf(r.employeeId)}`}
          />) },
        { key: "c", label: t("swRequests.hdColTopic"),
          render: (r) => r.category },
        { key: "p", label: t("swRequests.hdColPriority"),
          render: (r) => r.priority },
        { key: "w", label: t("swRequests.colWaiting"), render: (r) =>
          r.waiting === null ? "" : waitText(r.waiting, t) },
        { key: "s", label: t("swRequests.colStatus"), render: (r) => {
          const [key, tone] = TICKET_STATUS[r.status];
          return <KitStatus word={t(key)} tone={tone} />;
        } },
      ]}
      empty={t("swRequests.hdEmpty")} />
  );
}

/** One ticket: the thread, a reply, and mark it solved. */
export function TicketRecord(props: { id: string }) {
  const p = useRequests();
  const { t: tr } = useLocale();
  const t = ticketRows(p.data, p.state).find((x) => x.id === props.id);
  if (t === undefined) {
    return <NotFound what="request" back={tr("swRequests.hdTitle")}
      href={LIST} />;
  }
  const [key] = TICKET_STATUS[t.status];
  const word = tr(key);
  const solve = (): void => p.record(t.id, "solved",
    tr("swRequests.hdSolvedMsg"), t.step);
  return (
    <RecordTabs person={t.employeeId}
      title={t.subject} lede={`${p.nameOf(t.employeeId)}, ` +
      p.roleOf(t.employeeId)}
    back={{ label: tr("swRequests.hdTitle"), href: LIST }}
    stats={[{ label: tr("swRequests.colStatus"), value: word },
      { label: tr("swRequests.hdOpened"), value: p.when(t.raisedOn) },
      { label: tr("swRequests.hdColTopic"), value: t.category }]}
    actions={<>
      <MessageButton personId={t.employeeId} />
      {t.status === "solved" ? null : (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={solve}>{tr("swRequests.hdMarkSolved")}</button>
      )}
    </>}
    tabs={[
      { id: "messages", label: tr("swRequests.wordMessages"),
        render: () => (
        <Card as="section" labelledBy="hd-messages" pad="md">
          <SectionHeader id="hd-messages" level={3}
            title={tr("swRequests.wordMessages")} />
          <Thread t={t} r={p} as="hr" />
        </Card>) },
      { id: "details", label: tr("swRequests.tabDetails"), render: () => (
        <div className={s.block}>
          <Card as="section" labelledBy="hd-details" pad="md">
            <SectionHeader id="hd-details" level={3}
              title={tr("swRequests.tabDetails")} />
            <KeyValues items={[
              { label: tr("swRequests.colRequest"), value: t.id },
              { label: tr("swRequests.hdKvFrom"), value: <a className={s.link}
                href={hrefOf("people", t.employeeId)}>
                {p.nameOf(t.employeeId)}</a> },
              { label: tr("swRequests.hdColPriority"), value: t.priority },
              { label: tr("swRequests.colAssignedTo"),
                value: p.nameOf(t.assignedTo) },
              ...(t.step === null ? [] : [{
                label: tr("swRequests.hdKvLastChange"),
                value: p.byLine(t.step.status === "solved"
                  ? tr("swRequests.hdSolved")
                  : tr("swRequests.hdReopened"), t.step) }]),
            ]} />
          </Card>
        </div>) },
    ]} />
  );
}
