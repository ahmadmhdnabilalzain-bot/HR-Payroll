import { useReducer, useState, type FormEvent } from "react";
import type { SupportScope, SupportSeat, SupportSeatStatus }
  from "@payroll/contract";
import { grantSeat, statusOf, type GrantProblem }
  from "../../../../../packages/api/src/security/support-seat";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { stampNow } from "../../signoff/helpers";
import a from "../../reports/inspection/audit.module.css";
import b from "../../ui/button.module.css";
import { KeyValues, RecordTabs, Sheet } from "../../ui/templates";
import { Status, stampText, useActor, type Tone } from "../access/ui";
import type { Stamp } from "../access/state";
import { fill, supportStrings, type SupportKey } from "./support-strings";
import {
  reduceSupport,
  SUPPORT_INITIAL,
  type SupportAction,
  type SupportAuditKind,
  type SupportSlice,
} from "./support-state";

/**
 * S-support (security review, B1): IT or HR grant the bank's support
 * vendor a time-boxed seat, see its status, revoke it, and read what
 * support opened and what was refused. The seats live in this page
 * (a reducer), not in the demo store, so the default demo is unchanged.
 */


const SCOPE_KEY: Record<SupportScope, SupportKey> = {
  "reports-read": "scopeReportsRead",
  "helpdesk-read": "scopeHelpdeskRead",
  "setup-read": "scopeSetupRead",
};

const STATUS_KEY: Record<SupportSeatStatus, SupportKey> = {
  scheduled: "statusScheduled", active: "statusActive",
  expired: "statusExpired", revoked: "statusRevoked",
};

const TONE: Record<SupportSeatStatus, Tone> = {
  scheduled: "none", active: "ok", expired: "warn", revoked: "danger",
};

const ROUTE_KEY: Record<string, SupportKey> = {
  "reports.audit": "routeReports", "helpdesk.tickets": "routeHelpdesk",
  "setup.company": "routeSetup", "pay.run": "routePay",
};

const AUDIT_KEY: Record<SupportAuditKind, SupportKey> = {
  grant: "auditGrant", revoke: "auditRevoke", opened: "auditOpened",
  refused: "auditRefused",
};

/** Trial visits: stand-ins for the vendor's own sign-in (demo only). */
const TRIALS = [
  { key: "tryReports", scope: "reports-read", route: "reports.audit" },
  { key: "tryHelpdesk", scope: "helpdesk-read", route: "helpdesk.tickets" },
  { key: "trySetup", scope: "setup-read", route: "setup.company" },
  { key: "tryPay", scope: "reports-read", route: "pay.run" },
] as const satisfies readonly {
  key: SupportKey; scope: SupportScope; route: string }[];

/** A grant's problem, in words the form can show. */
const PROBLEM_KEY: Partial<Record<GrantProblem, SupportKey>> = {
  NO_SCOPE: "errScope", TOO_MANY_SCOPES: "errScope",
  SCOPE_REPEATED: "errScope", WINDOW_NOT_FORWARD: "errWindow",
  WINDOW_TOO_LONG: "errWindow", REASON_REQUIRED: "errReason",
  TIME_NOT_READABLE: "errTime",
};

type T = (k: SupportKey, vars?: Record<string, string | number>) => string;

const UAE_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai",
  year: "numeric", month: "2-digit", day: "2-digit" });
const UAE_MINUTE = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai",
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit",
  minute: "2-digit", hourCycle: "h23" });
const UTC_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "UTC",
  year: "numeric", month: "2-digit", day: "2-digit" });

/** A moment's day in UAE time, as YYYY-MM-DD. */
const uaeDate = (ms: number): string => UAE_DAY.format(ms);

/** A moment in UAE time, to the minute: YYYY-MM-DD HH:mm. */
const uaeStamp = (ms: number): string =>
  UAE_MINUTE.format(ms).replace(", ", " ");

/** A day (YYYY-MM-DD) moved by whole days. */
const addDays = (day: string, n: number): string =>
  UTC_DAY.format(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000);

const reduceAction = (s: SupportSlice, act: SupportAction): SupportSlice =>
  reduceSupport(s, act);

