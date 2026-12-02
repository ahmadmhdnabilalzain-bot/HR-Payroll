import { useState } from "react";
import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import b from "../../ui/button.module.css";
import { Card, SectionHeader, StatTile, StatusChip } from "../../ui/kit";
import { MIN_GROUP, suppressRows } from "../../intel/people/data";
import { staffOf } from "../people";
import { NotAvailable, Page, Problems } from "../parts";
import s from "../engage.module.css";
import f from "./points.module.css";
import {
  allowanceLeft, availableOf, balanceOf, grantsTo, heldOf, itemOf,
  receivedOf, requestsOf,
} from "./model";
import type { SayPoint } from "./words";
import { MONTHLY_ALLOWANCE } from "./types";
import type { PraiseGrant, Redemption, RewardItem } from "./types";
import { usePoints, type Points } from "./usePoints";

/** A decline needs a reason of at least this many characters. */
const DECLINE_MIN = 5;

/** The route for the points screens: rest[0] names the page. */
export function PointsRoute(p: { rest: string[] }) {
  const e = usePoints();
  switch (p.rest[0] ?? "points") {
    case "points": return <MyPoints e={e} />;
    case "redeem": return <Redeem e={e} />;
    case "rewards": return <Rewards e={e} />;
    case "points-report": return <Report e={e} />;
    default: return <NotAvailable />;
  }
}

/** "1 point" or "40 points". Never money. */
const ptsText = (say: SayPoint, n: number): string =>
  say(n === 1 ? "pt.onePoint" : "pt.points", { n });

const sumOf = (gs: readonly PraiseGrant[]): number =>
  gs.reduce((n, g) => n + g.points, 0);

/** A row of figures: each one a flat tile, its label and its value. */
function Figures(p: { items: readonly [string, string | number][] }) {
  return (
    <ul className={f.figures}>
      {p.items.map(([label, value]) => (
        <li key={label}>
          <StatTile flat label={label} value={value} />
        </li>))}
    </ul>
  );
}

/** My points: allowance, balance, praise received, my requests. */
function MyPoints({ e }: { e: Points }) {
  const { pts, me, today, say, lang, nameOf, canAct } = e;
  const praise = grantsTo(pts, me);
  const asks = requestsOf(pts, me);
  return (
    <Page id="pt-points" title={say("pt.title")}
      lede={say("pt.lede", { n: MONTHLY_ALLOWANCE })}
      actions={canAct ? <a className={`${b.btn} ${b.primary}`}
        href={hrefOf("engage", "redeem")}>{say("pt.toRedeem")}</a>
        : undefined}>
      <Figures items={[[say("pt.left"), allowanceLeft(pts, me, today)],
        [say("pt.received"), receivedOf(pts, me)],
        [say("pt.balance"), balanceOf(pts, me)],
        [say("pt.held"), heldOf(pts, me)]]} />
      <Card as="section" labelledBy="pt-praise" pad="md">
        <SectionHeader id="pt-praise" title={say("pt.praise")} />
        {praise.length === 0 ? <p className={s.muted}>
          {say("pt.praiseNone")}</p> : (
          <ul className={s.list}>
            {praise.map((g) => (
              <Card as="li" className={f.stack}
                  key={g.id} variant="flat" pad="md" informational>
                <span className={s.meta}>{say("pt.from", {
                  name: nameOf(g.from), points: ptsText(say, g.points),
                  date: formatDate(g.on, lang) })}</span>
              </Card>))}
          </ul>)}
      </Card>
      <Card as="section" labelledBy="pt-req" pad="md">
        <SectionHeader id="pt-req" title={say("pt.requests")} />
        {asks.length === 0 ? <p className={s.muted}>
          {say("pt.requestsNone")}</p> : (
          <ul className={s.list}>
            {asks.map((r) => <RequestLine key={r.id} e={e} r={r} />)}
          </ul>)}
      </Card>
      <p className={s.actions}>
        <a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("engage", "wall")}>{say("pt.toWall")}</a>
      </p>
      <p className={s.basis}>{say("pt.basis")}</p>
    </Page>
  );
}

function RequestLine({ e, r }: { e: Points; r: Redemption }) {
  const { pts, say, lang } = e;
  const item = itemOf(pts, r.itemId);
  return (
    <Card as="li" className={f.stack} variant="flat" pad="md" informational>
      <span className={s.cardHead}>
        <span className={s.cardTitle}>{item?.name ?? r.itemId}</span>
        <StatusChip
          tone={r.status === "signed-off" ? "attention" : "neutral"}>
          {say(`rs.${r.status}`)}</StatusChip>
      </span>
      <span className={s.meta}>{ptsText(say, r.points)}{" · "}
        {formatDate(r.on, lang)}</span>
      {r.reason !== undefined && r.reason !== "" && (
        <span className={s.meta}>{say("rs.reason", { reason: r.reason })}
        </span>)}
    </Card>
  );
}

