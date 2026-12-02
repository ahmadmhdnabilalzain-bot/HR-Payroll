import { useState } from "react";
import { itemHref } from "../item/href";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { Empty, PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { decided, dueList, type DueRow } from "./calc";
import { Explain, ExplainButton, Guard, SubNav } from "./Bits";
import { isMonths, type Decision } from "./model";
import { useHc } from "./use";
import s from "./hirecost.module.css";

/** The lines behind the retention date, from the client's setting. */
export function retentionLines(say: ReturnType<typeof useHc>["say"],
  months: number | null, today: string): string[] {
  if (months === null) return [say("retExNone"), say("retEx4")];
  return [say("retEx1", { n: months }), say("retEx2", { today }),
    say("retEx3"), say("retEx4"), say("retEx5")];
}

function Setting() {
  const o = useHc();
  const { say, hc } = o;
  const [text, setText] = useState(hc.retentionMonths === null ? ""
    : String(hc.retentionMonths));
  const [bad, setBad] = useState(false);
  const save = (): void => {
    const n = /^\d+$/.test(text) ? Number(text) : Number.NaN;
    if (!isMonths(n)) {
      setBad(true);
      return;
    }
    setBad(false);
    o.run({ op: "retention", months: n }, "retSaved");
  };
  return (
    <Card as="section" labelledBy="rt-set" container>
      <SectionHeader id="rt-set" title={say("retSettingTitle")} />
      <div className={s.form}>
        <p className={`${s.quiet} ${s.wide}`}>{say("retHelp")}</p>
        <p className={`${s.line} ${s.wide}`} data-retention="">
          {hc.retentionMonths === null ? say("retNoneSet")
            : say("retNow", { n: hc.retentionMonths })}</p>
        <label className={`${s.field} ${s.wide}`}>
          <span>{say("retSetting")}</span>
          <input inputMode="numeric" value={text} disabled={!o.may}
            onChange={(e) => setText(e.target.value.replace(/\D/g, ""))} />
          {bad && <small role="alert">{say("retBad")}</small>}
        </label>
        <div className={`${s.actions} ${s.wide}`}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!o.may} onClick={save}>{say("retSave")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            disabled={!o.may || hc.retentionMonths === null}
            onClick={() => {
              setText("");
              o.run({ op: "retention", months: null }, "retCleared");
            }}>{say("retClear")}</button>
        </div>
      </div>
    </Card>
  );
}

function Act(p: { row: DueRow }) {
  const o = useHc();
  const { say } = o;
  const { cand } = p.row;
  const [reason, setReason] = useState("");
  const [need, setNeed] = useState(false);
  const go = (decision: Decision, said: "retDoneReviewed" |
    "retDoneErase" | "retDoneKeep"): void => {
    if (decision === "keep" && reason.trim() === "") {
      setNeed(true);
      return;
    }
    setNeed(false);
    o.run({ op: "review", candId: cand.id, decision, reason,
      dueOn: p.row.dueOn }, said);
  };
  return (
    <li className={s.row} data-due={cand.id}>
      <span className={s.rowHead}>
        <a href={itemHref("rec-candidate", cand.id)}>{cand.name}</a>
        {", "}{p.row.req.title}</span>
      <span>{say("retColClosed")}{": "}{o.day(p.row.closedOn)}{". "}
        {say("retColLast")}{": "}{o.day(p.row.lastOn)}{". "}
        {say("retColDue")}{": "}{o.day(p.row.dueOn)}</span>
      <span className={s.form}>
        <label className={`${s.field} ${s.wide}`}>
          <span>{say("retReason")}</span>
          <input value={reason} maxLength={200} disabled={!o.may}
            onChange={(e) => setReason(e.target.value)} />
          {need && <small role="alert">{say("retNeedReason")}</small>}
        </label>
        <span className={`${s.actions} ${s.wide}`}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={!o.may}
            onClick={() => go("reviewed", "retDoneReviewed")}>
            {say("retMark")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={!o.may}
            onClick={() => go("erase-request", "retDoneErase")}>
            {say("retErase")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            disabled={!o.may} onClick={() => go("keep", "retDoneKeep")}>
            {say("retKeep")}</button>
        </span>
      </span>
    </li>
  );
}

/** `#/hirecost/retention`: the client's setting and the due list. */
export function RetentionPage() {
  const o = useHc();
  const { say, data, state, hc } = o;
  const [drawer, setDrawer] = useState(false);
  const due = dueList(data, state, hc.retentionMonths, hc.reviews);
  const done = decided(data, state, hc.reviews);
  return (
    <Guard>
      <div className={tp.page}>
        <PageHead title={say("retTitle")} lede={say("retLede")} />
        <SubNav here="retention" />
        <Setting />
        <Card as="section" labelledBy="rt-due" container>
          <SectionHeader id="rt-due" title={<>{say("retDueTitle")}{" "}
            <ExplainButton label={say("retExplain")}
              onOpen={() => setDrawer(true)} /></>} />
          {hc.retentionMonths === null
            ? <p className={s.line} data-due-none="unset">
              {say("retNoneSet")}. {say("retNoneDue")}</p>
            : due.length === 0
              ? <p className={s.line} data-due-none="empty">
                {say("retDueNone")}</p>
              : (
                <ul className={s.rows} aria-label={say("retDueTitle")}>
                  {due.map((r) => <Act key={r.cand.id} row={r} />)}
                </ul>)}
        </Card>
        <Card as="section" labelledBy="rt-done" informational>
          <SectionHeader id="rt-done" title={say("retDecidedTitle")} />
          {done.length === 0
            ? <Empty compact title={say("retDecidedNone")} /> : (
            <ul className={s.list} data-decided="">
              {done.map(({ cand, review }) => (
                <li key={cand.id}>{cand.name}{": "}
                  {review.decision === "reviewed" ? say("retDecReviewed")
                    : review.decision === "erase-request"
                      ? say("retDecErase")
                      : say("retDecKeep", { reason: review.reason })}
                  {", "}{o.who(review.by)}{", "}{o.day(review.on)}</li>))}
            </ul>)}
        </Card>
        <Explain open={drawer} onClose={() => setDrawer(false)}
          title={say("retExplain")} lines={retentionLines(say,
            hc.retentionMonths, o.day(data.hiring.asOf))} />
      </div>
    </Guard>
  );
}