function GrantSheet(p: { now: number; asOf: string; t: T; open: boolean;
  onGrant(req: { scopes: string[]; fromIso: string; toIso: string;
    reason: string }): void; onClose(): void }) {
  const { t } = p;
  const [scopes, setScopes] = useState<SupportScope[]>(["reports-read"]);
  const [from, setFrom] = useState(p.asOf);
  const [to, setTo] = useState(addDays(p.asOf, 7));
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const toggle = (s: SupportScope): void => {
    setError(null);
    setScopes(scopes.includes(s) ? scopes.filter((x) => x !== s)
      : [...scopes, s]);
  };
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    const req = { scopes, fromIso: `${from}T00:00:00+04:00`,
      toIso: `${addDays(to, 1)}T00:00:00+04:00`, reason: reason.trim() };
    // The same rules the reducer applies, checked first so the form can
    // say what is wrong.
    const check = grantSeat({ ...req, id: "check", grantedBy: "check" },
      p.now);
    if (!check.ok) {
      setError(t(PROBLEM_KEY[check.problem] ?? "errGrant"));
      return;
    }
    p.onGrant(req);
    p.onClose();
  };
  return (
    <Sheet open={p.open} title={t("grantTitle")} onClose={p.onClose}>
      <form className={a.form} onSubmit={submit} noValidate>
        <fieldset className={a.field}>
          <legend>{t("scopesLabel")}</legend>
          {(Object.keys(SCOPE_KEY) as SupportScope[]).map((s) => (
            <label key={s} className={a.field}>
              <input type="checkbox" checked={scopes.includes(s)}
                onChange={() => toggle(s)} />
              <span>{t(SCOPE_KEY[s])}</span>
            </label>
          ))}
        </fieldset>
        <label className={a.field}><span>{t("fromLabel")}</span>
          <input type="date" value={from} onChange={(e) => {
            setError(null); setFrom(e.target.value); }} /></label>
        <label className={a.field}><span>{t("toLabel")}</span>
          <input type="date" value={to} onChange={(e) => {
            setError(null); setTo(e.target.value); }} />
          <small>{t("windowNote")}</small></label>
        <label className={a.field}><span>{t("reasonLabel")}</span>
          <input value={reason} maxLength={200} autoComplete="off"
            onChange={(e) => { setError(null);
              setReason(e.target.value); }} /></label>
        <p className={a.sub}>{t("payNever")}</p>
        {error !== null && <p className={a.error} role="alert">{error}</p>}
        <div className={a.formActions}>
          <button type="submit" className={`${b.btn} ${b.primary} ${a.tap}`}>
            {t("grantSubmit")}</button>
          <button type="button" className={`${b.btn} ${b.quiet} ${a.tap}`}
            onClick={p.onClose}>{t("cancel")}</button>
        </div>
      </form>
    </Sheet>
  );
}

function SeatCard(p: { seat: SupportSeat; now: number; t: T;
  reason: string | null; canRevoke: boolean; onRevoke(): void }) {
  const { seat, t } = p;
  const st = statusOf(seat, p.now);
  const live = st === "scheduled" || st === "active";
  return (
    <section>
      <p><Status tone={TONE[st]}>{t(STATUS_KEY[st])}</Status></p>
      <KeyValues items={[
        { label: t("labelWindow"), value: t("seatWindow", {
          from: uaeDate(seat.fromMs), to: uaeDate(seat.toMs - 1) }) },
        { label: t("labelScopes"), value: seat.scopes.map((s) =>
          t(SCOPE_KEY[s])).join(", ") },
        { label: t("labelReason"), value: p.reason ?? "" },
        { label: t("labelGrantedBy"), value: seat.grantedBy },
      ]} />
      {p.canRevoke && live && (
        <button type="button" className={`${b.btn} ${b.secondary} ${a.tap}`}
          onClick={p.onRevoke}>{t("revoke")}</button>
      )}
    </section>
  );
}

