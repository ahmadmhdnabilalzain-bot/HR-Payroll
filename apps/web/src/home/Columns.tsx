import { mayDecide } from "../demo/approvals";
import { isBlocking, openIssues } from "../demo/derive";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { requestRows } from "../demo/time-off";
import {
  formatDayMonth,
  formatMonthName,
  formatNumber,
} from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { gmBoard, hrBoard } from "./board/tiles";
import { titleIn } from "./inbox/lang";
import { areaHref } from "./inbox/model";
import { payStage } from "./payStage";
import { Digest, type DigestLine } from "./today/Digest";
import { byMode, daysToPay, type HomeMode } from "./today/mode";
import { ModeLine } from "./today/ModeLine";
import { Priorities, TOP, type PriorityRow } from "./today/Priorities";
import { Provenance } from "./today/Provenance";
import { waitingRows } from "./waiting";
import s from "./today/List.module.css";
import { useRunApproval } from "../demo/actions";

/**
 * "Waiting for a decision": the top four (in the mode's order), each a
 * whole-row link ending in its verb (Decide, with D, when the viewer
 * decides; Open otherwise). "All N priorities" opens the rest of Home;
 * past four, "N more" opens the decisions page.
 */
export function Decisions(p: { onAll(): void; mode: HomeMode }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const waiting = waitingRows(data, state);
  const tiles = state.role === "gm" ? gmBoard(data, state)
    : hrBoard(data, state);
  const decide = t("home.decDecide");
  const rows: PriorityRow[] = [
    ...byMode(waiting.approvals, p.mode).map((a): PriorityRow => {
      const mine = mayDecide(data, state.role, a);
      return { key: a.id, what: a.title[lang],
        who: `${data.employee(a.employeeId ?? a.makerId).name[lang]}, ` +
          formatDayMonth(a.requestedOn, lang),
        href: itemHref("decision", a.id),
        verb: mine ? decide : t("home.decOpen"),
        hint: mine ? "D" : undefined,
        person: { id: a.employeeId ?? a.makerId,
          name: data.employee(a.employeeId ?? a.makerId).name[lang] },
        tone: mine ? "accent" : "info" };
    }),
    ...waiting.tasks.map((x): PriorityRow => ({ key: x.id,
      what: titleIn(x, lang), who: x.detail, href: x.href, verb: decide,
      hint: "D" })),
  ];
  const more = waiting.total - TOP;
  return (
    <Priorities id="dec-title" title={t("home.decTitle")}
      count={waiting.total} rows={rows} empty={t("home.decNone")}
      all={{ label: t("home.decAll", { count: tiles.length }),
        href: "#all-priorities", onOpen: p.onAll }}
      note={more > 0 && (
        <p className={s.note}>
          <a className={s.all} href={hrefOf("home", "decisions")}>
            {t("home.decMore", { count: more })}</a>
        </p>
      )}
      foot={<Provenance source={t("home.srcDecisions")} />} />
  );
}

/**
 * "Fix": what stops or spoils the run, the stopping ones first; the
 * top four, with "All N" opening the rest of Home (the full list).
 */
export function Fixes(p: { onAll(): void; mode: HomeMode }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const list = openIssues(data, state)
    .sort((a, b) => Number(isBlocking(b)) - Number(isBlocking(a)));
  const held = list.filter(isBlocking).length;
  const hr = state.role === "hr";
  const month = formatMonthName(data.headline().runMonth, lang);
  const rows = list.map((i): PriorityRow => ({ key: i.id,
    what: i.employeeId === null ? i.title[lang]
      : data.employee(i.employeeId).name[lang],
    who: i.title[lang], href: itemHref("pay-issue", i.id),
    verb: hr ? t("home.fixAct") : t("home.decOpen"),
    hint: hr ? "F" : undefined,
    ...(i.employeeId === null ? {} : { person: { id: i.employeeId,
      name: data.employee(i.employeeId).name[lang] } }),
    tone: hr ? "attention" : "info" }));
  return (
    <Priorities id="fix-title" title={t("home.fixTitle")}
      count={list.length} rows={rows} empty={t("home.fixNone")}
      lead={<ModeLine mode={p.mode} />}
      all={list.length > TOP ? { label: t("home.fixAll", {
        count: formatNumber(list.length, lang) }),
      href: "#all-priorities", onOpen: p.onAll } : undefined}
      note={held > 0 && (
        <p className={s.note}>{t("home.fixNote", { count: held })}</p>
      )}
      foot={<Provenance verb="checked"
        source={t("home.srcChecks", { month })} />} />
  );
}

/**
 * The Today digest (was "Coming up"): dated lines, not cards. Who is
 * out today, the sign-off and pay days, the next leave to start, the
 * nearest paper that ends and, once pay has gone, the file and the
 * paid mark. Each line opens what it speaks of.
 */
export function TodayDigest() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const run = useRunApproval();
  const cal = data.payCalendar();
  const day = data.board.today();
  const away = day.absent + day.noRecord;
  const asOf = cal.asOf;
  const date = (iso: string): string => formatDayMonth(iso, lang);
  const doc = [...data.documents()].sort((a, b) => a.daysLeft - b.daysLeft)
    .find((d) => d.daysLeft >= 0);
  const leave = requestRows(data, state).filter((r) => r.state === "booked"
    && r.startDate > asOf).sort((a, b) =>
    a.startDate.localeCompare(b.startDate))[0];
  const stage = run.phase === "file" ? payStage(state) : null;
  const left = daysToPay(cal);
  const lines: DigestLine[] = [
    { key: "out", on: asOf, when: t("home.comingToday"), sub: date(asOf),
      text: t("home.comingOut", { count: away,
        out: formatNumber(away, lang),
        leave: formatNumber(day.leave, lang) }),
      href: areaHref({ data, state }, "time.today") ?? hrefOf("home") },
    ...(stage === null ? [{ key: "sign",
      on: cal.approveBy, when: date(cal.approveBy),
      text: t("home.comingSign"), href: hrefOf("pay-run", "approve") }]
      : []),
    ...(stage === "issued" || stage === "paid" ? [{ key: "issued",
      on: asOf, when: date(asOf), text: t("home.digestIssued"),
      href: hrefOf("pay-run", "pay") }] : []),
    { key: "pay", on: cal.payday, when: date(cal.payday),
      sub: left > 0 ? t("home.paysIn", { count: left }) : "",
      text: stage === "paid" ? t("home.digestPaid") : t("home.comingPay"),
      href: hrefOf("pay-run", "pay") },
    ...(leave === undefined ? [] : [{ key: "leave", on: leave.startDate,
      when: date(leave.startDate), text: t("home.digestLeave", {
        name: data.employee(leave.employeeId).name[lang] }),
      href: hrefOf("people", leave.employeeId) }]),
    ...(doc === undefined ? [] : [{ key: "doc", on: doc.expiresOn,
      when: date(doc.expiresOn), text: t("home.comingDoc", {
        name: data.employee(doc.employeeId).name[lang],
        kind: doc.kind[lang] }),
      href: hrefOf("people", doc.employeeId) }]),
  ];
  return (
    <Digest id="up-title" title={t("home.digestTitle")} lines={lines}
      foot={<Provenance source={t("home.srcDigest")} />} />
  );
}