/** Redeem points: the active catalogue, and a request for each item. */
function Redeem({ e }: { e: Points }) {
  const { pts, me, today, say, act, canAct } = e;
  const left = availableOf(pts, me);
  const items = pts.catalogue.filter((x) => x.active);
  return (
    <Page id="pt-redeem" title={say("rd.title")} lede={say("rd.lede")}
      back={{ label: say("pt.title"), href: hrefOf("engage", "points") }}>
      <p className={s.meta}>{say("rd.available", {
        points: ptsText(say, left) })}</p>
      {!canAct && <p className={s.basis}>{say("rd.readOnly")}</p>}
      {items.length === 0 ? <p className={s.muted}>{say("rd.none")}</p> : (
        <ul className={s.list}>
          {items.map((x) => {
            const short = x.points - left;
            return (
              <Card as="li" className={f.stack}
                  key={x.id} variant="flat" pad="md" container>
                <span className={s.cardHead}>
                  <span className={s.cardTitle}>{x.name}</span>
                  <StatusChip tone="neutral">
                    {say("rd.cost", { points: ptsText(say, x.points) })}
                  </StatusChip>
                </span>
                <span className={s.meta}>{x.description}</span>
                {short > 0 && <span className={s.meta} role="status">
                  {say("rd.short", { n: short })}</span>}
                {canAct && (
                  <div className={s.actions}>
                    <button type="button" className={`${b.btn} ${b.primary}`}
                      disabled={short > 0} onClick={() => act({
                        type: "points-redeem", by: me, itemId: x.id, today },
                      "rd.sent")}>{say("rd.request")}</button>
                  </div>)}
              </Card>);
          })}
        </ul>)}
    </Page>
  );
}

/** HR only: the catalogue, and the requests waiting for a decision. */
function Rewards({ e }: { e: Points }) {
  const { pts, say, role, canAct, me } = e;
  const [editing, setEditing] = useState<string>("new");
  if (role !== "hr" || !canAct) return <NotAvailable />;
  // A requester never decides their own request (separation of duties).
  const open = pts.redemptions.filter((r) => r.status === "requested" &&
    r.by !== me);
  const item = pts.catalogue.find((x) => x.id === editing);
  return (
    <Page id="pt-rewards" title={say("rw.title")} lede={say("rw.lede")}
      back={{ label: say("pt.title"), href: hrefOf("engage", "points") }}
      actions={<button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => setEditing("new")}>{say("rw.new")}</button>}>
      {pts.catalogue.length === 0 ? <p className={s.muted}>
        {say("rw.none")}</p> : (
        <ul className={s.list}>
          {pts.catalogue.map((x) => (
            <Card as="li" className={f.stack}
                key={x.id} variant="flat" pad="md" container>
              <span className={s.cardHead}>
                <span className={s.cardTitle}>{x.name}</span>
                <StatusChip tone={x.active ? "attention" : "neutral"}>
                  {say(x.active ? "rw.on" : "rw.off")}</StatusChip>
              </span>
              <span className={s.meta}>{ptsText(say, x.points)}</span>
              <span className={s.meta}>{x.description}</span>
              <div className={s.actions}>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => setEditing(x.id)}>{say("rw.edit")}</button>
              </div>
            </Card>))}
        </ul>)}
      <Card as="section" labelledBy="pt-form" pad="md">
        <SectionHeader id="pt-form" title={say(item === undefined
          ? "rw.formNew" : "rw.formEdit")} />
        <CatalogueForm key={editing} e={e} item={item}
          onDone={() => setEditing("new")} />
      </Card>
      <Card as="section" labelledBy="pt-open" pad="md">
        <SectionHeader id="pt-open" title={say("rw.open")} />
        {open.length === 0 ? <p className={s.muted}>{say("rw.openNone")}</p>
          : (
          <ul className={s.list}>
            {open.map((r) => <RedeemRow key={r.id} e={e} r={r} />)}
          </ul>)}
      </Card>
    </Page>
  );
}

