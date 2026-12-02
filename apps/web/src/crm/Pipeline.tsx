import { useState, type ReactNode } from "react";
import { forecast, renewalDates } from "@payroll/engine/crm";
import type { CrmOpportunity } from "../api/contract";
import { Explainable } from "../components/explain";
import b from "../ui/button.module.css";
import { Sheet } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { Amt, Figures, Page, StagePill, Tabs } from "./bits";
import { Card, SectionHeader } from "../ui/kit";
import { companyName, crmHref, forecastExplain } from "./pipe-util";
import { moveCheck } from "./state";
import type { Crm } from "./useCrm";
import s from "./crm-pipeline.module.css";

type Pending = { opp: CrmOpportunity; stage: string;
  kind: "lost" | "won"; note: string | null };
type Blocked = { opp: CrmOpportunity; stage: string;
  attach: string[]; fields: string[]; unknown: boolean };

/**
 * Moving an opportunity between stages, shared by the board and the
 * list: the stage gate first (what is missing, by its label), a lost
 * stage asks for a reason, a won stage tells of the renewal reminder.
 * Nothing moves by drag only; the control is a plain select.
 */
function useMover(crm: Crm) {
  const { say, tpl } = crm;
  const toast = useToast();
  const [pending, setPending] = useState<Pending | null>(null);
  const [blocked, setBlocked] = useState<Blocked | null>(null);
  const [reason, setReason] = useState("");
  const send = (o: CrmOpportunity, stage: string, why: string): void => {
    crm.act({ type: "crm-opp-move", id: o.id, stage, lostReason: why,
      by: crm.me, on: crm.today });
    toast.show(say("pipe.moved", { name: o.name,
      stage: crm.label(crm.stage(stage)?.label ?? { en: stage,
        ar: stage }) }));
  };
  const renewalNote = (o: CrmOpportunity): string | null => {
    const rule = tpl.renewal;
    if (!rule.enabled) return null;
    const term = o.termMonths ?? rule.termMonths ?? tpl.offerTypes.find(
      (t) => t.id === o.offerType)?.termMonths ?? null;
    if (term === null) return null;
    const r = renewalDates(crm.today, term, rule.remindDaysBefore);
    return say("pipe.renewalNote", { date: crm.day(r.remindOn) });
  };
  const request = (o: CrmOpportunity, stage: string): void => {
    const st = crm.stage(stage);
    if (st === undefined || stage === o.stage) return;
    const chk = moveCheck(crm.state.crm, o.id, stage);
    if (!chk.ok) {
      setPending(null);
      setBlocked({ opp: o, stage, attach: chk.missingAttachments,
        fields: chk.missingFields, unknown: chk.unknownStage });
      return;
    }
    setBlocked(null);
    if (st.kind === "lost") {
      setReason("");
      setPending({ opp: o, stage, kind: "lost", note: null });
    } else if (st.kind === "won") {
      const note = renewalNote(o);
      if (note === null) send(o, stage, "");
      else setPending({ opp: o, stage, kind: "won", note });
    } else send(o, stage, "");
  };
  const close = (): void => setPending(null);
  const nameOf = (id: string): string => {
    const st = crm.stage(id);
    return st === undefined ? id : crm.label(st.label);
  };
  const kindLabel = (id: string): string => {
    const k = tpl.attachmentKinds.find((x) => x.id === id);
    return k === undefined ? id : crm.label(k.label);
  };
  const fieldLabel = (key: string): string => {
    const f = tpl.fields.find((x) => x.key === key);
    return f === undefined ? key : crm.label(f.label);
  };
  const ui: ReactNode = (
    <>
      {blocked !== null && (
        <div className={s.blocked} role="alert">
          <strong>{say("pipe.blockedTitle")}</strong>
          <span>{say("pipe.blockedIntro", { name: blocked.opp.name,
            stage: nameOf(blocked.stage) })}</span>
          <ul>
            {blocked.unknown && <li>{say("pipe.blockedUnknown")}</li>}
            {blocked.attach.map((k) => (
              <li key={`a-${k}`}>{say("pipe.blockedAttach",
                { kind: kindLabel(k) })}</li>))}
            {blocked.fields.map((k) => (
              <li key={`f-${k}`}>{say("pipe.blockedField",
                { field: fieldLabel(k) })}</li>))}
          </ul>
          <div className={s.actions}>
            <a className={`${b.btn} ${b.secondary}`}
              href={crmHref("opportunities", blocked.opp.id)}>
              {say("pipe.blockedOpen", { name: blocked.opp.name })}</a>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setBlocked(null)}>{say("pipe.dismiss")}
            </button>
          </div>
        </div>)}
      <Sheet open={pending !== null} onClose={close}
        title={pending === null ? "" : say(pending.kind === "lost"
          ? "pipe.lostTitle" : "pipe.wonTitle",
        { name: pending.opp.name })}>
        {pending !== null && (
          <div className={s.dialogBody}>
            {pending.kind === "lost" ? (
              <>
                <p className={s.muted}>{say("pipe.lostIntro")}</p>
                <label className={s.field}>{say("pipe.lostReason")}
                  <select value={reason}
                    onChange={(e) => setReason(e.target.value)}>
                    <option value="">{say("pipe.lostPick")}</option>
                    {tpl.lostReasons.map((r) => (
                      <option key={r.id} value={r.id}>
                        {crm.label(r.label)}</option>))}
                  </select></label>
              </>
            ) : (
              <>
                <p className={s.muted}>{say("pipe.wonIntro",
                  { stage: nameOf(pending.stage) })}</p>
                {pending.note !== null && <p role="status">
                  {pending.note}</p>}
              </>)}
            <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={pending.kind === "lost" && reason === ""}
                onClick={() => {
                  send(pending.opp, pending.stage,
                    pending.kind === "lost" ? reason : "");
                  close();
                }}>{say(pending.kind === "lost" ? "pipe.lostConfirm"
                  : "pipe.wonConfirm")}</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={close}>{say("pipe.cancel")}</button>
            </div>
          </div>)}
      </Sheet>
    </>
  );
  return { request, ui, nameOf };
}

