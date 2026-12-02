import type { ReactNode } from "react";
import { switchLabel } from "../../demo/sign-in";
import { hrefOf } from "../../demo/route";
import { useSwitchRole } from "../../demo/actions";
import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import {
  FilterList,
  KeyValues,
  Paper,
  PaperDesk,
  RecordTabs,
  RowDecision,
} from "../../ui/templates";
import { History, type HistoryItem } from "./History";
import { letterIsOpen, letterRows, type LetterRow } from "./model";
import { NotFound } from "./Outside";
import s from "./papers.module.css";
import { OpenDocument } from "../../docs/OpenDocument";
import { Stack, Status } from "./Status";
import { usePapers, type Papers } from "./usePapers";
import { LETTER_KIND, LETTER_STATUS, VERB } from "./words";
import { actionsFor, type LetterAction } from "./letter-status";
import { signTab } from "../esign/Sign";
import { AskRecord } from "../../asks/AskRecord";
import { askById } from "../../asks/model";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import type { T } from "../../i18n/t";
import { letterPdf } from "./letter-pdf";
import { DemoOnly } from "../../demo/DemoOnly";

const LIST = hrefOf("people", "papers", "letters");

/** One message with the amount drawn by a component in its place. */
const MARK = "";
const withMoney = (text: string, node: ReactNode): ReactNode => {
  const [head = "", tail = ""] = text.split(MARK);
  return <>{head}{node}{tail}</>;
};

/**
 * P33: letters and salary certificates, and asking for one. HR prepares
 * and issues; the signatory signs (who signs is the signing table's
 * rule). A status is one word on every screen (letter-status.ts).
 */
export function Letters() {
  const p = usePapers();
  const { t } = useLocale();
  const rows = letterRows(p.data, p.state);
  const me = personFor(p.data, p.state.role);
  const hr = p.data.people.personas().hrId;
  const person = p.data.people.person(me);
  const acts = (l: LetterRow): LetterAction[] => actionsFor({
    state: l.status, role: p.state.role, needsSignatory: l.needsSignatory,
    myTurn: l.signerId === me });
  /** The one step this row offers the viewer (the first of its actions). */
  const primary = (l: LetterRow): { label: string; run: () => void }
    | null => {
    const a = acts(l)[0];
    if (a === undefined || a === "remind" || a === "withdraw" ||
      a === "reopen") return null;
    return a === "sign" ? { label: t("swRequests.letSignOff"),
      run: () => sign(l) }
      : a === "send" ? { label: t("swRequests.letSendSignature"),
        run: () => send(l) }
        : { label: t("swRequests.letIssueTo", { name: p.nameOf(
          l.employeeId) }), run: () => issue(l) };
  };
  /** Sign off a catalogue letter's waiting step, or a paper letter. */
  const sign = (l: LetterRow): void => {
    if (l.askId !== null) {
      const a = askById(p.state, l.askId);
      const at = a?.progress.current;
      if (a === null || at == null || at.personId !== me) return;
      p.dispatch({ type: "ask-mark", mark: { askId: l.askId,
        order: at.order, verdict: "signed", by: me,
        name: person?.name.en ?? me, title: person?.role.en ?? "",
        role: p.state.role, on: p.data.signing.asOf, comment: null } });
      p.toast.show(t("swRequests.letSignedOff"), () =>
        p.dispatch({ type: "ask-unmark", askId: l.askId! }));
      return;
    }
    p.record(l.id, "signed", t("swRequests.letSignedOff"), l.step);
  };
  const send = (l: LetterRow): void =>
    p.record(l.id, "pending", t("swRequests.letSentMsg"), l.step);
  const issue = (l: LetterRow): void => {
    if (l.askId !== null) {
      p.dispatch({ type: "ask-mark", mark: { askId: l.askId, order: 0,
        verdict: "issued", by: me, name: person?.name.en ?? me,
        title: person?.role.en ?? "", role: p.state.role,
        on: p.data.signing.asOf, comment: null } });
      p.toast.show(t("swRequests.letIssuedMsg"), () =>
        p.dispatch({ type: "ask-unmark", askId: l.askId! }));
      return;
    }
    p.record(l.id, "issued", t("swRequests.letIssuedMsg"), l.step);
  };
  return (
    <>
      <FilterList title={t("swRequests.letTitle")}
        lede={t("swRequests.letLede")}
        rows={rows} rowKey={(l) => l.id}
        searchText={(l) => `${LETTER_KIND[l.kind]} ${p.nameOf(l.employeeId)}
          ${l.purpose}`}
        rowHref={(l) => hrefOf("people", "papers", "letters", l.id)}
        avatar={(l) => ({ id: l.employeeId, name: p.nameOf(l.employeeId) })}
        rowActions={(l) => {
          const go = primary(l);
          const waiting = l.status === "for-signature" ? l.signerId : hr;
          return (
            <RowDecision open={letterIsOpen(l)} mine={go !== null}
              waitingFor={p.nameOf(waiting)}
              yes={{ label: go?.label ?? "", run: () => go?.run() }} />
          );
        }}
        segments={[
          { id: "todo", label: t("swRequests.segToDo"),
            match: letterIsOpen },
          { id: "issued", label: t("swRequests.letSegIssued"),
            match: (l) => l.status === "issued" },
          { id: "all", label: t("swRequests.segAll"),
            match: () => true },
        ]}
        columns={[
          { key: "k", label: t("swRequests.letColLetter"),
            render: (l) => (
            <Stack main={<OpenDocument kind="letter" subject={l.id}>
              {LETTER_KIND[l.kind]}</OpenDocument>}
              sub={p.nameOf(l.employeeId)} />) },
          { key: "f", label: t("swRequests.colPurpose"),
            render: (l) => l.purpose },
          { key: "r", label: t("swRequests.letColRequested"),
            render: (l) => p.when(l.requestedOn) },
          { key: "s", label: t("swRequests.colStatus"), render: (l) => {
            const [word, tone] = LETTER_STATUS[l.status];
            return <Status word={word} tone={tone} />;
          } },
        ]}
        empty={t("swRequests.letEmpty")}
        actions={(
          <a className={`${b.btn} ${b.primary}`}
            href={hrefOf("me", "ask")}>
            {t("swRequests.letOpenCatalogue")}</a>
        )} />
    </>
  );
}