/** Add an item, or edit one. Points: a whole number from 1 to 10000. */
function CatalogueForm({ e, item, onDone }: { e: Points;
  item: RewardItem | undefined; onDone: () => void }) {
  const { pts, say, act } = e;
  const [name, setName] = useState(item?.name ?? "");
  const [desc, setDesc] = useState(item?.description ?? "");
  const [cost, setCost] = useState(item === undefined ? "" :
    String(item.points));
  const [on, setOn] = useState(item?.active ?? true);
  const [bad, setBad] = useState<string[]>([]);
  const save = (): void => {
    const list: string[] = [];
    const n = Number(cost.trim());
    if (name.trim() === "") list.push(say("rw.nameNeeded"));
    if (!/^\d+$/.test(cost.trim()) || n < 1 || n > 10000) {
      list.push(say("rw.costRange"));
    }
    if (list.length > 0) {
      setBad(list);
      return;
    }
    const id = item?.id ?? `rw-new-${String(pts.next)}`;
    act({ type: "reward-save", item: { id, name: name.trim(),
      description: desc.trim(), points: n, active: on } },
    "toast.rewardSaved");
    onDone();
  };
  return (
    <div className={s.form}>
      <label className={s.field}><span>{say("rw.name")}</span>
        <input className={s.input} value={name}
          onChange={(x) => setName(x.target.value)} /></label>
      <label className={s.field}><span>{say("rw.description")}</span>
        <textarea className={s.input} rows={2} value={desc}
          onChange={(x) => setDesc(x.target.value)} /></label>
      <label className={s.field}><span>{say("rw.cost")}</span>
        <input className={s.input} inputMode="numeric" value={cost}
          onChange={(x) => setCost(x.target.value)} /></label>
      <label className={s.check}>
        <input type="checkbox" checked={on}
          onChange={(x) => setOn(x.target.checked)} />
        <span>{say("rw.isActive")}</span></label>
      <Problems list={bad} />
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={save}>{say("rw.save")}</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={onDone}>{say("rw.cancel")}</button>
      </div>
    </div>
  );
}

/** One open request: sign off, or decline with a reason of 5+ letters. */
function RedeemRow({ e, r }: { e: Points; r: Redemption }) {
  const { pts, say, lang, nameOf, me, today, act } = e;
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const [bad, setBad] = useState<string[]>([]);
  const item = itemOf(pts, r.itemId);
  const decline = (): void => {
    if (reason.trim().length < DECLINE_MIN) {
      setBad([say("rw.reasonMin", { n: DECLINE_MIN })]);
      return;
    }
    act({ type: "points-redeem-decide", id: r.id, decision: "decline",
      by: me, today, reason: reason.trim() }, "toast.declined");
  };
  return (
    <Card as="li" className={f.stack} variant="flat" pad="md" container>
      <span className={s.cardHead}>
        <span className={s.cardTitle}>{item?.name ?? r.itemId}</span>
        <StatusChip tone="neutral">{ptsText(say, r.points)}</StatusChip>
      </span>
      <span className={s.meta}>{say("rq.line", { who: nameOf(r.by),
        item: item?.name ?? r.itemId, points: ptsText(say, r.points),
        date: formatDate(r.on, lang) })}</span>
      {declining ? (
        <div className={s.form}>
          <label className={s.field}><span>{say("rw.reason")}</span>
            <input className={s.input} value={reason}
              onChange={(x) => setReason(x.target.value)} /></label>
          <Problems list={bad} />
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={decline}>{say("rw.declineYes")}</button>
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => { setDeclining(false); setBad([]); }}>
              {say("rw.cancel")}</button>
          </div>
        </div>
      ) : (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => act({ type: "points-redeem-decide", id: r.id,
              decision: "sign-off", by: me, today }, "toast.signedOff")}>
            {say("rw.signOff")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => setDeclining(true)}>{say("rw.decline")}</button>
        </div>)}
    </Card>
  );
}

/** Company report for HR and the General manager; a team for a manager. */
function Report({ e }: { e: Points }) {
  if (e.role === "hr" || e.role === "gm") return <Company e={e} />;
  if (e.role === "manager") return <TeamView e={e} />;
  return <NotAvailable />;
}

