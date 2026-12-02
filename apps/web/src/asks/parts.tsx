import type { ReactNode } from "react";
import type { AskMark } from "../demo/asks-state";
import type {
  AskField,
  ChainStep,
  Letterhead,
} from "../demo/data/signing-types";
import { useLocale } from "../i18n/LocaleProvider";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { useMaskText } from "../ui/mask";
import { SignStamp } from "../ui/SignStamp";
import { Paper } from "../ui/templates";
import { maySeePay } from "./model";
import s from "./asks.module.css";
import { tenantConfig, words } from "../tenant/tenant";

const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

/** "27 October 2026" from an ISO date. */
export const longDate = (iso: string): string =>
  `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1] ?? ""}` +
  ` ${iso.slice(0, 4)}`;

export interface LetterDoc {
  name: string;
  body: string;
  letterhead: Letterhead;
  showsPay: boolean;
  employeeId: string;
  choices: Partial<Record<AskField, string>>;
  addressee: string;
  reference?: string | undefined;
  /** ISO: the day it was sent, or ready. */
  on: string;
  chain: ChainStep[];
  signed: AskMark[];
  /** A preview: "to be signed by" lines instead of stamps. */
  draft: boolean;
}

/**
 * A letter drawn as a page from its template: the requester's record
 * fills the placeholders; pay is drawn with Money (masked when amounts
 * are hidden or for IT) and not shown at all to anyone who may not see
 * it. Signed steps carry the shared stamp.
 */
export function LetterView(p: { doc: LetterDoc; fresh?: string | null }) {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const d = p.doc;
  const r = data.signing.record(d.employeeId);
  const values = data.signing.values(r, { ...(d.choices.purpose ===
    undefined ? {} : { purpose: d.choices.purpose }),
  addressee: d.addressee }, d.on);
  const pay = maySeePay(data, state.role, d.employeeId);
  const salary: ReactNode = !d.showsPay ? null : pay
    ? <Money value={r.monthlySalary} tween={false} />
    : <span className={s.masked}>{t("swMisc.asksNotShownLower")}</span>;
  const company = d.letterhead === "plain" ? data.companyName.en
    : `${data.companyName.en} · ${words().hq}, ${tenantConfig().identity
      .emirate}`;
  const sign = d.chain.map((c) => {
    const m = d.signed.find((x) => x.order === c.order);
    return m === undefined ? (
      <span key={c.order} className={s.muted}>
        {t(d.draft ? "swMisc.asksToBeSignedBy" : "swMisc.asksWaitingFor",
          { name: c.name, title: c.title })}
      </span>
    ) : (
      <SignStamp key={c.order} label={t("swMisc.asksSignedOff")} name={m.name}
        role={m.title} when={longDate(m.on)}
        fresh={p.fresh === `${m.askId}:${m.order}`} />
    );
  });
  return (
    <Paper label={t("swMisc.asksLetter")} company={company} title={d.name}
      reference={d.reference} date={longDate(d.on)}
      sign={<span className={s.stamps}>{sign}</span>}>
      <p>{d.addressee}</p>
      {data.signing.paragraphs(d.body).map((para, i) => (
        <p key={i}>{para.map((seg, j) => seg.kind === "text"
          ? <span key={j}>{seg.text}</span>
          : seg.key === "salary" ? <span key={j}>{salary}</span>
            : seg.key === "purpose" && !d.choices.purpose ? (
              <span key={j} className={s.muted}>
                {t("swMisc.asksPickPurpose")}</span>)
            : <span key={j}>{values[seg.key]}</span>)}</p>
      ))}
    </Paper>
  );
}

export type StepState = "done" | "now" | "todo" | "stop";

/** The chain as a stepper: who, as what, if away who, and when. */
export function ChainSteps(p: { chain: ChainStep[]; signed?: AskMark[];
  current?: number | null; stopped?: AskMark | null; label?: string }) {
  const { t } = useLocale();
  const signed = p.signed ?? [];
  const mask = useMaskText();
  return (
    <ol className={s.steps} aria-label={p.label ?? t("swMisc.asksWhoSigns")}>
      {p.chain.map((c) => {
        const m = signed.find((x) => x.order === c.order);
        const stop = p.stopped?.order === c.order ? p.stopped : null;
        const state: StepState = m !== undefined ? "done" : stop !== null
          ? "stop" : p.current === c.order ? "now" : "todo";
        return (
          <li key={c.order} className={s.step} data-state={state}>
            <span className={s.mark} aria-hidden="true">{c.order}</span>
            <span className={s.stepBody}>
              <span className={s.stepName}>{c.name}</span>
              <span className={s.muted}>{c.roleText}
                {c.condition === null ? "" : `, ${mask(c.condition)}`}
                {" · "}{t("swMisc.asksAboutDays",
                  { count: c.turnaroundDays })}</span>
              {c.standIn !== null && (
                <span className={s.muted}>{c.standIn}</span>)}
              {c.delegateName !== null && (
                <span className={s.muted}>{t("swMisc.asksIfAway",
                  { name: c.delegateName })}</span>)}
              <span>{m !== undefined ? t("swMisc.asksSignedOffOn",
                { date: longDate(m.on) })
                : stop !== null ? t(stop.verdict === "returned"
                  ? "swMisc.asksReturnedOn" : "swMisc.asksDeclinedOn",
                { date: longDate(stop.on) }) +
                  (stop.comment === null ? "" : `: ${stop.comment}`)
                  : state === "now" ? t("swMisc.asksWaitingNow")
                    : t("swMisc.asksNext")}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
