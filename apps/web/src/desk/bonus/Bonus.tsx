import { fils } from "@payroll/engine";
import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { itemHref } from "../../item/href";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { addDaysIso, useDeskLite } from "../ctx";
import { deskItemId } from "../define";
import { BONUS_POOL } from "../data";
import { Basis, Page, Pill, Strip, useDo } from "../ui";
import { Empty } from "../../ui/templates";
import s from "../desk.module.css";
import { basicOfCompany } from "./basic";
import { branchDoc } from "./doc";
import { baselineOf, branchesOf, IDEA, maySign, RULE_WORD, signerOf,
  type Branch, type Rule } from "./model";

const STATE_WORD = { draft: "A draft", sent: "Waiting for sign-off",
  signed: "Signed off", declined: "Declined" } as const;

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
  const c = useDeskLite();
  const { state } = useDemo();
  const base = baselineOf(c, basicOfCompany);
  const all = branchesOf(c, state, basicOfCompany);
  const [id] = p.rest;
  const shown = id === undefined ? all : all.filter((x) => x.ref === id);
  const waiting = all.filter((x) => x.state === "sent").length;
  return (
    <Page id="bonus" title="Bonus pool drafts"
      state={waiting > 0 ? { word: `${String(waiting)} waiting`,
        tone: "warning" } : { word: all.length === 0 ? "No drafts"
        : "Nothing waiting" }}
      lede="Try ways of sharing the pool, compare them, and send one for
        sign-off. A draft pays nothing."
      {...(id === undefined ? {} : { back: { label: "Bonus pool drafts",
        href: hrefOf("desk", "bonus") } })}>
      <Strip items={[["Pool entered by finance", <Money key="p" size="md"
        value={fils(BigInt(BONUS_POOL.amount))} />],
      ["Drafts", all.length], ["Waiting for sign-off", all.filter((x) =>
        x.state === "sent").length], ["Signed off", all.filter((x) =>
        x.state === "signed").length]]} />
      {id === undefined && <Form />}
      {id === undefined && <Compare list={[base, ...all]} />}
      {shown.length === 0 ? <Empty compact title="No drafts yet"
        why="Save one above." /> : (
        <ul className={s.list} aria-label="Drafts">
          {shown.map((x) => <Card key={x.ref} x={x} whole={id !== undefined}
            />)}
        </ul>)}
      <Basis>Read from: the staff list, each person's monthly basic pay
        and the pool the finance team entered ({BONUS_POOL.enteredBy},{" "}
        {formatDate(BONUS_POOL.enteredOn, "en")}). The split is the rule
        applied to the staff list; the odd fils go to the largest share.
        People still to start are left out. A draft changes no pay; the
        pay run is never touched here. This is separate from the
        off-cycle bonus runs under Pay: the pool here is the annual one the
        finance team entered, and nothing is posted to those runs.</Basis>
    </Page>
  );
}

function Form() {
  const c = useDeskLite();
  const { state } = useDemo();
  const act = useDo();
  const [name, setName] = useState("");
  const [rule, setRule] = useState<Rule>("equal");
  const [probation, setProbation] = useState(true);
  const [pool, setPool] = useState(String(BONUS_POOL.amount / 100));
  const aed = Number(pool);
  const bad = name.trim() === "" ? "Give the draft a name."
    : !(aed > 0 && aed <= 100_000_000) ? "Enter a pool above zero." : null;
  return (
    <form className={s.form} onSubmit={(e) => {
      e.preventDefault();
      if (bad !== null) return;
      act.log({ idea: IDEA, kind: "bonus-draft",
        ref: `b${String(state.desk.next)}`, note: name.trim().slice(0, 40),
        data: { rule, probation, pool: Math.round(aed * 100) } },
      "Draft saved.");
      setName("");
    }}>
      <div className={s.row}>
        <label className={s.field}>Name of the draft
          <input className={s.input} value={name} maxLength={40}
            onChange={(e) => setName(e.target.value)} /></label>
        <label className={s.field}>How to share it
          <select className={s.input} value={rule}
            onChange={(e) => setRule(e.target.value as Rule)}>
            {(Object.keys(RULE_WORD) as Rule[]).map((r) => (
              <option key={r} value={r}>{RULE_WORD[r]}</option>))}
          </select></label>
        <label className={s.field}>Pool to test, in dirhams
          <input className={s.input} type="number" min={1} value={pool}
            onChange={(e) => setPool(e.target.value)} /></label>
      </div>
      <label className={s.check}>
        <input type="checkbox" checked={probation}
          onChange={(e) => setProbation(e.target.checked)} />
        People on probation are in the split</label>
      {bad !== null && name !== "" && <p className={s.meta}>{bad}</p>}
      <div className={s.actions}>
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={bad !== null || c.viewer.readOnly}>Save the draft
        </button>
      </div>
    </form>
  );
}

function Compare(p: { list: readonly Branch[] }) {
  return (
    <div className={s.tableWrap}>
      <table className={s.table} aria-label="Drafts side by side">
        <thead><tr><th>Draft</th><th>How</th><th>Pool</th><th>People</th>
          <th>Average</th><th>Largest</th><th>State</th></tr></thead>
        <tbody>
          {p.list.map((x) => (
            <tr key={x.ref}>
              <td>{x.name}</td><td>{RULE_WORD[x.rule]}</td>
              <td><Money value={x.pool} size="sm" /></td>
              <td>{x.shares.length}</td>
              <td><Money value={x.average} size="sm" /></td>
              <td><Money value={x.largest} size="sm" /></td>
              <td>{x.ref === "baseline" ? "Baseline"
                : STATE_WORD[x.state]}</td>
            </tr>))}
        </tbody>
      </table>
    </div>
  );
}

function Card(p: { x: Branch; whole: boolean }) {
  const { x } = p;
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
        <Pill strong={x.state === "signed"}>{STATE_WORD[x.state]}</Pill>
      </div>
      <p className={s.meta}>{RULE_WORD[x.rule]}; {String(x.shares.length)}
        {" "}people; saved {day(x.madeOn)} by {c.name(x.makerId)}.
        {x.decidedOn !== null && x.deciderId !== null
          ? ` ${STATE_WORD[x.state]} ${day(x.decidedOn)} by ` +
            c.name(x.deciderId) + "." : ""}</p>
      <p>Pool <Money value={x.pool} size="sm" />, average share{" "}
        <Money value={x.average} size="sm" />, largest{" "}
        <Money value={x.largest} size="sm" />.</p>
      {p.whole && (
        <div className={s.tableWrap}>
          <table className={s.table} aria-label="By department">
            <thead><tr><th>Department</th><th>People</th><th>Total</th>
              </tr></thead>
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
              "Sent for sign-off, as a task.")}>Send for sign-off</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => act.log({ idea: IDEA, kind: "bonus-discard",
                ref: x.ref }, "Draft discarded.")}>Discard</button>
          </>)}
        {x.state === "sent" && maySign(c, x) && (
          <>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => act.log({ idea: IDEA, kind: "bonus-signoff",
                ref: x.ref }, "Signed off.")}>Sign off</button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => act.log({ idea: IDEA, kind: "bonus-decline",
                ref: x.ref }, "Declined.")}>Decline</button>
          </>)}
        {x.state === "sent" && !maySign(c, x) && (
          <span className={s.meta}>Waiting for {c.name(signer)}.</span>)}
        <DownloadDoc filename={`bonus-draft-${x.ref}`}
          doc={() => branchDoc(x, c.name, c.asOf)} />
      </div>
    </li>
  );
}
