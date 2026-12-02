import { useMemo, useState } from "react";
import {
  fils,
  splitNet,
  splitNetPercent,
  type Fils,
  type NetSplit,
} from "@payroll/engine";
import { Explainable } from "../components/explain";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useRunDetail } from "../demo/useRunDetail";
import { parseAmountInput } from "../i18n/amount-input";
import { formatDayMonth, formatMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { selpayExplain } from "../payfx/selpay-explain";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { useToast } from "../ui/Toast";
import { Empty, PageHead } from "../ui/templates";
import { Avatar, Card, SectionHeader, StatTile, StatusChip }
  from "../ui/kit";
import { Clock, HandCoins, Landmark, Wallet } from "../ui/kit/icons";
import type { KitTone } from "../ui/kit/tone";
import type { ViewProps } from "../views";
import { eligible, rowsOf, totalsOf, type SelRow } from "./model";
import { signOffOf, type SignOff } from "./state";
import s from "./selpay.module.css";

type Mode = "amount" | "percent";

/** A row's status as a chip tone: the word says it, the tone helps. */
function flagTone(r: SelRow): KitTone {
  if (!r.fits) return "critical";
  if (r.state === "released") return "positive";
  return r.state === "waiting" ? "attention" : "info";
}

/** The split the form describes, or null while it is not valid. */
function previewOf(net: Fils, mode: Mode, text: string): NetSplit | null {
  try {
    if (mode === "amount") return splitNet(net, parseAmountInput(text));
    const m = /^(\d{1,2})(?:\.(\d{1,2}))?$/.exec(text.trim());
    if (m === null) return null;
    const bp = BigInt(m[1] ?? "0") * 100n +
      BigInt((m[2] ?? "").padEnd(2, "0"));
    return splitNetPercent(net, bp);
  } catch {
    return null;
  }
}

/**
 * `#/selpay` (PAY-049): pay some of a person's net now and hold the
 * rest until HR releases it. The salary file pays only the part now;
 * the rest is "Held for later" on the run, in the held-out total and
 * on the payslip. Release carries it into the next run's file. Every
 * figure opens its working; every action writes an audit line.
 */
export function SelectivePayments(_p: ViewProps) {
  const { t } = useLocale();
  const { state } = useDemo();
  if (state.role !== "hr" && state.role !== "gm") {
    return <p className={s.muted}>{t("selpay.outside")}</p>;
  }
  return <Body />;
}

function Body() {
  const { t, lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const hr = state.role === "hr" && !state.readOnly;
  const me = personFor(data, state.role);
  const [sign, setSign] = useState<SignOff>(signOffOf(state));
  const last = state.selPay.versions.at(-1);
  const head = data.headline();
  const rows = useMemo(() => rowsOf(data, state), [data, state.selPay]);
  const sums = totalsOf(rows);
  const month = formatMonth(head.runMonth, lang);
  const day = (iso: string) => formatDayMonth(iso, lang);
  const who = (id: string): string => data.employee(id).name[lang];
  const name = (r: SelRow): string => r.name[lang];
  const detail = useRunDetail();
  const on = data.people.asOf;
  const act = (a: Parameters<typeof dispatch>[0], msg: string,
    undo?: Parameters<typeof dispatch>[0]): void => {
    dispatch(a);
    toast.show(msg, undo === undefined ? undefined
      : () => dispatch(undo));
  };
  return (
    <div className={s.frame}>
      <PageHead title={t("selpay.title")} lede={t("selpay.lede")} />
      {!hr && <p className={s.muted}>{t("selpay.readOnly")}</p>}
      <Card pad="md" container>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        dispatch({ type: "selpay-policy", by: me, on, signOff: sign });
        toast.show(t("selpay.settingSaved"));
      }}>
        <fieldset className={s.form}>
          <legend><strong>{t("selpay.signLegend")}</strong></legend>
          {(["one", "two"] as const).map((k) => (
            <label key={k} className={s.choice} data-on={sign === k}>
              <span><input type="radio" name="sign-off" value={k}
                checked={sign === k} disabled={!hr}
                onChange={() => setSign(k)} />{" "}
              <strong>{t(k === "one" ? "selpay.signOne"
                : "selpay.signTwo")}</strong></span>
              <span className={s.muted}>{t(k === "one"
                ? "selpay.signOneDoes" : "selpay.signTwoDoes")}</span>
            </label>))}
        </fieldset>
        {hr && <button type="submit" className={`${b.btn} ${b.secondary}`}>
          {t("selpay.saveSetting")}</button>}
      </form>
      <p className={s.muted}>{last === undefined ? t("selpay.noVersion")
        : t("selpay.version", { n: last.version, on: last.on })}</p>
      </Card>
      <div className={s.tiles} data-testid="selpay-sums">
        <StatTile flat icon={Landmark} label={t("selpay.sumFile")}
          value={<Money value={head.sifTotalFils} size="md"
            tween={false} />} />
        <StatTile flat icon={HandCoins} label={t("selpay.sumHeld")}
          value={<Money value={sums.held} size="md" tween={false} />} />
        <StatTile flat icon={Wallet} label={t("selpay.sumCarried")}
          value={<Money value={sums.carried} size="md" tween={false} />} />
        {sums.waiting > 0n && <StatTile flat icon={Clock}
          label={t("selpay.sumWaiting")}
          value={<Money value={sums.waiting} size="md" tween={false} />} />}
      </div>
      {hr && <AddForm />}
      <section aria-labelledby="selpay-list" data-testid="selpay-list"
        className={s.stack}>
        <SectionHeader level={2} id="selpay-list"
          title={t("selpay.listTitle", { month })} />
        <p className={s.muted}>{t("selpay.noAccount")}</p>
        {rows.length === 0 ? <Empty compact title={t("selpay.none")} /> : (
          <Card pad="none" container>
          <div className={s.list}>
            <div className={`${s.row} ${s.head}`} aria-hidden="true">
              <span>{t("selpay.colPerson")}</span>
              <span className={s.end}>{t("selpay.colNet")}</span>
              <span className={s.end}>{t("selpay.colNow")}</span>
              <span className={s.end}>{t("selpay.colLater")}</span>
            </div>
            {rows.map((r) => (
              <div key={r.employeeId} className={s.row}
                data-testid={`selpay-row-${r.employeeId}`}
                data-status={r.fits ? r.state : "nofit"}>
                <span className={s.who}>
                  <Avatar id={r.employeeId} name={name(r)} size={32} />
                  {name(r)}</span>
                <span className={s.end}>
                  <Money value={r.net} size="sm" tween={false} /></span>
                <span className={s.end}>
                  <Explainable explanation={selpayExplain(r, r.name.en,
                    detail.scope, month)}>
                    <Money value={r.now} size="sm" tween={false} />
                  </Explainable></span>
                <span className={s.end}>
                  <Money value={r.held} size="sm" tween={false} /></span>
                <span className={s.wide}>
                  <StatusChip tone={flagTone(r)}>{t(!r.fits
                    ? "selpay.stNoFit"
                    : r.state === "released" ? "selpay.stReleased"
                      : r.state === "waiting" ? "selpay.stWaiting"
                        : "selpay.stActive")}</StatusChip>{" "}
                  {t("selpay.setBy", { who: who(r.split.by),
                    on: day(r.split.on) })}
                  {r.split.signedBy !== null && r.split.signedOn !== null &&
                    ` ${t("selpay.signedBy", { who: who(r.split.signedBy),
                      on: day(r.split.signedOn) })}`}
                  {r.split.releasedBy !== null &&
                    r.split.releasedOn !== null &&
                    ` ${t("selpay.releasedBy", { who:
                      who(r.split.releasedBy),
                    on: day(r.split.releasedOn) })}`}
                  {hr && r.split.reason !== "" &&
                    ` ${t("selpay.why", { reason: r.split.reason })}`}
                </span>
                {!state.readOnly && (
                  <span className={s.acts}>
                    {state.role === "gm" && r.state === "waiting" &&
                      r.split.by !== me && (
                      <button type="button"
                        className={`${b.btn} ${b.primary}`}
                        onClick={() => act({ type: "selpay-signoff",
                          employeeId: r.employeeId, by: me, on },
                        t("selpay.signedOff", { name: name(r) }))}>
                        {t("selpay.signOff")}</button>)}
                    {hr && r.state === "active" && (
                      <button type="button"
                        className={`${b.btn} ${b.primary}`}
                        onClick={() => act({ type: "selpay-release",
                          employeeId: r.employeeId, by: me, on },
                        t("selpay.released", { name: name(r) }),
                        { type: "selpay-undo", employeeId: r.employeeId,
                          step: "release" })}>
                        {t("selpay.release")}</button>)}
                    {hr && r.state === "released" && (
                      <button type="button"
                        className={`${b.btn} ${b.secondary}`}
                        onClick={() => act({ type: "selpay-undo",
                          employeeId: r.employeeId, step: "release" },
                        t("selpay.releaseTaken", { name: name(r) }))}>
                        {t("selpay.undoRelease")}</button>)}
                    {hr && r.state !== "released" && (
                      <button type="button"
                        className={`${b.btn} ${b.secondary}`}
                        onClick={() => act({ type: "selpay-undo",
                          employeeId: r.employeeId, step: "split" },
                        t("selpay.taken", { name: name(r) }),
                        { type: "selpay-split", split: r.split })}>
                        {t("selpay.undo")}</button>)}
                  </span>)}
              </div>))}
          </div>
          </Card>)}
        <Card variant="flat" pad="sm" informational>
          <p className={s.note}>{t("selpay.fileNote")}{" "}
            {t("selpay.carryNote")}</p>
        </Card>
        <Carried rows={rows} />
      </section>
    </div>
  );
}

