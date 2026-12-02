import { useLocale } from "../../i18n/LocaleProvider";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { formatDate } from "../../i18n/format";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import {
  Card, SectionHeader, StatTile, StatusChip,
} from "../../ui/kit";
import { Clock, ChartPie, ListChecks, Receipt } from "../../ui/kit/icons";
import { useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { Basis, Msg, Page, useDo } from "../ui";
import s from "./Fuel.module.css";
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
  const { t } = useLocale();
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
    <Page id="fuel" title={t("swDesk.fuelTitle")}
      state={!fleetOn() ? { word: t("swW2F.fuelFleetOff") }
        : list.some((x) => x.state === "to-look-at")
          ? { word: t("swW2F.fuelLookN", { count: String(list.filter((x) =>
            x.state === "to-look-at").length) }), tone: "warning" }
          : { word: t("swW2F.fuelNothing"), tone: "success" }}
      lede={t("swDesk.fuelLede")}
      {...(id === undefined ? {} : { back: { label: t("swDesk.fuelTitle"),
        href: hrefOf("desk", "fuel") } })}
      actions={<DownloadDoc filename="fuel-fills"
        doc={() => fuelDoc(pic, name, c.asOf)} />}>
      {!fleetOn() ? (
        <Card variant="tinted" tone="attention" informational>
          <p role="status">{t("swDesk.fuelOff")}</p>
        </Card>
      ) : (
        <>
          <div className={s.totals}>
            <StatTile flat icon={Receipt}
              label={t("swDesk.fuelStatFills")} value={pic.fills.length} />
            <StatTile flat icon={Clock} tone="attention"
              label={t("swDesk.fuelStatLook")} value={list.filter((x) =>
                x.state === "to-look-at").length} />
            <StatTile flat icon={ListChecks}
              label={t("swDesk.fuelStatDone")} value={list.filter((x) =>
                x.state !== "to-look-at").length} />
            <StatTile flat icon={ChartPie}
              label={t("swDesk.fuelStatTie")} value={t("swDesk.fuelOf", {
                n: String(pic.tie.filter((q) => q.equal).length),
                total: String(pic.tie.length) })} />
          </div>
          {shown.length === 0 ? (
            <p className={s.muted}>{t("swDesk.fuelEmpty")}</p>
          ) : (
            <ul className={s.list} aria-label={t("swDesk.fuelStatLook")}>
              {shown.map((x) => <FillCard key={x.fill.id} x={x}
                day={day} />)}
            </ul>)}
          <FillTable fills={pic.fills} name={name} day={day} />
        </>)}
      <Basis>{t("swDesk.fuelBasis", { days: String(TWO_FILLS_DAYS) })}</Basis>
    </Page>
  );
}

function FillCard(p: { x: Fill; day(iso: string): string }) {
  const { x } = p;
  const { t } = useLocale();
  const c = useDeskLite();
  const act = useDo();
  const task = askTask(x, c.asOf, p.day);
  const tone = x.state === "to-look-at" ? "attention"
    : x.state === "fine" ? "positive" : "info";
  return (
    <Card as="li" container variant="flat">
      <SectionHeader
        title={(
          <a href={itemHref("desk", deskItemId("fuel", x.fill.id))}>
            {x.carName}, {p.day(x.fill.on)}</a>)}
        action={<StatusChip tone={tone}>{x.state === "to-look-at"
          ? t("swDesk.fuelPillLook") : x.state === "fine"
            ? t("swDesk.fuelPillFine") : t("swDesk.fuelPillAsked")}
        </StatusChip>} />
      <p className={s.meta}>{x.driverId === null
        ? t("swDesk.fuelNoDriver")
        : t("swDesk.fuelHeldBy", { name: c.name(x.driverId) })}.{" "}
      <Msg k="swDesk.fuelFill" nodes={{ amount:
        <Money value={x.amount} size="sm" /> }} />.</p>
      <ul className={s.reasons}>
        {x.reasons.map((r) => <li key={r}>{REASON_WORD[r]}</li>)}
      </ul>
      {x.state === "to-look-at" && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => act.log({ idea: IDEA, kind: "fuel-ok",
              ref: x.fill.id }, t("swDesk.fuelToastFine"))}>
            {t("swDesk.fuelFineBtn")}</button>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act.book({ title: task.title,
              assigneeId: x.driverId ?? personFor(c.d, "hr"),
              dueDate: task.dueDate, note: task.note },
            { idea: IDEA, kind: "fuel-ask", ref: x.fill.id },
            t("swDesk.fuelToastAsk"))}>
            {x.driverId === null ? t("swDesk.fuelAskHr")
              : t("swDesk.fuelAskDriver")}
          </button>
        </div>)}
    </Card>
  );
}

function FillTable(p: { fills: readonly Fill[];
  name(id: string | null): string; day(iso: string): string }) {
  const { t } = useLocale();
  return (
    <Card as="section" informational ariaLabel={t("swDesk.fuelAllFills")}>
      <div className={s.tableWrap}>
        <table className={s.table} aria-label={t("swDesk.fuelAllFills")}>
          <thead><tr><th>{t("swDesk.fuelColDay")}</th>
            <th>{t("swDesk.fuelColCar")}</th>
            <th>{t("swDesk.fuelColHeld")}</th>
            <th>{t("swDesk.fuelColFill")}</th>
            <th>{t("swDesk.fuelColNote")}</th></tr></thead>
          <tbody>
            {p.fills.map((x) => (
              <tr key={x.fill.id}>
                <td>{p.day(x.fill.on)}</td><td>{x.carName}</td>
                <td>{x.driverId === null ? t("swDesk.fuelNone")
                  : p.name(x.driverId)}</td>
                <td><Money value={x.amount} size="sm" /></td>
                <td>{x.reasons.length === 0 ? ""
                  : t("swDesk.fuelPillLook")}</td>
              </tr>))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
