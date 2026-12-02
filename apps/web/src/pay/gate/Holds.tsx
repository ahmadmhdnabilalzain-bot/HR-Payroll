import { useState, type FormEvent } from "react";
import { personOf } from "../../demo/derive";
import { useDemo } from "../../demo/state";
import { useRunDetail } from "../../demo/useRunDetail";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey, T } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { IssuedNote, useFileIssued } from "../../payrun/flow/IssuedNote";
import { Money } from "../../ui/Money";
import { Card, SectionHeader } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import { FilterList, Sheet } from "../../ui/templates";
import { dayMonth, whoIs } from "../derive";
import { Status } from "../parts";
import type { SalaryHold } from "./hold-state";
import s from "./gate.module.css";
import { hrefOf } from "../../demo/route";
import { SendNotice } from "../notice/SendNotice";

/** The reason is stored in English; it is shown through its message. */
const REASONS: { value: string; key: MessageKey }[] = [
  { value: "Not at work and not in touch", key: "swPay.holdWhyAway" },
  { value: "Waiting for documents to be returned",
    key: "swPay.holdWhyDocs" },
  { value: "Final settlement under review", key: "swPay.holdWhySettle" },
  { value: "Asked by the General manager", key: "swPay.holdWhyGm" },
];
const reasonText = (t: T, reason: string): string => {
  const r = REASONS.find((x) => x.value === reason);
  return r === undefined ? reason : t(r.key);
};

/** R14: hold one person's October salary, with who, role and date. */
export function Holds() {
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const toast = useToast();
  const d = useRunDetail();
  const issued = useFileIssued();
  // The reason for a hold is HR's and the person's.
  const hr = state.role === "hr";
  const [open, setOpen] = useState(false);
  const held = new Map(state.salaryHolds.map((h) => [h.employeeId, h]));
  const release = (h: SalaryHold): void => {
    dispatch({ type: "salary-release", employeeId: h.employeeId });
    toast.show(t("swPay.holdReleased",
      { name: data.employee(h.employeeId).name.en }), () =>
      dispatch({ type: "salary-hold", hold: h }));
  };
  const hold = (employeeId: string, reason: string): void => {
    const h: SalaryHold = { employeeId, reason,
      by: personOf(data, state.role), role: state.role,
      on: data.payCalendar().asOf };
    dispatch({ type: "salary-hold", hold: h });
    toast.show(t("swPay.holdHeldToast",
      { name: data.employee(employeeId).name.en }), () =>
      dispatch({ type: "salary-release", employeeId }));
  };
  return (
    <>
      {issued && <IssuedNote />}
      <div className={s.tableCard}>
      <FilterList title={t("swPay.holdTitle")} lede={t("swPay.holdLede")}
        rows={d.people} rowKey={(p) => p.id}
        searchText={(p) => `${p.name} ${p.department}`}
        segments={[{ id: "all", label: t("swPay.holdEveryone"),
          match: () => true },
          { id: "held", label: t("swPay.holdHeld"),
            match: (p) => held.has(p.id) }]}
        actions={issued ? undefined
          : <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => setOpen(true)}>
              {t("swPay.holdHold")}</button>}
        columns={[
          { key: "who", label: t("swPay.shPerson"), render: (p) => p.name },
          { key: "dept", label: t("swPay.revDepartment"),
            render: (p) => p.department },
          { key: "net", label: t("swPay.shNetPay"), end: true, render: (p) =>
            <Money value={p.net} size="sm" tween={false} /> },
          { key: "st", label: t("swPay.shStatus"), render: (p) =>
            held.has(p.id)
              ? <Status tone="check">{t("swPay.holdHeld")}</Status>
              : p.inFile
                ? <Status tone="done">{t("swPay.holdToPay")}</Status>
                : <Status tone="bad">{t("swPay.holdNoIban")}</Status> },
          { key: "why", label: t("swPay.holdHeldBy"), render: (p) => {
            const h = held.get(p.id);
            return h === undefined ? "" : t(hr ? "swPay.holdWhyRow"
              : "swPay.holdWhoRow", { who: whoIs(data, h.by),
              date: dayMonth(h.on, lang), reason: reasonText(t, h.reason) });
          } },
        ]}
        empty={t("swPay.holdEmpty")} />
      </div>
      {state.salaryHolds.length > 0 && (
        // On a phone the last card clears the bottom tab bar.
        <div className={s.heldFoot}>
          <Card variant="flat" as="section" labelledBy="held-now">
            <SectionHeader level={2} id="held-now"
              title={t("swPay.holdNow")} />
            <ul className={s.list}>
              {state.salaryHolds.map((h) => {
                const name = data.employee(h.employeeId).name.en;
                return (
                  <li key={h.employeeId} className={s.listRow}>
                    <span>
                      <strong>{name}</strong>
                      <span className={s.muted}>
                        {hr ? ` ${reasonText(t, h.reason)}.` : ""}{" "}
                        {t("swPay.holdBySentence", { who: whoIs(data, h.by),
                          date: dayMonth(h.on, lang) })}</span>
                    </span>
                    <SendNotice kind="held-salary" subject={name}
                      href={hrefOf("pay-run", "gate", "holds")} />
                    {!issued && (
                      <button type="button"
                        className={`${b.btn} ${b.secondary}`}
                        aria-label={t("swPay.holdReleaseAria", { name })}
                        onClick={() => release(h)}>
                        {t("swPay.holdRelease")}</button>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      )}
      <HoldSheet open={open} onClose={() => setOpen(false)}
        people={d.people.filter((p) => !held.has(p.id))
          .map((p) => ({ id: p.id, name: p.name }))}
        maker={whoIs(data, personOf(data, state.role))}
        onHold={hold} />
    </>
  );
}

function HoldSheet(p: { open: boolean; onClose(): void;
  people: { id: string; name: string }[]; maker: string;
  onHold(id: string, reason: string): void }) {
  const { t } = useLocale();
  const [who, setWho] = useState("");
  const [why, setWhy] = useState(REASONS[0]!.value);
  const [error, setError] = useState<string | null>(null);
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (who === "") {
      setError(t("swPay.holdChoose"));
      return;
    }
    p.onHold(who, why);
    setWho("");
    setError(null);
    p.onClose();
  };
  return (
    <Sheet open={p.open} title={t("swPay.holdHold")} onClose={p.onClose}>
      <form className={s.form} onSubmit={submit} noValidate>
        <label className={s.field}>
          <span>{t("swPay.shPerson")}</span>
          <select value={who} onChange={(e) => {
            setWho(e.target.value);
            setError(null);
          }}>
            <option value="">{t("swPay.holdChoosePerson")}</option>
            {p.people.map((x) => (
              <option key={x.id} value={x.id}>{x.name}</option>
            ))}
          </select>
        </label>
        <label className={s.field}>
          <span>{t("swPay.shReason")}</span>
          <select value={why} onChange={(e) => setWhy(e.target.value)}>
            {REASONS.map((r) => (
              <option key={r.value} value={r.value}>{t(r.key)}</option>
            ))}
          </select>
        </label>
        <p className={s.muted}>
          {t("swPay.holdByToday", { who: p.maker })}</p>
        {error !== null && <p className={s.error} role="alert">{error}</p>}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {t("swPay.holdSubmit")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={p.onClose}>
            {t("swPay.shCancel")}</button>
        </div>
      </form>
    </Sheet>
  );
}