/** The Move to control: a select, so keys and touch both work. */
function MoveTo(p: { crm: Crm; opp: CrmOpportunity;
  onMove(o: CrmOpportunity, stage: string): void }) {
  const { crm, opp } = p;
  return (
    <label className={s.move}>
      <span>{crm.say("pipe.moveTo")}<span className="visually-hidden">
        {" "}{crm.say("pipe.moveFor", { name: opp.name })}</span></span>
      <select value="" onChange={(e) => {
        if (e.target.value !== "") p.onMove(opp, e.target.value);
      }}>
        <option value="">{crm.say("pipe.movePick")}</option>
        {crm.tpl.stages.filter((st) => st.id !== opp.stage).map((st) => (
          <option key={st.id} value={st.id}>{crm.label(st.label)}
          </option>))}
      </select>
    </label>
  );
}

function Board(p: { crm: Crm; opps: CrmOpportunity[]; mover:
  ReturnType<typeof useMover> }) {
  const { crm, opps, mover } = p;
  const { say, tpl } = crm;
  const f = forecast(opps.map((o) => ({ id: o.id, stage: o.stage,
    value: o.value })), tpl.stages);
  return (
    <div className={s.board}>
      {tpl.stages.map((st) => {
        const here = opps.filter((o) => o.stage === st.id);
        const row = f.byStage.find((x) => x.stage === st.id);
        const name = crm.label(st.label);
        return (
          <Card key={st.id} as="section" pad="md"
            ariaLabel={say("pipe.stageGroup", { stage: name,
              n: here.length })}>
            <SectionHeader level={2} title={name}
              count={say("pipe.colCount", { n: here.length })}
              sub={<span className={s.colFacts}>
                <span>{say("pipe.chance", { n: st.probability })}</span>
                <span>{say("pipe.colValue", { amt: "" })}
                  <Amt n={row?.value ?? 0} /></span>
                {st.kind === "open" && (
                  <span>{say("pipe.colWeighted", { amt: "" })}
                    <Explainable explanation={forecastExplain(crm, here,
                      `crm-forecast:stage:${st.id}`, name)}>
                      <Amt n={row?.weighted ?? 0} /></Explainable></span>)}
              </span>} />
            {here.length === 0 && <p className={s.muted}>
              {say("pipe.colEmpty")}</p>}
            {here.map((o) => (
              <Card key={o.id} as="article" variant="flat" pad="sm"
                className={s.oppCard}>
                <a className={s.oppLink}
                  href={crmHref("opportunities", o.id)}>{o.name}</a>
                <span>{companyName(crm, o.companyId) === ""
                  ? say("pipe.noCompany") : say("pipe.company",
                    { name: companyName(crm, o.companyId) })}</span>
                <Amt n={o.value} />
                <span>{say("pipe.owner", { name: crm.who(o.owner) })}
                </span>
                <span>{say("pipe.closeBy", { date: crm.day(o.closeBy) })}
                </span>
                <span>{say("pipe.chance", { n: st.probability })}</span>
                {crm.canWork && <MoveTo crm={crm} opp={o}
                  onMove={mover.request} />}
              </Card>))}
          </Card>);
      })}
    </div>
  );
}

