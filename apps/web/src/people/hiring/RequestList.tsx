import { useId, useState, type ReactNode } from "react";
import type { RequestStatus } from "../../demo/data/hiring-types";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Icon } from "../../ui/Icon";
import {
  Avatar, Card, IconChip, SectionHeader, StatTile, StatusChip,
  type KitTone,
} from "../../ui/kit";
import {
  Bell, Briefcase, FileCheck2, ListChecks, Target, type LucideIcon,
} from "../../ui/kit/icons";
import { PageFoot } from "../../ui/templates/PageFoot";
import { PageHead } from "../../ui/templates/PageHead";
import { SEARCH_MIN, SHORT_LIST } from "../../ui/templates/FilterList";
import {
  lastRecord, saveView, savedView,
} from "../../ui/templates/listMotion";
import type { Tone } from "../moves/view";
import {
  actsFor,
  financeHolds,
  mayRaise,
  requestHref,
  timelineOf,
  visibleRequests,
  type RequestNow,
} from "./model";
import k from "./hiring-requests.module.css";

export const REQUEST_TONE: Record<RequestStatus, Tone> = {
  "with-hr": "info", changes: "warn", "with-gm": "info", open: "ok",
  "on-hold": "warn", declined: "neutral", withdrawn: "neutral",
  filled: "neutral" };

const REVIEW: readonly RequestStatus[] = ["with-hr", "changes", "with-gm"];
const OPEN: readonly RequestStatus[] = ["open", "on-hold"];

/** The status tone, as the kit's own tone (the word says the state). */
const KIT: Record<Tone, KitTone> = { info: "info", warn: "attention",
  ok: "positive", neutral: "neutral" };

/** One mark per filter, for its summary tile. */
const MARK: Record<string, LucideIcon> = { me: Bell, review: FileCheck2,
  open: Target, closed: ListChecks };

interface Segment {
  id: string;
  label: string;
  match(r: RequestNow): boolean;
}

/** An "All" segment, by id or by its word: never a summary tile. */
const isAll = (id: string, label: string): boolean =>
  id === "all" || /^all\b/i.test(label);

/** Column header, then a cell: the label shows only on a phone. */
function Cell(p: { label: string; end?: boolean; main?: boolean;
  children: ReactNode }) {
  return (
    <span className={p.main === true ? k.main : k.cell}
      data-end={p.end === true ? "true" : undefined}>
      {p.main !== true && <span className={k.cellLabel}>{p.label}</span>}
      {p.children}
    </span>
  );
}

