import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Avatar } from "../../ui/kit";
import { Money } from "../../ui/Money";
import { ApprovalForm, FilterList } from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { filsOfInput, whoIs } from "../derive";
import { Status, useMakerChecker } from "../parts";
import pc from "../person.module.css";
import { usePayMore } from "./load";
import { priorOf, type PriorRecord } from "./state";

/**
 * R25: prior-employment pay for people who joined in the last twelve
 * months. HR enters what the person's papers say; a second person
 * checks it. Nothing is made up: until HR enters it, the row says none.
 */
export function PriorEmployment() {
  const { prior, priorNote, evidence } = usePayMore();
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const toast = useToast();
  const mc = useMakerChecker();
  const [who, setWho] = useState<string | null>(null);
  const hr = state.role === "hr";
  const label = (id: string): string => evidence.find((e) =>
    e.value === id)?.label ?? id;
  const asOf = data.payCalendar().asOf;
  const stamp = { by: mc.makerId, role: state.role, on: asOf };
  const person = prior.find((x) => x.employeeId === who);

  return (
    <>
      <FilterList title={t("swPay.priorTitle")}
        lede={priorNote} rows={prior} rowKey={(x) => x.employeeId}
        searchText={(x) => `${x.name} ${x.jobText} ${x.departmentText}`}
        segments={[
          { id: "all", label: t("swPay.priorJoined"), match: () => true },
          { id: "none", label: t("swPay.priorNoRecord"), match: (x) =>
            priorOf(state.priorRecords, x.employeeId) === undefined },
          { id: "have", label: t("swPay.priorEntered"), match: (x) =>
            priorOf(state.priorRecords, x.employeeId) !== undefined },
        ]}
        columns={[
          { key: "who", label: t("swPay.shPerson"), render: (x) => (
            <a className={pc.person}
              href={hrefOf("people", x.employeeId)}>
              <Avatar id={x.employeeId} name={x.name} size={32} />
              {t("swPay.priorJoinedOn", { name: x.name, joined: x.joined })}
            </a>) },
          { key: "rec", label: t("swPay.priorEarlier"), render: (x) => {
            const r = priorOf(state.priorRecords, x.employeeId);
            return r === undefined ? <span>{t("swPay.priorNone")}</span> : (
              <span>{t("swPay.priorEmployer", { employer: r.employer })}
                <Money value={r.lastMonthly} size="sm"
                  tween={false} />{t("swPay.priorMonthEv",
                  { evidence: label(r.evidence) })}<br />
              {t("swPay.priorEnteredBy", { who: whoIs(data, r.by),
                date: formatDate(r.on, lang) })}
              {r.checked !== null && <><br />{t("swPay.priorCheckedBy",
                { who: whoIs(data, r.checked.by),
                  date: formatDate(r.checked.on, lang) })}</>}
              </span>);
          } },
          { key: "st", label: t("swPay.shStatus"), end: true, render: (x) => {
            const r = priorOf(state.priorRecords, x.employeeId);
            return (
              <Row r={r} hr={hr} name={x.name}
                add={() => setWho(x.employeeId)}
                check={(rec) => {
                  dispatch({ type: "prior-check", id: rec.id, stamp });
                  toast.show(t("swPay.priorMarked", { name: x.name }), () =>
                    dispatch({ type: "prior-uncheck", id: rec.id }));
                }}
                undo={(rec) => {
                  dispatch({ type: "prior-undo", id: rec.id });
                }} lang={lang} />);
          } },
        ]}
        empty={t("swPay.priorEmpty")} />
      <ApprovalForm key={who ?? "none"} open={person !== undefined}
        title={person === undefined ? ""
          : t("swPay.priorFormTitle", { name: person.name })}
        maker={mc.maker} checker={mc.checker} submitLabel={t("swPay.priorSave")}
        onClose={() => setWho(null)}
        fields={[
          { key: "employer", label: t("swPay.priorEmployerLabel"), kind: "text",
            required: true },
          { key: "from", label: t("swPay.revFrom"), kind: "date",
            required: true },
          { key: "to", label: t("swPay.priorTo"), kind: "date",
            required: true },
          { key: "pay", label: t("swPay.priorLastPay"), kind: "number",
            required: true, money: true, help: t("swPay.priorPayHelp") },
          { key: "evidence", label: t("swPay.priorSource"), kind: "select",
            options: evidence.map((e) => ({ value: e.value,
              label: e.label })), initial: evidence[0]?.value ?? "" },
        ]}
        onSubmit={(v) => {
          const pay = filsOfInput(v["pay"] ?? "");
          if (pay === null || pay <= 0n) {
            return t("swPay.priorEnterPay");
          }
          const from = v["from"] ?? "";
          const to = v["to"] ?? "";
          if (to < from) return t("swPay.priorEndBefore");
          if (to > asOf) return t("swPay.priorEndFuture");
          if (person === undefined) return t("swPay.priorPick");
          dispatch({ type: "prior-add", draft: { employeeId:
            person.employeeId, employer: (v["employer"] ?? "").trim(),
          from, to, lastMonthly: pay, evidence: v["evidence"] ?? "",
          by: mc.makerId, role: state.role, on: asOf } });
          toast.show(t("swPay.priorSaved", { name: person.name }));
          return null;
        }} />
    </>
  );
}

function Row(p: { r: PriorRecord | undefined; hr: boolean; name: string;
  lang: "en" | "ar"; add(): void; check(r: PriorRecord): void;
  undo(r: PriorRecord): void }) {
  const { r } = p;
  const { t } = useLocale();
  if (r === undefined) {
    return p.hr ? (
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={p.add}>
        {t("swPay.priorAdd")}<span className="visually-hidden">: {p.name}</span>
      </button>) : <Status tone="neutral">{t("swPay.priorNoRecord")}</Status>;
  }
  const when = formatDate(r.on, p.lang);
  return (
    <span>
      <Status tone={r.checked === null ? "check" : "done"}>
        {r.checked === null ? t("swPay.priorEnteredOn", { date: when })
          : t("swPay.priorCheckedOn", {
            date: formatDate(r.checked.on, p.lang) })}
      </Status>
      {r.checked === null && !p.hr && (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => p.check(r)}>
          {t("swPay.priorMark")}<span className="visually-hidden">
            : {p.name}</span>
        </button>)}
      {p.hr && r.checked === null && (
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => p.undo(r)}>
          {t("swPay.shTakeBack")}<span className="visually-hidden">
            : {p.name}</span>
        </button>)}
    </span>
  );
}
