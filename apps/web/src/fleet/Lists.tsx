import { useDemo } from "../demo/state";
import { DropBar } from "../docread/DropDocument";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { Money } from "../ui/Money";
import { Card, StatusChip, type KitTone } from "../ui/kit";
import { FilterList } from "../ui/templates";
import type { PdfDoc } from "../pdf";
import { useWorld } from "./actions";
import { FINE_TEXT, type FineView, type VehicleView } from "./model";
import { KIND_WORD, dueReminders, type Reminder } from "./reminders";
import { isOffice, visibleFines, visibleVehicles } from "./see";
import { dayWord, kmText, momentWord, TONE } from "./words";
import { forFleetCount } from "./work";
import s from "./Lists.module.css";

const VTONE = { "in-service": "ok", workshop: "warn",
  disposed: "done" } as const;

/** Status tones as kit tones: an icon and a word, the word unchanged. */
const KIT: Record<"ok" | "warn" | "stop" | "neutral" | "done", KitTone> = {
  ok: "positive", warn: "attention", stop: "critical", neutral: "neutral",
  done: "neutral" };

/** `#/fleet/vehicles`: the company cars, each opening its record. */
export function Vehicles() {
  const { data, state } = useDemo();
  const { t: tr } = useLocale();
  const w = useWorld();
  const rows = visibleVehicles(data, state, w);
  const name = (id: string | undefined): string => id === undefined
    ? tr("swFleetIt.flNobody") : data.people.person(id)?.name.en ?? id;
  const doc = (xs: VehicleView[]): PdfDoc => ({ kind: "list",
    title: tr("swFleetIt.flCarsTitle"),
    subtitle: tr("swFleetIt.flCarsSub", { n: xs.length }), landscape: true,
    sections: [{ table: { columns: [tr("swFleetIt.flColPlate"),
      tr("swFleetIt.flColCar"), tr("swFleetIt.flColHeldBy"),
      tr("swFleetIt.flColStatus"), tr("swFleetIt.flColRegEnds"),
      tr("swFleetIt.flColInsEnds")], rows: xs.map((v) => [
      data.fleet.plateText(v.plate), `${v.year} ${data.fleet.vehicleName(
        v)}`, name(v.holder?.employeeId), data.fleet.statusText[v.status],
      dayWord(v.registrationEndsOn), dayWord(v.insuranceEndsOn)]) } }] });
  return (
    <Card as="div" pad="none" className={s.frame}>
    <FilterList title={tr("swFleetIt.flCarsTitle")}
      lede={isOffice(state.role) ? tr("swFleetIt.flCarsLedeOffice")
        : tr("swFleetIt.flCarsLedeOther")}
      meta={<span>{tr("swFleetIt.flFleetMeta", {
        n: forFleetCount(data, state) })}</span>}
      rows={rows} rowKey={(v) => v.id}
      searchText={(v) => `${data.fleet.plateText(v.plate)} ${
        data.fleet.vehicleName(v)} ${name(v.holder?.employeeId)}`}
      rowHref={(v) => itemHref("vehicle", v.id)}
      {...(isOffice(state.role) ? { pdf: doc } : {})}
      segments={[{ id: "road", label: tr("swFleetIt.flSegRoad"),
        match: (v) => v.status !== "disposed" },
      { id: "free", label: tr("swFleetIt.flSegFree"), match: (v) =>
        v.holder === null && v.status === "in-service" },
      { id: "shop", label: tr("swFleetIt.flSegShop"), match: (v) =>
        v.status === "workshop" },
      { id: "gone", label: tr("swFleetIt.flSegGone"), match: (v) =>
        v.status === "disposed" },
      { id: "all", label: tr("swFleetIt.flSegAll"), match: () => true }]}
      columns={[
        { key: "p", label: tr("swFleetIt.flColPlate"),
          render: (v) => data.fleet.plateText(
          v.plate) },
        { key: "c", label: tr("swFleetIt.flColCar"),
          render: (v) => `${v.year} ${v.colour} ${
          data.fleet.vehicleName(v)}` },
        { key: "h", label: tr("swFleetIt.flColHeldBy"), render: (v) => name(
          v.holder?.employeeId) },
        { key: "s", label: tr("swFleetIt.flColStatus"), render: (v) => (
          <StatusChip tone={KIT[VTONE[v.status]]}>{data.fleet.statusText[
            v.status]}</StatusChip>) },
        { key: "r", label: tr("swFleetIt.flColRegEnds"), render: (v) => dayWord(
          v.registrationEndsOn) },
        { key: "i", label: tr("swFleetIt.flColInsEnds"), render: (v) => dayWord(
          v.insuranceEndsOn) },
        { key: "k", label: tr("swFleetIt.flColOdometer"), end: true,
          render: (v) => kmText(
          v.odometerKm) }]}
      empty={tr("swFleetIt.flEmptyCars")} />
    </Card>
  );
}