function historyOf(p: Papers, l: LetterRow, t: T): HistoryItem[] {
  const out: HistoryItem[] = [{ text: t("swRequests.letHistRequested"),
    when: p.when(l.requestedOn), tone: "info" }];
  if (l.step !== null) {
    const [word, tone] = LETTER_STATUS[l.status];
    out.push({ text: p.byLine(l.status === "issued"
      ? t("swRequests.letHistIssuedBy")
      : VERB[l.status] ?? word, l.step), tone });
  }
  return out;
}

/** The letter as it would be handed over, drawn as a page. */
function LetterPage(props: { p: Papers; l: LetterRow }) {
  const { p, l } = props;
  const { t } = useLocale();
  const e = p.data.people.person(l.employeeId);
  const joined = e === null ? "" : p.when(e.joinedOn);
  const company = p.data.companyName[p.lang];
  const issued = l.status === "issued";
  return (
    <PaperDesk pdf={() => letterPdf(p, l)}
      {...(issued ? {} : { label: t("swRequests.letDownloadDraft") })}>
    <Paper label={t("swRequests.letColLetter")} company={company}
      title={LETTER_KIND[l.kind]}
      reference={l.reference}
      date={p.when(l.issuedOn ?? l.requestedOn)}
      {...(issued ? { stamp: t("tpl.paperSignedOff") } : {})}
      sign={issued && l.step !== null
        ? p.byLine(t("swRequests.letSigned"), l.step)
        : l.status === "signed" && l.step !== null
          ? p.byLine(t("swRequests.letSigned"), l.step)
          : t("swRequests.letToBeSigned", { name: p.nameOf(l.signerId),
            role: p.roleOf(l.signerId) })}>
      <p>{l.addressee}</p>
      {l.kind === "salary-certificate" && l.monthlySalary !== null ? (
        <p>{withMoney(t("swRequests.letBodySalary", { salary: MARK,
          name: p.nameOf(l.employeeId), role: p.roleOf(l.employeeId),
          company, joined, purpose: l.purpose }),
        <Money value={l.monthlySalary} tween={false} />)}</p>
      ) : l.kind === "noc" ? (
        <p>{t("swRequests.letBodyNoc", { company,
          name: p.nameOf(l.employeeId), role: p.roleOf(l.employeeId),
          purpose: l.purpose })}</p>
      ) : (
        <p>{t("swRequests.letBodyEmployment", { company, joined,
          name: p.nameOf(l.employeeId), role: p.roleOf(l.employeeId),
          purpose: l.purpose })}</p>
      )}
    </Paper>
    </PaperDesk>
  );
}

