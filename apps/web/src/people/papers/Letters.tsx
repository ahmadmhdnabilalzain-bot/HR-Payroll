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
import { signTab } from "../esign/Sign";
import { AskRecord } from "../../asks/AskRecord";
import { askById } from "../../asks/model";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import type { T } from "../../i18n/t";
import { letterPdf } from "./letter-pdf";

const LIST = hrefOf("people", "papers", "letters");

/** One message with the amount drawn by a component in its place. */
const MARK = "\uE000";
const withMoney = (text: string, node: ReactNode): ReactNode => {
  const [head = "", tail = ""] = text.split(MARK);
  return <>{head}{node}{tail}</>;
};

/** P33: letters and salary certificates, and asking for one. */
export function Letters() {
  const p = usePapers();
  const { t } = useLocale();
  const rows = letterRows(p.data, p.state);
  const gm = p.data.people.personas().gmId;
  const me = personFor(p.data, p.state.role);
  const person = p.data.people.person(me);
  /** Sign off a catalogue letter's waiting step from the list. */
  const signNext = (id: string): void => {
    const a = askById(p.state, id);
    const at = a?.progress.current;
    if (a === null || at == null || at.personId !== me) return;
    p.dispatch({ type: "ask-mark", mark: { askId: id, order: at.order,
      verdict: "signed", by: me, name: person?.name.en ?? me,
      title: person?.role.en ?? "", role: p.state.role,
      on: p.data.signing.asOf, comment: null } });
    p.toast.show(t("swRequests.letSignedOff"), () =>
      p.dispatch({ type: "ask-unmark", askId: id }));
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
        rowActions={(l) => l.askId !== null ? (
          <RowDecision open={l.status === "pending"}
            mine={personFor(p.data, p.state.role) === l.signerId}
            waitingFor={p.nameOf(l.signerId)}
            yes={{ label: t("swRequests.letSignOff"),
              run: () => signNext(l.askId!) }} />
        ) : (
          <RowDecision open={l.status === "pending"}
            mine={p.state.role === "gm"} waitingFor={p.nameOf(gm)}
            yes={{ label: t("swRequests.letSignIssue"),
              run: () => p.record(l.id, "issued",
                t("swRequests.letIssuedMsg"), l.step) }} />
        )}
        segments={[
          { id: "todo", label: t("swRequests.segToDo"),
            match: letterIsOpen },
          { id: "issued", label: t("swRequests.letSegIssued"),
            match: (l) =>
            l.status === "issued" },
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
      ? t("swRequests.letHistSignedIssued")
      : VERB[l.status] ?? word, l.step), tone });
  } else if (l.status === "issued") {
    out.push({ text: t("swRequests.letHistIssued"), tone: "ok" });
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
  return (
    <PaperDesk pdf={() => letterPdf(p, l)}
      {...(l.status === "issued" ? {}
        : { label: t("swRequests.letDownloadDraft") })}>
    <Paper label={t("swRequests.letColLetter")} company={company}
      title={LETTER_KIND[l.kind]}
      reference={l.reference} date={p.when(l.step?.on ?? l.requestedOn)}
      {...(l.status === "issued" ? { stamp: t("tpl.paperSignedOff") } : {})}
      sign={l.status === "issued" && l.step !== null
        ? p.byLine(t("swRequests.letSigned"), l.step)
        : l.status === "issued" ? t("swRequests.letHistSignedIssued")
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
  const mayIssue = p.state.role === "gm";
  const act = (status: string, msg: string): void =>
    p.record(l.id, status, msg, l.step);
  const actions = l.status === "draft" ? (
    <button type="button" className={`${b.btn} ${b.primary}`}
      onClick={() => act("pending", t("swRequests.letSentMsg"))}>
      {t("swRequests.letSendSignature")}</button>
  ) : l.status === "pending" ? (mayIssue ? (
    <>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => act("issued", t("swRequests.letIssuedMsg"))}>
        {t("swRequests.letSignIssue")}</button>
      <button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => act("withdrawn",
          t("swRequests.letWithdrawnMsg"))}>
        {t("swRequests.letWithdraw")}</button>
    </>
  ) : (
    <>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => switchRole("gm")}>{switchLabel(p.data, "gm")}</button>
      <button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => act("withdrawn",
          t("swRequests.letWithdrawnMsg"))}>
        {t("swRequests.letWithdraw")}</button>
    </>
  )) : l.status === "issued" ? null : l.step !== null ? (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      onClick={() => p.dispatch({ type: "paper-undo", id: l.id })}>
      {t("swRequests.btnReopen")}</button>
  ) : null;
  return (
    <RecordTabs title={LETTER_KIND[l.kind]}
      back={{ label: t("swRequests.letTitle"), href: LIST }}
      lede={`${p.nameOf(l.employeeId)}, ` +
      p.roleOf(l.employeeId)}
    stats={[{ label: t("swRequests.colStatus"), value: word },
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
