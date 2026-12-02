import { useState } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import type { AskField } from "../demo/data/signing-types";
import { hrefOf, navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { NotFound } from "../people/papers/Outside";
import b from "../ui/button.module.css";
import { PageFoot, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { routeText } from "./Catalogue";
import {
  chainFor,
  mayRequest,
  maySeePay,
  noChoices,
  templateById,
} from "./model";
import { LetterPreview } from "../ux/flow/LetterPreview";
import { ChainSteps, type LetterDoc } from "./parts";
import s from "./asks.module.css";

const LIST = hrefOf("me", "ask");

/** The neutral first line of each drop-down (never a real choice). */
function pickKey(f: AskField): "swMisc.asksPickPurpose"
  | "swMisc.asksPickEmbassy" | "swMisc.asksPickBank"
  | "swMisc.asksPickAddressee" | "swMisc.asksPickSystem"
  | "swMisc.asksPickLevel" | "swMisc.asksPickOne" {
  switch (f) {
    case "purpose": return "swMisc.asksPickPurpose";
    case "embassy": return "swMisc.asksPickEmbassy";
    case "bank": return "swMisc.asksPickBank";
    case "addressee": return "swMisc.asksPickAddressee";
    case "system": return "swMisc.asksPickSystem";
    case "level": return "swMisc.asksPickLevel";
    default: return "swMisc.asksPickOne";
  }
}

/**
 * One request type's form: the requester's own record, prefilled and
 * read only; the template's drop-downs (purpose, embassy, bank,
 * addressee, system); who signs it, in order; and the letter as it
 * will read. Send freezes the chain on the request.
 */
export function AskForm(p: { templateId: string }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { t: tr } = useLocale();
  const me = personFor(data, state.role);
  const tpl = templateById(data, state, p.templateId);
  const [choices, setChoices] = useState<Partial<Record<AskField,
    string>>>(() => noChoices());
  if (tpl === null || !mayRequest(data, tpl, me)) {
    return <NotFound what="request" back={tr("swMisc.asksRequestSomething")}
      href={LIST} />;
  }
  const r = data.signing.record(me);
  const chain = chainFor(data, state, tpl.signing, me);
  const addressee = data.signing.addressee(choices);
  const pay = tpl.showsPay && maySeePay(data, state.role, me);
  const missing = tpl.fields.filter((f) => !choices[f]);
  const ready = chain.steps.length > 0 && missing.length === 0;
  const send = (): void => {
    if (!ready) return;
    dispatch({ type: "ask-new", draft: { templateId: tpl.id,
      name: tpl.name, body: tpl.body, letterhead: tpl.letterhead,
      showsPay: tpl.showsPay, type: tpl.signing, employeeId: me, choices,
      addressee, chain: chain.steps, workingDays: tpl.turnaroundDays ??
        chain.workingDays, sentOn: data.signing.asOf, by: me,
      role: state.role } });
    toast.show(tr("swMisc.asksSentToast",
      { name: chain.steps[0]!.name }));
    navigate("me", "ask", `ask-${state.nextAsk}`);
  };
  const preview: LetterDoc = { name: tpl.name, body: tpl.body,
    letterhead: tpl.letterhead, showsPay: tpl.showsPay,
    employeeId: me, choices, addressee, on: data.signing.asOf,
    chain: chain.steps, signed: [], draft: true };
  const facts: [string, string][] = [[tr("swMisc.asksFactName"), r.name],
    [tr("swMisc.asksFactNumber"), r.number],
    [tr("swMisc.asksFactJobTitle"), r.jobTitle],
    [tr("swMisc.asksFactGrade"), r.grade],
    [tr("swMisc.asksFactJoined"), r.joiningDate],
    [tr("swMisc.asksFactNationality"), r.nationality],
    [tr("swMisc.asksFactPassport"), r.passport],
    [tr("swMisc.asksFactEmiratesId"), r.emiratesId]];
  return (
    <div className={`${s.page} ${s.frame}`}>
      <PageHead title={tpl.name} lede={tpl.summary}
        back={{ label: tr("swMisc.asksRequestSomething"),
          href: LIST }} />
      <div className={s.split}>
        <div className={s.form}>
          <section className={s.form} aria-labelledby="ask-you">
            <h2 id="ask-you"
              className={s.sectionTitle}>{tr("swMisc.asksAboutYou")}</h2>
            <p className={s.muted}>{tr("swMisc.asksFromRecord")}</p>
            <dl className={s.facts}>
              {facts.map(([k, v]) => (
                <div key={k} className={s.factRow}>
                  <dt>{k}</dt><dd>{v}</dd></div>))}
              {tpl.showsPay && (
                <div className={s.factRow}>
                  <dt>{tr("swMisc.asksMonthlySalary")}</dt>
                  <dd>{pay ? tr("swMisc.asksShownOnLetter")
                    : tr("swMisc.asksNotShownToYou")}
                  </dd></div>)}
            </dl>
          </section>
          <section className={s.form} aria-labelledby="ask-choose">
            <h2 id="ask-choose"
              className={s.sectionTitle}>{tr("swMisc.asksChoose")}</h2>
            {tpl.fields.map((f) => (
              <label key={f} className={t.field}>
                {data.signing.fieldText[f]}
                <select value={choices[f] ?? ""} onChange={(e) =>
                  setChoices((c) => ({ ...c, [f]: e.target.value }))}>
                  <option value="" disabled>{tr(pickKey(f))}</option>
                  {data.signing.options(f, tpl.signing).map((o) => (
                    <option key={o} value={o}>{o}</option>))}
                </select>
              </label>
            ))}
            {missing.length > 0 && (
              <p className={s.muted}>{tr("swMisc.asksChooseFirst")}</p>)}
          </section>
          <section className={s.form} aria-labelledby="ask-route">
            <h2 id="ask-route"
              className={s.sectionTitle}>{tr("swMisc.asksWhoSigns")}</h2>
            <p className={s.route}>{routeText(data, chain,
              tpl.turnaroundDays)}</p>
            <ChainSteps chain={chain.steps} current={1} />
            {chain.warnings.map((w) => (
              <p key={w} className={s.warn}>{w}</p>))}
          </section>
          <div className={s.actions}>
            {tpl.signing === "access" && (
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={!ready} onClick={send}>
                {tr("swMisc.asksSendTo",
                  { name: chain.steps[0]?.name ?? "HR" })}</button>)}
            <a className={`${b.btn} ${b.quiet}`}
              href={LIST}>{tr("swMisc.asksCancel")}</a>
          </div>
        </div>
        {tpl.signing !== "access" ? (
          <LetterPreview doc={preview} onSend={send}
            canSend={ready}
            sendLabel={tr("swMisc.asksSendTo",
              { name: chain.steps[0]?.name ?? "HR" })} />
        ) : (
          <section aria-label={tr("swMisc.asksSummary")} className={s.form}>
            <h2 className={s.sectionTitle}>{tr("swMisc.asksItSetsUp")}</h2>
            {missing.length > 0 ? (
              <p>{tr("swMisc.asksChooseFirst")}</p>
            ) : (
              <p>{tr("swMisc.asksItLine", { level: choices.level ?? "",
                system: choices.system ?? "",
                purpose: (choices.purpose ?? "").toLowerCase() })}</p>
            )}
            <p className={s.muted}>{tr("swMisc.asksItAfterSignoff")}</p>
          </section>
        )}
      </div>
      <PageFoot />
    </div>
  );
}
