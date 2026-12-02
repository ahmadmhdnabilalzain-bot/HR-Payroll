import { useState } from "react";
import type { Approval } from "../../demo/data/types";
import { reasonOf } from "../../demo/decline-reason";
import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey, T } from "../../i18n/t";
import b from "../../ui/button.module.css";
import { DeclineReason } from "../../ui/decline/DeclineReason";
import { Money } from "../../ui/Money";
import {
  ApprovalForm,
  FilterList,
  KeyValues,
  RecordTabs,
} from "../../ui/templates";
import { History, type HistoryItem } from "../papers/History";
import { NotFound } from "../papers/Outside";
import { Stack, Status } from "../papers/Status";
import s from "./requests.module.css";
import { useRequests, type Requests } from "./useRequests";
import { ROLE_WORD, type Tone } from "./words";

const LIST = hrefOf("people", "requests", "splits");

type Word = "waiting" | "signed" | "declined";
const WORDS: Record<Word, [MessageKey, Tone]> = {
  waiting: ["swRequests.spWordWaiting", "warn"],
  signed: ["swRequests.spWordSigned", "ok"],
  declined: ["swRequests.spWordDeclined", "quiet"],
};

const wordOf = (p: Requests, a: Approval): Word => {
  const v = p.state.decided[a.id];
  return v === undefined ? "waiting" : v === "approve" ? "signed"
    : "declined";
};

/** Who could be the second checker: senior, and not already on it. */
function candidates(p: Requests, a: Approval) {
  return p.data.people.people().filter((x) => x.status !== "left" &&
    x.grade >= 6 && x.id !== a.makerId && x.id !== a.checkerId &&
    x.id !== a.employeeId).sort((m, n) => n.grade - m.grade ||
    m.name.en.localeCompare(n.name.en)).slice(0, 6);
}

/** H11: send a decided approval back to waiting, or add a second checker. */
export function Splits() {
  const p = useRequests();
  const { t } = useLocale();
  const rows = p.data.approvalsInbox();
  return (
    <FilterList title={t("swRequests.spTitle")}
      lede={t("swRequests.spLede")}
      rows={rows} rowKey={(a) => a.id}
      searchText={(a) => a.title[p.lang]}
      rowHref={(a) => hrefOf("people", "requests", "splits", a.id)}
      segments={[
        { id: "all", label: t("swRequests.segAll"), match: () => true },
        { id: "waiting", label: t("swRequests.segWaiting"),
          match: (a) => wordOf(p, a) === "waiting" },
        { id: "changed", label: t("swRequests.spSegChanged"), match: (a) =>
          p.state.apprResets[a.id] !== undefined ||
          p.state.apprSplits[a.id] !== undefined },
      ]}
      columns={[
        { key: "t", label: t("swRequests.spColItem"), render: (a) => (
          <Stack main={a.title[p.lang]} sub={a.employeeId === null
            ? t("swRequests.wordCompany") : p.nameOf(a.employeeId)} />) },
        { key: "a", label: t("swRequests.colAmount"), end: true, render: (a) =>
          a.amountFils === null ? "" : (
            <Money value={a.amountFils} size="sm" />) },
        { key: "c", label: t("swRequests.wordChecker"), render: (a) => {
          const sp = p.state.apprSplits[a.id];
          return sp?.secondId == null ? p.nameOf(a.checkerId)
            : t("swRequests.spAnd", { first: p.nameOf(a.checkerId),
              second: p.nameOf(sp.secondId) });
        } },
        { key: "s", label: t("swRequests.colStatus"), render: (a) => {
          const [word, tone] = WORDS[wordOf(p, a)];
          return <Status word={t(word)} tone={tone} />;
        } },
      ]}
      empty={t("swRequests.spEmpty")} />
  );
}

function historyOf(p: Requests, a: Approval, t: T): HistoryItem[] {
  const out: HistoryItem[] = [{ text: t("swRequests.spHistSent",
    { name: p.nameOf(a.makerId) }),
    when: p.when(a.requestedOn), tone: "info" }];
  const sp = p.state.apprSplits[a.id];
  if (sp?.secondId != null) {
    out.push({ text: t(sp.reason === "" ? "swRequests.spHistSecond"
      : "swRequests.spHistSecondWhy", { name: p.nameOf(sp.secondId),
      by: p.nameOf(sp.by), role: ROLE_WORD[sp.role],
      reason: sp.reason }),
    when: p.when(sp.on), tone: "info" });
  }
  const rs = p.state.apprResets[a.id];
  if (rs !== undefined) {
    out.push({ text: t(rs.reason === "" ? "swRequests.spHistReset"
      : "swRequests.spHistResetWhy", { by: p.nameOf(rs.by),
      role: ROLE_WORD[rs.role], reason: rs.reason }),
      when: p.when(rs.on), tone: "warn" });
  }
  return out;
}

