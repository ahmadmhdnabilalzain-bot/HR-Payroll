import { useState } from "react";
import type { EmploymentEndView } from "../../demo/data/moves-types";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import { ApprovalForm, FilterList, KeyValues } from "../../ui/templates";
import { useLocale } from "../../i18n/LocaleProvider";
import { Decide } from "../../resign/Decide";
import { rowHref, rowsOf, statusText, type Row as Res }
  from "../../resign/model";
import { dayText } from "../words";
import { Dot } from "./Dot";
import { useActor } from "./view";
import s from "./moves.module.css";
import { SignBlock } from "../esign/Sign";

/** The facts of one resignation, as a key-value grid. */
export function EndingDetails(p: { end: EmploymentEndView }) {
  const { data } = useDemo();
  const { t } = useLocale();
  const e = p.end;
  const by = data.people.person(e.acceptedBy.employeeId);
  return (
    <div className={s.stack}>
      <Card variant="flat" pad="md" informational>
        <KeyValues items={[
          { label: t("swHiring.endResReceived"),
            value: e.submittedOn.display },
          { label: t("swHiring.gLastDay"),
            value: e.lastWorkingDay.display },
          { label: t("swHiring.endNotice"), value: e.noticeText },
          { label: t("swHiring.endAcceptedBy"),
            value: `${e.acceptedBy.name}, ` +
              `${by?.role.en ?? ""}, ${e.acceptedBy.on.display}` },
          { label: t("swHiring.endReasonGiven"), value: e.reason }]} />
      </Card>
      <SignBlock docId={`resign:${e.employeeId}`} level={2} />
    </div>
  );
}

/** The list template wants a string; undefined gives a row without a
 * link (so its buttons are not inside an anchor). Template gap. */
const NO_LINK = undefined as unknown as string;

interface Row {
  id: string;
  employeeId: string;
  name: string;
  lastDay: string;
  state: "ended" | "waiting";
  mine: boolean;
  /** The resignation row behind it (session endings), for its steps. */
  res?: Res;
}

/**
 * End employment (P16): resignations on record, and a sheet to record
 * a new one. A new resignation goes to the General manager, who signs
 * it off (resign/); until then it says it is waiting, and can be
 * withdrawn. Resignations employees sent and HR accepted are listed
 * here too, in the same words, and open their own record.
 */
export function Endings(p: { preId?: string | undefined } = {}) {
  const { data, state, dispatch } = useDemo();
  const actor = useActor();
  const toast = useToast();
  const { t } = useLocale();
  const made = rowsOf(data, state);
  const staff = data.people.people().filter((x) => x.status === "active" ||
    x.status === "probation");
  // A person's record opens the form with that person already chosen.
  const preId = staff.find((x) => x.id === p.preId)?.id ?? "";
  const [open, setOpen] = useState(preId !== "");
  const gm = data.people.person(data.people.personas().gmId);
  const rows: Row[] = [
    ...state.newEndings.map((n): Row => {
      const res = made.find((x) => x.id === n.id);
      return { id: n.id, employeeId: n.employeeId, lastDay: n.lastDay,
        state: "waiting", mine: true,
        name: data.people.person(n.employeeId)?.name.en ?? "",
        ...(res === undefined ? {} : { res }) };
    }),
    ...made.filter((x) => x.source === "employee" &&
      x.progress.phase === "accepted").map((x): Row => ({ id: x.id,
      employeeId: x.employeeId, name: x.name, lastDay: x.lastDay,
      state: "ended", mine: false, res: x })),
    ...data.moves.endings().map((e): Row => ({ id: e.employeeId,
      employeeId: e.employeeId, name: e.personName,
      lastDay: e.lastWorkingDay.iso, state: "ended", mine: false }))];
  return (
    <>
      <FilterList title={t("swHiring.endTitle")} rows={rows}
        lede={t("swHiring.endLede")}
        rowKey={(r) => r.id} searchText={(r) => r.name}
        rowHref={(r) => r.mine ? NO_LINK : r.res !== undefined
          ? rowHref(r.res)
          : hrefOf("people", "moves", "leavers", r.employeeId)}
        columns={[
          { key: "n", label: t("swHiring.gPerson"), render: (r) => r.name },
          { key: "d", label: t("swHiring.gLastDay"),
            render: (r) => dayText(r.lastDay, "en") },
          { key: "s", label: t("swHiring.gStatus"), end: true,
            render: (r) => r.mine ? (
            <span className={s.itemAct}>
              <Dot tone={r.res?.progress.phase === "accepted" ? "ok"
                : r.res?.progress.phase === "declined" ? "neutral"
                  : "warn"}>{r.res === undefined
                ? t("swHiring.gWaitingFor", { name: gm?.name.en ?? "" })
                : statusText(data, r.res, t)}</Dot>
              {r.res === undefined && (
                <span>{t("swHiring.gSettleWhen")}</span>)}
              {r.res !== undefined && <Decide row={r.res} />}
              {(r.res === undefined || r.res.progress.marks.length === 0) &&
                (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => {
                      dispatch({ type: "ending-undo", id: r.id });
                      toast.show(t("swHiring.endToastWithdrawn",
                        { name: r.name }));
                    }}>{t("swHiring.gWithdraw")}</button>
                )}
            </span>
          ) : <Dot tone="neutral">{t("swHiring.endOnRecord")}</Dot> }]}
        empty={t("swHiring.endEmpty")}
        actions={
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => setOpen(true)}>
            {t("swHiring.endRecord")}</button>
        } />
      <ApprovalForm open={open} title={t("swHiring.endRecord")}
        maker={actor.name} checker={gm?.name.en ?? ""}
        submitLabel={t("swHiring.gSendGm")}
        onClose={() => setOpen(false)}
        fields={[
          { key: "who", label: t("swHiring.gPerson"), kind: "select",
            required: true,
            initial: preId,
            options: [{ value: "", label: t("swHiring.gChoosePerson") },
              ...staff.map((x) => ({ value: x.id, label: x.name.en }))] },
          { key: "last", label: t("swHiring.gLastDay"), kind: "date",
            required: true, help: t("swHiring.endHelp") },
          { key: "reason", label: t("swHiring.endReasonGiven"),
            kind: "textarea" }]}
        onSubmit={(v) => {
          const who = v["who"] ?? "";
          const last = v["last"] ?? "";
          if (who === "") return t("swHiring.endErrWho");
          if (last <= data.moves.asOf) {
            return t("swHiring.endErrDay");
          }
          if (rows.some((r) => r.employeeId === who) || made.some((x) =>
            x.employeeId === who && x.progress.phase === "waiting")) {
            return t("swHiring.endErrDup");
          }
          dispatch({ type: "ending-new", draft: { employeeId: who,
            submittedOn: data.moves.asOf, lastDay: last,
            reason: v["reason"] ?? "", by: actor.id,
            checkerId: data.people.personas().gmId } });
          toast.show(t("swHiring.endToastSent",
            { name: gm?.name.en ?? "" }));
          return null;
        }} />
    </>
  );
}
