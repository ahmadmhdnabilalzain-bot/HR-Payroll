import { useState } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit";
import type { TicketRow } from "./model";
import s from "./requests.module.css";
import type { Requests } from "./useRequests";

/** The messages on a ticket, oldest first, and the reply box. */
export function Thread(p: { t: TicketRow; r: Requests;
  as: "employee" | "hr" }) {
  const { t: tr } = useLocale();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { t, r } = p;
  const send = (): void => {
    if (text.trim() === "") {
      setError(tr("swRequests.thWriteFirst"));
      return;
    }
    const id = `rp-${String(r.state.nextReq)}`;
    r.dispatch({ type: "req-reply", draft: { ticketId: t.id, from: p.as,
      byId: r.me, role: r.state.role, on: r.data.requests.asOf,
      text: text.trim() } });
    r.toast.show(tr("swRequests.thSentMsg"), () =>
      r.dispatch({ type: "req-reply-undo", id }));
    setText("");
    setError(null);
  };
  const reopen = (): void => r.record(t.id, "open",
    tr("swRequests.thReopenedMsg"), t.step);
  return (
    <div className={s.block}>
      <ol className={s.thread} aria-label={tr("swRequests.wordMessages")}>
        {t.thread.map((m) => (
          <Card key={m.id} as="li" informational pad="md"
            variant={m.from === "hr" ? "tinted" : "flat"} tone="accent">
            <div className={s.msgHead}>
              <strong>{r.nameOf(m.byId)}</strong>
              <span>{m.from === "hr" ? tr("swRequests.wordHr")
                : r.roleOf(m.byId)}
                {", "}{r.when(m.on)}</span>
            </div>
            <p className={s.msgText}>{m.text}</p>
          </Card>
        ))}
      </ol>
      {t.status === "solved" ? (
        <div className={s.actions}>
          <p className={s.small}>{tr("swRequests.thSolved")}</p>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={reopen}>{tr("swRequests.btnReopen")}</button>
        </div>
      ) : (
        <div className={s.reply}>
          <label className={s.field}>
            <span>{p.as === "hr" ? tr("swRequests.thYourReply")
              : tr("swRequests.thAddMessage")}</span>
            <textarea rows={3} value={text} onChange={(e) => {
              setText(e.target.value);
              setError(null);
            }} />
          </label>
          {error !== null && <p role="alert" className={s.small}>{error}</p>}
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={send}>{tr("swRequests.thSendReply")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
