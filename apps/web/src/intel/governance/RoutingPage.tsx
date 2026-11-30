import {
  ROUTE_RULE,
  SIGN_ROLE_TEXT,
  TRIGGER_WORD,
} from "../../demo/data/governance";
import { openApprovals } from "../../demo/approvals";
import { useDemo } from "../../demo/state";
import { hrefOf } from "../../demo/route";
import b from "../../ui/button.module.css";
import { StatusPill } from "../../ui/templates";
import { awayToday } from "../../okr/store";
import { canAct, gate, viewerOf } from "./access";
import { useGovDo } from "./actions";
import { DelegateBoard } from "../../ux/people/DelegateBoard";
import { Block, GovPage, NotOpen, SceneNote, Strip, govHref } from "./bits";
import { routeRows, settingNow, type RouteRow } from "./model";
import s from "./gov.module.css";

/**
 * `#/intel/routing`: a stalled approval step goes to the next delegate
 * inside the signing table (spec 6). The rule is shown in words. In the
 * demo the sample queue below is rerouted; the live approvals are only
 * checked, never moved. Each reroute can be taken back.
 */
export function RoutingPage() {
  const { data, state } = useDemo();
  const v = viewerOf(data, state);
  const g = gate(v, "routing");
  if (g !== "ok") return <NotOpen off={g === "off"} />;
  const rows = routeRows(data, state);
  const sla = settingNow(state, "routing.slaHours");
  const away = awayToday(data, state);
  const live = openApprovals(data, state);
  const needing = live.filter((a) => away.has(a.checkerId)).length;
  const moved = rows.filter((r) => r.applied !== null).length;
  const todo = rows.filter((r) => r.verdict.kind !== "ok" &&
    r.applied === null && r.confirmed === null).length;
  return (
    <GovPage id="route-h" title="Approval routing"
      state={todo > 0 ? { word: `${String(todo)} need a person`,
        tone: "warning" } : { word: "All routed", tone: "success" }}
      lede="When someone who must sign is away, has left or is late, the
        step goes to the stand-in the signing table names. A person still
        signs every step."
      back={{ label: "Governance", href: govHref() }}>
      <Strip items={[["Sample steps", rows.length], ["Rerouted", moved],
        ["Need a person's decision", todo]]} />
      <p className={s.note}>The rule: {ROUTE_RULE} A step is late after{" "}
        {sla} hours (set in the governance settings).</p>
      <Block id="route-live" title="The live approvals">
        <p className={s.muted}>{live.length} approvals wait in the
          product; {needing === 0 ? "none needs a stand-in today"
            : `${needing} wait for someone on leave`}. The demo checks
          them and never moves them.</p>
      </Block>
      <Block id="route-queue" title="Sample queue">
        <ul className={s.list}>
          {rows.map((r) => <Step key={r.sample.id} r={r}
            may={canAct(v, "routing")} />)}
        </ul>
      </Block>
      <DelegateBoard />
      <SceneNote />
    </GovPage>
  );
}

function Step(p: { r: RouteRow; may: boolean }) {
  const { data, dispatch } = useDemo();
  const run = useGovDo();
  const { sample, verdict, applied, confirmed } = p.r;
  const name = (id: string | null): string => id === null ? "nobody"
    : data.employee(id).name.en;
  const role = sample.chain[sample.index]!;
  const chain = sample.chain.map((x) => SIGN_ROLE_TEXT[x]).join(" then ");
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h3 className={s.cardTitle}>{sample.title}</h3>
        <StatusPill tone={verdict.kind === "ok" ? "ok" : applied !== null
          || confirmed !== null ? "done" : "warn"}>
          {verdict.kind === "ok" ? "On track" : applied !== null
            ? "Rerouted" : confirmed !== null ? "Proposal confirmed"
              : verdict.kind === "reroute" ? "Needs a stand-in"
                : "Needs the owner"}</StatusPill>
      </div>
      <p className={s.muted}>Signs: {chain}. Waiting on{" "}
        {SIGN_ROLE_TEXT[role]} for {sample.waitingHours} hours.</p>
      {verdict.kind === "ok" && (
        <>
          <p>{name(verdict.holder)} can act. Nothing to do.</p>
          <div className={s.row}>
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("setup", "who-signs")}>Open who signs what</a>
          </div>
        </>)}
      {verdict.kind === "reroute" && (
        <>
          <p>{name(verdict.from)} {TRIGGER_WORD[verdict.because]}. Route
            to {name(verdict.to)} ({SIGN_ROLE_TEXT[verdict.toRole]}).</p>
          <p className={s.muted}>{verdict.rule}</p>
          {applied !== null ? (
            <div className={s.row}>
              <span>Rerouted on {applied.on}.</span>
              {p.may && <button type="button"
                className={`${b.btn} ${b.quiet}`} onClick={() => dispatch({
                  type: "gov-unlog", seq: applied.seq })}>Undo</button>}
            </div>
          ) : p.may && (
            <div className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => run({ kind: "route-apply",
                  stepId: sample.id, to: verdict.to,
                  rule: verdict.rule }, "Rerouted.")}>
                Route to {name(verdict.to)}</button>
            </div>)}
        </>
      )}
      {verdict.kind === "proposal" && (
        <>
          <p>{name(verdict.from)} {TRIGGER_WORD[verdict.because]}. No one
            can stand in yet.</p>
          <p className={s.muted}>{verdict.need}</p>
          {confirmed !== null ? (
            <div className={s.row}>
              <span>The owner has been asked to name a stand-in (
                {confirmed.on}).</span>
              {p.may && <button type="button"
                className={`${b.btn} ${b.quiet}`} onClick={() => dispatch({
                  type: "gov-unlog", seq: confirmed.seq })}>Undo</button>}
            </div>
          ) : (
            <div className={s.row}>
              {p.may && <button type="button"
                className={`${b.btn} ${b.primary}`} onClick={() => run({
                  kind: "route-confirm", stepId: sample.id },
                "Proposal confirmed.")}>Confirm the proposal</button>}
              <a className={`${b.btn} ${b.secondary}`}
                href={hrefOf("setup", "who-signs")}>Open who signs what</a>
            </div>)}
        </>
      )}
    </li>
  );
}
