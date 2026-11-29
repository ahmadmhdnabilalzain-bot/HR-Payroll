import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { mayAct } from "./access";
import { MOVE_STEPS, stepBooked, suggestBed, unitRows, waiting,
  type BedRow, type UnitRow } from "./housing";
import { addDaysIso } from "./source";
import { Basis, Page, Pill, Strip, useAct, useOps } from "./ui";
import s from "./ops.module.css";

/**
 * `#/intel/housing`: units, beds, who sleeps where, lease and utility
 * dates, and the open bed nearest an incoming hire's site. A field
 * module, off for a bank or insurer unless HR switches it on. The
 * municipal limit is the company's own entry with its source.
 */
export function HousingPage() {
  const c = useOps();
  const units = unitRows(c);
  const open = units.reduce((n, u) => n + u.open, 0);
  const beds = units.reduce((n, u) => n + u.beds.length, 0);
  const lim = c.set.municipal;
  return (
    <Page id="intel-housing" title="Housing and beds"
      lede="Where staff sleep, which beds are open, and the lease and utility
        dates that need renewing.">
      <Strip items={[["Beds", beds], ["Open beds", open],
        ["Waiting for a bed", waiting(c).length],
        ["Rooms over the limit", units.reduce((n, u) =>
          n + u.overLimit.length, 0)]]} />
      <Incoming />
      <ul className={s.list} aria-label="Accommodation units">
        {units.map((u) => <Unit key={u.id} u={u} />)}
      </ul>
      <Basis>{lim === null
        ? "No municipal limit has been entered, so no room is checked " +
          "against one. Enter the number and where you read it in Setup."
        : `Rooms are checked against ${String(lim.perRoom)} people per ` +
          `room, as entered by the company (source: ${lim.source}). It is ` +
          "a warning, not a ruling."} Lease and utility dates also appear in
        Documents expiring while this module is on.</Basis>
    </Page>
  );
}

function Incoming() {
  const c = useOps();
  const act = useAct();
  const rows = waiting(c);
  const can = mayAct(c.viewer);
  if (rows.length === 0) return null;
  return (
    <section className={s.section} aria-labelledby="hs-in">
      <h2 className={s.h2} id="hs-in">Incoming hires</h2>
      <ul className={s.list}>
        {rows.map((h) => {
          const sg = suggestBed(c, h);
          return (
            <li key={h.id} className={s.card}>
              <div className={s.cardHead}>
                <strong>{h.name}</strong>
                <span className={s.meta}>{`Starts ${h.startsOn}, site: ` +
                  (c.d.intelOps.sites.find((x) => x.id === h.siteId)?.name
                    ?? h.siteId)}</span>
              </div>
              {sg === null ? <p className={s.muted}>No open bed.</p> : (
                <>
                  <p>{`Nearest open bed: ${sg.unitName}, ${sg.room} ` +
                    (sg.sameSite ? "(same site)." : `(${String(sg.km)} km ` +
                      "from their site).")}</p>
                  {can && (
                    <button type="button" className={`${b.btn} ${b.primary}`}
                      onClick={() => act.log({ kind: "hs-assign",
                        bedId: sg.bedId, personKey: h.id, name: h.name },
                      `${h.name} assigned to a bed.`)}>
                      Assign this bed</button>)}
                </>)}
            </li>);
        })}
      </ul>
    </section>
  );
}

function Unit(p: { u: UnitRow }) {
  const u = p.u;
  const c = useOps();
  const lease = c.d.intelOps.units.find((x) => x.id === u.id)!.monthlyLease;
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>{u.name}</h2>
        <Pill>{`${String(u.open)} of ${String(u.beds.length)} beds open`}
        </Pill>
      </div>
      <p className={s.meta}>{`${u.siteName}. Lease ends ${u.leaseEndsOn} ` +
        `(in ${String(u.leaseDaysLeft)} days). ${u.utilityKind} due ` +
        `${u.utilityDueOn}. Rent each month: `}<Money value={lease} /></p>
      {u.overLimit.map((r) => (
        <p key={r.room} className={s.warn} role="status">{`${r.room} has ` +
          `${String(r.people)} people, over the limit your company ` +
          "entered."}</p>))}
      <ul className={s.list}>
        {u.beds.map((bed) => <Bed key={bed.id} bed={bed} />)}
      </ul>
    </li>
  );
}

function Bed(p: { bed: BedRow }) {
  const c = useOps();
  const act = useAct();
  const can = mayAct(c.viewer);
  const o = p.bed.occupant;
  const key = o?.key ?? "";
  const bookIn = stepBooked(c, key, "move-in");
  const bookOut = stepBooked(c, key, "move-out");
  const hr = c.d.people.personas().hrId;
  const book = (step: "move-in" | "move-out"): void => {
    act.book({ title: `${MOVE_STEPS[step]}: ${o?.name ?? ""}`,
      assigneeId: hr, dueDate: addDaysIso(c.asOf, 5),
      note: "Booked from Housing and beds." }, (taskId) => ({
      kind: "hs-step", personKey: key, step, taskId }),
    "Checklist booked as a task.");
  };
  return (
    <li className={s.cardHead}>
      <span>{p.bed.room}, {p.bed.id.split("-").slice(-1)[0]}:{" "}
        {o === null ? <em>open</em> : <strong>{o.name}</strong>}</span>
      {o !== null && can && (
        <span className={s.actions}>
          {bookIn === null ? (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => book("move-in")}>Book move-in</button>)
            : <Pill>Move-in booked</Pill>}
          {bookOut === null ? (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => book("move-out")}>Move out</button>)
            : <Pill>Move-out booked</Pill>}
        </span>)}
    </li>
  );
}
