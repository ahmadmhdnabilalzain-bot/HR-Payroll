import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { inboxTasks } from "../home/inbox/model";
import { useLocale } from "../i18n/LocaleProvider";
import { useMaskText } from "../ui/mask";
import { myTickets, ticketHref } from "./items";
import m from "./messages.module.css";

/**
 * "Requests" and "Tasks" in the chat list: the threads stay on their
 * item (the request's own messages, the task's own page); this lists
 * them so nothing about work hides in email.
 */
export function ItemThreads(p: { kind: "requests" | "tasks" }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const mask = useMaskText();
  const rows = p.kind === "requests"
    ? myTickets(data, state).map((k) => ({ id: k.id, title: k.subject,
      meta: `${data.employee(k.employeeId).name.en} · ` +
        `${t("swRecon.msgCount", { count: k.thread.length })}` +
        ` · ${k.status}`,
      last: k.thread.at(-1)?.text ?? "",
      href: ticketHref(state, k.id) }))
    : inboxTasks(data, state).filter((k) => !k.done).map((k) => ({
      id: k.id, title: k.title, meta: k.dueText, last: k.detail,
      href: k.href }));
  const title = p.kind === "requests" ? t("swRecon.msgRequests")
    : t("swRecon.msgTasks");
  return (
    <div className={m.thread}>
      <header className={m.threadHead}>
        <a className={m.back} href={hrefOf("messages")}>
          {t("swRecon.msgTitle")}</a>
        <div className={m.who}>
          <h2 className={m.threadTitle}>{title}</h2>
          <p className={m.muted}>{p.kind === "requests"
            ? t("swRecon.msgReqLede") : t("swRecon.msgTaskLede")}</p>
        </div>
      </header>
      <div className={m.scroller}>
        {rows.length === 0 ? (
          <p className={m.muted}>{p.kind === "requests"
            ? t("swRecon.msgNoReq") : t("swRecon.msgNoTasks")}</p>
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
