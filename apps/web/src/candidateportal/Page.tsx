import { useState } from "react";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import s from "../preboarding/board.module.css";
import type { ViewProps } from "../views";
import { openCandLink } from "./access";
import { candidateView, type OfferDecision } from "./model";
import type { CandLink } from "./state";
import { CAND_STATUS_KEY, useCandWords } from "./words";

/**
 * `#/candidate/<token>`: the candidate's private page, outside the shell
 * and with no sign-in: the link is the access. The view shows only what
 * candidateView allows. Every refusal shows the same page, and the page
 * never says which check failed.
 */
export function CandidatePage({ rest }: ViewProps) {
  const { data, state } = useDemo();
  const link = openCandLink(state, rest[0] ?? "", data.people.asOf);
  if (link === null) return <Refused />;
  return <Portal link={link} today={data.people.asOf} />;
}

function Refused() {
  const w = useCandWords();
  return (
    <div className={s.frame}>
      <PageHead title={w("refusedTitle")} lede={w("refusedBody")} />
    </div>
  );
}

function Portal({ link, today }: { link: CandLink; today: string }) {
  const w = useCandWords();
  const { lang } = useLocale();
  const { state, dispatch } = useDemo();
  const [name, setName] = useState("");
  const [reason, setReason] = useState("");
  const v = candidateView(link.record, today);
  const ro = state.readOnly;
  return (
    <div className={s.frame}>
      <PageHead title={w("title")} lede={w("lede")} />
      <section className={s.frame}>
        <h2>{w("statusTitle")}</h2>
        <p>{w(CAND_STATUS_KEY[v.status])}</p>
      </section>
      <section className={s.frame}>
        <h2>{w("interviewsTitle")}</h2>
        {v.upcoming.length === 0 ? <p className={s.muted}>{w(
          "noInterviews")}</p> : (
          <ul className={s.list}>
            {v.upcoming.map((i) => (
              <li key={i.id} className={s.item}>
                <span>{w("interviewAt", { date: formatDate(i.date, lang),
                  time: i.time })}</span>
                <span className={s.muted}>{i.joinLink === null
                  ? w("linkToFollow")
                  : `${w("joinLink")}: ${i.joinLink}`}</span>
              </li>
            ))}
          </ul>
        )}
        <p className={s.muted}>{w("connectorNote", {
          connector: w("connector") })}</p>
      </section>
      <section className={s.frame}>
        <h2>{w("docsTitle")}</h2>
        <p className={s.muted}>{w("docsLede")}</p>
        {v.openRequests.length === 0 ? <p className={s.muted}>{w(
          "noDocs")}</p> : (
          <ul className={s.list}>
            {v.openRequests.map((r) => (
              <li key={r.id} className={s.item}>
                <label className={s.field}>{w("uploadPaper",
                  { paper: r.label })}
                  <input type="file" className={s.hit} disabled={ro}
                    onChange={(e) => {
                      const f = e.currentTarget.files?.[0];
                      if (f !== undefined) dispatch({ type: "cand-upload",
                        id: link.id, requestId: r.id, fileName: f.name,
                        on: today });
                    }} />
                </label>
              </li>
            ))}
          </ul>
        )}
        <p className={s.muted}>{w("demoNothing")}</p>
      </section>
      {v.status === "offer-made" && (
        <section className={s.frame}>
          <h2>{w("offerTitle")}</h2>
          <p>{w("offerLetter")}</p>
          <label className={s.field}>{w("typedName")}
            <input value={name} disabled={ro}
              onChange={(e) => setName(e.target.value)} /></label>
          <div className={s.row}>
            <OfferButton id={link.id} on={today} decision="accept"
              disabled={ro || name.trim() === ""} typedName={name} />
            <OfferButton id={link.id} on={today} decision="decline"
              disabled={ro} typedName="" />
          </div>
          <p className={s.muted}>{w("demoNothing")}</p>
        </section>
      )}
      {v.canWithdraw && (
        <section className={s.frame}>
          <h2>{w("withdrawTitle")}</h2>
          <p className={s.muted}>{w("withdrawLede")}</p>
          <label className={s.field}>{w("withdrawReason")}
            <input value={reason} disabled={ro}
              onChange={(e) => setReason(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.danger}`}
            disabled={ro} onClick={() => dispatch({ type: "cand-withdraw",
              id: link.id, reason: reason.trim(), on: today })}>
            {w("withdrawDo")}</button>
          <p className={s.muted}>{w("demoNothing")}</p>
        </section>
      )}
      <section className={s.frame}>
        <h2>{w("messagesTitle")}</h2>
        {v.messages.length === 0 ? <p className={s.muted}>{w(
          "noMessages")}</p> : (
          <ul className={s.list}>
            {v.messages.map((m) => (
              <li key={m.id} className={s.item}>
                <span className={s.muted}>{m.from}, {formatDate(m.on,
                  lang)}</span>
                <span>{m.text}</span>
              </li>
            ))}
          </ul>
        )}
        <p className={s.muted}>{w("connectorNote", {
          connector: w("connector") })}</p>
      </section>
    </div>
  );
}

function OfferButton(p: { id: string; on: string; decision: OfferDecision;
  disabled: boolean; typedName: string }) {
  const w = useCandWords();
  const { dispatch } = useDemo();
  const accept = p.decision === "accept";
  return (
    <button type="button" disabled={p.disabled}
      className={`${b.btn} ${accept ? b.primary : b.secondary}`}
      onClick={() => dispatch({ type: "cand-offer", id: p.id,
        decision: p.decision, on: p.on, typedName: p.typedName })}>
      {w(accept ? "accept" : "decline")}
    </button>
  );
}
