import { fils } from "@payroll/engine";
import { useDemo } from "../demo/state";
import type { DemoData } from "../demo/data/types";
import { personFor } from "../demo/time-off";
import { FinGate } from "../finswitch/Gate";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import type { ViewProps } from "../kernel/ui";
import { Button } from "../ui/Button";
import { Money } from "../ui/Money";
import { Empty, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import s from "../talentx/switch/switch.module.css";
import {
  kindKey,
  outcomeKey,
  reasonKey,
  refOf,
  rowStatus,
  totalOf,
  type EinvxEvent,
  type EinvxKept,
  type RowStatus,
} from "./outbox";
import { OUTBOX } from "./sample";
import { WORDS, type WordKey } from "./words";

/**
 * `#/einvx/outbox` (the default) and `#/einvx/log`. Open to HR and the
 * General manager only: any other role sees the plain "open to HR and
 * the General manager" page, by URL too. Behind the finance switch.
 */
export function EinvxView(p: ViewProps) {
  const { state } = useDemo();
  const { lang } = useLocale();
  const i = lang === "ar" ? 1 : 0;
  if (state.role !== "hr" && state.role !== "gm") {
    return (
      <div className={t.page}>
        <PageHead title={WORDS.title[i]} lede={WORDS.outside[i]} />
      </div>
    );
  }
  return (
    <FinGate feature="einvx">
      {p.rest[0] === "log" ? <LogPage /> : <OutboxPage />}
    </FinGate>
  );
}

function OutboxPage() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const i = lang === "ar" ? 1 : 0;
  const kept: EinvxKept = state;
  const may = !state.readOnly;
  const by = personFor(data, state.role);
  const at = data.people.asOf;
  const reasonWords = (codes: readonly string[]) =>
    codes.map((c) => WORDS[reasonKey(c)][i]);
  return (
    <div className={t.page}>
      <PageHead title={WORDS.outbox[i]} lede={`${WORDS.lede[i]} ${
        WORDS.connector[i]}.`} />
      {!may && <p className={s.note}>{WORDS.readOnly[i]}</p>}
      <p className={s.muted}>{WORDS.resendHint[i]}</p>
      {OUTBOX.length === 0 ? <Empty compact title={WORDS.outboxEmpty[i]} />
        : (
          <ul className={s.list} aria-label={WORDS.outbox[i]}>
            {OUTBOX.map((inv) => {
              const st: RowStatus = rowStatus(inv, kept);
              const ref = refOf(inv.number, kept);
              const ready = st.kind === "prepared" && st.reasons.length === 0;
              return (
                <li key={inv.number} className={s.row}
                  data-invoice={inv.number}>
                  <div className={s.text}>
                    <h2 className={s.h2}>{WORDS.invoice[i]} {inv.number}</h2>
                    <p className={s.muted}>{WORDS.buyer[i]}: {inv.buyer.name}
                    </p>
                    <p className={s.state}>{WORDS.statusLabel[i]}: {
                      statusWord(st, i)}</p>
                    {statusReasons(st) !== null && (
                      <ul className={s.muted}>
                        {reasonWords(statusReasons(st) ?? []).map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className={s.actions}>
                    <p className={s.muted}>{WORDS.total[i]}: <Money
                      value={fils(BigInt(totalOf(inv)))} /></p>
                    {may && ready && (
                      <Button onClick={() => dispatch({ type: "einvx-send",
                        number: inv.number, by, role: state.role, at })}>
                        {WORDS.send[i]}</Button>
                    )}
                    {may && st.kind === "rejected" && (
                      <Button variant="secondary"
                        onClick={() => dispatch({ type: "einvx-resend",
                          number: inv.number, by, role: state.role, at })}>
                        {WORDS.resend[i]}</Button>
                    )}
                    {may && st.kind === "sent" && ref !== null && (
                      <Button variant="quiet"
                        onClick={() => dispatch({ type: "einvx-recheck",
                          ref, by, role: state.role, at })}>
                        {WORDS.check[i]}</Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
    </div>
  );
}

function LogPage() {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const i = lang === "ar" ? 1 : 0;
  const log: readonly EinvxEvent[] = state.einvxLog;
  return (
    <div className={t.page}>
      <PageHead title={WORDS.logNav[i]} lede={WORDS.logTitle[i]} />
      {log.length === 0 ? <Empty compact title={WORDS.logEmpty[i]} /> : (
        <ol className={s.log} aria-label={WORDS.logTitle[i]}>
          {log.map((e, n) => (
            <li key={n} className={s.logRow}>
              <span>{formatDate(e.at, lang)}: {personName(data, e.by,
                lang)}: {pick(kindKey(e), i)} {e.invoiceNumber ?? e.ref ??
                ""}. {pick(outcomeKey(e), i)}{e.reasons.map((r) =>
                ` ${WORDS[reasonKey(r)][i]}`).join("")}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function pick(k: WordKey, i: 0 | 1): string {
  return WORDS[k][i];
}

function personName(data: DemoData, id: string | undefined,
  lang: "en" | "ar"): string {
  return id === undefined ? "" : data.employee(id).name[lang];
}

function statusWord(st: RowStatus, i: 0 | 1): string {
  if (st.kind === "prepared") return WORDS.prepared[i];
  if (st.kind === "sent") return WORDS.sent[i];
  if (st.kind === "accepted") return WORDS.acceptedForExchange[i];
  return WORDS.rejected[i];
}

function statusReasons(st: RowStatus): readonly string[] | null {
  if (st.kind === "prepared" || st.kind === "rejected") {
    return st.reasons.length > 0 ? st.reasons : null;
  }
  return null;
}
