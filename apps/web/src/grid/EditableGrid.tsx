import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import type { Fix } from "../autofix/types";
import b from "../ui/button.module.css";
import { useLocale } from "../i18n/LocaleProvider";
import { Card } from "../ui/kit";
import { useToast } from "../ui/Toast";
import {
  apply,
  cellKey,
  clamp,
  clearRange,
  copyRange,
  discard,
  EMPTY,
  fillDown,
  inRange,
  pasteAt,
  pendingCount,
  redo,
  single,
  splitKey,
  textOf,
  undo,
  type Cell,
  type Change,
  type Layout,
  type Range,
} from "./model";
import s from "./grid.module.css";

/** What a cell shows in place of a hidden figure. */
export const HIDDEN = "••••••";

export interface Problem { message: string; fix?: Fix }

export interface GridCol<R> {
  key: string;
  label: string;
  end?: boolean;
  /** Narrowest the column gets, in px (130 by default). */
  min?: number;
  /** Share of the spare width, as CSS fr (1 by default). */
  grow?: number;
  /** The saved text of the cell (what copy gives and edits compare to). */
  text(row: R): string;
  /** What the cell shows at rest, when more than the text. */
  show?(row: R, text: string): ReactNode;
  /** Whether this row's cell may be edited (default: never). */
  editable?(row: R): boolean;
  /** Pay or bank data: hidden, uncopyable and locked while `masked`. */
  sensitive?: boolean;
  /** A reason the typed text cannot be saved, with a repair if any. */
  check?(row: R, text: string): Problem | null;
}

export type SaveResult =
  | { ok: true; message: string; undo?: () => void }
  | { ok: false; error: string };

interface Edit { cell: Cell; draft: string }

const printable = (e: ReactKeyboardEvent): boolean => e.key.length === 1 &&
  !e.ctrlKey && !e.metaKey && !e.altKey;

/**
 * The spreadsheet view: a keyboard-first grid (ARIA grid pattern) with
 * edit-in-place, ranges, copy and paste as tab-separated text, fill
 * down, an undo stack, and a bar that says "N changes, not saved" with
 * Save and Discard. Nothing reaches the records until Save, and Save
 * goes through the screen's own `onSave` (the existing demo actions and
 * their audit lines). While `masked` the pay and bank columns show no
 * value, copy none and cannot be edited.
 */