type SortKey = "name" | "company" | "stage" | "value" | "chance" | "owner"
  | "close";

function ListView(p: { crm: Crm; opps: CrmOpportunity[]; mover:
  ReturnType<typeof useMover> }) {
  const { crm, opps, mover } = p;
  const { say, tpl } = crm;
  const [stage, setStage] = useState("");
  const [owner, setOwner] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [key, setKey] = useState<SortKey>("close");
  const [dir, setDir] = useState<1 | -1>(1);
  const idx = (id: string): number => tpl.stages.findIndex(
    (x) => x.id === id);
  const chance = (o: CrmOpportunity): number =>
    crm.stage(o.stage)?.probability ?? 0;
  const owners = [...new Set(opps.map((o) => o.owner))];
  const needle = q.trim().toLowerCase();
  const rows = opps.filter((o) => (stage === "" || o.stage === stage)
    && (owner === "" || o.owner === owner)
    && (status === "" || crm.stage(o.stage)?.kind === status)
    && (needle === "" || `${o.name} ${companyName(crm, o.companyId)}`
      .toLowerCase().includes(needle)));
  const val = (o: CrmOpportunity): string | number => {
    switch (key) {
      case "name": return o.name.toLowerCase();
      case "company": return companyName(crm, o.companyId).toLowerCase();
      case "stage": return idx(o.stage);
      case "value": return o.value;
      case "chance": return chance(o);
      case "owner": return crm.who(o.owner).toLowerCase();
      default: return o.closeBy;
    }
  };
  rows.sort((a, c) => {
    const x = val(a);
    const y = val(c);
    return (x < y ? -1 : x > y ? 1 : 0) * dir || a.id.localeCompare(c.id);
  });
  const head = (k: SortKey, word: Parameters<typeof say>[0]) => {
    const col = say(word);
    return (
      <th scope="col" aria-sort={key === k ? (dir === 1 ? "ascending"
        : "descending") : "none"}
      className={k === "value" || k === "chance" ? s.num : undefined}>
        <button type="button" className={s.sortBtn}
          aria-label={say("pipe.sortBy", { col })}
          onClick={() => {
            if (key === k) setDir(dir === 1 ? -1 : 1);
            else { setKey(k); setDir(1); }
          }}>{col}</button>
      </th>);
  };
  return (
    <>
      <div className={s.bar} role="group" aria-label={say("pipe.filters")}>
        <label className={s.field}>{say("pipe.search")}
          <input type="search" value={q} placeholder={say(
            "pipe.searchHint")} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label className={s.field}>{say("pipe.fStage")}
          <select value={stage} onChange={(e) => setStage(e.target.value)}>
            <option value="">{say("pipe.all")}</option>
            {tpl.stages.map((st) => (
              <option key={st.id} value={st.id}>{crm.label(st.label)}
              </option>))}
          </select></label>
        <label className={s.field}>{say("pipe.fOwner")}
          <select value={owner} onChange={(e) => setOwner(e.target.value)}>
            <option value="">{say("pipe.all")}</option>
            {owners.map((id) => (
              <option key={id} value={id}>{crm.who(id)}</option>))}
          </select></label>
        <label className={s.field}>{say("pipe.fStatus")}
          <select value={status}
            onChange={(e) => setStatus(e.target.value)}>
            <option value="">{say("pipe.all")}</option>
            <option value="open">{say("pipe.sOpen")}</option>
            <option value="won">{say("pipe.sWon")}</option>
            <option value="lost">{say("pipe.sLost")}</option>
          </select></label>
      </div>
      <p className={s.muted} role="status">{say("pipe.count",
        { n: rows.length })}</p>
      {rows.length === 0 ? <p className={s.muted}>{say("pipe.none")}</p> : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>{head("name", "pipe.thName")}
                {head("company", "pipe.thCompany")}
                {head("stage", "pipe.thStage")}
                {head("value", "pipe.thValue")}
                {head("chance", "pipe.thChance")}
                {head("owner", "pipe.thOwner")}
                {head("close", "pipe.thClose")}
                {crm.canWork && <th scope="col">{say("pipe.moveTo")}</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id}>
                  <th scope="row"><a href={crmHref("opportunities", o.id)}>
                    {o.name}</a></th>
                  <td>{companyName(crm, o.companyId)}</td>
                  <td><StagePill id={o.stage} /></td>
                  <td className={s.num}><Amt n={o.value} /></td>
                  <td className={s.num}>{chance(o)}%</td>
                  <td>{crm.who(o.owner)}</td>
                  <td>{crm.day(o.closeBy)}</td>
                  {crm.canWork && <td><MoveTo crm={crm} opp={o}
                    onMove={mover.request} /></td>}
                </tr>))}
            </tbody>
          </table>
        </div>)}
    </>
  );
}

