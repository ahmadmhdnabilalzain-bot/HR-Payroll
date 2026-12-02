import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { ApprovalForm, FilterList, KeyValues, RecordTabs, Sheet }
  from "../ui/templates";
import { StatusChip } from "../ui/kit";
import { myRequestItems, type MyRequestItem } from "./requests-model";
import { kitTone } from "./tone";
import { ticketRows } from "../people/requests/model";
import { NotFound } from "../people/papers/Outside";
import { Thread } from "../people/requests/Thread";
import { useRequests } from "../people/requests/useRequests";
import { TICKET_STATUS } from "../people/requests/words";

const LIST = hrefOf("me", "hr-requests");

/** The viewer's own requests of every kind, newest first. */
function useItems() {
  const p = useRequests();
  const { t } = useLocale();
  const items = myRequestItems(p.data, p.state, p.me, t);
  return { p, items };
}

/** E07: my requests and letters, with the forms to ask for more. */
export function MyAsks() {
  const { p, items } = useItems();
  const { t } = useLocale();
  const [form, setForm] = useState<"ticket" | "travel" | null>(null);
  // A row with no page of its own (an air ticket, a letter with no
  // ask) opens its facts here (W1b, known list item 8).
  const [detail, setDetail] = useState<MyRequestItem | null>(null);
  const me = p.me;
  const ent = p.data.requests.entitlements().find((x) =>
    x.employeeId === me);
  const close = (): void => setForm(null);
  const stamp = { by: me, role: p.state.role,
    raisedOn: p.data.requests.asOf };
  return (
    <>
      <FilterList title={t("swProMeDocs.meAsksTitle")}
        lede={t("swProMeDocs.meAsksLede")}
        rows={items} rowKey={(i) => i.id}
        searchText={(i) => `${i.title} ${i.kind}`}
        // On this list an item with no page of its own links to the
        // list it is on: that is no link, so it gets its Details.
        rowHref={(i) => i.href === LIST ? undefined : i.href}
        columns={[
          { key: "t", label: t("swProMeDocs.meAsksColRequest"),
            render: (i) => i.title },
          { key: "k", label: t("swProMeDocs.meAsksColKind"),
            render: (i) => i.kind },
          { key: "o", label: t("swProMeDocs.meAsksColSent"),
            render: (i) => p.when(i.on) },
          { key: "s", label: t("swProMeDocs.meColStatus"), render: (i) => (
            <StatusChip tone={kitTone(i.tone)}>{i.word}</StatusChip>) },
          { key: "d", label: t("swProMeDocs.meDetails"), render: (i) =>
            i.href !== undefined && i.href !== LIST ? null : (
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setDetail(i)}>
                {t("swProMeDocs.meDetails")}</button>) },
        ]}
        empty={t("swProMeDocs.meAsksEmpty")}
        actions={(
          <>
            {ent?.eligible === true && (
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setForm("travel")}>
                {t("swProMeDocs.meAsksTicketBtn")}</button>
            )}
            <a className={`${b.btn} ${b.quiet}`}
              href={hrefOf("me", "access-request")}>
              {t("swProMeDocs.meRequestAccess")}</a>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setForm("ticket")}>
              {t("swProMeDocs.meAskHr")}</button>
            <a className={`${b.btn} ${b.primary}`}
              href={hrefOf("me", "ask")}>
              {t("swProMeDocs.meAsksLetterBtn")}</a>
          </>
        )} />
      <ApprovalForm key={`t${String(p.state.nextReq)}`}
        open={form === "ticket"} title={t("swProMeDocs.meAskHr")}
        maker={p.nameOf(me)} checker={p.nameOf(p.data.requests.ownerId)}
        submitLabel={t("swProMeDocs.meSendToHr")} onClose={close}
        fields={[
          { key: "category", label: t("swProMeDocs.meTopic"), kind: "select",
            required: true, options: p.data.requests.ticketCategories
              .map((c) => ({ value: c, label: c })), initial: "Other" },
          { key: "subject", label: t("swProMeDocs.meAsksInFew"), kind: "text",
            required: true },
          { key: "text", label: t("swProMeDocs.meAsksQuestion"),
            kind: "textarea",
            required: true },
        ]}
        onSubmit={(v) => {
          p.dispatch({ type: "req-new", draft: { kind: "ticket",
            employeeId: me, ...stamp, values: {
              category: v["category"] ?? "Other",
              subject: v["subject"] ?? "", text: v["text"] ?? "" } } });
          p.toast.show(t("swProMeDocs.meAsksQuestionSent"));
          return null;
        }} />
      <ApprovalForm key={`v${String(p.state.nextReq)}`}
        open={form === "travel"}
        title={t("swProMeDocs.meAsksTicketBtn")}
        maker={p.nameOf(me)} checker={p.nameOf(p.data.requests.ownerId)}
        submitLabel={t("swProMeDocs.meSendToHr")} onClose={close}
        fields={[
          { key: "depart", label: t("swProMeDocs.meAsksLeaving"), kind: "date",
            required: true },
          { key: "return", label: t("swProMeDocs.meAsksBack"), kind: "date",
            required: true },
          { key: "note", label: t("swProMeDocs.meNote"), kind: "textarea" },
        ]}
        onSubmit={(v) => {
          const depart = v["depart"] ?? "";
          const back = v["return"] ?? "";
          if (back <= depart) return t("swProMeDocs.meAsksReturnErr");
          p.dispatch({ type: "req-new", draft: { kind: "travel",
            employeeId: me, ...stamp, values: { depart, return: back,
              note: v["note"] ?? "" } } });
          p.toast.show(t("swProMeDocs.meAsksTicketSent"));
          return null;
        }} />
      <Sheet open={detail !== null} title={detail?.title ?? ""}
        onClose={() => setDetail(null)}>
        {detail !== null && (
          <KeyValues items={[
            { label: t("swProMeDocs.meAsksColKind"), value: detail.kind },
            { label: t("swProMeDocs.meAsksColSent"),
              value: p.when(detail.on) },
            { label: t("swProMeDocs.meColStatus"), value: detail.word },
          ]} />)}
      </Sheet>
    </>
  );
}

/** One of my tickets: the messages and a reply box. */
export function MyTicket(props: { id: string }) {
  const p = useRequests();
  const { t } = useLocale();
  const tk = ticketRows(p.data, p.state).find((x) => x.id === props.id);
  if (tk === undefined || tk.employeeId !== p.me) {
    return <NotFound what="request" back={t("swProMeDocs.meMyRequests")}
      href={LIST} />;
  }
  const [key] = TICKET_STATUS[tk.status];
  return (
    <RecordTabs title={tk.subject}
      lede={t("swProMeDocs.meAsksRequestLede", { id: tk.id })}
      back={{ label: t("swProMeDocs.meMyRequests"), href: LIST }}
      stats={[{ label: t("swProMeDocs.meColStatus"), value: t(key) },
        { label: t("swProMeDocs.meAsksOpened"), value: p.when(tk.raisedOn) },
        { label: t("swProMeDocs.meTopic"), value: tk.category }]}
      tabs={[
        { id: "messages", label: t("swProMeDocs.meAsksMessages"),
          render: () => <Thread t={tk} r={p} as="employee" /> },
        { id: "details", label: t("swProMeDocs.meDetails"), render: () => (
          <KeyValues items={[
            { label: t("swProMeDocs.meAsksAnsweredBy"),
              value: p.nameOf(tk.assignedTo) },
            { label: t("swProMeDocs.meAsksPriority"), value: tk.priority },
          ]} />) },
      ]} />
  );
}
