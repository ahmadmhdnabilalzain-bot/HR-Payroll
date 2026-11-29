import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { inboxTasks } from "../home/inbox/model";
import { useMaskText } from "../ui/mask";
import { myTickets, ticketHref } from "./items";
import m from "./messages.module.css";

/**
 * "Requests" and "Tasks" in the chat list: the threads stay on their
 * item (the request's own messages, the task's own page); this lists
 * them so nothing about work hides in email.
 */
export function ItemThreads(p: { kind: "requests" | "tasks" }) {
  const { data, state } = useDemo();
  const mask = useMaskText();
  const rows = p.kind === "requests"
    ? myTickets(data, state).map((t) => ({ id: t.id, title: t.subject,
      meta: `${data.employee(t.employeeId).name.en} · ` +
        `${t.thread.length === 1 ? "1 message"
          : `${String(t.thread.length)} messages`} · ${t.status}`,
      last: t.thread.at(-1)?.text ?? "",
      href: ticketHref(state, t.id) }))
    : inboxTasks(data, state).filter((t) => !t.done).map((t) => ({
      id: t.id, title: t.title, meta: t.dueText, last: t.detail,
      href: t.href }));
  const title = p.kind === "requests" ? "Requests" : "Tasks";
  return (
    <div className={m.thread}>
      <header className={m.threadHead}>
        <a className={m.back} href={hrefOf("messages")}>Messages</a>
        <div className={m.who}>
          <h2 className={m.threadTitle}>{title}</h2>
          <p className={m.muted}>{p.kind === "requests"
            ? "Each request keeps its own thread. Open one to reply there."
            : "Each task keeps its own notes. Open one to work on it."}</p>
        </div>
      </header>
      <div className={m.scroller}>
        {rows.length === 0 ? (
          <p className={m.muted}>{p.kind === "requests"
            ? "No request threads." : "No open tasks."}</p>
        ) : (
          <ul className={m.items}>
            {rows.map((r) => (
              <li key={r.id} className={m.item}>
                {r.href === null ? (
                  <span className={m.itemTitle}>{r.title}</span>
                ) : (
                  <a className={m.itemTitle} href={r.href}>{r.title}</a>
                )}
                <span className={m.muted}>{mask(r.meta)}</span>
                {r.last !== "" && (
                  <span className={m.preview}>{mask(r.last)}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
