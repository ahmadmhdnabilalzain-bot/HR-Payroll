import { useState } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey, T } from "../i18n/t";
import b from "../ui/button.module.css";
import { MONEY_MASK } from "../ui/mask";
import { Empty, PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import { useUi } from "../time/uiWords";
import { canOpen, canSignOff, targetsFor } from "./access";
import { CLASS_WORD, TARGET_WORD } from "./checks";
import type { Draft, Reading } from "./docread-state";
import { DropDocument } from "./DropDocument";
import { isMoneyKey } from "./mask";
import { parseFils, showFils } from "./money";
import { type Target } from "./types";
import { useDocread } from "./useDocread";
import s from "./docread.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit/tone";

const STATE_TONE: Record<Draft["state"], KitTone> = {
  draft: "attention", "handed-over": "info", "signed-off": "positive",
  declined: "neutral" };

const STATE_KEY: Record<Draft["state"], MessageKey> = {
  draft: "swRecon.stateDraft", "handed-over": "swRecon.stateHandedOver",
  "signed-off": "swRecon.stateSignedOff",
  declined: "swRecon.stateDeclined" };

const dayText = (iso: string): string => iso;

function summary(d: Draft, canSee: boolean): string {
  const v = d.values;
  const parts: string[] = [];
  const add = (k: keyof typeof v): void => {
    const x = v[k];
    if (x === undefined || x === "") return;
    parts.push(isMoneyKey(k) && !canSee ? MONEY_MASK : x);
  };
  if (d.target === "fine") { add("noticeNumber"); add("amount"); }
  else if (d.target === "employee-doc") {
    add("holder"); add("docType"); add("idExpires");
  } else { add("supplier"); add("number"); add("total"); }
  return parts.join(", ");
}

/** `#/docread`: the readings and the drafts waiting for a person. */
export function List(p: { bundle?: string }) {
  const dr = useDocread();
  const { t } = useLocale();
  const { state, data, me, seat, canSee, dispatch } = dr;
  const toast = useToast();
  const ui = useUi();
  const allowed = targetsFor(seat);
  const [target, setTarget] = useState<Target>(allowed[0] ?? "payable");
  const readings = state.readings.filter((r) => r.status !== "removed" &&
    (p.bundle === undefined || r.bundleId === p.bundle) &&
    canOpen(seat, r.target, r.by, me));
  const open = readings.filter((r) => r.status === "review");
  const drafts = state.drafts.filter((d) => {
    const r = state.readings.find((x) => x.id === d.readingId);
    return r !== undefined && canOpen(seat, d.target, d.by, me) &&
      (p.bundle === undefined || r.bundleId === p.bundle);
  });
  const name = (id: string): string => data.people.person(id)?.name.en ?? id;
  const decide = (d: Draft, v: "sign-off" | "decline", why = ""): void => {
    dispatch({ type: "docread-decide", draftId: d.id, verdict: v,
      by: me, on: dr.on, reason: why });
    if (v === "sign-off" && d.target === "employee-doc" && d.ref !== null) {
      dispatch({ type: "expiry-upload", upload: { rowId: d.ref,
        fileName: state.readings.find((x) => x.id === d.readingId)
          ?.fileName ?? "document.pdf", by: me, role: state.role,
        on: dr.on } });
    }
    toast.show(v === "sign-off" ? t("swRecon.listToastSigned")
      : t("swRecon.listToastDeclined"),
      () => {
        if (v === "sign-off" && d.target === "employee-doc" &&
          d.ref !== null) dispatch({ type: "expiry-unupload", rowId: d.ref });
        dispatch({ type: "docread-undecide", draftId: d.id });
      });
  };
  return (
    <div className={tpl.page}>
      <PageHead title={t("swRecon.listTitle")}
        lede={t("swRecon.listLede")}
        state={drafts.length === 0 ? { word: ui("st.noDrafts") }
          : { word: ui("st.drafts", { n: drafts.length }) }} />
      {allowed.length > 0 && (
        <>
          <div className={s.fieldRow}>
            <label htmlFor="drop-target">{t("swRecon.listDocFor")}</label>
            <select id="drop-target" value={target}
              onChange={(e) => setTarget(e.target.value as Target)}>
              {allowed.map((x) => <option key={x} value={x}>
                {TARGET_WORD[x]}</option>)}
            </select>
          </div>
          <DropDocument key={target} target={target} />
        </>)}
      {open.length > 0 && (
        <>
          <Card pad="md">
            <SectionHeader level={2}
              title={t("swRecon.listToCheck", { n: open.length })} />
            <ul className={s.rows}>
              {open.map((r) => <ReadingRow key={r.id} r={r}
                who={name(r.by)} />)}
            </ul>
          </Card>
        </>)}
      <Card pad="md">
        <SectionHeader level={2} title={t("swRecon.listDrafts",
          { n: drafts.length })} />
        {drafts.length === 0 && <Empty compact
          title={t("swW2D.listNoDraftsTitle")}
          why={t("swW2D.listNoDraftsWhy")} />}
        <ul className={s.rows}>
          {drafts.map((d) => {
            const mine = d.by === me;
            const may = canSignOff(seat, d.target) && !mine;
            const matched = d.ref !== null || (d.target !== "fine" &&
              d.target !== "employee-doc");
            return (
              <li key={d.id} className={s.row}>
                <div className={s.rowMain}>
                  <strong>{TARGET_WORD[d.target]}</strong>
                  <span>{summary(d, canSee)}</span>
                  <span className={s.muted}>{t("swRecon.listAttachedBy",
                    { who: name(d.by), on: dayText(d.on) })}{" "}
                    <a href={`#/docread/r/${d.readingId}`}>
                      {t("swRecon.listOpenReading")}</a></span>
                  {d.target === "fine" && d.state === "draft" && (
                    <span className={s.muted}>{fineNote(d,
                      data.fleet.fines, canSee, t)}</span>)}
                  {d.target === "employee-doc" && d.state === "draft" && (
                    <span className={s.muted}>{d.ref !== null
                      ? t("swRecon.listProposesDate",
                        { date: d.values.idExpires ?? "" })
                      : t("swRecon.listNoPaper")}</span>)}
                  {d.target === "payable" && d.state === "signed-off" && (
                    <span className={s.muted}>
                      {t("swRecon.listReadyBooking")}{" "}
                      <a href="#/payables/bills">{t("swRecon.listOpenBills")}
                      </a></span>)}
                  {d.reason !== "" && d.state !== "declined" && (
                    <span>{d.reason}</span>)}
                  <DeclineReason reason={d.state === "declined" &&
                    d.reason !== "" ? d.reason : null} />
                </div>
                <StatusChip tone={STATE_TONE[d.state]}>
                  {t(STATE_KEY[d.state])}</StatusChip>
                <div className={s.rowActions}>
                  {d.state === "draft" && may && (
                    <>
                      {matched && <button type="button"
                        className={`${b.btn} ${b.primary}`}
                        onClick={() => decide(d, "sign-off")}>
                        {t("swRecon.listSignOff")}</button>}
                      <DeclineControl label={t("swRecon.listDecline")}
                        title={t("swRecon.listDecline")}
                        submitLabel={t("swRecon.listDecline")}
                        className={`${b.btn} ${b.quiet}`}
                        onDecline={(why) => decide(d, "decline", why)} />
                    </>)}
                  {d.state === "draft" && !may && (
                    <span className={s.muted}>{mine
                      ? d.target === "expense" ? t("swRecon.listSendExpenses")
                        : t("swRecon.listWaitingOther")
                      : t("swRecon.listNotYours")}</span>)}
                  {d.state === "draft" && mine && (
                    <button type="button" className={`${b.btn} ${b.quiet}`}
                      onClick={() => dispatch({ type: "docread-unprepare",
                        draftId: d.id })}>
                      {t("swRecon.listTakeBack")}</button>)}
                  {(d.state === "signed-off" || d.state === "declined") &&
                    d.decidedBy === me && (
                    <button type="button" className={`${b.btn} ${b.quiet}`}
                      onClick={() => {
                        if (d.state === "signed-off" && d.ref !== null &&
                          d.target === "employee-doc") {
                          dispatch({ type: "expiry-unupload", rowId: d.ref });
                        }
                        dispatch({ type: "docread-undecide",
                          draftId: d.id });
                      }}>{t("swRecon.listTakeBackDecision")}</button>)}
                  {d.state === "handed-over" && d.target === "expense" && (
                    <a href="#/me/expenses">
                      {t("swRecon.listOpenExpenses")}</a>)}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}

function fineNote(d: Draft, fines: readonly { id: string;
  amount: bigint }[], canSee: boolean, t: T): string {
  const f = fines.find((x) => x.id === d.ref);
  if (f === undefined) return t("swRecon.fineNone");
  if (!canSee) return t("swRecon.fineMasked");
  const on = parseFils(d.values.amount ?? "");
  return t("swRecon.fineMatch", { notice: d.values.amount ?? "",
    filed: showFils(f.amount), verdict: on === f.amount
      ? t("swRecon.fineAgree") : t("swRecon.fineDiffer") });
}

function ReadingRow(p: { r: Reading; who: string }) {
  const { t } = useLocale();
  const r = p.r;
  return (
    <li className={s.row}>
      <div className={s.rowMain}>
        <a href={`#/docread/r/${r.id}`}><strong>{r.fileName}</strong></a>
        <span className={s.muted}>{t("swRecon.readingFor", {
          what: r.result.ok ? t("swRecon.readingAs",
            { cls: CLASS_WORD[r.result.docClass] }) : r.result.message,
          target: TARGET_WORD[r.target], who: p.who })}</span>
      </div>
      <StatusChip tone="info">{t("swRecon.readingCheck")}</StatusChip>
      <div className={s.rowActions}>
        <a href={`#/docread/r/${r.id}`}>{t("swRecon.readingReview")}</a>
      </div>
    </li>
  );
}