/** One letter: the text, who signs, and the signing. */
export function LetterRecord(props: { id: string }) {
  const p = usePapers();
  const { t } = useLocale();
  const switchRole = useSwitchRole();
  const l = letterRows(p.data, p.state).find((x) => x.id === props.id);
  if (l?.askId != null) {
    return <AskRecord id={l.askId} back={{ label: t("swRequests.letTitle"),
      href: LIST }} />;
  }
  if (l === undefined) {
    return <NotFound what="letter" back={t("swRequests.letTitle")}
      href={LIST} />;
  }
  const [word] = LETTER_STATUS[l.status];
  const me = personFor(p.data, p.state.role);
  const hr = p.data.people.personas().hrId;
  const act = (status: string, msg: string): void =>
    p.record(l.id, status, msg, l.step);
  const remind = (): void => {
    p.dispatch({ type: "paper-remind", id: l.id, by: me,
      role: p.state.role, on: p.data.signing.asOf });
    p.toast.show(t("swRequests.letRemindedMsg"));
  };
  const button = (a: LetterAction): ReactNode => {
    if (a === "send") return (
      <button key={a} type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => act("pending", t("swRequests.letSentMsg"))}>
        {t("swRequests.letSendSignature")}</button>);
    if (a === "issue") return (
      <button key={a} type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => act("issued", t("swRequests.letIssuedMsg"))}>
        {t("swRequests.letIssueTo", { name: p.nameOf(l.employeeId) })}
      </button>);
    if (a === "sign") return (
      <button key={a} type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => act("signed", t("swRequests.letSignedOff"))}>
        {t("swRequests.letSignOff")}</button>);
    if (a === "remind") return (
      <button key={a} type="button" className={`${b.btn} ${b.secondary}`}
        onClick={remind}>{t("swRequests.letRemind")}</button>);
    if (a === "withdraw") return (
      <button key={a} type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => act("withdrawn", t("swRequests.letWithdrawnMsg"))}>
        {t("swRequests.letWithdraw")}</button>);
    return (
      <button key={a} type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => p.dispatch({ type: "paper-undo", id: l.id })}>
        {t("swRequests.btnReopen")}</button>);
  };
  const todo = actionsFor({ state: l.status, role: p.state.role,
    needsSignatory: l.needsSignatory, myTurn: l.signerId === me });
  // A letter waiting for signature offers the signer's seat to anyone
  // who is not the signer (HR included), as before.
  const others = l.status === "for-signature" && !todo.includes("sign");
  const actions = (
    <>
      {todo.map(button)}
      {others && (
        <DemoOnly><button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => switchRole("gm")}>
          {switchLabel(p.data, "gm")}</button></DemoOnly>
      )}
    </>
  );
  const waiting = l.status === "for-signature" || l.status === "signed"
    ? p.nameOf(l.status === "for-signature" ? l.signerId : hr) : null;
  return (
    <RecordTabs title={LETTER_KIND[l.kind]}
      back={{ label: t("swRequests.letTitle"), href: LIST }}
      lede={`${p.nameOf(l.employeeId)}, ` +
      p.roleOf(l.employeeId)}
    stats={[{ label: t("swRequests.colStatus"), value: word },
      ...(waiting === null ? [] : [{ label: t("swRequests.letStatWaiting"),
        value: waiting }]),
      { label: t("swRequests.letColRequested"),
        value: p.when(l.requestedOn) },
      l.monthlySalary !== null && l.kind === "salary-certificate"
        ? { label: t("swRequests.letStatMonthly"), value:
          <Money value={l.monthlySalary} size="md" /> }
        : { label: t("swRequests.letStatAddressed"),
          value: l.addressee }]}
    actions={actions}
    tabs={[
      { id: "letter", label: t("swRequests.letColLetter"),
        render: () => <LetterPage p={p} l={l} /> },
      { id: "details", label: t("swRequests.tabDetails"), render: () => (
        <KeyValues items={[
          { label: t("swRequests.colPerson"), value: <a className={s.link}
            href={hrefOf("people", l.employeeId)}>
            {p.nameOf(l.employeeId)}</a> },
          { label: t("swRequests.colPurpose"), value: l.purpose },
          { label: t("swRequests.letKvSignedBy"),
            value: `${p.nameOf(l.signerId)}, ` +
            p.roleOf(l.signerId) },
          { label: t("swRequests.letKvReference"),
            value: l.reference },
        ]} />) },
      { id: "history", label: t("swRequests.tabHistory"),
        render: () => <History items={historyOf(p, l, t)} /> },
      signTab(`letter:${l.id}`),
    ]} />
  );
}
