import { useState } from "react";
import type { UnmatchedRow } from "../demo/data/time-types";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { dayText } from "../people/words";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { FilterList, Sheet } from "../ui/templates";
import { Card } from "../ui/kit";
import css from "./TimeList.module.css";
import { Status, useTimeData, useWho } from "./shared";
import s from "./time.module.css";

/** T13, Device punches no person matches: match each to someone (LF). */
export function Punches() {
  const { t: tr } = useLocale();
  const t = useTimeData();
  const { data, state, dispatch } = useDemo();
  const who = useWho();
  const toast = useToast();
  const [open, setOpen] = useState<UnmatchedRow | null>(null);
  const [pick, setPick] = useState("");
  const people = data.people.people().filter((x) => x.status !== "left");
  const last4 = (x: UnmatchedRow): string => x.badge.slice(-4);
  const guess = (x: UnmatchedRow): string =>
    people.find((q) => q.number.endsWith(last4(x)))?.id ?? "";
  const show = (x: UnmatchedRow): void => {
    setPick(guess(x));
    setOpen(x);
  };
  const match = (): void => {
    if (open === null || pick === "") return;
    const id = open.id;
    dispatch({ type: "punch-match", id, employeeId: pick });
    toast.show(tr("swShifts.pnToast", { name: who.name(pick) }),
      () => dispatch({ type: "punch-unmatch", id }));
    setOpen(null);
  };
  const done = (x: UnmatchedRow): boolean => state.punchMatched[x.id] !==
    undefined;
  return (
    <>
      <Card pad="none" container className={css.card}>
      <FilterList title={tr("swShifts.pnTitle")}
        lede={tr("swShifts.pnLede")}
        rows={t.unmatched} rowKey={(x) => x.id}
        searchText={(x) => `${x.badge} ${x.reader} ${x.reason}`}
        segments={[
          { id: "to", label: tr("swShifts.pnSegTo"),
            match: (x) => !done(x) },
          { id: "done", label: tr("swShifts.pnSegDone"), match: done },
          { id: "all", label: tr("swShifts.pnSegAll"),
            match: () => true },
        ]}
        columns={[
          { key: "b", label: tr("swShifts.pnColBadge"),
            render: (x) => x.badge },
          { key: "w", label: tr("swShifts.pnColWhen"), render: (x) => (
            <span className={s.wrap}>{dayText(x.date, who.lang)}, {x.time}
            </span>) },
          { key: "r", label: tr("swShifts.pnColReader"), render: (x) => (
            <span className={s.wrap}>{x.reader}</span>) },
          { key: "y", label: tr("swShifts.pnColWhat"), render: (x) => (
            <span className={s.wrap}>{x.reason}</span>) },
          { key: "a", label: tr("swShifts.pnColAction"), end: true,
            render: (x) => {
            const m = state.punchMatched[x.id];
            return m === undefined ? (
              <button type="button" className={`${b.btn} ${b.secondary} `
                + s.rowBtn} onClick={() => show(x)}>{tr(
                  "swShifts.pnMatch")}</button>
            ) : (
              <span className={s.inline}>
                <Status tone="done">{tr("swShifts.pnMatchedTo", {
                  name: who.name(m) })}</Status>
                <button type="button" className={`${b.btn} ${b.quiet} `
                  + s.rowBtn} onClick={() => dispatch({ type:
                    "punch-unmatch", id: x.id })}>{tr(
                    "swShifts.pnUndo")}</button>
              </span>
            );
          } },
        ]}
        empty={tr("swShifts.pnEmpty")}
      />
      </Card>
      <Sheet open={open !== null} title={tr("swShifts.pnSheet")}
        onClose={() => setOpen(null)}>
        {open !== null && (
          <div className={s.picker}>
            <p>{tr("swShifts.pnLine", { badge: open.badge,
              day: dayText(open.date, who.lang), time: open.time })}
              {" "}{open.reason}</p>
            <label>
              <span className={s.note}>{tr("swShifts.pnWho")}</span>
              <select value={pick} onChange={(e) => setPick(e.target.value)}>
                <option value="">{tr("swShifts.pnChoose")}</option>
                {people.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.name[who.lang]} ({q.number})
                  </option>
                ))}
              </select>
            </label>
            {guess(open) !== "" && (
              <p className={s.note}>
                {tr("swShifts.pnSuggest", { name: who.name(guess(open)),
                digits: last4(open) })}
              </p>
            )}
            <div className={s.inline}>
              <button type="button" className={`${b.btn} ${b.primary} `
                + s.rowBtn} disabled={pick === ""}
                onClick={match}>{tr("swShifts.pnMatchPunch")}</button>
              <button type="button" className={`${b.btn} ${b.quiet} `
                + s.rowBtn} onClick={() => setOpen(null)}>{tr(
                  "swShifts.pnCancel")}</button>
            </div>
          </div>
        )}
      </Sheet>
    </>
  );
}