export function SplitRecord(props: { id: string }) {
  const p = useRequests();
  const { t } = useLocale();
  const [asking, setAsking] = useState<"split" | "reset" | null>(null);
  const a = p.data.approvalsInbox().find((x) => x.id === props.id);
  if (a === undefined) {
    return <NotFound what="item" back={t("swRequests.spBack")}
      href={LIST} />;
  }
  const word = wordOf(p, a);
  const verdict = p.state.decided[a.id];
  const split = p.state.apprSplits[a.id];
  const stamp = (reason: string, secondId: string | null) => ({
    by: p.me, role: p.state.role, on: p.data.requests.asOf, reason,
    secondId });
  const people = candidates(p, a);
  return (
    <>
      <RecordTabs person={a.employeeId}
        title={a.title[p.lang]} lede={a.employeeId === null
        ? t("swRequests.wordCompany") : p.nameOf(a.employeeId)}
      back={{ label: t("swRequests.spBack"), href: LIST }}
      stats={[{ label: t("swRequests.colStatus"),
        value: t(WORDS[word][0]) },
        { label: t("swRequests.spColSent"), value: p.when(a.requestedOn) },
        { label: t("swRequests.wordChecker"), value: split?.secondId == null
          ? p.nameOf(a.checkerId) : `${p.nameOf(a.checkerId)} and ` +
            p.nameOf(split.secondId) }]}
      actions={word !== "waiting" ? (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => setAsking("reset")}>
          {t("swRequests.spSendBack")}</button>
      ) : split === undefined ? (
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => setAsking("split")}>
          {t("swRequests.spAddSecond")}</button>
      ) : (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => {
            p.dispatch({ type: "appr-split-undo", id: a.id });
            p.toast.show(t("swRequests.spRemovedMsg"));
          }}>{t("swRequests.spRemoveSecond")}</button>
      )}
      tabs={[
        { id: "item", label: t("swRequests.spColItem"), render: () => (
          <div className={s.block}>
            <KeyValues items={[
              { label: t("swRequests.wordPrepBy"),
                value: p.nameOf(a.makerId) },
              { label: t("swRequests.wordChecker"),
                value: p.nameOf(a.checkerId) },
              ...(a.amountFils === null ? [] : [{
                label: t("swRequests.colAmount"),
                value: <Money value={a.amountFils} /> }]),
            ]} />
            <p className={s.small}>{t("swRequests.spNote")}</p>
            <DeclineReason className={s.small} reason={reasonOf(
              p.state.declineReasons, a.id)} />
          </div>) },
        { id: "history", label: t("swRequests.tabHistory"),
          render: () => <History items={historyOf(p, a, t)} /> },
      ]} />
      <ApprovalForm key={`${asking ?? "none"}-${String(p.state.nextReq)}`}
        open={asking === "reset"}
        title={t("swRequests.spSendBack")} maker={p.nameOf(p.me)}
        checker={p.nameOf(a.checkerId)}
        submitLabel={t("swRequests.spSubmitBack")}
        onClose={() => setAsking(null)}
        fields={[{ key: "reason", label: t("swRequests.colWhy"),
          kind: "textarea", required: true,
          help: t("swRequests.spWhyHelp") }]}
        onSubmit={(v) => {
          const old = verdict;
          const oldWhy = reasonOf(p.state.declineReasons, a.id);
          p.dispatch({ type: "undecide", id: a.id });
          p.dispatch({ type: "appr-reset", id: a.id,
            stamp: stamp(v["reason"] ?? "", null) });
          p.toast.show(t("swRequests.spSentBackMsg"), () => {
            p.dispatch({ type: "appr-reset-undo", id: a.id });
            // A decline comes back with the reason it was given with.
            if (old === "approve") {
              p.dispatch({ type: "decide", id: a.id, verdict: "approve" });
            } else if (old === "decline" && oldWhy !== null) {
              p.dispatch({ type: "decide", id: a.id, verdict: "decline",
                reason: oldWhy });
            }
          });
          return null;
        }} />
      <ApprovalForm key={`s-${asking ?? "none"}`} open={asking === "split"}
        title={t("swRequests.spAddSecond")} maker={p.nameOf(p.me)}
        checker={p.nameOf(a.checkerId)}
        submitLabel={t("swRequests.spSubmitAdd")}
        onClose={() => setAsking(null)}
        fields={[
          { key: "second", label: t("swRequests.spFieldSecond"),
            kind: "select",
            required: true, options: people.map((x) => ({ value: x.id,
              label: `${x.name[p.lang]}, ${x.role[p.lang]}` })),
            initial: people[0]?.id ?? "" },
          { key: "reason", label: t("swRequests.colWhy"),
            kind: "textarea" },
        ]}
        onSubmit={(v) => {
          p.dispatch({ type: "appr-split", id: a.id,
            stamp: stamp(v["reason"] ?? "", v["second"] ?? null) });
          p.toast.show(t("swRequests.spAddedMsg"), () =>
            p.dispatch({ type: "appr-split-undo", id: a.id }));
          return null;
        }} />
    </>
  );
}