export function EditableGrid<R>(p: {
  label: string;
  rows: readonly R[];
  rowId(r: R): string;
  rowName(r: R): string;
  cols: readonly GridCol<R>[];
  masked: boolean;
  /** No cell can be edited (the viewer may only look). */
  readOnly?: boolean;
  /** Called with every pending change when Save passes its checks. */
  onSave(changes: Change[]): SaveResult;
  /** Checks that look across rows (a shared pool); text per problem. */
  checkAll?(changes: Change[]): string[];
  /** Controls beside the toolbar (density, the way back to the list). */
  toolbar?: ReactNode;
}) {
  const toast = useToast();
  const { t: tr } = useLocale();
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const [hist, setHist] = useState(EMPTY);
  const [sel, setSel] = useState<Range>(single({ row: 0, col: 0 }));
  const [edit, setEdit] = useState<Edit | null>(null);
  const [note, setNote] = useState("");
  const [dragging, setDragging] = useState(false);
  const rowIds = useMemo(() => p.rows.map(p.rowId), [p.rows, p.rowId]);
  const colKeys = useMemo(() => p.cols.map((c) => c.key), [p.cols]);
  const nRows = p.rows.length;
  const nCols = p.cols.length;
  const focus = sel.focus;

  const canEdit = useCallback((i: number, j: number): boolean => {
    const row = p.rows[i];
    const col = p.cols[j];
    if (row === undefined || col === undefined) return false;
    return col.editable?.(row) === true && !(p.readOnly === true ||
      (p.masked && col.sensitive === true));
  }, [p.rows, p.cols, p.masked, p.readOnly]);
  const saved = useCallback((rowId: string, colKey: string): string => {
    const row = p.rows[rowIds.indexOf(rowId)];
    const col = p.cols.find((c) => c.key === colKey);
    return row === undefined || col === undefined ? "" : col.text(row);
  }, [p.rows, p.cols, rowIds]);
  const textAt = useCallback((i: number, j: number): string => {
    const row = p.rows[i];
    const col = p.cols[j];
    if (row === undefined || col === undefined) return "";
    if (p.masked && col.sensitive === true) return HIDDEN;
    return textOf(hist, rowIds[i]!, col.key, col.text(row));
  }, [p.rows, p.cols, p.masked, hist, rowIds]);
  const layout: Layout = useMemo(() => ({ rowIds, colKeys, text: textAt,
    editable: canEdit }), [rowIds, colKeys, textAt, canEdit]);

  const count = pendingCount(hist);
  const say = (text: string): void => setNote(text);

  // The pending cells that cannot be saved, with their repairs. A
  // check can be slow (the salary-file one), so each answer is kept
  // until the edits are saved or discarded.
  const seen = useRef(new Map<string, Problem | null>());
  if (count === 0) seen.current.clear();
  const problems = useMemo(() => Object.entries(hist.edits).flatMap(
    ([k, text]) => {
      const { rowId, colKey } = splitKey(k);
      const i = rowIds.indexOf(rowId);
      const col = p.cols.find((c) => c.key === colKey);
      const row = p.rows[i];
      if (i < 0 || col === undefined || row === undefined) return [];
      const memo = `${k}\u0001${text}`;
      if (!seen.current.has(memo)) {
        seen.current.set(memo, col.check?.(row, text) ?? null);
      }
      const found = seen.current.get(memo) ?? null;
      return found === null ? [] : [{ k, i, j: p.cols.indexOf(col), text,
        name: p.rowName(row), col: col.label, ...found }];
    }), [hist.edits, rowIds, p]);
  const bad = new Set(problems.map((x) => x.k));

  // Unsaved edits are not lost to a closed tab without a warning.
  useEffect(() => {
    if (count === 0) return undefined;
    const warn = (e: BeforeUnloadEvent): void => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [count]);

  // Keep the focused cell the one with the browser's focus.
  const wanted = useRef(false);
  useEffect(() => {
    if (!wanted.current || edit !== null) return;
    root.current?.querySelector<HTMLElement>(
      `[data-cell="${focus.row}:${focus.col}"]`)?.focus({
      preventScroll: false });
  }, [focus.row, focus.col, edit]);

  const move = (to: Cell, extend: boolean): void => {
    const c = clamp(to, nRows, nCols);
    wanted.current = true;
    setSel(extend ? { anchor: sel.anchor, focus: c } : single(c));
  };
  const run = (changes: Change[], what: string, skipped: number): void => {
    if (changes.length === 0) {
      say(skipped > 0 ? "Those cells are read only." : "Nothing changed.");
      return;
    }
    setHist((h) => apply(h, changes, saved));
    say(`${what} ${changes.length} ${changes.length === 1 ? "cell"
      : "cells"}.${skipped > 0 ? ` ${skipped} read only, skipped.` : ""}`);
  };
  const begin = (cell: Cell, draft?: string): void => {
    if (!canEdit(cell.row, cell.col)) {
      const col = p.cols[cell.col];
      say(p.masked && col?.sensitive === true
        ? "Hidden while amounts are hidden." : "This cell is read only.");
      return;
    }
    setEdit({ cell, draft: draft ?? textAt(cell.row, cell.col) });
  };
  const commit = (then: Cell | null): void => {
    if (edit === null) return;
    const { cell, draft } = edit;
    setEdit(null);
    const rowId = rowIds[cell.row]!;
    const colKey = colKeys[cell.col]!;
    setHist((h) => apply(h, [{ rowId, colKey, text: draft }], saved));
    if (then !== null) move(then, false);
    else wanted.current = true;
  };
  const stop = (): void => {
    setEdit(null);
    wanted.current = true;
  };

  const onKeyDown = (e: ReactKeyboardEvent): void => {
    if (edit !== null) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key;
    const at = focus;
    if (mod && k.toLowerCase() === "z") {
      e.preventDefault();
      const was = pendingCount(hist);
      const next = e.shiftKey ? redo(hist) : undo(hist);
      if (next === hist) say(e.shiftKey ? "Nothing to redo."
        : "Nothing to undo.");
      else {
        setHist(next);
        say(`${e.shiftKey ? "Redid" : "Undid"} the last step. ` +
          `${pendingCount(next)} changes, not saved (was ${was}).`);
      }
    } else if (mod && k.toLowerCase() === "y") {
      e.preventDefault();
      setHist(redo(hist));
    } else if (mod && k.toLowerCase() === "d") {
      e.preventDefault();
      const r = fillDown(sel, layout);
      run(r.changes, "Filled down", r.skipped);
    } else if (mod && k.toLowerCase() === "a") {
      e.preventDefault();
      setSel({ anchor: { row: 0, col: 0 },
        focus: { row: nRows - 1, col: nCols - 1 } });
    } else if (k === "ArrowDown") {
      e.preventDefault();
      move({ row: at.row + 1, col: at.col }, e.shiftKey);
    } else if (k === "ArrowUp") {
      e.preventDefault();
      move({ row: at.row - 1, col: at.col }, e.shiftKey);
    } else if (k === "ArrowRight") {
      e.preventDefault();
      move({ row: at.row, col: at.col + (dirSign()) }, e.shiftKey);
    } else if (k === "ArrowLeft") {
      e.preventDefault();
      move({ row: at.row, col: at.col - (dirSign()) }, e.shiftKey);
    } else if (k === "Home") {
      e.preventDefault();
      move({ row: mod ? 0 : at.row, col: 0 }, e.shiftKey);
    } else if (k === "End") {
      e.preventDefault();
      move({ row: mod ? nRows - 1 : at.row, col: nCols - 1 }, e.shiftKey);
    } else if (k === "PageDown") {
      e.preventDefault();
      move({ row: at.row + 10, col: at.col }, e.shiftKey);
    } else if (k === "PageUp") {
      e.preventDefault();
      move({ row: at.row - 10, col: at.col }, e.shiftKey);
    } else if (k === "Enter" || k === "F2") {
      e.preventDefault();
      begin(at);
    } else if (k === "Delete" || k === "Backspace") {
      e.preventDefault();
      const r = clearRange(sel, layout);
      run(r.changes, "Cleared", r.skipped);
    } else if (k === "Escape") {
      setSel(single(at));
    } else if (printable(e) && !mod) {
      e.preventDefault();
      begin(at, k);
    }
  };
  /** +1 in left-to-right, -1 in right-to-left, so arrows follow the eye. */
  const dirSign = (): number =>
    root.current !== null && getComputedStyle(root.current).direction ===
      "rtl" ? -1 : 1;

  const onCopy = (e: React.ClipboardEvent, cut: boolean): void => {
    if (edit !== null) return;
    e.preventDefault();
    e.clipboardData.setData("text/plain", copyRange(sel, layout));
    if (cut) {
      const r = clearRange(sel, layout);
      run(r.changes, "Cut", r.skipped);
    } else say("Copied.");
  };
  const onPaste = (e: React.ClipboardEvent): void => {
    if (edit !== null) return;
    e.preventDefault();
    const r = pasteAt(sel, e.clipboardData.getData("text/plain"), layout);
    run(r.changes, "Pasted", r.skipped);
  };

  const onEditKey = (e: ReactKeyboardEvent<HTMLInputElement>): void => {
    if (edit === null) return;
    const { row, col } = edit.cell;
    if (e.key === "Enter") {
      e.preventDefault();
      commit({ row: row + (e.shiftKey ? -1 : 1), col });
    } else if (e.key === "Tab") {
      e.preventDefault();
      const step = e.shiftKey ? -1 : 1;
      let c = col + step;
      let r = row;
      if (c >= nCols) { c = 0; r += 1; }
      if (c < 0) { c = nCols - 1; r -= 1; }
      commit({ row: r, col: c });
    } else if (e.key === "Escape") {
      e.preventDefault();
      stop();
    }
  };

  const fixCell = (x: { k: string; text: string }, f: Fix): void => {
    const { rowId, colKey } = splitKey(x.k);
    setHist((h) => apply(h, [{ rowId, colKey, text: f.text }], saved));
    say(`Fixed. ${f.why}`);
  };
  const jump = (i: number, j: number): void => move({ row: i, col: j }, false);

  const save = (): void => {
    if (problems.length > 0) {
      const first = problems[0]!;
      say(tr("swMisc.gridFixBeforeSave", { count: problems.length }));
      jump(first.i, first.j);
      return;
    }
    const changes: Change[] = Object.entries(hist.edits).map(([k, text]) =>
      ({ ...splitKey(k), text }));
    const across = p.checkAll?.(changes) ?? [];
    if (across.length > 0) {
      say(across[0]!);
      return;
    }
    const out = p.onSave(changes);
    if (!out.ok) {
      say(out.error);
      return;
    }
    setHist(discard());
    say(out.message);
    toast.show(out.message, out.undo);
  };

  const count1 = tr("swMisc.gridChangesNotSaved", { count });
  const tracks = `44px ${p.cols.map((c) =>
    `minmax(${c.min ?? 130}px, ${c.grow ?? 1}fr)`).join(" ")}`;
  const minWidth = 44 + p.cols.reduce((n, c) => n + (c.min ?? 130), 0);
  const pageRows = nRows;

  return (
    <Card container pad="md">
      <div className={s.wrap} ref={root} data-density-aware>
        {p.toolbar !== undefined && <div className={s.toolbar}>
          {p.toolbar}</div>}
        <p className={s.help} id={`${uid}-help`}>
          {tr("swMisc.gridHelp")}
        </p>
        <div role="grid" aria-label={p.label} aria-rowcount={pageRows + 1}
          aria-colcount={nCols + 1} aria-multiselectable="true"
          aria-describedby={`${uid}-help`} className={s.grid}
          style={{ "--tracks": tracks, "--min-w": `${minWidth}px` } as
            React.CSSProperties}
          onKeyDown={onKeyDown} onCopy={(e) => onCopy(e, false)}
          onCut={(e) => onCopy(e, true)} onPaste={onPaste}
          onMouseUp={() => setDragging(false)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              wanted.current = false;
            }
          }}>
          <div role="row" className={`${s.row} ${s.head}`} aria-rowindex={1}>
            <span role="columnheader" className={s.num} aria-colindex={1}>
              <span className="visually-hidden">
                {tr("swMisc.gridRow")}</span></span>
            {p.cols.map((c, j) => (
              <span key={c.key} role="columnheader" aria-colindex={j + 2}
                className={s.th} data-end={c.end === true || undefined}>
                {c.label}</span>
            ))}
          </div>
          {p.rows.map((row, i) => {
            const id = rowIds[i]!;
            return (
              <div role="row" key={id} className={s.row}
                aria-rowindex={i + 2}>
                <span role="rowheader" className={s.num} aria-colindex={1}>
                  {i + 1}</span>
                {p.cols.map((c, j) => {
                  const key = cellKey(id, c.key);
                  const changed = hist.edits[key] !== undefined;
                  const here = focus.row === i && focus.col === j;
                  const editing = edit !== null && edit.cell.row === i &&
                    edit.cell.col === j;
                  const mask = p.masked && c.sensitive === true;
                  const shown = textAt(i, j);
                  const ro = !canEdit(i, j);
                  return (
                    <span key={c.key} role="gridcell" aria-colindex={j + 2}
                      data-cell={`${i}:${j}`} className={s.cell}
                      data-end={c.end === true || undefined}
                      data-selected={inRange(sel, { row: i, col: j })
                        || undefined}
                      data-focus={here || undefined}
                      data-changed={changed || undefined}
                      data-bad={bad.has(key) || undefined}
                      data-ro={ro || undefined}
                      tabIndex={here ? 0 : -1}
                      aria-selected={inRange(sel, { row: i, col: j })}
                      aria-readonly={ro}
                      aria-invalid={bad.has(key) || undefined}
                      onMouseDown={(e) => {
                        if (editing || e.button !== 0) return;
                        wanted.current = true;
                        setDragging(true);
                        const cell = { row: i, col: j };
                        setSel(e.shiftKey ? { anchor: sel.anchor,
                          focus: cell } : single(cell));
                      }}
                      onPointerEnter={() => {
                        if (dragging) setSel({ anchor: sel.anchor,
                          focus: { row: i, col: j } });
                      }}
                      onDoubleClick={() => begin({ row: i, col: j })}>
                      {editing ? (
                        <input className={s.input} value={edit.draft}
                          autoFocus dir="auto" spellCheck={false}
                          autoComplete="off" autoCapitalize="characters"
                          aria-label={`${c.label}, ${p.rowName(row)}`}
                          onChange={(e) => setEdit({ cell: edit.cell,
                            draft: e.target.value })}
                          onKeyDown={onEditKey}
                          onBlur={() => commit(null)} />
                      ) : (
                        <>
                          {mask ? HIDDEN : (c.show?.(row, shown) ?? shown)}
                          {changed && <span className="visually-hidden">
                            {" "}{tr("swMisc.gridChangedNotSaved")}</span>}
                          {bad.has(key) && <span className={s.mark}
                            aria-hidden="true">!</span>}
                        </>
                      )}
                    </span>
                  );
                })}
              </div>
            );
          })}
          {nRows === 0 && <p className={s.empty}>{tr("swMisc.gridNothing")}</p>}
        </div>
        <p className="visually-hidden" role="status" aria-live="polite">
          {note}</p>
        {note !== "" && <p className={s.note} aria-hidden="true">{note}</p>}
        {problems.length > 0 && (
          <section className={s.problems}
            aria-label={tr("swMisc.gridCellsNeedFixing")}>
            <h2 className={s.problemsTitle}>
              {tr("swMisc.gridCountNeedFixing",
                { count: problems.length })}</h2>
            <ul>
              {problems.map((x) => (
                <li key={x.k}>
                  <span><strong>{x.name}</strong>, {x.col}: {x.message}</span>
                  {x.fix !== undefined && (
                    <span className={s.fixRow}>
                      <button type="button" className={s.chip}
                        onClick={() => fixCell(x, x.fix!)}>
                        {x.fix.label}</button>
                      <span className={s.why}>{x.fix.why}</span>
                    </span>
                  )}
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => jump(x.i, x.j)}>
                    {tr("swMisc.gridGoToCell")}</button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {count > 0 && (
          <div className={s.bar} role="region"
            aria-label={tr("swMisc.gridUnsaved")}>
            <span className={s.barText}>{count1}</span>
            <span className={s.barActions}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                disabled={hist.past.length === 0}
                onClick={() => setHist(undo(hist))}>
                {tr("swMisc.gridUndo")}</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                disabled={hist.future.length === 0}
                onClick={() => setHist(redo(hist))}>
                {tr("swMisc.gridRedo")}</button>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => {
                  setHist(discard());
                  say(tr("swMisc.gridDiscarded"));
                }}>{tr("swMisc.gridDiscard")}</button>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={save}>{tr("swMisc.gridSave")}</button>
            </span>
          </div>
        )}
      </div>
    </Card>
  );
}
