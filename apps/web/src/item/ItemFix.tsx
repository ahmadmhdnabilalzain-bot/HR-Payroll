import { useState } from "react";
import { decideAction, mayDecide, undoAction } from "../demo/approvals";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { IbanForm } from "../home/IbanForm";
import { useSaveIban } from "../home/useSaveIban";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { useMaskText } from "../ui/mask";
import { useToast } from "../ui/Toast";
import type { FixAction, ItemCtx, ItemView } from "./model";
import s from "./item.module.css";

/**
 * "How to fix it": the steps in plain words and the button that does
 * it, in place. The same actions as everywhere else (enter IBAN, mark
 * reviewed, start renewal, sign off, decline), offered only to the
 * person whose job it is; everyone else reads who does it.
 */
export function ItemFix(p: { v: ItemView; ctx: ItemCtx }) {
  const { v, ctx } = p;
  const { state } = useDemo();
  const mask = useMaskText();
  const ownerName = v.owner.map((o) => o.personId === null ? o.roleText
    : `${ctx.d.employee(o.personId).name.en} (${o.roleText})`).join(", ");
  return (
    <section className={s.block} aria-labelledby="item-fix">
      <h2 id="item-fix" className={s.h}>How to fix it</h2>
      {v.fix.length > 0 && (
        <ol className={s.steps}>
          {v.fix.map((x) => <li key={x}>{mask(x)}</li>)}
        </ol>
      )}
      {v.actions.length > 0 && (
        <div className={s.acts}>
          {v.actions.map((a) => (
            <Act key={`${a.kind}`} a={a} v={v} ctx={ctx} />
          ))}
        </div>
      )}
      {v.open && v.actions.length > 0 && !mayAct(v, ctx, state.role) && (
        <p className={s.muted}>{`${ownerName} does this step.`}</p>
      )}
      {v.context !== null && (
        <p><a className={s.link} href={v.context.href}>
          {v.context.label}</a></p>
      )}
    </section>
  );
}

/** HR fixes pay-run issues and starts renewals; a decision is its
 * checker's. */
function mayAct(v: ItemView, ctx: ItemCtx, role: string): boolean {
  const a = v.actions[0];
  if (a === undefined) return false;
  if (a.kind === "decide") {
    return mayDecide(ctx.d, role as never, a.approval);
  }
  if (a.kind === "check-mark" || a.kind === "check-unmark") {
    return role === "hr" || role === "gm";
  }
  return role === "hr";
}

function Act(p: { a: FixAction; v: ItemView; ctx: ItemCtx }) {
  const { a, v, ctx } = p;
  const { t } = useLocale();
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const save = useSaveIban();
  const [editing, setEditing] = useState(false);
  if (!mayAct(v, ctx, state.role)) return null;
  const name = v.personId === null ? ""
    : ctx.d.employee(v.personId).name.en;
  switch (a.kind) {
    case "enter-iban": return editing ? (
      <div className={s.form}>
        <IbanForm employeeId={a.employeeId} name={name}
          onCancel={() => setEditing(false)}
          onSave={(value) => {
            setEditing(false);
            save(a.employeeId, value);
          }} />
      </div>
    ) : (
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => setEditing(true)}>{t("home.enterIban")}</button>
    );
    case "resolve": return (
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => {
          dispatch({ type: "resolve", id: a.issueId, how: a.how });
          toast.show(t(a.how === "renewal" ? "home.doneRenewal"
            : "home.doneReviewed", { name }),
          () => dispatch({ type: "reopen", id: a.issueId }));
        }}>{a.label}</button>
    );
    case "reopen": return (
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => dispatch({ type: "reopen", id: a.issueId })}>
        Reopen</button>
    );
    case "check-mark": return (
      <>
        {(["reviewed", "expected"] as const).map((mark) => (
          <button key={mark} type="button" className={`${b.btn} ${
            mark === "reviewed" ? b.primary : b.secondary}`}
          onClick={() => {
            dispatch({ type: "check-mark", id: a.id,
              employeeId: a.employeeId, note: { mark, by: personFor(ctx.d,
                state.role), role: state.role,
              on: ctx.d.payCalendar().asOf } });
            toast.show(`Marked ${name} as ${mark}`, () => dispatch({
              type: "check-unmark", id: a.id, employeeId: a.employeeId }));
          }}>{mark === "reviewed" ? "Mark reviewed"
              : "Mark as expected"}</button>
        ))}
      </>
    );
    case "check-unmark": return (
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => dispatch({ type: "check-unmark", id: a.id,
          employeeId: a.employeeId })}>Take back the mark</button>
    );
    case "decide": {
      const go = (verdict: "approve" | "decline"): void => {
        dispatch(decideAction(ctx.d, state.role, a.approval, verdict));
        toast.show(verdict === "approve" ? `Signed off: ${v.title}`
          : `Declined: ${v.title}`, () => dispatch(undoAction(a.approval)));
      };
      return (
        <>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => go("approve")}>
            {a.approval.kind === "leave" ? "Book" : "Sign off"}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => go("decline")}>Decline</button>
        </>
      );
    }
  }
}
