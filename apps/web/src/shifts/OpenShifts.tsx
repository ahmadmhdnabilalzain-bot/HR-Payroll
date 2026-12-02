import { useState } from "react";
import type { DemoData } from "../demo/data/types";
import { item } from "../demo/shifts-state";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { DeclineControl } from "../ui/decline/DeclineControl";
import { DeclineReason } from "../ui/decline/DeclineReason";
import { Money } from "../ui/Money";
import b from "../ui/button.module.css";
import { StatusPill } from "../ui/templates";
import { useShiftsAct } from "./act";
import {
  buildView,
  claimCheck,
  scopeOf,
  swapCheck,
  type OpenView,
  type Scope,
  type SwapView,
} from "./model";
import { audit, doer, Ids } from "./ops";
import {
  declineClaimOps,
  declineSwapOps,
  signOffClaimOps,
  signOffSwapOps,
} from "./ops-decide";
import { ChangeAsk, ChangeList } from "./ChangeUi";
import { Frame } from "./parts";
import type { Where } from "./route";
import s from "./shifts.module.css";

const nameOf = (d: DemoData, id: string): string => d.shifts.people.find(
  (x) => x.id === id)?.name ?? id;

/** Every decline's audit line says a reason was given, never what. */
const GIVEN = " A reason was given.";