function AddForm() {
  const { t, lang } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const [id, setId] = useState("");
  const [mode, setMode] = useState<Mode>("amount");
  const [text, setText] = useState("");
  const [reason, setReason] = useState("");
  const ids = useMemo(() => eligible(data, state), [data, state.selPay]);
  const net = id === "" ? null : data.people.payslip(id)?.netFils ?? null;
  const pv = net === null || text === "" ? null
    : previewOf(net, mode, text);
  const bad = net !== null && text !== "" && pv === null;
  const me = personFor(data, state.role);
  const set = (): void => {
    if (net === null || pv === null) return;
    const nm = data.employee(id).name[lang];
    dispatch({ type: "selpay-split", split: { employeeId: id,
      net, nowFils: pv.now, basisPoints: pv.basisPoints,
      reason: reason.trim(), by: me, role: state.role,
      on: data.people.asOf } });
    toast.show(t(state.selPay.versions.at(-1)?.signOff === "two"
      ? "selpay.splitWaiting" : "selpay.splitSet", { name: nm }), () =>
      dispatch({ type: "selpay-undo", employeeId: id, step: "split" }));
    setId("");
    setText("");
    setReason("");
  };
  return (
    <Card as="section" labelledBy="selpay-add" pad="md" container>
      <SectionHeader level={2} id="selpay-add" title={t("selpay.addTitle")} />
      {ids.length === 0 ? <p className={s.muted}>{t("selpay.noOne")}</p> : (
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          set();
        }}>
          <label className={s.field}>
            <strong>{t("selpay.person")}</strong>
            <select value={id} onChange={(e) => setId(e.target.value)}>
              <option value="">{t("selpay.choose")}</option>
              {ids.map((x) => <option key={x} value={x}>
                {data.employee(x).name[lang]}</option>)}
            </select>
          </label>
          {net !== null && (
            <>
              <p className={s.preview}>
                <span>{t("selpay.netIs")}{" "}
                  <Money value={net} size="sm" tween={false} /></span>
              </p>
              <div className={s.form} role="group"
                aria-label={t("selpay.addTitle")}>
                {(["amount", "percent"] as const).map((k) => (
                  <label key={k} className={s.choice} data-on={mode === k}>
                    <span><input type="radio" name="selpay-mode"
                      value={k} checked={mode === k}
                      onChange={() => { setMode(k); setText(""); }} />{" "}
                    <strong>{t(k === "amount" ? "selpay.byAmount"
                      : "selpay.byPercent")}</strong></span>
                  </label>))}
              </div>
              <label className={s.field}>
                <strong>{t(mode === "amount" ? "selpay.amountNow"
                  : "selpay.percentNow")}</strong>
                <input inputMode="decimal" value={text}
                  onChange={(e) => setText(e.target.value)} />
              </label>
              {bad && <p className={s.error} role="alert">
                {t(mode === "amount" ? "selpay.badAmount"
                  : "selpay.badPercent")}</p>}
              {pv !== null && (
                <p className={s.preview} data-testid="selpay-preview">
                  <span>{t("selpay.slipNow")}{" "}
                    <Money value={pv.now} size="sm" tween={false} /></span>
                  <span>{t("selpay.slipLater")}{" "}
                    <Money value={pv.held} size="sm" tween={false} />
                  </span>
                </p>)}
              <label className={s.field}>
                <strong>{t("selpay.reason")}</strong>
                <input value={reason}
                  onChange={(e) => setReason(e.target.value)} />
              </label>
              <button type="submit" disabled={pv === null}
                className={`${b.btn} ${b.primary}`}>
                {t("selpay.setSplit")}</button>
            </>)}
        </form>)}
    </Card>
  );
}

/** What the next run's file carries: the released remainders. */
function Carried(p: { rows: readonly SelRow[] }) {
  const { t, lang } = useLocale();
  const out = p.rows.filter((r) => r.fits && r.state === "released");
  return (
    <div data-testid="selpay-carried">
      <Card as="section" labelledBy="selpay-carry" pad="md" container>
        <SectionHeader level={3} id="selpay-carry"
          title={t("selpay.carryTitle")} />
        {out.length === 0
          ? <Empty compact title={t("selpay.carryNone")} /> : (
            <ul className={s.carry}>
              {out.map((r) => (
                <li key={r.employeeId}>
                  <span>{r.name[lang]}</span>
                  <Money value={fils(r.held)} size="sm" tween={false} />
                </li>))}
            </ul>)}
      </Card>
    </div>
  );
}
