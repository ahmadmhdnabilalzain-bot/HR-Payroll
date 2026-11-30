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
import { letterPdf } from "./letter-pdf";

const LIST = hrefOf("people", "papers", "letters");

/** P33: letters and salary certificates, and asking for one. */
export function Letters() {
  const p = usePapers();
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
    p.toast.show("Signed off.", () => p.dispatch({ type: "ask-unmark",
      askId: id }));
  };
  return (
    <>
      <FilterList title="Letters"
        lede="Every letter staff asked for. Each follows its chain in
          Who signs what: the HR manager, and for some the General
          manager after her."
        rows={rows} rowKey={(l) => l.id}
        searchText={(l) => `${LETTER_KIND[l.kind]} ${p.nameOf(l.employeeId)}
          ${l.purpose}`}
        rowHref={(l) => hrefOf("people", "papers", "letters", l.id)}
        avatar={(l) => ({ id: l.employeeId, name: p.nameOf(l.employeeId) })}
        rowActions={(l) => l.askId !== null ? (
          <RowDecision open={l.status === "pending"}
            mine={personFor(p.data, p.state.role) === l.signerId}
            waitingFor={p.nameOf(l.signerId)}
            yes={{ label: "Sign off", run: () => signNext(l.askId!) }} />
        ) : (
          <RowDecision open={l.status === "pending"}
            mine={p.state.role === "gm"} waitingFor={p.nameOf(gm)}
            yes={{ label: "Sign and issue", run: () => p.record(l.id,
              "issued", "Letter signed and issued.", l.step) }} />
        )}
        segments={[
          { id: "todo", label: "To do", match: letterIsOpen },
          { id: "issued", label: "Issued", match: (l) =>
            l.status === "issued" },
          { id: "all", label: "All", match: () => true },
        ]}
        columns={[
          { key: "k", label: "Letter", render: (l) => (
            <Stack main={<OpenDocument kind="letter" subject={l.id}>
              {LETTER_KIND[l.kind]}</OpenDocument>}
              sub={p.nameOf(l.employeeId)} />) },
          { key: "f", label: "For", render: (l) => l.purpose },
          { key: "r", label: "Requested",
            render: (l) => p.when(l.requestedOn) },
          { key: "s", label: "Status", render: (l) => {
            const [word, tone] = LETTER_STATUS[l.status];
            return <Status word={word} tone={tone} />;
          } },
        ]}
        empty="No letters yet. Ask for one with the button above."
        actions={(
          <a className={`${b.btn} ${b.primary}`}
            href={hrefOf("me", "ask")}>Open the request catalogue</a>
        )} />
    </>
  );
}

function historyOf(p: Papers, l: LetterRow): HistoryItem[] {
  const out: HistoryItem[] = [{ text: "Requested",
    when: p.when(l.requestedOn), tone: "info" }];
  if (l.step !== null) {
    const [word, tone] = LETTER_STATUS[l.status];
    out.push({ text: p.byLine(l.status === "issued" ? "Signed and issued"
      : VERB[l.status] ?? word, l.step), tone });
  } else if (l.status === "issued") {
    out.push({ text: "Issued", tone: "ok" });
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
      {...(l.status === "issued" ? {} : { label: "Download draft PDF" })}>
    <Paper label="Letter" company={company} title={LETTER_KIND[l.kind]}
      reference={l.reference} date={p.when(l.step?.on ?? l.requestedOn)}
      {...(l.status === "issued" ? { stamp: t("tpl.paperSignedOff") } : {})}
      sign={l.status === "issued" && l.step !== null
        ? p.byLine("Signed", l.step)
        : l.status === "issued" ? "Signed and issued"
          : `To be signed by ${p.nameOf(l.signerId)}, ` +
            p.roleOf(l.signerId)}>
      <p>{l.addressee}</p>
      {l.kind === "salary-certificate" && l.monthlySalary !== null ? (
        <p>This confirms that {p.nameOf(l.employeeId)},{" "}
          {p.roleOf(l.employeeId)}, has worked for {company} since{" "}
          {joined}, on a monthly salary of{" "}
          <Money value={l.monthlySalary} tween={false} />, as per
          contract. Issued at the employee's request for:{" "}
          {l.purpose}.</p>
      ) : l.kind === "noc" ? (
        <p>{company} has no objection to {p.nameOf(l.employeeId)},{" "}
          {p.roleOf(l.employeeId)}. Purpose: {l.purpose}.</p>
      ) : (
        <p>This confirms that {p.nameOf(l.employeeId)} worked for{" "}
          {company} as {p.roleOf(l.employeeId)}, from {joined}.
          Purpose: {l.purpose}.</p>
      )}
    </Paper>
    </PaperDesk>
  );
}

/** One letter: the text, who signs, and the signing. */
export function LetterRecord(props: { id: string }) {
  const p = usePapers();
  const switchRole = useSwitchRole();
  const l = letterRows(p.data, p.state).find((x) => x.id === props.id);
  if (l?.askId != null) {
    return <AskRecord id={l.askId} back={{ label: "Letters", href: LIST }} />;
  }
  if (l === undefined) {
    return <NotFound what="letter" back="Letters" href={LIST} />;
  }
  const [word] = LETTER_STATUS[l.status];
  const mayIssue = p.state.role === "gm";
  const act = (status: string, msg: string): void =>
    p.record(l.id, status, msg, l.step);
  const actions = l.status === "draft" ? (
    <button type="button" className={`${b.btn} ${b.primary}`}
      onClick={() => act("pending", "Letter sent for signature.")}>
      Send for signature</button>
  ) : l.status === "pending" ? (mayIssue ? (
    <>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => act("issued", "Letter signed and issued.")}>
        Sign and issue</button>
      <button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => act("withdrawn", "Letter withdrawn.")}>
        Withdraw</button>
    </>
  ) : (
    <>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => switchRole("gm")}>{switchLabel(p.data, "gm")}</button>
      <button type="button" className={`${b.btn} ${b.quiet}`}
        onClick={() => act("withdrawn", "Letter withdrawn.")}>
        Withdraw</button>
    </>
  )) : l.status === "issued" ? null : l.step !== null ? (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      onClick={() => p.dispatch({ type: "paper-undo", id: l.id })}>
      Reopen</button>
  ) : null;
  return (
    <RecordTabs title={LETTER_KIND[l.kind]} back={{ label: "Letters",
      href: LIST }} lede={`${p.nameOf(l.employeeId)}, ` +
      p.roleOf(l.employeeId)}
    stats={[{ label: "Status", value: word },
      { label: "Requested", value: p.when(l.requestedOn) },
      l.monthlySalary !== null && l.kind === "salary-certificate"
        ? { label: "Monthly salary", value:
          <Money value={l.monthlySalary} size="md" /> }
        : { label: "Addressed to", value: l.addressee }]}
    actions={actions}
    tabs={[
      { id: "letter", label: "Letter",
        render: () => <LetterPage p={p} l={l} /> },
      { id: "details", label: "Details", render: () => (
        <KeyValues items={[
          { label: "Person", value: <a className={s.link}
            href={hrefOf("people", l.employeeId)}>
            {p.nameOf(l.employeeId)}</a> },
          { label: "For", value: l.purpose },
          { label: "Signed by", value: `${p.nameOf(l.signerId)}, ` +
            p.roleOf(l.signerId) },
          { label: "Reference", value: l.reference },
        ]} />) },
      { id: "history", label: "History",
        render: () => <History items={historyOf(p, l)} /> },
      signTab(`letter:${l.id}`),
    ]} />
  );
}
