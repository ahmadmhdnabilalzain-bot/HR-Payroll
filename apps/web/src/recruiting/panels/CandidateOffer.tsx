import { useState } from "react";
import { formatAed } from "@payroll/engine";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { useMaskText } from "../../ui/mask";
import { Money } from "../../ui/Money";
import type { Rights } from "../access";
import type { CandView } from "../log";
import { bandCheck, offerSteps, offerViews, OFFER_KEY, suggestSteps }
  from "../offers";
import { reqByKey } from "../reqs";
import { useRec } from "../useRec";
import k from "./CandidateOffer.module.css";

/**
 * The Offer tab: the offers this candidate already has, and, for HR, a
 * form that prepares one from the template. The pay is built from the
 * grade and a step in its band (suggested from what they asked), the
 * probation and notice are checked by the engine, and the chain is the
 * request catalogue's.
 */
export function CandidateOffer(p: { c: CandView; rights: Rights }) {
  const rec = useRec();
  const { t } = useLocale();
  const { data, state } = rec;
  const mask = useMaskText();
  const { c } = p;
  const offers = offerViews(data, state).filter((o) =>
    o.candidateId === c.id);
  const live = offers.some((o) => o.state !== "declined" &&
    o.state !== "stopped");
  return (
    <div className={k.panel}>
      {offers.length > 0 && (
        <Card container pad="md">
          <div className={k.stack}>
            {offers.map((o) => (
              <p key={o.id}><a href={itemHref("rec-offer", o.id)}>{t(
                "swRecruiting.coOfferLink", { number: o.number })}</a>: {t(
                OFFER_KEY[o.state])}, <Money value={o.gross} size="sm" /> {t(
                "swRecruiting.coAMonth")}</p>
            ))}
          </div>
        </Card>
      )}
      {offers.length === 0 && (
        <Card informational pad="md">
          <p className={k.quiet}>{t("swRecruiting.coNone")}</p>
        </Card>
      )}
      {p.rights.edit && !live && c.stageNow === "interview" && (
        <Prepare c={c} />
      )}
      {p.rights.edit && !live && c.stageNow !== "interview" && (
        <Card informational pad="md">
          <p className={k.quiet}>{t("swRecruiting.coNeedInterview")}</p>
        </Card>
      )}
      <Card informational pad="md">
        <p className={k.quiet}>{mask(t("swRecruiting.coGmSigns", {
          amount: formatAed(data.recruiting.defaults.gmAboveGross) }))}</p>
      </Card>
    </div>
  );
}

function Prepare(p: { c: CandView }) {
  const rec = useRec();
  const { data, state } = rec;
  const { lang, t } = useLocale();
  const mask = useMaskText();
  const req = reqByKey(data, state, p.c.requisitionId);
  const grade = req?.grade ?? 1;
  const [steps, setSteps] = useState(() => suggestSteps(data, grade,
    p.c.expectation));
  const [start, setStart] = useState(req?.startIso ?? data.hiring.asOf);
  const [months, setMonths] = useState(data.recruiting.defaults
    .probationMonths);
  const [notice, setNotice] = useState(data.recruiting.defaults.noticeDays);
  if (req === null) return null;
  const tooSoon = start <= data.hiring.asOf;
  const cost = data.hiring.cost(grade, steps, start);
  const band = bandCheck(data, grade, cost.basic);
  const nErr = data.recruiting.noticeCheck(notice, start);
  const chain = data.signing.chain("hiring", req.hiringManagerId,
    offerSteps(data.recruiting.defaults.gmAboveGross), cost.monthly);
  const prob = data.recruiting.probation(start, Math.min(months, 6));
  const ok = band.ok && nErr === null && !tooSoon && months <= 6;
  const prepare = (): void => {
    const key = `stage:${p.c.id}`;
    rec.many([{ op: { kind: "offer-new", candId: p.c.id, grade, steps,
      startIso: start, probationMonths: months, noticeDays: notice,
      basic: cost.basic, gross: cost.monthly } }, { op: { kind: "stage",
      candId: p.c.id, from: p.c.stageNow, to: "offer",
      reason: "Offer prepared", couple: { key, set: { value: "offer",
        from: p.c.stageNow, by: rec.me, role: rec.role, on: rec.on },
      before: state.moveSteps[key] ?? null } } }],
    t("swRecruiting.coPrepared"));
  };
  return (
    <Card container pad="md">
      <form className={k.stack} onSubmit={(e) => { e.preventDefault();
        if (ok) prepare(); }} aria-labelledby="po-h">
        <SectionHeader level={3} id="po-h"
          title={t("swRecruiting.coPrepareTitle")} />
        <p className={k.quiet}>{t("swRecruiting.coPrefilled", { grade })}</p>
        <div className={k.grid2}>
          <label className={k.field}>{t("swRecruiting.coStep")}
            <select value={steps} onChange={(e) => setSteps(Number(
              e.target.value))}>
              {Array.from({ length: data.hiring.maxSteps + 1 }, (_x, n) => (
                <option key={n} value={n}>{data.hiring.stepText(grade, n)}
                </option>))}
            </select></label>
          <label className={k.field}>{t("swRecruiting.coStart")}
            <input type="date" value={start} min={data.hiring.addDays(
              data.hiring.asOf, 1)} onChange={(e) => setStart(
              e.target.value)} /></label>
          <label className={k.field}>{t("swRecruiting.coProbMonths")}
            <input type="number" min={0} max={6} value={months}
              onChange={(e) => setMonths(Number(e.target.value))} /></label>
          <label className={k.field}>{t("swRecruiting.coNoticeDays")}
            <input type="number" min={1} value={notice}
              onChange={(e) => setNotice(Number(e.target.value))} /></label>
        </div>
        <dl className={k.facts}>
          <dt>{t("swRecruiting.coBasic")}</dt><dd><Money value={cost.basic}
            size="sm" /> {t("swRecruiting.coAMonth")}</dd>
          <dt>{t("swRecruiting.coTotal")}</dt><dd><Money value={cost.monthly}
            size="sm" /> {t("swRecruiting.coAMonth")}</dd>
          <dt>{t("swRecruiting.coAsked")}</dt><dd><Money
            value={p.c.expectation} size="sm" />
            {" "}{t("swRecruiting.coBasicWord")}</dd>
          <dt>{t("swRecruiting.coProbEnds")}</dt><dd>{prob.endIso === null
            ? t("swRecruiting.coNoProb") : formatDate(prob.endIso, lang)}</dd>
          <dt>{t("swRecruiting.coWhoSigns")}</dt><dd>{data.signing.chainText(
            chain)}</dd>
        </dl>
        <p className={band.ok ? k.quiet : k.warn}>{mask(band.text)}</p>
        {nErr !== null && <p className={k.warn}>{nErr}</p>}
        {months > 6 && <p className={k.warn}>{t(
          "swRecruiting.coProbMax")}</p>}
        {tooSoon && <p className={k.warn}>{t(
          "swRecruiting.coStartAfter")}</p>}
        <div className={k.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={!ok}>{t("swRecruiting.coPrepare")}</button>
        </div>
      </form>
    </Card>
  );
}
