import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import b from "../ui/button.module.css";
import { useWorld } from "./actions";
import { FineActions } from "./FineActions";
import { allReminders } from "./reminders";
import { VehicleActions } from "./VehicleActions";
import s from "../asks/asks.module.css";

/**
 * The item page's fix block for the fleet types: the fine's decision,
 * the car's steps, or the reminder's way to the paper, the fine or the
 * car it is about. One component per kind; the rules sit in model.ts.
 */
export function FleetFix(p: { f: { of: "vehicle" | "fine" | "reminder";
  id: string } }) {
  const { f } = p;
  const { state } = useDemo();
  const { t: tr } = useLocale();
  if (state.readOnly) {
    return <p className={s.muted}>{tr("swFleetIt.ffReadOnly")}</p>;
  }
  if (f.of === "vehicle") return <VehicleActions id={f.id} />;
  if (f.of === "fine") return <FineActions id={f.id} />;
  return <ReminderFix id={f.id} />;
}

function ReminderFix(p: { id: string }) {
  const { data, state } = useDemo();
  const { t: tr } = useLocale();
  const w = useWorld();
  const r = allReminders(data, w).find((x) => x.id === p.id);
  if (r === undefined) return null;
  const office = state.role === "hr" || state.role === "gm";
  const link = (href: string, label: string) => (
    <a className={`${b.btn} ${b.secondary}`} href={href}>{label}</a>);
  return (
    <div className={s.actions}>
      {!r.due && <p className={s.muted}>{tr("swFleetIt.ffDone")}</p>}
      {r.due && r.expiryId !== null && office && link(itemHref("expiry",
        r.expiryId), tr("swFleetIt.ffOpenPaper"))}
      {r.due && r.fineId !== null && link(itemHref("fine", r.fineId),
        tr("swFleetIt.ffOpenFine"))}
      {r.vehicleId !== null && office && link(itemHref("vehicle",
        r.vehicleId), tr(r.kind === "service" ? "swFleetIt.ffOpenCarService" :
        "swFleetIt.ffOpenCar"))}
      {r.kind === "licence" && r.employeeId !== null && office && link(
        hrefOf("people", r.employeeId), tr("swFleetIt.ffOpenPerson"))}
    </div>
  );
}
