import { useState, type ReactNode } from "react";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Avatar, Card, SectionHeader, StatusChip } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { Guide, PageFoot, PageHead } from "../ui/templates";
import { waitingExplanation } from "./explain";
import { counts, mayAct, splitAwaiting } from "./model";
import { DeclineSheet, PickSheet } from "./Sheets";
import type { PunchRec } from "./state";
import { atText, dirWord, reasonWord } from "./words";
import s from "./devices.module.css";

/**
 * A badge number as a short tag: leading zeros dropped ("0029" reads
 * "#29"), and a long number split in two ("7312" reads "#73-12") so it
 * never reads as a four-digit amount.
 */
const badgeText = (b: string): string => {
  if (!/^\d+$/.test(b)) return b;
  const n = String(Number(b));
  return n.length < 4 ? `#${n}` : `#${n.slice(0, -2)}-${n.slice(-2)}`;
};

/** One punch on a line: when, device, badge, in or out, then `end`. */
function Line(p: { x: PunchRec; end: ReactNode; actions?: ReactNode }) {
  const { t } = useLocale();
  return (
    <li className={s.line}>
      <span>{atText(p.x.at)}</span>
      <span>{p.x.deviceCode}</span>
      <span>{badgeText(p.x.badge)}</span>
      <span>{dirWord(p.x.direction, t)}</span>
      <span>{p.end}</span>
      <span className={s.actions}>{p.actions}</span>
    </li>
  );
}

/**
 * `#/devices/match`: punches waiting, split into those that match by
 * badge (one button matches them all) and the unmatched, each with why
 * it cannot match by itself, a Match and a Decline. Decided punches
 * follow, each with an Undo.
 */
export function MatchPunches() {
  const { t, lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [picking, setPicking] = useState<{ p: PunchRec;
    candidates: string[] } | null>(null);
  const [declining, setDeclining] = useState<PunchRec | null>(null);
  const act = mayAct(state.role);
  const c = counts(state.devicePunches);
  const { auto, pick } = splitAwaiting(state, data);
  const name = (id: string | null): string => id === null ? ""
    : data.people.person(id)?.name[lang] ?? id;
  const decided = state.devicePunches.filter((p) => p.state !== "awaiting");
  const matchAll = (): void => {
    dispatch({ type: "dev-match", matches: auto.map((x) => ({
      id: x.p.id, employeeId: x.employeeId, how: "auto" })) });
    toast.show(t("devices.matchedMany", { n: auto.length }));
  };
  const btn = (label: string, on: () => void) => act ? (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      onClick={on}>{label}</button>) : null;
  return (
    <section className={`${s.page} ${s.frame}`} aria-labelledby="dm-h">
      <PageHead id="dm-h" title={t("devices.matchTitle")}
        lede={t("devices.matchLede")}
        back={{ label: t("devices.title"), href: hrefOf("devices") }}
        actions={act ? <a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("devices", "import")}>
          {t("devices.importPunches")}</a> : undefined}
        meta={<p className={s.muted} data-testid="dev-waiting">
          {t("devices.waiting")}:{" "}
          <Explainable explanation={waitingExplanation(c, t)}>
            {String(c.awaiting)}</Explainable>
          {act ? "" : ` ${t("devices.readOnly")}`}</p>} />
      {auto.length + pick.length + decided.length === 0 && (
        <Guide title={t("devices.matchGTitle")}
          why={t("devices.matchGWhy")}
          steps={[t("devices.matchGS1"), t("devices.matchGS2"),
            t("devices.matchGS3")]} />)}
      <Card as="section" labelledBy="dm-auto" container>
        <div className={s.block}>
          <SectionHeader id="dm-auto" title={t("devices.autoTitle")}
            count={auto.length} />
          {auto.length === 0 ? <p className={s.muted}>
            {t(c.awaiting === 0 ? "devices.noneWaiting"
              : "devices.noneUnmatched")}</p> : (
            <>
              <ul className={s.list} data-testid="dev-auto">
                {auto.map((x) => <Line key={x.p.id} x={x.p}
                  end={<span className={s.who}>
                    <Avatar id={x.employeeId} name={name(x.employeeId)}
                      size={32} />{name(x.employeeId)}</span>} />)}
              </ul>
              {act && <div className={s.row}>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={matchAll}>{t("devices.autoBtn",
                    { n: auto.length })}</button></div>}
            </>)}
        </div>
      </Card>
      <Card as="section" labelledBy="dm-unmatched" container>
        <div className={s.block}>
          <SectionHeader id="dm-unmatched"
            title={t("devices.unmatchedTitle")} count={pick.length} />
          {pick.length === 0 ? <p className={s.muted}>
            {t("devices.noneUnmatched")}</p> : (
            <ul className={s.list} data-testid="dev-unmatched">
              {pick.map((x) => <Line key={x.p.id} x={x.p}
                end={<StatusChip tone="attention" quiet>
                  {reasonWord(x.o.reason, x.o.candidates.length, t)}
                </StatusChip>}
                actions={<>
                  {btn(t("devices.pick"), () => setPicking({ p: x.p,
                    candidates: x.o.candidates }))}
                  {btn(t("devices.decline"), () => setDeclining(x.p))}
                </>} />)}
            </ul>)}
        </div>
      </Card>
      <Card as="section" labelledBy="dm-decided" container>
        <div className={s.block}>
          <SectionHeader id="dm-decided"
            title={t("devices.decidedTitle")} count={decided.length} />
          {decided.length === 0 ? <p className={s.muted}>
            {t("devices.noneDecided")}</p> : (
            <ul className={s.list} data-testid="dev-decided">
              {decided.map((x) => <Line key={x.id} x={x}
                end={x.state === "declined" ? (
                  <StatusChip tone="neutral" quiet>
                    {t("devices.stateDeclined", { reason: x.declineReason
                      ?? "" })}
                  </StatusChip>) : (
                  <StatusChip tone="positive" quiet>
                    {t(x.how === "auto" ? "devices.stateAuto"
                      : "devices.stateMatched", { name: name(x.employeeId) })}
                  </StatusChip>)}
                actions={btn(t("devices.reopen"), () => {
                  dispatch({ type: "dev-reopen", id: x.id });
                  toast.show(t("devices.reopened"));
                })} />)}
            </ul>)}
        </div>
      </Card>
      <PickSheet key={picking?.p.id ?? "none"} punch={picking?.p ?? null}
        candidates={picking?.candidates ?? []}
        onClose={() => setPicking(null)} />
      <DeclineSheet key={declining?.id ?? "none-d"} punch={declining}
        onClose={() => setDeclining(null)} />
      <PageFoot />
    </section>
  );
}