/** S-support: grant, watch and revoke the vendor's support seats. */
export function SupportAccess() {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const actor = useActor();
  const [sup, send] = useReducer(reduceAction, SUPPORT_INITIAL);
  const [sheet, setSheet] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const S = supportStrings[lang === "ar" ? "ar" : "en"];
  const t: T = (k, vars = {}) => fill(S[k], vars);
  // The demo clock: the demo's day, from 09:30 (signoff/helpers).
  const now = Date.parse(stampNow(data));
  const asOf = data.payCalendar().asOf;
  const canGrant = state.role === "hr" || state.role === "it";
  const stamp = (): Stamp => ({ by: t("bySupport"),
    role: t("roleSupport"), on: asOf });
  const active = sup.seats.filter((x) => statusOf(x, now) === "active")
    .length;
  const scheduled = sup.seats.filter((x) => statusOf(x, now) ===
    "scheduled").length;
  const grantNote = (id: string): string | null =>
    sup.audit.find((x) => x.kind === "grant" && x.seatId === id)?.note
      ?? null;
  const visits = sup.visits;
  const lastSeat = sup.seats.at(-1)?.id ?? "";

  return (
    <>
      <RecordTabs title={t("title")}
        lede={t("lede") + (canGrant ? "" : ` ${t("ledeNote")}`)}
        stats={[
          { label: t("statActive"), value: active },
          { label: t("statScheduled"), value: scheduled },
          { label: t("statVisits"), value: visits.length },
        ]}
        actions={
          <button type="button" className={`${b.btn} ${b.primary} ${a.tap}`}
            disabled={!canGrant} onClick={() => setSheet(true)}>
            {t("grantButton")}</button>
        }
        tabs={[
          { id: "seats", label: t("tabSeats"), render: () => (
            <div className={a.stack}>
              {notice !== null && <p className={a.sub} role="status">
                {notice}</p>}
              {sup.seats.length === 0 ? (
                <p className={a.empty}>{t("noSeats")}</p>
              ) : sup.seats.map((seat) => (
                <SeatCard key={seat.id} seat={seat} now={now} t={t}
                  reason={grantNote(seat.id)} canRevoke={canGrant}
                  onRevoke={() => {
                    send({ type: "support-revoke", id: seat.id, now,
                      stamp: actor.stamp() });
                    setNotice(t("revoked"));
                  }} />
              ))}
            </div>
          ) },
          { id: "log", label: t("tabLog"), render: () => (
            <section>
              <p className={a.sub}>{t("logNote")}</p>
              <section>
                <h2 className={a.sectionTitle}>{t("trialTitle")}</h2>
                <p className={a.sub}>{t("trialNote")}</p>
                <div className={a.stack}>
                  {TRIALS.map((x) => (
                    <button key={x.key} type="button"
                      className={`${b.btn} ${b.secondary} ${a.tap}`}
                      onClick={() => send({ type: "support-visit",
                        seatId: lastSeat, scope: x.scope, route: x.route,
                        now, stamp: stamp() })}>{t(x.key)}</button>
                  ))}
                </div>
              </section>
              {visits.length === 0 ? (
                <p className={a.empty}>{t("noLog")}</p>
              ) : (
                <ul className={a.panel} aria-label={t("tabLog")}>
                  {[...visits].reverse().map((v, i) => (
                    <li key={`${v.at}-${i}`} className={a.row}>
                      <span className={a.main}>
                        <span>{ROUTE_KEY[v.route] === undefined
                          ? v.route : t(ROUTE_KEY[v.route] as SupportKey)}
                        </span>
                        <small className={a.sub}>
                          {t(`code_${v.reason}`)}</small>
                      </span>
                      <span className={a.end}>
                        {v.outcome === "opened" ? t("logOpened")
                          : t("logRefused")} · {t("logSeat",
                          { id: v.seatId })} · {uaeStamp(v.at)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <h2 className={a.sectionTitle}>{t("auditTitle")}</h2>
              <ul className={a.panel}>
                {[...sup.audit].reverse().map((x) => (
                  <li key={x.id} className={a.row}>
                    <span className={a.main}>{t(AUDIT_KEY[x.kind])}</span>
                    <span className={a.end}>{stampText(x.stamp)}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) },
        ]} />
      {sheet && (
        <GrantSheet now={now} asOf={asOf} t={t} open
          onClose={() => setSheet(false)}
          onGrant={(req) => {
            send({ type: "support-grant", request: req,
              grantedBy: actor.name, now, stamp: actor.stamp() });
            setNotice(t("granted", { from: req.fromIso.slice(0, 10),
              to: req.toIso.slice(0, 10) }));
          }} />
      )}
    </>
  );
}