/**
 * `#/crm/pipeline` (the board) and `#/crm/pipeline/list` (the table).
 * `mode` wins; otherwise `rest[0] === "list"` picks the list.
 */
export function PipelineView(p: { crm: Crm; mode?: "board" | "list";
  rest?: string[] }) {
  const { crm } = p;
  const { say } = crm;
  const list = (p.mode ?? (p.rest?.[0] === "list" ? "list" : "board"))
    === "list";
  const mover = useMover(crm);
  const opps = crm.w.opps;
  const f = forecast(opps.map((o) => ({ id: o.id, stage: o.stage,
    value: o.value })), crm.tpl.stages);
  const openOpps = opps.filter((o) => crm.stage(o.stage)?.kind === "open");
  return (
    <Page title={say("pipe.title")}
      {...(crm.canWork ? { actions: (
        <a className={`${b.btn} ${b.primary}`}
          href={crmHref("opportunities", "new")}>{say("pipe.add",
            { thing: crm.word("opportunity") })}</a>) } : {})}>
      <div className={s.stack}>
        <Tabs at="pipeline" />
        <p className={s.muted}>{say("pipe.intro",
          { things: crm.word("opportunities") })}</p>
        {!crm.canWork && <p className={s.muted}>{say("pipe.readOnly")}</p>}
        <nav aria-label={say("pipe.viewLabel")}>
          <ul className={s.views}>
            <li><a href={crmHref("pipeline")}
              aria-current={list ? undefined : "page"}>
              {say("pipe.tabBoard")}</a></li>
            <li><a href={crmHref("pipeline", "list")}
              aria-current={list ? "page" : undefined}>
              {say("pipe.tabList")}</a></li>
          </ul>
        </nav>
        <div role="group" aria-label={say("pipe.totals")}>
          <Figures items={[
            { key: "open", label: say("pipe.openValue"),
              value: <Amt n={f.openValue} /> },
            { key: "weighted", label: say("pipe.weighted"),
              value: <Explainable explanation={forecastExplain(crm,
                openOpps, "crm-forecast:board", say("pipe.ex.board"))}>
                <Amt n={f.weighted} /></Explainable> }]} />
        </div>
        {mover.ui}
        {list ? <ListView crm={crm} opps={opps} mover={mover} />
          : <Board crm={crm} opps={opps} mover={mover} />}
      </div>
    </Page>
  );
}