function Company({ e }: { e: Points }) {
  const { d, pts, say, lang, role, canAct } = e;
  const staff = staffOf(d);
  const depts = d.people.departments();
  const rows = depts.map((x) => ({ key: x.id,
    n: staff.filter((p) => p.departmentId === x.id).length }));
  const shown = suppressRows(rows, MIN_GROUP, true);
  const open = pts.reports.filter((x) => x.status === "open").length;
  const signed = pts.redemptions.filter((x) => x.status === "signed-off")
    .length;
  const posts = new Set(pts.grants.map((g) => g.kudoId)).size;
  return (
    <Page id="pt-report" title={say("rp.title")} lede={say("rp.lede")}>
      <Figures items={[[say("rp.given"), sumOf(pts.grants)],
        [say("rp.received"), sumOf(pts.grants)],
        [say("rp.signed"), signed],
        [say("rp.posts"), posts],
        [say("rp.reports"), open]]} />
      <p className={s.basis}>{say("rp.basis", { n: MIN_GROUP })}</p>
      <Card as="section" labelledBy="pt-dept" pad="md">
        <SectionHeader id="pt-dept" title={say("rp.byDept")} />
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>{say("rp.dept")}</th><th>{say("rp.people")}</th>
              <th>{say("rp.given")}</th><th>{say("rp.received")}</th></tr>
            </thead>
            <tbody>
              {shown.map((g) => {
                const name = depts.find((x) => x.id === g.key)?.name[lang]
                  ?? g.key;
                if (g.hidden) return (
                  <tr key={g.key}><td>{name}</td>
                    <td colSpan={3}>{say("rp.tooFew")}</td></tr>);
                const ids = new Set(staff.filter((p) =>
                  p.departmentId === g.key).map((p) => p.id));
                return (
                  <tr key={g.key}><td>{name}</td><td>{g.n}</td>
                    <td>{sumOf(pts.grants.filter((x) => ids.has(x.from)))}
                    </td>
                    <td>{sumOf(pts.grants.filter((x) => ids.has(x.to)))}
                    </td></tr>);
              })}
            </tbody>
          </table>
        </div>
      </Card>
      {role === "hr" && canAct && <Misuse e={e} />}
    </Page>
  );
}

/** HR reads each misuse report and can mark it resolved, with a note. */
function Misuse({ e }: { e: Points }) {
  const { pts, say, nameOf, lang } = e;
  return (
    <Card as="section" labelledBy="pt-misuse" pad="md">
      <SectionHeader id="pt-misuse" title={say("rp.misuse")} />
      {pts.reports.length === 0 ? <p className={s.muted}>
        {say("rp.misuseNone")}</p> : (
        <ul className={s.list}>
          {pts.reports.map((x) => (
            <ReportRow key={x.id} e={e} id={x.id} status={x.status}
              text={[say("rp.by", { name: nameOf(x.by),
                date: formatDate(x.on, lang) }),
              say("rp.reason", { reason: x.reason })]}
              resolution={x.resolution} />))}
        </ul>)}
    </Card>
  );
}

function ReportRow(p: { e: Points; id: string;
  status: "open" | "resolved"; text: string[];
  resolution: string | undefined }) {
  const { say, me, act } = p.e;
  const [note, setNote] = useState("");
  const [bad, setBad] = useState<string[]>([]);
  return (
    <Card as="li" className={f.stack} variant="flat" pad="md" container>
      {p.text.map((t) => <span key={t} className={s.meta}>{t}</span>)}
      {p.status === "resolved" ? (
        <span className={s.meta}>{say("rp.resolved",
          { text: p.resolution ?? "" })}</span>
      ) : (
        <>
          <label className={s.field}><span>{say("rp.resolution")}</span>
            <input className={s.input} value={note}
              onChange={(x) => setNote(x.target.value)} /></label>
          <Problems list={bad} />
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => {
                if (note.trim() === "") {
                  setBad([say("rp.needRes")]);
                  return;
                }
                act({ type: "points-report-resolve", id: p.id, by: me,
                  resolution: note.trim() }, "toast.resolved");
              }}>{say("rp.resolve")}</button>
          </div>
        </>)}
    </Card>
  );
}

/** A manager's own team: totals only, never a person. */
function TeamView({ e }: { e: Points }) {
  const { d, pts, me, say } = e;
  const team = new Set(staffOf(d).filter((p) => p.id === me ||
    p.approverId === me).map((p) => p.id));
  const ok = team.size >= MIN_GROUP;
  const posts = new Set(pts.grants.filter((g) => team.has(g.from) ||
    team.has(g.to)).map((g) => g.kudoId)).size;
  const signed = pts.redemptions.filter((r) => team.has(r.by) &&
    r.status === "signed-off").length;
  return (
    <Page id="pt-report" title={say("rp.title")}
      lede={say("rp.teamBasis", { n: MIN_GROUP })}>
      {ok ? <Figures items={[[say("rp.given"), sumOf(pts.grants.filter((g) =>
          team.has(g.from)))],
        [say("rp.received"), sumOf(pts.grants.filter((g) =>
          team.has(g.to)))],
        [say("rp.signed"), signed],
        [say("rp.posts"), posts]]} />
        : <p className={s.muted}>{say("rp.teamTooFew")}</p>}
    </Page>
  );
}
