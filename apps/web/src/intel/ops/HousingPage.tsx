import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { mayAct } from "./access";
import { MOVE_STEPS, stepBooked, suggestBed, unitRows, waiting,
  type BedRow, type UnitRow } from "./housing";
import { addDaysIso } from "./source";
import { Basis, Page, Strip, useAct, useOps } from "./ui";
import s from "./ops.module.css";
import {
  Avatar, Card, SectionHeader, StatusChip,
} from "../../ui/kit";

/**
 * `#/intel/housing`: units, beds, who sleeps where, lease and utility
 * dates, and the open bed nearest an incoming hire's site. A field
 * module, off for a bank or insurer unless HR switches it on. The
 * municipal limit is the company's own entry with its source.
 */
export function HousingPage() {
  const c = useOps();
  const { t } = useLocale();
  const units = unitRows(c);
  const open = units.reduce((n, u) => n + u.open, 0);
  const beds = units.reduce((n, u) => n + u.beds.length, 0);
  const lim = c.set.municipal;
  return (
    <Page id="intel-housing" title={t("swIntelOps.hsTitle")}
      lede={t("swIntelOps.hsLede")}>
      <Strip items={[[t("swIntelOps.hsStripBeds"), beds],
        [t("swIntelOps.hsStripOpen"), open],
        [t("swIntelOps.hsStripWaiting"), waiting(c).length],
        [t("swIntelOps.hsStripOver"), units.reduce((n, u) =>
          n + u.overLimit.length, 0)]]} />
      <Incoming />
      <ul className={s.list} aria-label={t("swIntelOps.hsUnits")}>
        {units.map((u) => <Unit key={u.id} u={u} />)}
      </ul>
      <Basis>{lim === null ? t("swIntelOps.hsBasisNoLimit")
        : t("swIntelOps.hsBasisLimit", { n: String(lim.perRoom),
          source: lim.source })} {t("swIntelOps.hsBasisTail")}</Basis>
    </Page>
  );
}

function Incoming() {
  const c = useOps();
  const { t } = useLocale();
  const act = useAct();
  const rows = waiting(c);
  const can = mayAct(c.viewer);
  if (rows.length === 0) return null;
  return (
    <Card as="section" labelledBy="hs-in" container>
      <SectionHeader level={2} id="hs-in" title={t("swIntelOps.hsIncoming")} />
      <ul className={s.list}>
        {rows.map((h) => {
          const sg = suggestBed(c, h);
          return (
            <Card as="li" variant="flat" pad="md" key={h.id} container>
              <div className={s.cardHead}>
                <div className={s.personHead}>
                  <Avatar id={h.id} name={h.name} size={32} />
                  <SectionHeader level={3} title={h.name} />
                </div>
                <span className={s.meta}>{t("swIntelOps.hsStarts", {
                  date: h.startsOn, site: c.d.intelOps.sites.find((x) =>
                    x.id === h.siteId)?.name ?? h.siteId })}</span>
              </div>
              {sg === null ? (
                <p className={s.muted}>{t("swIntelOps.hsNoBed")}</p>) : (
                <>
                  <p>{sg.sameSite ? t("swIntelOps.hsNearestSame",
                    { unit: sg.unitName, room: sg.room })
                    : t("swIntelOps.hsNearestFar", { unit: sg.unitName,
                      room: sg.room, km: String(sg.km) })}</p>
                  {can && (
                    <button type="button" className={`${b.btn} ${b.primary}`}
                      onClick={() => act.log({ kind: "hs-assign",
                        bedId: sg.bedId, personKey: h.id, name: h.name },
                      t("swIntelOps.hsAssigned", { name: h.name }))}>
                      {t("swIntelOps.hsAssignBtn")}</button>)}
                </>)}
            </Card>);
        })}
      </ul>
    </Card>
  );
}

function Unit(p: { u: UnitRow }) {
  const u = p.u;
  const c = useOps();
  const { t } = useLocale();
  const lease = c.d.intelOps.units.find((x) => x.id === u.id)!.monthlyLease;
  return (
    <Card as="li" variant="flat" pad="md" container>
      <div className={s.cardHead}>
        <SectionHeader level={3} title={u.name} />
        <StatusChip tone="neutral">{t("swIntelOps.hsBedsOpen",
          { open: String(u.open), beds: String(u.beds.length) })}</StatusChip>
      </div>
      <p className={s.meta}>{t("swIntelOps.hsUnitMeta", {
        site: u.siteName, ends: u.leaseEndsOn,
        days: String(u.leaseDaysLeft), kind: u.utilityKind,
        due: u.utilityDueOn })}{" "}<Money value={lease} /></p>
      {u.overLimit.map((r) => (
        <Card key={r.room} variant="tinted" tone="attention" pad="sm"
          informational>
          <p role="status">{t("swIntelOps.hsOverLimit", { room: r.room,
            n: String(r.people) })}</p>
        </Card>))}
      <ul className={s.list}>
        {u.beds.map((bed) => <Bed key={bed.id} bed={bed} />)}
      </ul>
    </Card>
  );
}

function Bed(p: { bed: BedRow }) {
  const c = useOps();
  const { t } = useLocale();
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
      note: t("swIntelOps.hsTaskNote") }, (taskId) => ({
      kind: "hs-step", personKey: key, step, taskId }),
    t("swIntelOps.hsStepBooked"));
  };
  return (
    <li className={s.cardHead}>
      <span>{p.bed.room}, {p.bed.id.split("-").slice(-1)[0]}:{" "}
        {o === null ? <em>{t("swIntelOps.hsOpen")}</em>
          : <strong>{o.name}</strong>}</span>
      {o !== null && can && (
        <span className={s.actions}>
          {bookIn === null ? (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => book("move-in")}>
              {t("swIntelOps.hsBookMoveIn")}</button>)
            : <StatusChip tone="positive">
              {t("swIntelOps.hsMoveInBooked")}</StatusChip>}
          {bookOut === null ? (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => book("move-out")}>
              {t("swIntelOps.hsMoveOut")}</button>)
            : <StatusChip tone="positive">
              {t("swIntelOps.hsMoveOutBooked")}</StatusChip>}
        </span>)}
    </li>
  );
}
