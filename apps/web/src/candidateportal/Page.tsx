import { useState } from "react";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { Card, IconChip, SectionHeader, StatusChip } from "../ui/kit";
import { CalendarDays, FileText, Mail } from "../ui/kit/icons";
import type { KitTone } from "../ui/kit/tone";
import { PageHead } from "../ui/templates";
import type { ViewProps } from "../views";
import { openCandLink } from "./access";
import { candidateView, type CandStatus, type OfferDecision }
  from "./model";
import type { CandLink } from "./state";
import { CAND_STATUS_KEY, useCandWords } from "./words";
import c from "./candidate.module.css";

/** The tone of each status: the word says it, the tone only helps. */
const STATUS_TONE: Record<CandStatus, KitTone> = {
  applied: "info", "in-review": "info", interviewing: "info",
  "offer-made": "attention", hired: "positive", declined: "neutral",
  withdrawn: "neutral",
};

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
    <div className={c.page}>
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
    <div className={c.page}>
      <PageHead title={w("title")} lede={w("lede")} />
      <Card as="section" labelledBy="cand-status" informational pad="md">
        <SectionHeader id="cand-status" level={2}
          title={w("statusTitle")} />
        <div className={c.stack}>
          <div>
            <StatusChip tone={STATUS_TONE[v.status]} size="md">
              {w(CAND_STATUS_KEY[v.status])}</StatusChip>
          </div>
        </div>
      </Card>
      <Card as="section" labelledBy="cand-interviews" informational
        pad="md">
        <SectionHeader id="cand-interviews" level={2}
          title={w("interviewsTitle")} />
        <div className={c.stack}>
          {v.upcoming.length === 0 ? <p className={c.note}>{w(
            "noInterviews")}</p> : (
            <ul className={c.rows}>
              {v.upcoming.map((i) => (
                <li key={i.id} className={c.row}>
                  <IconChip icon={CalendarDays} tone="info" size={28} />
                  <div className={c.rowText}>
                    <span>{w("interviewAt", { date: formatDate(i.date,
                      lang), time: i.time })}</span>
                    <span className={c.note}>{i.joinLink === null
                      ? w("linkToFollow")
                      : `${w("joinLink")}: ${i.joinLink}`}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className={c.foot}>{w("connectorNote", {
            connector: w("connector") })}</p>
        </div>
      </Card>
      <Card as="section" labelledBy="cand-docs" container pad="md">
        <SectionHeader id="cand-docs" level={2} title={w("docsTitle")} />
        <div className={c.stack}>
          <p className={c.note}>{w("docsLede")}</p>
          {v.openRequests.length === 0 ? <p className={c.note}>{w(
            "noDocs")}</p> : (
            <ul className={c.rows}>
              {v.openRequests.map((r) => (
                <li key={r.id} className={c.row}>
                  <IconChip icon={FileText} tone="accent" size={28} />
                  <label className={c.field}>{w("uploadPaper",
                    { paper: r.label })}
                    <input type="file" className={c.file} disabled={ro}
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
          <p className={c.foot}>{w("demoNothing")}</p>
        </div>
      </Card>
      {v.status === "offer-made" && (
        <Card as="section" labelledBy="cand-offer" container pad="md">
          <SectionHeader id="cand-offer" level={2}
            title={w("offerTitle")} />
          <div className={c.stack}>
            <p>{w("offerLetter")}</p>
            <label className={c.field}>{w("typedName")}
              <input value={name} disabled={ro} className={c.input}
                onChange={(e) => setName(e.target.value)} /></label>
            <div className={c.actions}>
              <OfferButton id={link.id} on={today} decision="accept"
                disabled={ro || name.trim() === ""} typedName={name} />
              <OfferButton id={link.id} on={today} decision="decline"
                disabled={ro} typedName="" />
            </div>
            <p className={c.foot}>{w("demoNothing")}</p>
          </div>
        </Card>
      )}
      {v.canWithdraw && (
        <Card as="section" labelledBy="cand-withdraw" container pad="md">
          <SectionHeader id="cand-withdraw" level={2}
            title={w("withdrawTitle")} />
          <div className={c.stack}>
            <p className={c.note}>{w("withdrawLede")}</p>
            <label className={c.field}>{w("withdrawReason")}
              <input value={reason} disabled={ro} className={c.input}
                onChange={(e) => setReason(e.target.value)} /></label>
            <div className={c.actions}>
              <button type="button" className={`${b.btn} ${b.danger}`}
                disabled={ro} onClick={() => dispatch({ type: "cand-withdraw",
                  id: link.id, reason: reason.trim(), on: today })}>
                {w("withdrawDo")}</button>
            </div>
            <p className={c.foot}>{w("demoNothing")}</p>
          </div>
        </Card>
      )}
      <Card as="section" labelledBy="cand-messages" informational pad="md">
        <SectionHeader id="cand-messages" level={2}
          title={w("messagesTitle")} />
        <div className={c.stack}>
          {v.messages.length === 0 ? <p className={c.note}>{w(
            "noMessages")}</p> : (
            <ul className={c.rows}>
              {v.messages.map((m) => (
                <li key={m.id} className={c.row}>
                  <IconChip icon={Mail} tone="info" size={28} />
                  <div className={c.rowText}>
                    <span className={c.note}>{m.from}, {formatDate(m.on,
                      lang)}</span>
                    <span>{m.text}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className={c.foot}>{w("connectorNote", {
            connector: w("connector") })}</p>
        </div>
      </Card>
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
