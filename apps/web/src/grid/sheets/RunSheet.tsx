import type { PersonRow } from "../../demo/data/run-types";
import { useDemo } from "../../demo/state";
import { useRunDetail } from "../../demo/useRunDetail";
import { useLocale } from "../../i18n/LocaleProvider";
import { IssuedNote, useFileIssued } from "../../payrun/flow/IssuedNote";
import { amountsHidden } from "../../ui/mask";
import { EditableGrid, type GridCol, type SaveResult } from "../EditableGrid";
import type { Change } from "../model";
import { DensityButton } from "../SheetPage";
import { IBAN_KEY, ibanProblem, plainMoney, saveIbans, undoIbans }
  from "./shared";
import { salaryFile } from "../../tenant/say";

/**
 * The pay run's review as a spreadsheet: every person on the run, net
 * and change against last month beside the bank account. Pay figures
 * are the engine's and read only; the one editable column is a missing
 * or mistyped bank account (HR), through the same check and audit line
 * as the Fix step. Headline totals are not touched here.
 */
export function RunSheet() {
  const { lang, t: tr } = useLocale();
  const { data, state, dispatch, source } = useDemo();
  const d = useRunDetail();
  const typos = new Set(data.badIbanIds());
  const issued = useFileIssued();
  // After the file is issued the account column is read only: a change
  // is a rectification (LEDGER 24az).
  const hr = state.role === "hr" && !issued;
  const fixable = (x: PersonRow): boolean => !x.inFile || typos.has(x.id);
  const cols: GridCol<PersonRow>[] = [
    { key: "name", label: tr("swMisc.runColPerson"), min: 170, grow: 1.4,
      text: (x) => x.name },
    { key: "dept", label: tr("swMisc.runColDepartment"), text: (x) =>
      x.department },
    { key: "prev", label: tr("swMisc.runColLast"), end: true, sensitive: true,
      text: (x) => x.prevNet === null ? "New" : plainMoney(x.prevNet, lang) },
    { key: "net", label: tr("swMisc.runColNet"), end: true, sensitive: true,
      text: (x) => plainMoney(x.net, lang) },
    { key: "change", label: tr("swMisc.runColChange"), end: true, sensitive:
      true,
      text: (x) => x.prevNet === null ? "New" : plainMoney(x.change, lang) },
    { key: "file", label: `In the ${salaryFile()}`,
      text: (x) => x.inFile ? "Yes" : "Held, no bank account" },
    { key: IBAN_KEY, label: tr("swMisc.runColIban"),
      min: 220, grow: 1.4, sensitive: true,
      text: () => "", editable: (x) => hr && fixable(x),
      show: (x, t) => t !== "" ? t : fixable(x)
        ? (x.inFile ? "Mistyped: type it here" : "Missing: type it here")
        : "On file",
      check: (x, t) => ibanProblem(source, state, lang, x.id, t) },
  ];
  const onSave = (changes: Change[]): SaveResult => {
    const ids = saveIbans(dispatch, changes);
    return { ok: true, message: `${ids.length} bank ${ids.length === 1
      ? "account" : "accounts"} saved. The ${salaryFile()} is rebuilt.`,
    undo: () => undoIbans(dispatch, ids) };
  };
  return (
    <>
      <p className="visually-hidden">
        {tr("swMisc.runPeopleCount", { count: d.people.length })}</p>
      {issued && state.role === "hr" && <IssuedNote />}
      <EditableGrid label={tr("swMisc.runReview")} rows={d.people}
        rowId={(x) => x.id} rowName={(x) => x.name} cols={cols}
        masked={amountsHidden(state)} readOnly={state.readOnly}
        onSave={onSave} toolbar={<DensityButton />} />
    </>
  );
}