/** P10: every hiring request the role may see, newest first. */
export function RequestList() {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const me = personFor(data, state.role);
  const rows = [...visibleRequests(data, state)].reverse();
  const mine = (r: RequestNow): boolean =>
    actsFor(r, state.role, me, financeHolds(r, state.hirePol))
      .some((a) => a.primary);
  /** "In 21 days" to the offer target, or late, for open positions. */
  const plan = (r: RequestNow): string => {
    if (r.status !== "open") return "";
    const late = timelineOf(data, state, r).find((m) =>
      m.state === "overdue");
    if (late !== undefined) {
      return t("swHiring.rlBehind", { label: late.label });
    }
    const n = data.hiring.daysLeft(r.signedOffIso, r.timeToFillDays);
    return n === null ? "" : n < 0 ? t("swHiring.gPast", { n: -n })
      : t("swHiring.rlToFill", { n });
  };
  const manager = state.role === "manager";
  const title = manager ? t("swHiring.rlTitleMine")
    : t("swHiring.gReqsTitle");
  const id = useId();
  const segments: Segment[] = [
    ...(manager ? [{ id: "all", label: t("swHiring.gAll"),
      match: () => true }] : []),
    { id: "me", label: t("swHiring.rlWaiting"), match: mine },
    { id: "review", label: t("swHiring.rlReview"), match: (r) =>
      REVIEW.includes(r.status) },
    { id: "open", label: t("swHiring.rlOpen"), match: (r) =>
      OPEN.includes(r.status) },
    { id: "closed", label: t("swHiring.rlClosed"), match: (r) =>
      !REVIEW.includes(r.status) && !OPEN.includes(r.status) },
    ...(manager ? [] : [{ id: "all", label: t("swHiring.gAll"),
      match: () => true }])];
  // The search and the chosen filter outlive a trip to a record.
  const [key] = useState(() => location.hash);
  const [q, setQRaw] = useState(() => savedView()?.q ?? "");
  const [seg, setSegRaw] = useState(() => savedView()?.seg ??
    segments[0]?.id ?? "");
  const setQ = (v: string): void => {
    setQRaw(v);
    saveView(key, { q: v, seg });
  };
  const setSeg = (v: string): void => {
    setSegRaw(v);
    saveView(key, { q, seg: v });
  };
  const searching = rows.length >= SEARCH_MIN;
  // A chip with nothing in it is left out (never the first or the
  // chosen one); one chip is no choice, so then there is no chip row.
  const chips = segments.filter((x, i) => i === 0 || x.id === seg ||
    rows.some(x.match));
  const chipRow = rows.length > 0 && chips.length > 1;
  const active = chipRow ? segments.find((x) => x.id === seg) : undefined;
  const words = !searching ? []
    : q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = rows.filter((r) => (active === undefined ||
    active.match(r)) && words.every((w) =>
    `${r.title} ${r.number} ${r.departmentText} ${r.raisedByName}`
      .toLowerCase().includes(w)));
  // Up to five rows: a tile per status with rows, else the total.
  const counted = segments.filter((x) => !isAll(x.id, x.label))
    .map((x) => ({ id: x.id, label: x.label,
      n: rows.filter(x.match).length }))
    .filter((x) => x.n > 0);
  const figures = counted.length > 0 ? counted
    : [{ id: "", label: t("tpl.inList"), n: rows.length }];
  const band = rows.length > 0 && rows.length <= SHORT_LIST ? figures : [];
  const emptyChoice = words.length > 0 || (active !== undefined &&
    active !== segments[0]);
  return (
    <>
      <PageHead title={title} lede={t("swHiring.rlLede")} state={{
        word: rows.length === 0 ? t("tpl.stateEmpty")
          : t("tpl.stateRows", { n: rows.length }) }}
        actions={mayRaise(state.role) ? (
          <a className={`${b.btn} ${b.primary}`}
            href={hrefOf("people", "hiring", "requests", "new")}>
            {t("swHiring.gRequestHire")}</a>
        ) : undefined} />
      <div className={k.grid}>
        {band.length > 0 && (
          <div role="group" className={k.wide}
            aria-label={t("tpl.summary")}>
            <div className={k.grid}>
              {band.map((x) => (
                <div key={x.id || "total"} className={k.tile}>
                  <StatTile label={x.label} value={x.n}
                    icon={MARK[x.id] ?? Briefcase} />
                </div>
              ))}
            </div>
          </div>
        )}
        {rows.length > 0 && (searching || chipRow) && (
          <div className={k.toolbar}>
            {searching && (
              <label className={k.search}>
                <Icon name="search" />
                <span className="visually-hidden">{t("tpl.search")}</span>
                <input type="search" value={q} autoComplete="off"
                  placeholder={t("tpl.search")}
                  onChange={(e) => setQ(e.target.value)} />
              </label>
            )}
            {chipRow && (
              <div className={k.chips} role="group"
                aria-label={t("tpl.filter")}>
                {chips.map((x) => {
                  const n = rows.filter(x.match).length;
                  return (
                    <button key={x.id} type="button"
                      className={k.chip} aria-pressed={seg === x.id}
                      onClick={() => setSeg(x.id)}>
                      {x.label}
                      {n === 0 ? null : (
                        <span className={k.count}>{n}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
            <span className={k.shown} aria-live="polite">
              {t("tpl.shown", { n: shown.length, total: rows.length })}
            </span>
          </div>
        )}
        <Card as="section" labelledBy={id} pad="md"
          className={k.wide}>
          <SectionHeader id={id} title={title} />
          {shown.length === 0 ? (
            <div className={k.empty} role="status">
              {emptyChoice && rows.length > 0 ? (
                <>
                  <span className={k.kicker}>{t("tpl.noResults")}</span>
                  <h3 className={k.emptyTitle}>{t("tpl.noMatchTitle")}</h3>
                  <p className={k.emptyText}>
                    {t("tpl.noMatch", { n: rows.length })}</p>
                  <button type="button"
                    className={`${b.btn} ${b.secondary}`}
                    onClick={() => {
                      setQRaw("");
                      setSegRaw(segments[0]?.id ?? "");
                      saveView(key, { q: "", seg: segments[0]?.id ?? "" });
                    }}>{t("tpl.clearAll")}</button>
                </>
              ) : (
                <>
                  <span className={k.kicker}>{rows.length === 0
                    ? t("tpl.firstUse") : t("tpl.noResults")}</span>
                  <h3 className={k.emptyTitle}>{rows.length === 0
                    ? t("tpl.emptyTitle") : t("tpl.nothingHere")}</h3>
                  <p className={k.emptyText}>{t("swHiring.rlEmpty")}</p>
                </>
              )}
            </div>
          ) : (
            <>
              <div className={`${k.line} ${k.colHead}`} aria-hidden="true">
                <span>{t("swHiring.gRole")}</span>
                <span>{t("swHiring.rlColRequest")}</span>
                <span>{t("swHiring.gDepartment")}</span>
                <span>{t("swHiring.rlColRaisedBy")}</span>
                <span>{t("swHiring.gStatus")}</span>
                <span>{t("swHiring.rlColPlan")}</span>
                <span data-end="true">{t("swHiring.gStart")}</span>
              </div>
              <ul className={k.rows}>
                {shown.map((r) => {
                  const href = requestHref(r.id);
                  return (
                    <li key={r.id} className={k.item}>
                      <a className={`${k.line} ${k.row}`} href={href}
                        data-row=""
                        aria-current={href === lastRecord() ? "true"
                          : undefined}>
                        <Cell label={t("swHiring.gRole")} main>
                          {r.title}
                        </Cell>
                        <Cell label={t("swHiring.rlColRequest")}>
                          {r.number}
                        </Cell>
                        <Cell label={t("swHiring.gDepartment")}>
                          {r.departmentText}
                        </Cell>
                        <Cell label={t("swHiring.rlColRaisedBy")}>
                          <span className={k.person}>
                            <Avatar id={r.raisedById} name={r.raisedByName}
                              size={32} />
                            <span>{r.raisedByName}</span>
                          </span>
                        </Cell>
                        <Cell label={t("swHiring.gStatus")}>
                          <StatusChip tone={KIT[REQUEST_TONE[r.status]]}>
                            {data.hiring.statusText[r.status]}
                          </StatusChip>
                        </Cell>
                        <Cell label={t("swHiring.rlColPlan")}>
                          {plan(r)}
                        </Cell>
                        <Cell label={t("swHiring.gStart")} end>
                          {r.start.display}
                        </Cell>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </Card>
      </div>
      <PageFoot />
    </>
  );
}
