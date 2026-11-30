import { useState, type FormEvent } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import type { AuditData } from "../../reports/inspection/data";
import { useAuditDataSoft } from "../../reports/inspection/load";
import a from "../../reports/inspection/audit.module.css";
import b from "../../ui/button.module.css";
import { Sheet, KeyValues, RecordTabs } from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { Loading, Status, stampText } from "../access/ui";
import type { Stamp } from "../access/state";

const ROLE_KEY: Record<string, MessageKey> = { hr: "shell.roleHr",
  gm: "shell.roleGm", it: "shell.roleIt", manager: "shell.roleManager",
  employee: "shell.roleEmployee" };

/** Who is acting, for the stamp on every change. */
function useStamp(asOfText: string): { make(): Stamp; canGrant: boolean } {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const name = data.employee(personFor(data, state.role)).name.en;
  const role = t(ROLE_KEY[state.role] ?? "shell.roleHr");
  return { make: () => ({ by: name, role, on: asOfText }),
    canGrant: state.role === "gm" || state.role === "it" };
}

function GrantSheet(p: { d: AuditData; open: boolean; onClose(): void;
  title: string; mode: "grant" | "end-date" }) {
  const { d } = p;
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const { t } = useLocale();
  const who = useStamp(d.asOfText);
  const g = state.auditorGrant;
  const [v, setV] = useState({ name: "", firm: "", email: "",
    from: d.asOfIso, to: g?.toIso ?? "" });
  const [error, setError] = useState<string | null>(null);
  const set = (k: string, x: string): void => {
    setV({ ...v, [k]: x });
    setError(null);
  };
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (p.mode === "grant") {
      if (v.name.trim() === "") return setError(t("swSetup.audErrName"));
      if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) {
        return setError(t("swSetup.audErrEmail",
          // i18n-ok: an example address
          { example: "name@firm.example" }));
      }
    }
    const from = p.mode === "grant" ? v.from : g?.fromIso ?? v.from;
    const problem = d.problem(from, v.to);
    if (problem !== null) return setError(problem);
    if (p.mode === "grant") {
      dispatch({ type: "auditor-grant", grant: { name: v.name.trim(),
        firm: v.firm.trim(), email: v.email.trim(), fromIso: v.from,
        toIso: v.to, stamp: who.make() } });
      toast.show(t("swSetup.audGranted", { name: v.name.trim(),
        date: d.dateText(v.to) }), () => dispatch({ type: "auditor-ungrant" }));
    } else if (g !== null) {
      const id = `aud-chg-${state.nextAuditor}`;
      dispatch({ type: "auditor-end-date", toIso: v.to,
        stamp: who.make() });
      toast.show(t("swSetup.audEndsNow", { date: d.dateText(v.to) }),
        () => dispatch(
        { type: "auditor-end-date-undo", toIso: g.toIso, id }));
    }
    p.onClose();
  };
  const fill = (): void => {
    setV({ name: d.sample.name, firm: d.sample.firm, email: d.sample.email,
      from: d.sample.fromIso, to: d.sample.toIso });
    setError(null);
  };
  return (
    <Sheet open={p.open} title={p.title} onClose={p.onClose}>
      <form className={a.form} onSubmit={submit} noValidate>
        {p.mode === "grant" && (
          <>
            <button type="button" className={`${b.btn} ${b.secondary} ${
              a.tap}`} onClick={fill}>{t("swSetup.audFill")}
            </button>
            <label className={a.field}><span>{t("swSetup.audName")}</span>
              <input value={v.name} autoComplete="off"
                onChange={(e) => set("name", e.target.value)} /></label>
            <label className={a.field}><span>{t("swSetup.audFirm")}</span>
              <input value={v.firm} autoComplete="off"
                onChange={(e) => set("firm", e.target.value)} /></label>
            <label className={a.field}><span>{t("swSetup.audEmail")}</span>
              <input type="email" value={v.email} autoComplete="off"
                onChange={(e) => set("email", e.target.value)} /></label>
            <label className={a.field}><span>{t("swSetup.audStarts")}</span>
              <input type="date" value={v.from}
                onChange={(e) => set("from", e.target.value)} /></label>
          </>
        )}
        <label className={a.field}><span>{t("swSetup.audEnds")}</span>
          <input type="date" value={v.to}
            onChange={(e) => set("to", e.target.value)} />
          <small>{t("swSetup.audRequired", { note: d.maxNote })}</small></label>
        <p className={a.sub}>{t("swSetup.audRoleNote",
          { role: d.sample.roleLabel })}</p>
        {error !== null && <p className={a.error} role="alert">{error}</p>}
        <div className={a.formActions}>
          <button type="submit" className={`${b.btn} ${b.primary} ${a.tap}`}>
            {p.mode === "grant" ? t("swSetup.audGive")
              : t("swSetup.audSaveEnd")}
          </button>
          <button type="button" className={`${b.btn} ${b.quiet} ${a.tap}`}
            onClick={p.onClose}>{t("swSetup.shCancel")}</button>
        </div>
      </form>
    </Sheet>
  );
}

function List(p: { items: string[]; empty?: string }) {
  return p.items.length === 0 ? <p className={a.empty}>{p.empty}</p> : (
    <ul className={a.panel}>
      {p.items.map((x) => <li key={x} className={a.row}>{x}</li>)}
    </ul>
  );
}

