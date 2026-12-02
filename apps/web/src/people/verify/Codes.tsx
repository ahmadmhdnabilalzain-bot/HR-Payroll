import type { T } from "../../i18n/t";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { FilterList, KeyValues, RecordTabs } from "../../ui/templates";
import { Card, StatusChip } from "../../ui/kit";
import { QrCode } from "../../ui/QrCode";
import { History, type HistoryItem } from "../papers/History";
import { NotFound } from "../papers/Outside";
import { personFor } from "../../demo/time-off";
import { type PdfDoc } from "../../pdf";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { KIT_TONE, checkUrl, codeRows, whenOf, type CodeRow }
  from "./model";
import { PersonLine } from "./Person";
import v from "./verify.module.css";
import { STATUS_TONE, V } from "./words";

const LIST = hrefOf("people", "verify", "letters");

/** P34: every letter that carries a code, and its state. */
export function Codes() {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const rows = codeRows(data, state);
  const nameOf = (id: string): string =>
    data.people.person(id)?.name[lang] ?? id;
  return (
    <FilterList title={V.codesTitle} lede={V.codesLede} rows={rows}
      rowKey={(l) => l.id}
      searchText={(l) => `${l.display.kind} ${nameOf(l.employeeId)} ${
        l.code}`}
      rowHref={(l) => hrefOf("people", "verify", "letters", l.id)}
      segments={[
        { id: "all", label: V.all, match: () => true },
        { id: "valid", label: V.valid, match: (l) => l.status === "valid" },
        { id: "withdrawn", label: V.withdrawn, match: (l) =>
          l.status === "withdrawn" },
      ]}
      columns={[
        { key: "k", label: V.letter, render: (l) => (
          <PersonLine id={l.employeeId} name={nameOf(l.employeeId)}
            main={l.display.kind} sub={nameOf(l.employeeId)} />) },
        { key: "c", label: V.code, render: (l) => (
          <a className={`${v.code} ${v.codeLink}`}
            href={hrefOf("people", "verify", "letters", l.id)}>{l.code}</a>) },
        { key: "i", label: V.issued,
          render: (l) => whenOf(l.issuedOn.iso, lang) },
        { key: "s", label: V.status, render: (l) => (
          <StatusChip tone={KIT_TONE[STATUS_TONE[l.status]]}>
            {l.display.status}</StatusChip>) },
      ]}
      empty={V.codesEmpty}
      pdf={(shown): PdfDoc => ({ kind: "list", title: V.codesTitle,
        subtitle: V.codesLede, sections: [{ table: { columns: [V.letter,
          "Person", V.code, V.issued, V.status], rows: shown.map((l) => [
          l.display.kind, nameOf(l.employeeId), l.code,
          whenOf(l.issuedOn.iso, lang), l.display.status]) } }] })}
      actions={(
        <a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("people", "verify", "check")}>{V.checkOpen}</a>
      )} />
  );
}

/** One code: what a bank sees, the details, and withdrawing it. */
export function CodeRecord(props: { id: string }) {
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const toast = useToast();
  const l = codeRows(data, state).find((x) => x.id === props.id);
  if (l === undefined) {
    return <NotFound what="letter" back={V.back} href={LIST} />;
  }
  const nameOf = (id: string): string =>
    data.people.person(id)?.name[lang] ?? id;
  const roleOf = (id: string): string =>
    data.people.person(id)?.role[lang] ?? "";
  const me = personFor(data, state.role);
  const withdraw = (): void => {
    dispatch({ type: "verify-withdraw", id: l.id, who: { by: me,
      role: state.role, on: data.verify.asOf } });
    toast.show(V.withdrawn1, () =>
      dispatch({ type: "verify-restore", id: l.id }));
  };
  const restore = (): void => {
    const prev = l.step;
    dispatch({ type: "verify-restore", id: l.id });
    toast.show(V.restored1, prev === null ? undefined : () =>
      dispatch({ type: "verify-withdraw", id: l.id, who: prev }));
  };
  // A sample withdrawal (no step) has nothing to restore.
  const pdf = (): PdfDoc => ({ kind: "statement",
    title: `${l.display.kind}: ${l.status === "valid" ? V.validTitle
      : V.withdrawnTitle}`, subtitle: `${nameOf(l.employeeId)}, ` +
      roleOf(l.employeeId), verification: l.code,
    sections: [{ kvs: [[V.code, l.code], [V.status, l.display.status],
      [V.issued, whenOf(l.issuedOn.iso, lang)], ["Issued by", l.issuedBy]],
    paragraphs: [l.statement, V.previewHelp] }] });
  const actions = (
    <>
      {l.status === "valid" ? (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={withdraw}>{V.withdraw}</button>
      ) : l.step !== null ? (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={restore}>{V.restore}</button>
      ) : null}
      <DownloadDoc doc={pdf} menu={false} />
    </>
  );
  return (
    <RecordTabs title={l.display.kind} back={{ label: V.back, href: LIST }}
      lede={`${nameOf(l.employeeId)}, ${roleOf(l.employeeId)}`}
      stats={[{ label: V.code, value: l.code },
        { label: V.status, value: l.display.status },
        { label: V.issued, value: whenOf(l.issuedOn.iso, lang) }]}
      actions={actions}
      tabs={[
        { id: "bank", label: V.preview, render: () => (
          <Card pad="lg" informational>
            <Card pad="md" informational variant="tinted"
              tone={l.status === "valid" ? "positive" : "neutral"}
              className={v.result}>
              <h2>{l.status === "valid" ? V.validTitle
                : V.withdrawnTitle}</h2>
              <p>{l.statement}</p>
            </Card>
            <QrCode value={checkUrl(l.code)} caption={t("tpl.verifyQr")} />
            <p className={v.note}>{V.previewHelp}</p>
          </Card>) },
        { id: "details", label: V.details, render: () => (
          <KeyValues items={[
            { label: t("swPeopleRest.waitColPerson"),
              value: <a href={hrefOf("people",
              l.employeeId)}>{nameOf(l.employeeId)}</a> },
            { label: t("swPeopleRest.verIssuedBy"), value: l.issuedBy },
            { label: V.code, value: l.code },
          ]} />) },
        { id: "history", label: V.history, render: () => (
          <Card pad="md">
            <History items={historyOf(l, lang, nameOf, roleOf, t)} />
          </Card>) },
      ]} />
  );
}

function historyOf(l: CodeRow, lang: "en" | "ar",
  nameOf: (id: string) => string, roleOf: (id: string) => string,
  t: T): HistoryItem[] {
  const out: HistoryItem[] = [{ text: t("swPeopleRest.verIssuedWith"),
    when: whenOf(l.issuedOn.iso, lang), tone: "ok" }];
  if (l.status === "withdrawn") {
    out.push({ text: l.step === null ? t("swPeopleRest.verCodeWithdrawn")
      : t("swPeopleRest.verCodeWithdrawnBy", { name: nameOf(l.step.by),
        role: roleOf(l.step.by) }),
    when: l.withdrawnOn === null ? "" : whenOf(l.withdrawnOn.iso, lang),
    tone: "quiet" });
  }
  return out;
}
