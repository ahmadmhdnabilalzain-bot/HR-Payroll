import { useState } from "react";
import type { StaffMove } from "../../demo/data/moves-types";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import { Card } from "../../ui/kit";
import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { ApprovalForm, FilterList, KeyValues, Sheet } from
  "../../ui/templates";
import { dayText } from "../words";
import { Dot } from "./Dot";
import { useActor } from "./view";
import s from "./moves.module.css";

interface Row {
  id: string;
  mine: boolean;
  name: string;
  kind: "transfer" | "rejoin";
  effective: string;
  status: string;
  move: StaffMove | null;
  to: string;
}

const KIND: Record<"transfer" | "rejoin", MessageKey> = {
  transfer: "swHiring.trKindTransfer", rejoin: "swHiring.trKindRejoin" };
const seatText = (t: string): string => t.replace(/, grade \d+$/, "");
/** "Teller, Al Ain branch": the role and the place, no department. */
function shortSeat(t: string): string {
  const parts = seatText(t).split(", ");
  return parts.length < 3 ? parts.join(", ")
    : `${parts[0]}, ${parts.slice(2).join(", ")}`;
}

/** Transfers and re-joins (P18): on record, and a form for a transfer. */
export function Transfers() {
  const { data, state, dispatch } = useDemo();
  const actor = useActor();
  const toast = useToast();
  const { t } = useLocale();
  const [form, setForm] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const gm = data.people.person(data.people.personas().gmId);
  const staff = data.people.people().filter((x) => x.status === "active" ||
    x.status === "probation");
  const places = [...new Set(staff.map((x) => x.branch.en))].sort();
  const rows: Row[] = [
    ...state.newMoves.map((n): Row => ({ id: n.id, mine: true,
      name: data.people.person(n.employeeId)?.name.en ?? "",
      kind: n.kind, effective: n.effectiveOn, move: null,
      status: t("swHiring.gWaitingFor", { name: gm?.name.en ?? "" }),
      to: `${n.toDepartment}, ${n.toPlace}` })),
    ...data.moves.moves().map((m): Row => ({ id: m.id, mine: false,
      name: m.personName, kind: m.kind, effective: m.effectiveOn.iso,
      status: m.statusText, move: m, to: shortSeat(m.to.text) }))];
  const m = rows.find((x) => x.id === open)?.move ?? null;
  const offer = data.moves.offers().find((o) => o.id === m?.offerId);
  return (
    <>
      <FilterList title={t("swHiring.trTitle")} rows={rows}
        lede={t("swHiring.trLede")}
        rowKey={(r) => r.id} searchText={(r) => `${r.name} ${r.to}`}
        segments={[{ id: "all", label: t("swHiring.gAll"),
          match: () => true },
          { id: "transfer", label: t("swHiring.trSegTransfers"),
            match: (r) => r.kind === "transfer" },
          { id: "rejoin", label: t("swHiring.trSegRejoins"),
            match: (r) => r.kind === "rejoin" }]}
        columns={[
          { key: "n", label: t("swHiring.gPerson"),
            render: (r) => r.move === null
            ? r.name : (
              <button type="button" className={s.nameLink}
                onClick={() => setOpen(r.id)}>{r.name}</button>
            ) },
          { key: "k", label: t("swHiring.gType"),
            render: (r) => t(KIND[r.kind]) },
          { key: "t", label: t("swHiring.trMovesTo"), render: (r) => r.to },
          { key: "e", label: t("swHiring.gStarts"),
            render: (r) => dayText(r.effective, "en") },
          { key: "s", label: t("swHiring.gStatus"), end: true,
            render: (r) => r.mine ? (
            <span className={s.itemAct}>
              <Dot tone="warn">{r.status}</Dot>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => {
                  dispatch({ type: "staff-move-undo", id: r.id });
                  toast.show(t("swHiring.trToastWithdrawn",
                    { name: r.name }));
                }}>{t("swHiring.gWithdraw")}</button>
            </span>
          ) : <Dot tone={r.status === "Done" ? "ok" : "info"}>
            {r.status}</Dot> }]}
        empty={t("swHiring.trEmpty")}
        actions={
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => setForm(true)}>
            {t("swHiring.trRecord")}</button>
        } />
      <Sheet open={m !== null} title={m?.personName ?? ""}
        onClose={() => setOpen(null)}>
        {m !== null && (
          <div className={s.sheetStack}>
            <Card variant="flat" pad="md" informational><KeyValues items={[
              { label: t("swHiring.gType"), value: t(KIND[m.kind]) },
              { label: t("swHiring.trFrom"), value: seatText(m.from.text) },
              { label: t("swHiring.trTo"), value: seatText(m.to.text) },
              { label: t("swHiring.gStarts"),
                value: m.effectiveOn.display },
              { label: t("swHiring.trPay"), value: offer !== undefined &&
                m.kind === "rejoin" ? <>{t("swHiring.trNewPackage")}{" "}
                <Money value={offer.gross} />{" "}{t("swHiring.trAMonth")}</>
                : m.payChangeText },
              ...(m.previousService === null ? [] : [{
                label: t("swHiring.trEarlier"),
                value: m.previousService.text }]),
              { label: t("swHiring.gStatus"), value: m.statusText }]} />
            </Card>
            <p className={s.quiet}>{m.note}</p>
            {m.employeeId !== null && (
              <div className={s.panelActions}>
                <a className={`${b.btn} ${b.secondary}`}
                  href={hrefOf("people", m.employeeId)}>
                  {t("swHiring.gOpenProfile")}</a>
              </div>
            )}
          </div>
        )}
      </Sheet>
      <ApprovalForm open={form} title={t("swHiring.trRecord")}
        maker={actor.name} checker={gm?.name.en ?? ""}
        submitLabel={t("swHiring.gSendGm")}
        onClose={() => setForm(false)}
        fields={[
          { key: "who", label: t("swHiring.gPerson"), kind: "select",
            required: true,
            options: [{ value: "", label: t("swHiring.gChoosePerson") },
              ...staff.map((x) => ({ value: x.id, label: x.name.en }))] },
          { key: "dept", label: t("swHiring.trNewDept"), kind: "select",
            required: true, options: [{ value: "",
              label: t("swHiring.gChoose") },
              ...data.people.departments().map((d) => ({ value: d.name.en,
                label: d.name.en }))] },
          { key: "place", label: t("swHiring.trNewPlace"), kind: "select",
            required: true, options: [{ value: "",
              label: t("swHiring.gChoose") },
              ...places.map((x) => ({ value: x, label: x }))] },
          { key: "on", label: t("swHiring.trStartsOn"), kind: "date",
            required: true },
          { key: "note", label: t("swHiring.gReason"),
            kind: "textarea" }]}
        onSubmit={(v) => {
          const who = v["who"] ?? "";
          if (who === "") return t("swHiring.trErrWho");
          if ((v["on"] ?? "") <= data.moves.asOf) {
            return t("swHiring.trErrStart");
          }
          if (state.newMoves.some((n) => n.employeeId === who)) {
            return t("swHiring.trErrDup");
          }
          dispatch({ type: "staff-move-new", draft: { kind: "transfer",
            employeeId: who, effectiveOn: v["on"] ?? "",
            toDepartment: v["dept"] ?? "", toPlace: v["place"] ?? "",
            note: v["note"] ?? "", by: actor.id,
            checkerId: data.people.personas().gmId } });
          toast.show(t("swHiring.trToastSent",
            { name: gm?.name.en ?? "" }));
          return null;
        }} />
    </>
  );
}
