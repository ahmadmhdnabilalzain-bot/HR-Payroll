import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { formatDate } from "../../i18n/format";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Page, Pill, Strip, useDo } from "../ui";
import s from "../desk.module.css";
import { fuelDoc } from "./doc";
import { askTask, fleetOn, flagged, IDEA, picture, REASON_WORD, TWO_FILLS_DAYS,
  type Fill } from "./model";

/**
 * `#/desk/fuel`: the month's fuel-card fills with the few that are
 * worth a question: a fill for a car nobody held or that was in the
 * workshop, and a second fill within two days. A person marks one fine
 * or asks the driver, as a task. A flag is never a finding; no pay is
 * touched and no fleet total moves. Amounts follow Hide amounts.
 */
export function Fuel(p: { rest: string[] }) {
  const c = useDeskLite();
  const { state } = useDemo();
  const pic = picture(c, state);
  const [id] = p.rest;
  const list = flagged(pic);
  const shown = id === undefined ? list
    : pic.fills.filter((x) => x.fill.id === id);
  const day = (iso: string): string => formatDate(iso, "en");
  const name = (who: string | null): string => who === null ? ""
    : c.name(who);
  return (
    <Page id="fuel" title="Fuel card fills"
      state={!fleetOn() ? { word: "Fleet off" }
        : list.some((x) => x.state === "to-look-at")
          ? { word: `${String(list.filter((x) => x.state === "to-look-at")
            .length)} to look at`, tone: "warning" }
          : { word: "Nothing to look at", tone: "success" }}
      lede="The month's fills, and the few worth a question."
      {...(id === undefined ? {} : { back: { label: "Fuel card fills",
        href: hrefOf("desk", "fuel") } })}
      actions={<DownloadDoc filename="fuel-fills"
        doc={() => fuelDoc(pic, name, c.asOf)} />}>
      {!fleetOn() ? (
        <p className={s.warn} role="status">The fleet is not on for your
          company, so there are no fuel lines to read.</p>
      ) : (
        <>
          <Strip items={[["Fills this month", pic.fills.length],
            ["To look at", list.filter((x) => x.state === "to-look-at")
              .length], ["Asked or marked fine", list.filter((x) =>
              x.state !== "to-look-at").length],
            ["Cars that agree with the statement",
              `${String(pic.tie.filter((t) => t.equal).length)} of ` +
                String(pic.tie.length)]]} />
          {shown.length === 0 ? <p className={s.muted}>Nothing to look at.
            </p> : (
            <ul className={s.list} aria-label="To look at">
              {shown.map((x) => <Card key={x.fill.id} x={x} day={day} />)}
            </ul>)}
          <FillTable fills={pic.fills} name={name} day={day} />
        </>)}
      <Basis>Read from: the fleet's cars, who held them and when, and
        this month's fuel-card lines. The fleet list keeps one line a
        month; the day lines here are sample detail that adds up to it,
        and a count at the top says so car by car. A fill is shown when no
        one held the car that day, the car was in the workshop, or it came
        within {String(TWO_FILLS_DAYS)} days of the last. Leave and travel
        are not read. A flag is a question; no one is judged by it.</Basis>
    </Page>
  );
}

function Card(p: { x: Fill; day(iso: string): string }) {
  const { x } = p;
  const c = useDeskLite();
  const act = useDo();
  const task = askTask(x, c.asOf, p.day);
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>
          <a href={itemHref("desk", deskItemId("fuel", x.fill.id))}>
            {x.carName}, {p.day(x.fill.on)}</a></h2>
        <Pill strong={x.state === "to-look-at"}>{x.state === "to-look-at"
          ? "To look at" : x.state === "fine" ? "Marked fine"
            : "Driver asked"}</Pill>
      </div>
      <p className={s.meta}>{x.driverId === null
        ? "Driver: none on record" : `Held by ${c.name(x.driverId)}`}. Fill{" "}
      <Money value={x.amount} size="sm" />.</p>
      <ul>{x.reasons.map((r) => <li key={r}>{REASON_WORD[r]}</li>)}</ul>
      {x.state === "to-look-at" && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.log({ idea: IDEA, kind: "fuel-ok",
              ref: x.fill.id }, "Marked fine.")}>Looked, it is fine
          </button>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act.book({ title: task.title,
              assigneeId: x.driverId ?? personFor(c.d, "hr"),
              dueDate: task.dueDate, note: task.note },
            { idea: IDEA, kind: "fuel-ask", ref: x.fill.id },
            "Question sent as a task.")}>
            {x.driverId === null ? "Ask HR to check" : "Ask the driver"}
          </button>
        </div>)}
    </li>
  );
}

function FillTable(p: { fills: readonly Fill[];
  name(id: string | null): string; day(iso: string): string }) {
  return (
    <div className={s.tableWrap}>
      <table className={s.table} aria-label="All fills">
        <thead><tr><th>Day</th><th>Car</th><th>Held by</th><th>Fill</th>
          <th>Note</th></tr></thead>
        <tbody>
          {p.fills.map((x) => (
            <tr key={x.fill.id}>
              <td>{p.day(x.fill.on)}</td><td>{x.carName}</td>
              <td>{x.driverId === null ? "None on record"
                : p.name(x.driverId)}</td>
              <td><Money value={x.amount} size="sm" /></td>
              <td>{x.reasons.length === 0 ? "" : "To look at"}</td>
            </tr>))}
        </tbody>
      </table>
    </div>
  );
}