/** `#/fleet/fines`: the fines inbox. Employees use My car and fines. */
export function Fines() {
  const { data, state } = useDemo();
  const { t: tr } = useLocale();
  const w = useWorld();
  const rows = visibleFines(data, state, w);
  const office = isOffice(state.role);
  const name = (id: string | null): string => id === null
    ? tr("swFleetIt.flNoDriver") : data.people.person(id)?.name.en ?? id;
  const doc = (xs: FineView[]): PdfDoc => ({ kind: "list",
    title: tr("swFleetIt.flFinesTitle"),
    subtitle: tr("swFleetIt.flFinesSub", { n: xs.length }), landscape: true,
    sections: [{ table: { columns: [tr("swFleetIt.flColNotice"),
      tr("swFleetIt.flColDateTime"), tr("swFleetIt.flColCar"),
      tr("swFleetIt.flColDriver"), tr("swFleetIt.flColOffence"),
      tr("swFleetIt.flColAmount"), tr("swFleetIt.flColStatus")],
      rows: xs.map((f) => [
      f.fine.number, momentWord(f.fine.at), data.fleet.plateText(
        f.vehicle.plate), name(f.driverId), f.fine.offence,
      { fils: f.fine.amount }, FINE_TEXT[f.status]]) } }] });
  return (
    <>
    <DropBar target="fine" />
    <Card as="div" pad="none" className={s.frame}>
    <FilterList title={tr("swFleetIt.flFinesTitle")}
      lede={state.role === "gm" ? tr("swFleetIt.flFinesLedeGm")
        : tr("swFleetIt.flFinesLedeOther")}
      meta={<span>{tr("swFleetIt.flFleetMeta", {
        n: forFleetCount(data, state) })}</span>}
      rows={rows} rowKey={(f) => f.id}
      searchText={(f) => `${f.fine.number} ${f.fine.offence} ${
        data.fleet.plateText(f.vehicle.plate)} ${name(f.driverId)}`}
      rowHref={(f) => itemHref("fine", f.id)}
      avatar={(f) => f.driverId === null ? undefined
        : { id: f.driverId, name: name(f.driverId) }}
      {...(office ? { pdf: doc } : {})}
      segments={[
        { id: "act", label: tr(state.role === "gm" ? "swFleetIt.flSegSign"
          : "swFleetIt.flSegAct"), match: (f) => state.role === "gm" ?
            f.waiting !== null
            : f.status === "new" || f.status === "driver-notified" ||
              f.status === "disputed" },
        { id: "mid", label: tr("swFleetIt.flSegMid"), match: (f) =>
          f.status === "to-recover" || f.waiting !== null },
        { id: "done", label: tr("swFleetIt.flSegDone"), match: (f) =>
          f.status === "paid-by-company" || f.status === "recovered" ||
          f.status === "closed" },
        { id: "all", label: tr("swFleetIt.flSegAll"), match: () => true }]}
      columns={[
        { key: "n", label: tr("swFleetIt.flColFine"),
          render: (f) => `${f.fine.offence}, ${
          data.fleet.plateText(f.vehicle.plate)}` },
        { key: "w", label: tr("swFleetIt.flColWhen"),
          render: (f) => momentWord(f.fine.at) },
        { key: "d", label: tr("swFleetIt.flColDriverThen"), render: (f) =>
          name(f.driverId) },
        { key: "a", label: tr("swFleetIt.flColAmount"), end: true,
          render: (f) => (
          <Money value={f.fine.amount} size="sm" />) },
        { key: "p", label: tr("swFleetIt.flColPoints"), end: true,
          render: (f) =>
          f.fine.points },
        { key: "s", label: tr("swFleetIt.flColStatus"), render: (f) => (
          <StatusChip tone={KIT[TONE[f.status]]}>{f.waiting === null
            ? FINE_TEXT[f.status]
            : tr("swFleetIt.flWaitingSign")}</StatusChip>) }]}
      empty={tr("swFleetIt.flEmptyFines")} />
    </Card>
    </>
  );
}

/** `#/fleet/reminders`: what is due, each opening its record. */
export function Reminders() {
  const { data } = useDemo();
  const { t: tr } = useLocale();
  const w = useWorld();
  const rows = dueReminders(data, w);
  const doc = (xs: Reminder[]): PdfDoc => ({ kind: "list",
    title: tr("swFleetIt.flRemTitle"),
    subtitle: tr("swFleetIt.flRemSub", { n: xs.length }),
    sections: [{ table: { columns: [tr("swFleetIt.flColReminder"),
      tr("swFleetIt.flColWhat"), tr("swFleetIt.flColDate")],
      rows: xs.map((r) => [KIND_WORD[r.kind], r.title, dayWord(r.dueOn)]) }
    }] });
  return (
    <Card as="div" pad="none" className={s.frame}>
    <FilterList title={tr("swFleetIt.flRemTitle")}
      lede={tr("swFleetIt.flRemLede")}
      rows={rows} rowKey={(r) => r.id} pdf={doc}
      searchText={(r) => `${r.title} ${KIND_WORD[r.kind]}`}
      rowHref={(r) => itemHref("fleet-reminder", r.id)}
      segments={[{ id: "all", label: tr("swFleetIt.flSegAll"),
        match: () => true },
        ...(["registration", "insurance", "service", "discount",
          "licence"] as const).map((k) => ({ id: k, label: KIND_WORD[k],
          match: (r: Reminder) => r.kind === k }))]}
      columns={[
        { key: "k", label: tr("swFleetIt.flColReminder"),
          render: (r) => KIND_WORD[r.kind] },
        { key: "t", label: tr("swFleetIt.flColWhat"), render: (r) => r.title },
        { key: "d", label: tr("swFleetIt.flColDate"),
          render: (r) => dayWord(r.dueOn) },
        { key: "s", label: tr("swFleetIt.flColState"), render: (r) => (
          <StatusChip tone={KIT[r.daysLeft < 0 ? "stop" : "warn"]}>{r.daysLeft <
            0 ? tr("swFleetIt.flPast") : r.daysLeft === 0 ?
            tr("swFleetIt.flToday") : tr("swFleetIt.flDaysLeft", {
              n: r.daysLeft })}</StatusChip>) }]}
      empty={tr("swFleetIt.flEmptyRem")} />
    </Card>
  );
}