/** One open shift, its claims and bids, and the manager's sign off. */
export function OpenCard(p: { o: OpenView; scope: Scope }) {
  const { t } = useLocale();
  const { data: d, state } = useDemo();
  const v = buildView(d, state.shifts);
  const act = useShiftsAct();
  const o = p.o;
  const me = personFor(d, state.role);
  const may = p.scope.canDecide(o.branchId);
  const def = d.shifts.shifts.find((x) => x.id === o.shiftId)!;
  const sub = (word: string) => audit(`time.open-shift-${word}`,
    `{who} ${word === "signed-off" ? "signed off" : "declined"} a claim ` +
    `for ${d.shifts.branch(o.branchId).name}, ${d.shifts.lib.dayWord(
      o.date)}.${word === "declined" ? GIVEN : ""}`, "shift", o.id,
    `Open shift, ${d.shifts.lib.dayWord(o.date)}`, "shift-claim");
  return (
    <li className={s.item}>
      <div className={s.itemHead}>
        <a className={s.link} href={itemHref("shift-claim", o.id)}>
          <strong>{d.shifts.branch(o.branchId).name}: {def.label},
            {" "}{d.shifts.lib.dayWord(o.date)}</strong></a>
        <StatusPill tone={o.filledBy === null ? "warn" : "ok"}>
          {o.filledBy === null ? t("swShifts.osOpen")
            : t("swShifts.osFilledBy", { name: nameOf(d, o.filledBy) })}
        </StatusPill>
      </div>
      <span className={s.muted}>{d.shifts.roleWord[o.role]}, {d.shifts.lib
        .hours(def, false, o.date)}. {o.reason}</span>
      {o.claims.length === 0 && <span className={s.muted}>{t(
        "swShifts.osNoClaims")}</span>}
      <ul className={s.why}>
        {o.claims.map((c) => {
          const chk = claimCheck(d, v, o, c.employeeId);
          const done = c.decided !== null;
          return (
            <li key={c.id}>
              <strong>{nameOf(d, c.employeeId)}</strong>
              {t("swShifts.osClaimLine",
                { kind: c.kind === "bid" ? t("swShifts.osBidWord")
                  : t("swShifts.osClaimWord"),
                note: c.note || t("swShifts.osNoNote") })}{" "}
              {chk.blocks.length > 0 && <>{t("swShifts.osCannot", {
                text: chk.blocks.join(" ") })} </>}
              {chk.blocks.length === 0 && chk.cost > 0n && p.scope.sawCost
                && <>{t("swShifts.osExtraPay")} <Money value={chk.cost}
                  size="sm" tween={false} />. </>}
              {c.decided?.verdict === "decline" && <DeclineReason
                reason={c.decided.reason} />}
              {done ? <em>{c.decided!.verdict === "sign-off"
                ? t("swShifts.osDoneSigned") : t("swShifts.osDoneDeclined")}
              </em> : o.filledBy !== null
                ? <em>{t("swShifts.osNotChosen")}</em> : may && (
                <span className={s.row}>
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    disabled={!chk.ok} onClick={() => act(
                      signOffClaimOps(d, v, new Ids(state.shifts.nextN),
                        doer(d, state.role, me), o, c), sub("signed-off"),
                      `${nameOf(d, c.employeeId)} is on the shift.`)}>
                    {t("swShifts.osSignOff")}</button>
                  <DeclineControl label={t("swShifts.osDecline")}
                    title={t("swShifts.osClaimDeclineTitle")}
                    submitLabel={t("swShifts.osDeclineSubmit")}
                    className={`${b.btn} ${b.quiet}`}
                    onDecline={(reason) => act(declineClaimOps(d,
                      new Ids(state.shifts.nextN), doer(d, state.role, me),
                      o, c, reason), sub("declined"), "Claim declined.")} />
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {o.made && may && o.filledBy === null && (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => act([{ k: "pull", f: "opens", id: o.id }],
              audit("time.open-shift-withdrawn", "{who} withdrew an open " +
                "shift.", "shift", o.id, "Open shift", "shift-claim"),
              "Open shift withdrawn.")}>{t("swShifts.osWithdraw")}
          </button>
        </div>
      )}
    </li>
  );
}

/** A swap, the rule checks on it, and the manager's sign off. */
export function SwapCard(p: { w: SwapView; scope: Scope }) {
  const { t } = useLocale();
  const { data: d, state } = useDemo();
  const v = buildView(d, state.shifts);
  const act = useShiftsAct();
  const w = p.w;
  const me = personFor(d, state.role);
  const from = d.shifts.people.find((x) => x.id === w.fromId)!;
  const may = p.scope.canDecide(from.branchId);
  const chk = swapCheck(d, v, w.fromId, w.toId, w.date);
  const sub = (word: string) => audit(`time.swap-${word}`, `{who} ` +
    `${word === "signed-off" ? "signed off" : "declined"} a swap on ` +
    `${d.shifts.lib.dayWord(w.date)}.${word === "declined" ? GIVEN : ""}`,
  "shift", w.id,
  `Swap, ${d.shifts.lib.dayWord(w.date)}`, "shift-swap");
  return (
    <li className={s.item}>
      <div className={s.itemHead}>
        <a className={s.link} href={itemHref("shift-swap", w.id)}>
          <strong>{t("swShifts.osSwapTitle", {
            from: nameOf(d, w.fromId), to: nameOf(d, w.toId),
            day: d.shifts.lib.dayWord(w.date) })}</strong></a>
        <StatusPill tone={w.decided === null ? "warn" : "ok"}>
          {w.decided === null ? t("swShifts.osWaiting")
            : w.decided.verdict === "sign-off"
              ? t("swShifts.osSignedOff") : t("swShifts.osDeclined")}
        </StatusPill>
      </div>
      <span className={s.muted}>{w.reason}</span>
      <DeclineReason reason={w.decided?.verdict === "decline"
        ? w.decided.reason : null} />
      {w.decided === null && (
        <ul className={s.why}>
          {chk.blocks.map((x) => <li key={x}>{x}</li>)}
          {chk.notes.map((x) => <li key={x}>{x}</li>)}
          {chk.ok && chk.notes.length === 0 && <li>{t(
            "swShifts.osSwapClean")}</li>}
        </ul>
      )}
      {w.decided === null && may && (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!chk.ok} onClick={() => act(signOffSwapOps(d, v,
              new Ids(state.shifts.nextN), doer(d, state.role, me), w),
            sub("signed-off"), "Swap signed off.")}>{t(
              "swShifts.osSignOff")}</button>
          <DeclineControl label={t("swShifts.osDecline")}
            title={t("swShifts.osSwapDeclineTitle")}
            submitLabel={t("swShifts.osDeclineSubmit")}
            className={`${b.btn} ${b.quiet}`}
            onDecline={(reason) => act(declineSwapOps(d, new Ids(
              state.shifts.nextN), doer(d, state.role, me), w, reason),
            sub("declined"), "Swap declined.")} />
        </div>
      )}
    </li>
  );
}

/** Make an open shift by hand. */
function NewOpen(p: { where: Where }) {
  const { t } = useLocale();
  const { data: d, state } = useDemo();
  const act = useShiftsAct();
  const roles = [...new Set(d.shifts.rules.filter((r) => r.branchId ===
    p.where.branchId).map((r) => r.role))];
  const [date, setDate] = useState(d.shifts.lib.datesOf(p.where.monday, 1)[5]!);
  const [shiftId, setShift] = useState("S-SAT");
  const [role, setRole] = useState(roles[0] ?? "teller");
  const me = personFor(d, state.role);
  const go = (): void => {
    const ids = new Ids(state.shifts.nextN);
    act([{ k: "push", f: "opens", v: item({ id: ids.take("os"),
      branchId: p.where.branchId, date, shiftId, role, reason: "Opened by " +
        "the manager.", gapId: null, by: me, on: d.shifts.asOf }) },
    ids.op()], audit("time.open-shift-made", "{who} opened a shift for " +
      `${d.shifts.lib.dayWord(date)}.`, "shift", `os-${state.shifts.nextN}`,
    "Open shift", "shift-claim"), "Open shift made.");
  };
  return (
    <div className={s.form}>
      <label className={s.field}><span>{t("swShifts.osFDate")}</span>
        <input type="date" value={date} min={d.shifts.from}
          onChange={(e) => setDate(e.target.value)} /></label>
      <label className={s.field}><span>{t("swShifts.osFShift")}</span>
        <select value={shiftId} onChange={(e) => setShift(e.target.value)}>
          {d.shifts.shifts.map((x) => <option key={x.id} value={x.id}>
            {x.label}</option>)}
        </select></label>
      <label className={s.field}><span>{t("swShifts.osFRole")}</span>
        <select value={role} onChange={(e) => setRole(
          e.target.value as typeof role)}>
          {roles.map((r) => <option key={r} value={r}>{d.shifts.roleWord[r]}
          </option>)}
        </select></label>
      <button type="button" className={`${b.btn} ${b.primary}`}
        disabled={date.length !== 10} onClick={go}>{t(
        "swShifts.osMake")}</button>
    </div>
  );
}

export function OpenShifts(p: { where: Where; scope: Scope }) {
  const { t } = useLocale();
  const { data: d, state } = useDemo();
  const v = buildView(d, state.shifts);
  const sc = scopeOf(d, state);
  const opens = v.opens.filter((o) => o.branchId === p.where.branchId);
  const swaps = v.swaps.filter((w) => d.shifts.people.find((x) =>
    x.id === w.fromId)?.branchId === p.where.branchId);
  return (
    <Frame where={p.where} scope={p.scope} pick="branch"
      title={t("swShifts.osTitle")}
      lede={t("swShifts.osLede")}>
      <section className={s.section} aria-labelledby="os-h">
        <h2 className={s.h2} id="os-h">{t("swShifts.osOpenHead")}</h2>
        {opens.length === 0 ? <p className={s.muted}>{t(
          "swShifts.osNoneBranch")}</p> : <ul className={s.list}>
          {opens.map((o) => <OpenCard key={o.id} o={o} scope={sc} />)}
        </ul>}
        {sc.canPlan(p.where.branchId) && <NewOpen where={p.where} />}
      </section>
      <section className={s.section} aria-labelledby="sw-h">
        <h2 className={s.h2} id="sw-h">{t("swShifts.osSwapsHead")}</h2>
        {swaps.length === 0 ? <p className={s.muted}>{t(
          "swShifts.osNoSwaps")}</p>
          : <ul className={s.list}>{swaps.map((w) => (
            <SwapCard key={w.id} w={w} scope={sc} />))}</ul>}
      </section>
      <section className={s.section} aria-labelledby="chg-h">
        <h2 className={s.h2} id="chg-h">{t("rot.chgTitle")}</h2>
        <p className={s.muted}>{t("rot.chgLede")}</p>
        <ChangeList branchId={p.where.branchId} />
        {sc.canPlan(p.where.branchId) && <ChangeAsk key={p.where.branchId}
          people={d.shifts.people.filter((x) => x.branchId ===
            p.where.branchId)} />}
      </section>
    </Frame>
  );
}
