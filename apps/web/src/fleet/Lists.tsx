import { useDemo } from "../demo/state";
import { DropBar } from "../docread/DropDocument";
import { itemHref } from "../item/href";
import { Money } from "../ui/Money";
import { FilterList, StatusPill } from "../ui/templates";
import type { PdfDoc } from "../pdf";
import { useWorld } from "./actions";
import { FINE_TEXT, type FineView, type VehicleView } from "./model";
import { KIND_WORD, dueReminders, type Reminder } from "./reminders";
import { isOffice, visibleFines, visibleVehicles } from "./see";
import { dayWord, kmText, momentWord, TONE } from "./words";
import { forFleetCount } from "./work";

const VTONE = { "in-service": "ok", workshop: "warn",
  disposed: "done" } as const;

/** `#/fleet/vehicles`: the company cars, each opening its record. */
export function Vehicles() {
  const { data, state } = useDemo();
  const w = useWorld();
  const rows = visibleVehicles(data, state, w);
  const name = (id: string | undefined): string => id === undefined
    ? "Nobody" : data.people.person(id)?.name.en ?? id;
  const doc = (xs: VehicleView[]): PdfDoc => ({ kind: "list",
    title: "Company cars", subtitle: `${xs.length} cars`, landscape: true,
    sections: [{ table: { columns: ["Plate", "Car", "Held by", "Status",
      "Registration ends", "Insurance ends"], rows: xs.map((v) => [
      data.fleet.plateText(v.plate), `${v.year} ${data.fleet.vehicleName(
        v)}`, name(v.holder?.employeeId), data.fleet.statusText[v.status],
      dayWord(v.registrationEndsOn), dayWord(v.insuranceEndsOn)]) } }] });
  return (
    <FilterList title="Company cars"
      lede={isOffice(state.role) ? "Every car, who holds it and when its " +
        "papers and service run out. Registration and insurance are in " +
        "Documents expiring too." : "The cars your team holds."}
      meta={<span>Fleet: {forFleetCount(data, state)}</span>}
      rows={rows} rowKey={(v) => v.id}
      searchText={(v) => `${data.fleet.plateText(v.plate)} ${
        data.fleet.vehicleName(v)} ${name(v.holder?.employeeId)}`}
      rowHref={(v) => itemHref("vehicle", v.id)}
      {...(isOffice(state.role) ? { pdf: doc } : {})}
      segments={[{ id: "road", label: "On the road", match: (v) =>
        v.status !== "disposed" },
      { id: "free", label: "Not held", match: (v) => v.holder === null &&
        v.status === "in-service" },
      { id: "shop", label: "In the workshop", match: (v) =>
        v.status === "workshop" },
      { id: "gone", label: "Disposed", match: (v) =>
        v.status === "disposed" },
      { id: "all", label: "All", match: () => true }]}
      columns={[
        { key: "p", label: "Plate", render: (v) => data.fleet.plateText(
          v.plate) },
        { key: "c", label: "Car", render: (v) => `${v.year} ${v.colour} ${
          data.fleet.vehicleName(v)}` },
        { key: "h", label: "Held by", render: (v) => name(
          v.holder?.employeeId) },
        { key: "s", label: "Status", render: (v) => (
          <StatusPill tone={VTONE[v.status]}>{data.fleet.statusText[
            v.status]}</StatusPill>) },
        { key: "r", label: "Registration ends", render: (v) => dayWord(
          v.registrationEndsOn) },
        { key: "i", label: "Insurance ends", render: (v) => dayWord(
          v.insuranceEndsOn) },
        { key: "k", label: "Odometer", end: true, render: (v) => kmText(
          v.odometerKm) }]}
      empty="No cars to show." />
  );
}

