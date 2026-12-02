import { useRef, useState } from "react";
import type { Person } from "../../demo/data/people-types";
import { useDemo } from "../../demo/state";
import { annualNow, canSeePay, requestRows } from "../../demo/time-off";
import { formatDate, formatMonth } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { awayToday } from "../../okr/store";
import { openItemsOf } from "../../people/attention";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit";
import { useHeightTween } from "../../ui/heightTween";
import { Money } from "../../ui/Money";
import { useWords } from "./words";
import s from "./people.module.css";

type Layer = "more" | "pay" | "history";

/**
 * Onion profile (LEDGER 24n): the five facts people look for every
 * day first (role and manager, today, next leave, open requests,
 * contact), then layers that open one at a time: More, Pay and contract,
 * History. The IT seat is never offered the pay layer, and amounts hide
 * with Hide amounts (Money masks itself). The layers ease open
 * (heightTween: instant under reduced motion) and are content in the
 * page by default.
 */
export function Onion(q: { person: Person }) {
  const { lang } = useLocale();
  const say = useWords();
  const { data, state } = useDemo();
  const x = q.person;
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(0);
  useHeightTween(box, open);
  const asOf = data.people.asOf;
  const name = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  const manager = x.approverId === x.id ? null : x.approverId;
  const left = x.leftOn !== null && x.leftOn <= asOf;
  const away = awayToday(data, state).has(x.id);
  const rows = requestRows(data, state).filter((r) => r.employeeId ===
    x.id);
  const types = data.people.leaveTypes();
  const next = rows.filter((r) => r.state === "booked" &&
    r.endDate >= asOf).sort((a, c) => a.startDate.localeCompare(c.startDate))
    [0];
  const waiting = rows.filter((r) => r.state === "waiting").length +
    openItemsOf(data, state, x.id).length;
  const showPay = state.role !== "it" && canSeePay(data, state, x.id);
  const slip = showPay ? data.people.payslip(x.id) : null;
  const bal = showPay ? annualNow(data, state, x.id) : null;
  const month = formatMonth(data.headline().runMonth, lang);
  const layers: Layer[] = showPay ? ["more", "pay", "history"]
    : ["more", "history"];
  const label = (l: Layer): string => say(l === "more" ? "on.more"
    : l === "pay" ? "on.pay" : "on.history");
  const toggle = (i: number): void => setOpen(open > i ? i : i + 1);
  const is = (l: Layer): boolean => layers.indexOf(l) < open;
  return (
    <section aria-labelledby="ux-onion-h"
      data-onion="">
      <Card pad="none" container className={s.onion}>
        <h2 id="ux-onion-h" className={s.h2}>{say("on.title")}</h2>
        <dl className={s.facts}>
          <div data-fact="role">
            <dt>{say("on.f.role")}</dt>
            <dd>{manager === null ? say("on.noManager", { role:
              x.role[lang] }) : say("on.roleLine", { role: x.role[lang],
              manager: name(manager) })}</dd>
          </div>
          <div data-fact="today">
            <dt>{say("on.f.today")}</dt>
            <dd>{left ? say("on.leftOn", { date: formatDate(x.leftOn ?? "",
              lang) }) : away ? say("on.onLeave") : say("on.atWork")}</dd>
          </div>
          <div data-fact="leave">
            <dt>{say("on.f.leave")}</dt>
            <dd>{next === undefined ? say("on.noLeave") : say("on.leave", {
              type: types.find((t) => t.id === next.leaveTypeId)?.name[lang]
                ?? "", from: formatDate(next.startDate, lang),
              to: formatDate(next.endDate, lang) })}</dd>
          </div>
          <div data-fact="requests">
            <dt>{say("on.f.requests")}</dt>
            <dd>{waiting === 0 ? say("on.noReq")
              : say("on.reqN", { n: waiting })}</dd>
          </div>
          <div data-fact="contact">
            <dt>{say("on.f.contact")}</dt>
            <dd><a href={`mailto:${x.email}`}>{x.email}</a></dd>
          </div>
        </dl>
        <div ref={box} className={s.layers} role="group"
          aria-label={say("on.layers", { name: x.name[lang] })}>
          {layers.map((l, i) => i > open ? null : (
            <div key={l} data-layer={l}>
              <button type="button" className={`${b.btn} ${b.secondary} ` +
                s.layerBtn} aria-expanded={is(l)}
              aria-controls={`ux-layer-${l}`} onClick={() => toggle(i)}>
                {is(l) ? `${label(l)}: ${say("on.close")}` : label(l)}
              </button>
              {is(l) && (
                <div id={`ux-layer-${l}`} className={s.layer}>
                  <h3>{label(l)}</h3>
                  {l === "more" && (
                    <ul className={s.plain}>
                      <li>{say("on.m.dept")}: {x.department[lang]}</li>
                      <li>{say("on.m.branch")}: {x.branch[lang]}</li>
                      <li>{say("on.m.number")}: {x.number}</li>
                      <li>{say("on.m.joined")}: {formatDate(x.joinedOn, lang)}
                      </li>
                      <li>{say("on.m.grade")}: {x.grade}</li>
                    </ul>)}
                  {l === "pay" && (
                    <ul className={s.plain}>
                      <li>{slip === null ? say("on.p.noPay")
                        : <>{say("on.p.net", { month })}:{" "}
                          <Money value={slip.netFils} /></>}</li>
                      {bal !== null && <li>{say("on.p.leave")}:{" "}
                        {say("on.p.days", { n: bal.availableDays })}</li>}
                      <li>{say("on.p.contract")}: {say("on.p.permanent",
                        { date: formatDate(x.joinedOn, lang) })}</li>
                    </ul>)}
                  {l === "history" && (
                    <ul className={s.plain}>
                      <li>{say("on.h.joined")}: {formatDate(x.joinedOn,
                        lang)}</li>
                      {showPay && slip !== null && (
                        <li>{say("on.h.slip", { month })}</li>)}
                      {rows.slice(0, 3).map((r) => (
                        <li key={r.id}>{types.find((t) => t.id ===
                          r.leaveTypeId)?.name[lang] ?? ""}:{" "}
                        {formatDate(r.startDate, lang)}</li>))}
                    </ul>)}
                </div>)}
            </div>))}
        </div>
      </Card>
    </section>
  );
}