/** S25: give an outside auditor read-only access that ends on a date. */
export function AuditorAccess() {
  const d = useAuditDataSoft();
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const { t } = useLocale();
  const [sheet, setSheet] = useState<"grant" | "end-date" | null>(null);
  const who = useStamp(d?.asOfText ?? "");
  if (d === null) return <Loading />;
  const g = state.auditorGrant;
  const status = g === null ? null : state.auditorEnded !== null ? "ended"
    : d.status(g.fromIso, g.toIso);
  const word = status === null ? t("swSetup.audNoAuditor") : status === "ended"
    ? t("swSetup.audEnded") : d.statusText[status];
  const tone = status === "active" ? "ok" : status === null ? "none"
    : "warn";
  const actions = g === null ? (
    <button type="button" className={`${b.btn} ${b.primary} ${a.tap}`}
      disabled={!who.canGrant} onClick={() => setSheet("grant")}>
      {t("swSetup.audGive")}</button>
  ) : status === "active" ? (
    <>
      <a className={`${b.btn} ${b.primary} ${a.tap}`}
        href={hrefOf("reports", "inspection", "room")}>
        {t("swSetup.audOpenView")}</a>
      <button type="button" className={`${b.btn} ${b.secondary} ${a.tap}`}
        disabled={!who.canGrant} onClick={() => setSheet("end-date")}>
        {t("swSetup.audChangeEnd")}</button>
      <button type="button" className={`${b.btn} ${b.secondary} ${a.tap}`}
        disabled={!who.canGrant} onClick={() => {
          dispatch({ type: "auditor-end", stamp: who.make() });
          toast.show(t("swSetup.audEndedToast"),
            () => dispatch({ type: "auditor-reinstate" }));
        }}>{t("swSetup.audEndNow")}</button>
    </>
  ) : (
    <>
      <button type="button" className={`${b.btn} ${b.secondary} ${a.tap}`}
        disabled={!who.canGrant} onClick={() => setSheet("end-date")}>
        {t("swSetup.audChangeEnd")}</button>
      {status === "ended" && (
        <button type="button" className={`${b.btn} ${b.quiet} ${a.tap}`}
          disabled={!who.canGrant}
          onClick={() => dispatch({ type: "auditor-reinstate" })}>
          {t("swSetup.audUndoEnd")}</button>
      )}
    </>
  );
  const views = state.auditorViews;
  return (
    <>
      <RecordTabs title={t("swSetup.audTitle")}
        lede={t("swSetup.audLede", { note: who.canGrant ? ""
          : t("swSetup.audLedeNote") }).trim()}
        stats={[{ label: t("swSetup.shStatus"), value: (
          <Status tone={tone}>{word}</Status>) },
        { label: t("swSetup.audEnds"), value: g === null
          ? t("swSetup.audNotSet") : d.dateText(g.toIso) },
        { label: t("swSetup.audPagesViewed"), value: views.length }]}
        actions={actions}
        tabs={[{ id: "access", label: t("swSetup.audTabAccess"), render: () => (
          <div className={a.stack}>
            {g === null ? (
              <p className={a.empty}>{t("swSetup.audNoneGiven")}</p>
            ) : (
              <KeyValues items={[{ label: t("swSetup.shPerson"),
                value: g.name },
                { label: t("swSetup.audFirm"), value: g.firm },
                { label: t("swSetup.audEmail"), value: g.email },
                { label: t("swSetup.shRole"),
                  value: d.sample.roleLabel },
                { label: t("swSetup.audWindow"),
                  value: d.windowText(g.fromIso, g.toIso) },
                { label: t("swSetup.audLooksAt"),
                  value: d.sample.scope },
                { label: t("swSetup.audGivenBy"),
                  value: stampText(g.stamp) }]} />
            )}
            <div className={a.lists}>
            <section>
              <h2 className={a.sectionTitle}>{t("swSetup.audCanOpen")}</h2>
              <List items={d.sample.can} />
            </section>
            <section>
              <h2 className={a.sectionTitle}>{t("swSetup.audCannot")}</h2>
              <List items={d.sample.cannot} />
            </section>
            {state.auditorChanges.length > 0 && (
              <section>
                <h2 className={a.sectionTitle}>{t("swSetup.shChanges")}</h2>
                <List items={state.auditorChanges.map((c) =>
                  `${c.what}: ${stampText(c.stamp)}`)} />
              </section>
            )}
            </div>
          </div>) },
        { id: "log", label: t("swSetup.audTabLog"), render: () => (
          <section>
            <p className={a.sub}>{t("swSetup.audLogNote")}</p>
            {views.length === 0 ? (
              <p className={a.empty}>{t("swSetup.audNoViews")}</p>
            ) : (
              <ul className={a.panel} aria-label={t("swSetup.audTabLog")}>
                {[...views].reverse().map((x) => (
                  <li key={x.id} className={a.row}>
                    <span className={a.main}><span>{x.label}</span>
                      <small className={a.sub}>{t("swSetup.audOpenedBy",
                        { by: x.by })}</small>
                    </span>
                    <span className={a.end}>{t("swSetup.audViewN",
                      { n: x.n, on: x.on })}</span>
                  </li>
                ))}
              </ul>)}
          </section>) }]} />
      {sheet !== null && (
        <GrantSheet d={d} open title={sheet === "grant" ?
          t("swSetup.audGiveTitle")
          : t("swSetup.audChangeEndTitle")}
        mode={sheet} onClose={() => setSheet(null)} />
      )}
    </>
  );
}