/** `#/fleet/fines`: the fines inbox. Employees use My car and fines. */
export function Fines() {
  const { data, state } = useDemo();
  const w = useWorld();
  const rows = visibleFines(data, state, w);
  const office = isOffice(state.role);
  const name = (id: string | null): string => id === null
    ? "Driver not on record" : data.people.person(id)?.name.en ?? id;
  const doc = (xs: FineView[]): PdfDoc => ({ kind: "list",
    title: "Traffic fines", subtitle: `${xs.length} fines`, landscape: true,
    sections: [{ table: { columns: ["Notice", "Date and time", "Car",
      "Driver", "Offence", "Amount", "Status"], rows: xs.map((f) => [
      f.fine.number, momentWord(f.fine.at), data.fleet.plateText(
        f.vehicle.plate), name(f.driverId), f.fine.offence,
      { fils: f.fine.amount }, FINE_TEXT[f.status]]) } }] });
  return (
    <>
    <DropBar target="fine" />
    <FilterList title="Traffic fines"
      lede={state.role === "gm" ? "Fines the company is asked to pay, and " +
        "recovery proposals, waiting for your sign-off."
        : "Each fine is linked to the car and to whoever held it at that " +
          "date and time, and the driver is told in the app."}
      meta={<span>Fleet: {forFleetCount(data, state)}</span>}
      rows={rows} rowKey={(f) => f.id}
      searchText={(f) => `${f.fine.number} ${f.fine.offence} ${
        data.fleet.plateText(f.vehicle.plate)} ${name(f.driverId)}`}
      rowHref={(f) => itemHref("fine", f.id)}
      avatar={(f) => f.driverId === null ? undefined
        : { id: f.driverId, name: name(f.driverId) }}
      {...(office ? { pdf: doc } : {})}
      segments={[
        { id: "act", label: state.role === "gm" ? "To sign off" : "To act on",
          match: (f) => state.role === "gm" ? f.waiting !== null
            : f.status === "new" || f.status === "driver-notified" ||
              f.status === "disputed" },
        { id: "mid", label: "In progress", match: (f) =>
          f.status === "to-recover" || f.waiting !== null },
        { id: "done", label: "Settled", match: (f) =>
          f.status === "paid-by-company" || f.status === "recovered" ||
          f.status === "closed" },
        { id: "all", label: "All", match: () => true }]}
      columns={[
        { key: "n", label: "Fine", render: (f) => `${f.fine.offence}, ${
          data.fleet.plateText(f.vehicle.plate)}` },
        { key: "w", label: "When", render: (f) => momentWord(f.fine.at) },
        { key: "d", label: "Driver at the time", render: (f) =>
          name(f.driverId) },
        { key: "a", label: "Amount", end: true, render: (f) => (
          <Money value={f.fine.amount} size="sm" />) },
        { key: "p", label: "Points", end: true, render: (f) =>
          f.fine.points },
        { key: "s", label: "Status", render: (f) => (
          <StatusPill tone={TONE[f.status]}>{f.waiting === null
            ? FINE_TEXT[f.status] : "Waiting for sign-off"}</StatusPill>) }]}
      empty="No fines to show." />
    </>
  );
}

/** `#/fleet/reminders`: what is due, each opening its record. */
export function Reminders() {
  const { data } = useDemo();
  const w = useWorld();
  const rows = dueReminders(data, w);
  const doc = (xs: Reminder[]): PdfDoc => ({ kind: "list",
    title: "Fleet reminders", subtitle: `${xs.length} due`,
    sections: [{ table: { columns: ["Reminder", "What", "Date"],
      rows: xs.map((r) => [KIND_WORD[r.kind], r.title, dayWord(r.dueOn)]) }
    }] });
  return (
    <FilterList title="Fleet reminders"
      lede={"Made by the system from the dates and the notices: papers " +
        "that end, services, early-payment windows and driving licences."}
      rows={rows} rowKey={(r) => r.id} pdf={doc}
      searchText={(r) => `${r.title} ${KIND_WORD[r.kind]}`}
      rowHref={(r) => itemHref("fleet-reminder", r.id)}
      segments={[{ id: "all", label: "All", match: () => true },
        ...(["registration", "insurance", "service", "discount",
          "licence"] as const).map((k) => ({ id: k, label: KIND_WORD[k],
          match: (r: Reminder) => r.kind === k }))]}
      columns={[
        { key: "k", label: "Reminder", render: (r) => KIND_WORD[r.kind] },
        { key: "t", label: "What", render: (r) => r.title },
        { key: "d", label: "Date", render: (r) => dayWord(r.dueOn) },
        { key: "s", label: "State", render: (r) => (
          <StatusPill tone={r.daysLeft < 0 ? "stop" : "warn"}>{r.daysLeft <
            0 ? "Past" : r.daysLeft === 0 ? "Today"
              : `${r.daysLeft} days`}</StatusPill>) }]}
      empty="Nothing is due." />
  );
}
