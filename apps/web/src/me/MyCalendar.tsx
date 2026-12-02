import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import { mayOpen } from "../nav/registry";
import { requestRows, visibleIds } from "../demo/time-off";
import { leaveHref } from "../timeoff/leaveHref";
import { MonthCalendar, type CalEvent } from "../ui/templates";
import { feedEntries } from "../meetings/feed";
import { History } from "../people/papers/History";
import { useRequests } from "../people/requests/useRequests";
import { Card } from "../ui/kit";

const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

const shift = (ym: string, step: number): string => {
  const [y, m] = ym.split("-").map(Number);
  const at = (y ?? 0) * 12 + (m ?? 1) - 1 + step;
  return `${String(Math.floor(at / 12))}-${String(at % 12 + 1)
    .padStart(2, "0")}`;
};

/**
 * E12: my calendar. Leave (booked and waiting), public holidays,
 * payday and training. A manager also sees the people they decide
 * leave for.
 */
export function MyCalendar() {
  const p = useRequests();
  const { t } = useLocale();
  const [month, setMonth] = useState(p.data.requests.asOf.slice(0, 7));
  const me = p.me;
  const manager = p.state.role === "manager";
  const team = manager ? visibleIds(p.data, p.state).filter((id) =>
    id !== me) : [];
  const who = [me, ...team];
  const types = p.data.people.leaveTypes();
  const marks = p.data.requests.marks(month);
  const leave = requestRows(p.data, p.state).filter((r) =>
    who.includes(r.employeeId) &&
    (r.state === "booked" || r.state === "waiting"));
  // No page per day: leave opens its requests, a holiday the policies,
  // payday the payslips, training the training list where allowed.
  const to = (section: Parameters<typeof hrefOf>[0], ...rest: string[])
    : string | undefined => mayOpen(p.state.role, { section, rest } as
    Parameters<typeof mayOpen>[1]) ? hrefOf(section, ...rest) : undefined;
  const leaveLabel = (typeId: string, waiting: boolean): string => {
    const name = types.find((x) => x.id === typeId)?.name[p.lang] ??
      t("swProMeDocs.meCalLeave");
    return waiting ? t("swProMeDocs.meCalLeaveWaiting", { name }) : name;
  };
  const events: CalEvent[] = [
    ...leave.map((r): CalEvent => ({ rowId: r.employeeId,
      href: leaveHref(p.data, p.state, r.employeeId),
      start: r.startDate, end: r.endDate,
      tone: r.state === "booked" ? "booked" : "waiting",
      label: leaveLabel(r.leaveTypeId, r.state === "waiting") })),
    ...marks.filter((m) => m.kind === "holiday").map((m): CalEvent => ({
      rowId: "company", start: m.from, end: m.to, tone: "holiday",
      label: m.label, href: to("me", "policies") })),
    ...marks.filter((m) => m.kind === "payday" || m.kind === "cutoff")
      .map((m): CalEvent => ({ rowId: "pay", start: m.from, end: m.to,
        tone: "shift", label: m.label, href: to("me", "payslips") })),
    ...marks.filter((m) => m.kind === "training" &&
      m.employeeId !== null && who.includes(m.employeeId))
      .map((m): CalEvent => ({ rowId: m.employeeId ?? "", start: m.from,
        end: m.to, tone: "shift",
        label: t("swProMeDocs.meCalTraining", { label: m.label }),
        href: to("people", "talent", "training") })),
    ...feedEntries(p.state.meetings.items, me, month, p.lang).map(
      (f): CalEvent => ({ rowId: me, start: f.day, end: f.day,
        tone: "shift", label: f.label, href: f.href })),
  ];
  const [y, m] = month.split("-");
  const list = events.filter((e) => e.end >= `${month}-01` &&
    e.start <= `${month}-31`).sort((a, c) =>
    a.start.localeCompare(c.start));
  return (
    <MonthCalendar title={t("swProMeDocs.meCalTitle")}
      lede={manager ? t("swProMeDocs.meCalLedeManager")
        : t("swProMeDocs.meCalLede")}
      month={month} monthLabel={`${MONTHS[Number(m) - 1] ?? ""} ${y ?? ""}`}
      rows={[...who.map((id) => ({ id, label: id === me
        ? t("swProMeDocs.meCalMe") : p.nameOf(id) })),
      { id: "company", label: t("swProMeDocs.meCalHolidays") },
      { id: "pay", label: t("swProMeDocs.meCalPayDates") }]}
      events={events} agenda={false}
      legend={{ booked: t("swProMeDocs.meCalLegendBooked"),
        waiting: t("swProMeDocs.meCalLegendWaiting"),
        holiday: t("swProMeDocs.meCalLegendHoliday"),
        shift: t("swProMeDocs.meCalLegendShift") }}
      onMonth={(step) => setMonth(shift(month, step))}>
      <Card container pad="md">
        {list.length === 0 ? <p>{t("swProMeDocs.meCalNothing")}</p> : (
          <History items={list.map((e) => ({ text: e.rowId === me ||
            e.rowId === "company" || e.rowId === "pay" ? e.label
            : `${p.nameOf(e.rowId)}: ${e.label}`,
          when: e.start === e.end ? p.when(e.start)
            : t("swProMeDocs.meCalRange", { from: p.when(e.start),
            to: p.when(e.end) }),
          tone: e.tone === "booked" ? "ok" : e.tone === "waiting" ? "warn"
            : "info", href: e.href }))} />
        )}
      </Card>
    </MonthCalendar>
  );
}
