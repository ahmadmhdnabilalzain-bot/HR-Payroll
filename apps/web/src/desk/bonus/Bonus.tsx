import { useLocale } from "../../i18n/LocaleProvider";
import { fils } from "@payroll/engine";
import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { DeclineControl } from "../../ui/decline/DeclineControl";
import { DeclineReason } from "../../ui/decline/DeclineReason";
import { Money } from "../../ui/Money";
import { amountsHidden, MONEY_MASK } from "../../ui/mask";
import { addDaysIso, useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { BONUS_POOL } from "../data";
import { Basis, Msg, Page, Pill, Strip, useDo } from "../ui";
import { Empty } from "../../ui/templates";
import s from "../desk.module.css";
import { basicOfCompany } from "./basic";
import { branchDoc } from "./doc";
import { baselineOf, branchesOf, IDEA, maySign, RULE_WORD, signerOf,
  type Branch, type Rule } from "./model";

const STATE_KEY = { draft: "swDesk.bonusStateDraft",
  sent: "swDesk.bonusStateSent", signed: "swDesk.bonusStateSigned",
  declined: "swDesk.bonusStateDeclined" } as const;

/**
 * `#/desk/bonus`: try ways of sharing the bonus pool as drafts, hold
 * them side by side, send one for sign-off. The pool is the figure the
 * finance team entered; a draft may test another total. A draft pays
 * nothing and posts nothing: it is a split on paper until the General
 * manager signs it off (or HR, if the General manager saved it), never
 * the person who saved it. HR and the General manager only; amounts
 * follow Hide amounts.
 */
export function Bonus(p: { rest: string[] }) {
  const { t } = useLocale();
  const c = useDeskLite();
  const { state } = useDemo();
  const base = baselineOf(c, basicOfCompany);
  const all = branchesOf(c, state, basicOfCompany);
  const [id] = p.rest;
  const shown = id === undefined ? all : all.filter((x) => x.ref === id);
  const waiting = all.filter((x) => x.state === "sent").length;
  return (
    <Page id="bonus" title={t("swDesk.bonusTitle")}
      state={waiting > 0 ? { word: t("swW2F.bonusWaitingN",
        { count: String(waiting) }), tone: "warning" }
        : { word: all.length === 0 ? t("swW2F.bonusNoDrafts")
          : t("swW2F.bonusNothingWaiting") }}
      lede={t("swDesk.bonusLede")}
      {...(id === undefined ? {} : { back: { label: t("swDesk.bonusTitle"),
        href: hrefOf("desk", "bonus") } })}>
      <Strip items={[[t("swDesk.bonusStatPool"), <Money key="p" size="md"
        value={fils(BigInt(BONUS_POOL.amount))} />],
      [t("swDesk.bonusStatDrafts"), all.length],
      [t("swDesk.bonusStatWaiting"), all.filter((x) =>
        x.state === "sent").length], [t("swDesk.bonusStatSigned"),
        all.filter((x) => x.state === "signed").length]]} />
      {id === undefined && <Form />}
      {id === undefined && <Compare list={[base, ...all]} />}
      {shown.length === 0 ? <Empty compact title={t("swW2F.bonusEmptyTitle")}
        why={t("swW2F.bonusEmptyWhy")} /> : (
        <ul className={s.list} aria-label={t("swDesk.bonusStatDrafts")}>
          {shown.map((x) => <Card key={x.ref} x={x} whole={id !== undefined}
            />)}
        </ul>)}
      <Basis>{t("swDesk.bonusBasis", { by: BONUS_POOL.enteredBy,
        on: formatDate(BONUS_POOL.enteredOn, "en") })}</Basis>
    </Page>
  );
}

function Form() {
  const { t } = useLocale();
  const c = useDeskLite();
  const { state } = useDemo();
  const act = useDo();
  const [name, setName] = useState("");
  const [rule, setRule] = useState<Rule>("equal");
  const [probation, setProbation] = useState(true);
  const [pool, setPool] = useState(String(BONUS_POOL.amount / 100));
  const hidden = amountsHidden(state);
  const aed = Number(pool);
  const bad = name.trim() === "" ? t("swDesk.bonusErrName")
    : !(aed > 0 && aed <= 100_000_000) ? t("swDesk.bonusErrPool") : null;
  return (
    <form className={s.form} onSubmit={(e) => {
      e.preventDefault();
      if (bad !== null) return;
      act.log({ idea: IDEA, kind: "bonus-draft",
        ref: `b${String(state.desk.next)}`, note: name.trim().slice(0, 40),
        data: { rule, probation, pool: Math.round(aed * 100) } },
      t("swDesk.bonusToastSaved"));
      setName("");
    }}>
      <div className={s.row}>
        <label className={s.field}>{t("swDesk.bonusFieldName")}
          <input className={s.input} value={name} maxLength={40}
            onChange={(e) => setName(e.target.value)} /></label>
        <label className={s.field}>{t("swDesk.bonusFieldRule")}
          <select className={s.input} value={rule}
            onChange={(e) => setRule(e.target.value as Rule)}>
            {(Object.keys(RULE_WORD) as Rule[]).map((r) => (
              <option key={r} value={r}>{RULE_WORD[r]}</option>))}
          </select></label>
        <label className={s.field}>{t("swDesk.bonusFieldPool")}
          <input className={s.input} min={1} dir="ltr"
            type={hidden ? "text" : "number"} inputMode="decimal"
            value={hidden ? MONEY_MASK : pool} readOnly={hidden}
            onChange={(e) => setPool(e.target.value)} /></label>
      </div>
      <label className={s.check}>
        <input type="checkbox" checked={probation}
          onChange={(e) => setProbation(e.target.checked)} />
        {t("swDesk.bonusFieldProbation")}</label>
      {bad !== null && name !== "" && <p className={s.meta}>{bad}</p>}
      <div className={s.actions}>
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={bad !== null || c.viewer.readOnly}>
          {t("swDesk.bonusSaveBtn")}</button>
      </div>
    </form>
  );
}

function Compare(p: { list: readonly Branch[] }) {
  const { t } = useLocale();
  return (
    <div className={s.tableWrap}>
      <table className={s.table} aria-label={t("swDesk.bonusCompareLabel")}>
        <thead><tr><th>{t("swDesk.bonusColDraft")}</th>
          <th>{t("swDesk.bonusColHow")}</th>
          <th>{t("swDesk.bonusColPool")}</th>
          <th>{t("swDesk.bonusColPeople")}</th>
          <th>{t("swDesk.bonusColAverage")}</th>
          <th>{t("swDesk.bonusColLargest")}</th>
          <th>{t("swDesk.bonusColState")}</th></tr></thead>
        <tbody>
          {p.list.map((x) => (
            <tr key={x.ref}>
              <td>{x.name}</td><td>{RULE_WORD[x.rule]}</td>
              <td><Money value={x.pool} size="sm" /></td>
              <td>{x.shares.length}</td>
              <td><Money value={x.average} size="sm" /></td>
              <td><Money value={x.largest} size="sm" /></td>
              <td>{x.ref === "baseline" ? t("swDesk.bonusBaseline")
                : t(STATE_KEY[x.state])}</td>
            </tr>))}
        </tbody>
      </table>
    </div>
  );
}

function Card(p: { x: Branch; whole: boolean }) {
  const { x } = p;
  const { t } = useLocale();
  const c = useDeskLite();
  const act = useDo();
  const day = (iso: string): string => formatDate(iso, "en");
  const mine = c.viewer.me === x.makerId;
  const signer = signerOf(c, x.makerId);
  const task = { title: `Sign off the bonus draft: ${x.name}`,
    assigneeId: signer, dueDate: addDaysIso(c.asOf, 7),
    note: `${c.name(x.makerId)} saved a bonus pool draft: ` +
      `${RULE_WORD[x.rule]}, ${String(x.shares.length)} people. Open it ` +
      "to compare it, then sign it off or decline it." };
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h2 className={s.cardTitle}>
          <a href={itemHref("desk", deskItemId("bonus", x.ref))}>
            {x.name}</a></h2>
        <Pill strong={x.state === "signed"}>{t(STATE_KEY[x.state])}</Pill>
      </div>
      <p className={s.meta}>{[t("swDesk.bonusMeta", { rule: RULE_WORD[x.rule],
        n: String(x.shares.length), day: day(x.madeOn),
        name: c.name(x.makerId) }),
      x.decidedOn !== null && x.deciderId !== null
        ? t("swDesk.bonusMetaDecided", { state: t(STATE_KEY[x.state]),
          day: day(x.decidedOn), name: c.name(x.deciderId) })
        : ""].filter((z) => z !== "").join(" ")}</p>
      <DeclineReason reason={x.declineReason} className={s.meta} />
      <p><Msg k="swDesk.bonusLine" nodes={{
        pool: <Money value={x.pool} size="sm" />,
        average: <Money value={x.average} size="sm" />,
        largest: <Money value={x.largest} size="sm" /> }} /></p>
      {p.whole && (
        <div className={s.tableWrap}>
          <table className={s.table} aria-label={t("swDesk.bonusByDept")}>
            <thead><tr><th>{t("swDesk.bonusColDept")}</th>
              <th>{t("swDesk.bonusColPeople")}</th>
              <th>{t("swDesk.bonusColTotal")}</th></tr></thead>
            <tbody>
              {x.byDept.map((d) => (
                <tr key={d.department}><td>{d.department}</td>
                  <td>{d.people}</td>
                  <td><Money value={d.total} size="sm" /></td></tr>))}
            </tbody>
          </table>
        </div>)}
      <div className={s.actions}>
        {x.state === "draft" && mine && (
          <>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => act.book(task, { idea: IDEA,
                kind: "bonus-send", ref: x.ref },
              t("swDesk.bonusToastSent"))}>
              {t("swDesk.bonusSendBtn")}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => act.log({ idea: IDEA, kind: "bonus-discard",
                ref: x.ref }, t("swDesk.bonusToastDiscard"))}>
              {t("swDesk.bonusDiscardBtn")}</button>
          </>)}
        {x.state === "sent" && maySign(c, x) && (
          <>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => act.log({ idea: IDEA, kind: "bonus-signoff",
                ref: x.ref }, t("swDesk.bonusToastSign"))}>
              {t("swDesk.bonusSignBtn")}</button>
            <DeclineControl label={t("swDesk.bonusDeclineBtn")}
              className={`${b.btn} ${b.secondary}`}
              title={t("paydecline.deskBonusTitle")}
              submitLabel={t("paydecline.submit")} onDecline={(reason) =>
                act.log({ idea: IDEA, kind: "bonus-decline", ref: x.ref,
                  note: reason }, t("swDesk.bonusToastDecline"))} />
          </>)}
        {x.state === "sent" && !maySign(c, x) && (
          <span className={s.meta}>{t("swDesk.bonusWaitingFor",
            { name: c.name(signer) })}</span>)}
        <DownloadDoc filename={`bonus-draft-${x.ref}`}
          doc={() => branchDoc(x, c.name, c.asOf)} />
      </div>
    </li>
  );
}
