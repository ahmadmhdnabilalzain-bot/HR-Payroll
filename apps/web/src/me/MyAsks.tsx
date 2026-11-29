import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { ApprovalForm, FilterList, KeyValues, RecordTabs }
  from "../ui/templates";
import { Status } from "../people/papers/Status";
import { myRequestItems } from "./requests-model";
import { ticketRows } from "../people/requests/model";
import { NotFound } from "../people/papers/Outside";
import { Thread } from "../people/requests/Thread";
import { useRequests } from "../people/requests/useRequests";
import { TICKET_STATUS } from "../people/requests/words";

const LIST = hrefOf("me", "hr-requests");

/** The viewer's own requests of every kind, newest first. */
function useItems() {
  const p = useRequests();
  const items = myRequestItems(p.data, p.state, p.me);
  return { p, items };
}

/** E07: my requests and letters, with the forms to ask for more. */
export function MyAsks() {
  const { p, items } = useItems();
  const [form, setForm] = useState<"ticket" | "travel" | null>(null);
  const me = p.me;
  const ent = p.data.requests.entitlements().find((x) =>
    x.employeeId === me);
  const close = (): void => setForm(null);
  const stamp = { by: me, role: p.state.role,
    raisedOn: p.data.requests.asOf };
  return (
    <>
      <FilterList title="My requests and letters"
        lede={"Letters, travel and questions you sent to HR, and what " +
          "happened to each."}
        rows={items} rowKey={(i) => i.id}
        searchText={(i) => `${i.title} ${i.kind}`}
        rowHref={(i) => i.href}
        columns={[
          { key: "t", label: "Request", render: (i) => i.title },
          { key: "k", label: "Kind", render: (i) => i.kind },
          { key: "o", label: "Sent", render: (i) => p.when(i.on) },
          { key: "s", label: "Status", render: (i) => (
            <Status word={i.word} tone={i.tone} />) },
        ]}
        empty="You have not asked HR for anything yet."
        actions={(
          <>
            {ent?.eligible === true && (
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setForm("travel")}>Ask for an air ticket
              </button>
            )}
            <a className={`${b.btn} ${b.quiet}`}
              href={hrefOf("me", "access-request")}>
              Request access or a role change</a>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => setForm("ticket")}>Ask HR a question</button>
            <a className={`${b.btn} ${b.primary}`}
              href={hrefOf("me", "ask")}>Ask for a letter</a>
          </>
        )} />
      <ApprovalForm key={`t${String(p.state.nextReq)}`}
        open={form === "ticket"} title="Ask HR a question"
        maker={p.nameOf(me)} checker={p.nameOf(p.data.requests.ownerId)}
        submitLabel="Send to HR" onClose={close}
        fields={[
          { key: "category", label: "Topic", kind: "select",
            required: true, options: p.data.requests.ticketCategories
              .map((c) => ({ value: c, label: c })), initial: "Other" },
          { key: "subject", label: "In a few words", kind: "text",
            required: true },
          { key: "text", label: "Your question", kind: "textarea",
            required: true },
        ]}
        onSubmit={(v) => {
          p.dispatch({ type: "req-new", draft: { kind: "ticket",
            employeeId: me, ...stamp, values: {
              category: v["category"] ?? "Other",
              subject: v["subject"] ?? "", text: v["text"] ?? "" } } });
          p.toast.show("Question sent to HR.");
          return null;
        }} />
      <ApprovalForm key={`v${String(p.state.nextReq)}`}
        open={form === "travel"} title="Ask for an air ticket"
        maker={p.nameOf(me)} checker={p.nameOf(p.data.requests.ownerId)}
        submitLabel="Send to HR" onClose={close}
        fields={[
          { key: "depart", label: "Leaving on", kind: "date",
            required: true },
          { key: "return", label: "Back on", kind: "date", required: true },
          { key: "note", label: "Note", kind: "textarea" },
        ]}
        onSubmit={(v) => {
          const depart = v["depart"] ?? "";
          const back = v["return"] ?? "";
          if (back <= depart) return "The return date must be after the " +
            "leaving date.";
          p.dispatch({ type: "req-new", draft: { kind: "travel",
            employeeId: me, ...stamp, values: { depart, return: back,
              note: v["note"] ?? "" } } });
          p.toast.show("Ticket request sent to HR.");
          return null;
        }} />
    </>
  );
}

/** One of my tickets: the messages and a reply box. */
export function MyTicket(props: { id: string }) {
  const p = useRequests();
  const t = ticketRows(p.data, p.state).find((x) => x.id === props.id);
  if (t === undefined || t.employeeId !== p.me) {
    return <NotFound what="request" back="My requests" href={LIST} />;
  }
  const [word] = TICKET_STATUS[t.status];
  return (
    <RecordTabs title={t.subject} lede={`Request ${t.id}`}
      back={{ label: "My requests", href: LIST }}
      stats={[{ label: "Status", value: word },
        { label: "Opened", value: p.when(t.raisedOn) },
        { label: "Topic", value: t.category }]}
      tabs={[
        { id: "messages", label: "Messages", render: () => (
          <Thread t={t} r={p} as="employee" />) },
        { id: "details", label: "Details", render: () => (
          <KeyValues items={[
            { label: "Answered by", value: p.nameOf(t.assignedTo) },
            { label: "Priority", value: t.priority },
          ]} />) },
      ]} />
  );
}
