import { useMemo } from "react";
import { suggestDate, isIsoDate } from "../../autofix/date";
import { suggestName } from "../../autofix/name";
import type { Person } from "../../demo/data/people-types";
import { openIssues, personOf } from "../../demo/derive";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { amountsHidden } from "../../ui/mask";
import { EditableGrid, type GridCol, type SaveResult } from "../EditableGrid";
import type { Change } from "../model";
import { DensityButton, SheetPage } from "../SheetPage";
import { IssuedNote, useFileIssued } from "../../payrun/flow/IssuedNote";
import { IBAN_KEY, ibanProblem, saveIbans, undoIbans } from "./shared";
import type { ReactNode } from "react";

const DEPT_KEY = "dept";
const ON_KEY = "on";

/**
 * The People directory as a spreadsheet. What can be edited is what an
 * existing action can write: a missing bank account (HR; the same check
 * and the same audit line as the Home form) and a transfer (a new
 * department and a start date, sent to the General manager to sign;
 * nothing moves until then). Everything else is read only.
 */
export function PeopleSheet(p: { rows: Person[]; back: ReactNode }) {
  const { lang } = useLocale();
  const { data, state, dispatch, source } = useDemo();
  const hr = state.role === "hr";
  const issued = useFileIssued();
  const hidden = amountsHidden(state);
  const noPay = state.role === "it";
  const missing = useMemo(() => new Set(openIssues(data, state)
    .filter((i) => i.fixKind === "enter-iban" && i.employeeId !== null)
    .map((i) => i.employeeId!)), [data, state]);
  const depts = data.people.departments().map((d) => d.name.en);
  const waiting = new Set(state.newMoves.map((m) => m.employeeId));
  const movable = (x: Person): boolean => hr && !waiting.has(x.id) &&
    (x.status === "active" || x.status === "probation");
  const today = data.moves.asOf;

  const cols: GridCol<Person>[] = [
    { key: "number", label: "Number", min: 90, grow: 0.6,
      text: (x) => x.number },
    { key: "name", label: "Name", min: 170, grow: 1.4,
      text: (x) => x.name[lang] },
    { key: "role", label: "Role", text: (x) => x.role[lang] },
    { key: "department", label: "Department",
      text: (x) => x.department[lang] },
    { key: "branch", label: "Place", text: (x) => x.branch[lang] },
    { key: DEPT_KEY, label: "Move to department",
      text: () => "", editable: movable,
      show: (x, t) => t !== "" ? t : movable(x) ? "" : waiting.has(x.id)
        ? "Transfer waiting" : "",
      check: (_x, t) => depts.some((d) => d.toLowerCase() ===
        t.trim().toLowerCase()) ? null : { message: "That is not a " +
        "department on the list.", ...fixOf(suggestName(t, depts)) } },
    { key: ON_KEY, label: "Starts on", text: () => "", editable: movable,
      check: (_x, t) => !isIsoDate(t.trim())
        ? { message: "Write the date as year-month-day, like 2026-11-01.",
          ...fixOf(suggestDate(t)) }
        : t.trim() <= today ? { message: "A move must start after " +
          `${today}.` } : null },
    ...(noPay ? [] : [{ key: IBAN_KEY, label: "Bank account (IBAN)",
      min: 210, grow: 1.4, sensitive: true,
      text: (x: Person) => missing.has(x.id) ? "" : x.ibanMasked ?? "",
      editable: (x: Person) => hr && !issued && missing.has(x.id),
      show: (x: Person, t: string) => t !== "" ? t : missing.has(x.id)
        ? "Missing: type it here" : "",
      check: (x: Person, t: string) => ibanProblem(source, state, lang,
        x.id, t) } satisfies GridCol<Person>]),
  ];

  const checkAll = (changes: Change[]): string[] => {
    const by = new Map<string, Change[]>();
    changes.forEach((c) => by.set(c.rowId, [...(by.get(c.rowId) ?? []), c]));
    return [...by].flatMap(([id, cs]) => {
      const dept = cs.some((c) => c.colKey === DEPT_KEY);
      const on = cs.some((c) => c.colKey === ON_KEY);
      const name = p.rows.find((x) => x.id === id)?.name[lang] ?? id;
      return dept === on ? [] : [dept ? `Add a start date for ${name}'s ` +
        "transfer." : `Add the new department for ${name}'s transfer.`];
    });
  };

  const onSave = (changes: Change[]): SaveResult => {
    const ibans = saveIbans(dispatch, changes);
    const gm = data.people.personas().gmId;
    const me = personOf(data, state.role);
    const moves = new Map<string, { dept: string; on: string }>();
    changes.forEach((c) => {
      if (c.colKey !== DEPT_KEY && c.colKey !== ON_KEY) return;
      const m = moves.get(c.rowId) ?? { dept: "", on: "" };
      if (c.colKey === DEPT_KEY) {
        m.dept = depts.find((d) => d.toLowerCase() ===
          c.text.trim().toLowerCase()) ?? c.text.trim();
      } else m.on = c.text.trim();
      moves.set(c.rowId, m);
    });
    const first = state.nextMove;
    [...moves].forEach(([id, m]) => {
      const who = p.rows.find((x) => x.id === id);
      dispatch({ type: "staff-move-new", draft: { kind: "transfer",
        employeeId: id, effectiveOn: m.on, toDepartment: m.dept,
        toPlace: who?.branch.en ?? "", note: "From the spreadsheet view",
        by: me, checkerId: gm } });
    });
    const parts = [ibans.length > 0 && `${ibans.length} bank ` +
      `${ibans.length === 1 ? "account" : "accounts"} saved`,
    moves.size > 0 && `${moves.size} ${moves.size === 1 ? "transfer"
      : "transfers"} sent to ${data.employee(gm).name.en}`]
      .filter((x): x is string => x !== false);
    return { ok: true, message: `${parts.join("; ")}.`,
      undo: () => {
        undoIbans(dispatch, ibans);
        [...moves.keys()].forEach((_id, i) => dispatch({
          type: "staff-move-undo", id: `move-new-${first + i}` }));
      } };
  };

  return (
    <SheetPage title="People, as a spreadsheet"
      lede="Edit in place, then save once. Bank accounts and transfers are
        the fields an action can change today; every other cell is read
        only."
      back={p.back}>
      {issued && hr && !noPay && <IssuedNote />}
      <EditableGrid label="People" rows={p.rows} rowId={(x) => x.id}
        rowName={(x) => x.name[lang]} cols={cols} masked={hidden}
        readOnly={state.readOnly} checkAll={checkAll} onSave={onSave}
        toolbar={<DensityButton />} />
    </SheetPage>
  );
}

const fixOf = (f: ReturnType<typeof suggestName>):
  { fix?: NonNullable<ReturnType<typeof suggestName>> } =>
  f === null ? {} : { fix: f };
