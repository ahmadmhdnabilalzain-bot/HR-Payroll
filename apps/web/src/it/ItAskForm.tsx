import { fils } from "@payroll/engine";
import { Fragment, useMemo, useState } from "react";
import { stepsFor, templateById } from "../asks/model";
import { routeText } from "../asks/Catalogue";
import { ChainSteps, longDate } from "../asks/parts";
import type { ItKind } from "../demo/data/it-types";
import type { AskField } from "../demo/data/signing-types";
import { hrefOf, navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { personFor } from "../demo/time-off";
import { NotFound } from "../people/papers/Outside";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { PageFoot, PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { Slot, SLOT } from "../fleet/Slot";
import { assetsOf, heldLabel } from "./model";
import s from "../asks/asks.module.css";

const LIST = hrefOf("me", "ask");
const NONE = "Not on my list";
/* Nothing is pre-chosen for these: the person picks each one. The kit
 * kind, the device held and the fault stay as visible suggestions. */
const GATED: readonly AskField[] = ["model", "reason", "target", "rights",
  "topic"];

/**
 * One IT request's form: drop-downs only, the employee's details come
 * from the system. The kit you are missing is picked for you (from your
 * grade and what you hold) and a faulty or old device is offered for
 * replacement; you can change any choice. The chain follows the cost
 * class of what you pick: the line manager signs above class A, IT
 * fulfils last. Nothing is ordered until the sign-offs are done.
 */
export function ItAskForm(p: { templateId: string; held?: string }) {
  const { data, state, dispatch } = useDemo();
  const { t: tr } = useLocale();
  const toast = useToast();
  const me = personFor(data, state.role);
  const tpl = templateById(data, state, p.templateId);
  const rec = data.signing.record(me);
  const person = data.people.person(me);
  const mine = assetsOf(data, state, me);
  const start = useMemo(() => {
    const kinds = mine.map((a) => a.model.kind);
    const sg = data.it.suggest(person?.grade ?? 3, kinds);
    const m = data.it.modelOf(sg.modelId)!;
    const old = mine.find((a) => a.old || a.tag === p.held);
    const branch = person?.branch.en ?? "";
    const site = branch.includes("Khalidiya") ? data.it.sites[1]!
      : branch.includes("Al Ain") ? data.it.sites[2]! : data.it.sites[0]!;
    const urgency = data.signing.options("urgency", "it-other")[0]!;
    const need = data.it.needed();
    const c: Partial<Record<AskField, string>> = {
      kind: data.it.kindText[m.kind], model: "", reason: "",
      urgency, needed: need[1] ?? "", site,
      held: old === undefined ? mine[0] === undefined ? NONE
        : heldLabel(mine[0]) : heldLabel(old),
      fault: data.signing.options("fault", "it-replace")[0] ?? "",
      target: "", rights: "", topic: "" };
    if (tpl?.signing === "it-fault") {
      c.kind = data.signing.options("kind", "it-fault")[0] ?? "";
    }
    return { c, why: sg.why };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.templateId]);
  const [choices, setChoices] = useState(start.c);
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  if (tpl === null) {
    return <NotFound what="request" back={tr("swFleetIt.ikBack")}
      href={LIST} />;
  }
  const kindOf = (): ItKind | undefined => data.it.kinds.find((k) =>
    data.it.kindText[k] === choices.kind);
  const opts = (f: AskField): string[] => {
    if (f === "held") {
      return mine.length === 0 ? [NONE] : mine.map(heldLabel);
    }
    if (f === "model" && tpl.signing === "it-equipment") {
      const k = kindOf();
      return k === undefined ? [] : data.it.modelsOf(k).map((x) => x.name);
    }
    return data.signing.options(f, tpl.signing);
  };
  const label = (f: AskField, o: string): string => {
    if (f === "needed") return longDate(o);
    if (f === "model") {
      const m = data.it.modelNamed(o) ?? data.it.software.find((x) =>
        x.name === o);
      return m === undefined ? o : `${o} (${data.it.classText[
        m.costClass]})`;
    }
    return o;
  };
  const pick = (f: AskField, v: string): void => setChoices((c) => {
    const next = { ...c, [f]: v };
    if (f === "kind" && tpl.signing === "it-equipment") next.model = "";
    return next;
  });
  const unpicked = tpl.fields.filter((f) => GATED.includes(f) &&
    (choices[f] ?? "") === "");
  const pickWord = (f: AskField): string => {
    if (f === "model") return tr("fixPick.itModel");
    if (f === "reason") return tr("fixPick.itReason");
    if (f === "target") return tr("fixPick.itTarget");
    if (f === "rights") return tr("fixPick.itRights");
    return tr("fixPick.itTopic");
  };
  const cost = data.it.costOf(choices);
  const withCost = tpl.signing === "it-equipment" ||
    tpl.signing === "it-software";
  const chain = data.signing.chain(tpl.signing, me, stepsFor(data, state,
    tpl.signing), withCost ? cost : 0n);
  const klass = withCost && cost > 0n ? data.it.classOf(cost) : null;
  const send = (): void => {
    if (chain.steps.length === 0) return;
    if (unpicked.length > 0) {
      setTried(true);
      return;
    }
    const out = { ...choices, ...(note.trim() === "" ? {}
      : { note: note.trim() }) };
    dispatch({ type: "ask-new", draft: { templateId: tpl.id,
      name: tpl.name, body: tpl.body, letterhead: tpl.letterhead,
      showsPay: false, type: tpl.signing, employeeId: me, choices: out,
      addressee: "IT", chain: chain.steps, workingDays: chain.workingDays,
      sentOn: data.signing.asOf, by: me, role: state.role } });
    toast.show(tr("swFleetIt.ikSentTo", { name: chain.steps[0]!.name }));
    navigate("me", "ask", `ask-${state.nextAsk}`);
  };
  const facts: [string, string][] = [[tr("swFleetIt.ikFactName"), rec.name],
    [tr("swFleetIt.ikFactNumber"), rec.number],
    [tr("swFleetIt.ikFactTitle"), rec.jobTitle],
    [tr("swFleetIt.ikFactGrade"), rec.grade],
    [tr("swFleetIt.ikFactSite"), choices.site ?? data.it.sites[0]!]];
  return (
    <div className={`${s.page} ${s.frame}`}>
      <PageHead title={tpl.name} lede={tpl.summary}
        back={{ label: tr("swFleetIt.ikBack"), href: LIST }} />
      <div className={s.split}>
        <div className={s.form}>
          <section className={s.form} aria-labelledby="it-you">
            <h2 id="it-you" className={s.sectionTitle}>
              {tr("swFleetIt.ikAboutH")}</h2>
            <p className={s.muted}>{tr("swFleetIt.ikAboutNote")}</p>
            <dl className={s.facts}>
              {facts.slice(0, 4).map(([k, v]) => (
                <div key={k} className={s.factRow}>
                  <dt>{k}</dt><dd>{v}</dd></div>))}
            </dl>
          </section>
          <section className={s.form} aria-labelledby="it-choose">
            <h2 id="it-choose" className={s.sectionTitle}>
              {tr("swFleetIt.ikChooseH")}</h2>
            {tpl.signing === "it-equipment" && (
              <p className={s.muted}>{tr("swFleetIt.ikPicked", {
                why: start.why })}</p>)}
            {tpl.signing === "it-replace" && mine.some((a) => a.old) && (
              <p className={s.muted}>{tr("swFleetIt.ikOldPicked", {
                model: mine.find((a) => a.old)!.model.name.toLowerCase(),
                years: Math.floor(mine.find((a) => a.old)!.years) })}</p>)}
            {tpl.fields.map((f) => (
              <Fragment key={f}>
                <label className={t.field}>
                  {data.signing.fieldText[f]}
                  <select value={choices[f] ?? ""}
                    aria-invalid={tried && unpicked.includes(f) || undefined}
                    onChange={(e) => pick(f, e.target.value)}>
                    {GATED.includes(f) && (
                      <option value="" disabled>{pickWord(f)}</option>)}
                    {opts(f).map((o) => (
                      <option key={o} value={o}>{label(f, o)}</option>))}
                  </select>
                </label>
                {tried && unpicked.includes(f) && (
                  <p className={s.warn} role="alert">{pickWord(f)}</p>)}
              </Fragment>
            ))}
            <label className={t.field}>
              {data.signing.fieldText["note"]}
              <textarea value={note} rows={2} maxLength={120}
                onChange={(e) => setNote(e.target.value)} />
            </label>
          </section>
          <section className={s.form} aria-labelledby="it-route">
            <h2 id="it-route" className={s.sectionTitle}>
              {tr("swFleetIt.ikWhoSigns")}</h2>
            {klass !== null && (
              <p className={s.muted}>{tr("swFleetIt.ikCost", {
                class: data.it.classText[klass] })}
                {(state.role === "hr" || state.role === "gm") && (
                  <>{" "}<Slot text={tr("swFleetIt.ikAbout",
                    { amount: SLOT })}
                  el={<Money value={fils(cost)} size="sm" />} /></>)}
                {" "}{tr("swFleetIt.ikRule")}
              </p>)}
            <p className={s.route}>{routeText(data, chain,
              tpl.turnaroundDays)}</p>
            <ChainSteps chain={chain.steps} current={1} />
            {chain.warnings.map((w) => (
              <p key={w} className={s.warn}>{w}</p>))}
          </section>
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={chain.steps.length === 0}
              aria-disabled={unpicked.length > 0 || undefined}
              onClick={send}>
              {tr("swFleetIt.ikSend", {
                name: chain.steps[0]?.name ?? "IT" })}</button>
            <a className={`${b.btn} ${b.quiet}`} href={LIST}>
              {tr("swFleetIt.ikCancel")}</a>
          </div>
        </div>
        <section aria-label={tr("swFleetIt.ikSummaryAria")} className={s.form}>
          <h2 className={s.sectionTitle}>{tr("swFleetIt.ikSeeH")}</h2>
          <p>{tpl.name}: {choices.model ?? choices.target ??
            choices.kind ?? choices.topic ?? ""}.</p>
          <p className={s.muted}>{choices.urgency}
            {choices.needed === undefined || choices.needed === "" ? ""
              : tr("swFleetIt.ikNeededBy", {
                date: longDate(choices.needed) })}
            {choices.site === undefined ? "" : tr("swFleetIt.ikDeliverTo", {
              site: choices.site })}.</p>
        </section>
      </div>
      <PageFoot />
    </div>
  );
}
