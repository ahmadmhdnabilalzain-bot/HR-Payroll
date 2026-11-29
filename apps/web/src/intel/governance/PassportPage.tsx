import { useState } from "react";
import {
  CLEARANCE_WORD,
  kindWord,
  mayDispatch,
  SITES,
  settingValue,
} from "../../demo/data/governance";
import type { SiteClearance, Site, WorkerClearance }
  from "../../demo/data/governance-types";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { StatusPill } from "../../ui/templates";
import { canAct, gate, viewerOf } from "./access";
import { useGovDo } from "./actions";
import { Block, GovPage, NotOpen, SceneNote, Strip, govHref } from "./bits";
import { storedSettings } from "./model";
import s from "./gov.module.css";

const TONE: Record<SiteClearance, "ok" | "warn" | "stop"> = { cleared: "ok",
  warn: "warn", blocked: "stop" };

function useBoard(site: Site): WorkerClearance[] {
  const { data, state } = useDemo();
  return data.governance.board(site.id, data.people.asOf,
    settingValue("passport.warnDays", storedSettings(state)));
}

/**
 * `#/intel/passport[/<site>]`: who may go to which client site while
 * their papers are in date (spec 3). Identity papers come from the one
 * expiry feed; site papers from a second register. Blocked workers
 * cannot be sent; a warned worker goes only with an acknowledgement.
 */
export function PassportPage(p: { site?: string | undefined }) {
  const { data, state } = useDemo();
  const v = viewerOf(data, state);
  const g = gate(v, "passport");
  if (g !== "ok") return <NotOpen off={g === "off"} />;
  const site = SITES.find((x) => x.id === p.site);
  if (p.site !== undefined && site === undefined) {
    return <NotOpen off={false} />;
  }
  return site === undefined ? <Sites /> : <SitePage site={site} />;
}

function Sites() {
  return (
    <GovPage id="pass-h" title="Site passport"
      lede="Each client site asks for its own papers. A worker is cleared
        while every one is in date, today and to the end of the
        assignment."
      back={{ label: "Governance", href: govHref() }}>
      <ul className={s.list}>
        {SITES.map((x) => <SiteCard key={x.id} site={x} />)}
      </ul>
      <SceneNote />
    </GovPage>
  );
}

function SiteCard(p: { site: Site }) {
  const board = useBoard(p.site);
  const n = (c: SiteClearance): number => board.filter((w) => w.state === c)
    .length;
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h3 className={s.cardTitle}>
          <a href={govHref("passport", p.site.id)}>{p.site.name}</a></h3>
        <span className={s.muted}>{p.site.client}</span>
      </div>
      <p className={s.muted}>{board.length} workers · {n("cleared")}{" "}
        cleared · {n("warn")} with a warning · {n("blocked")} not
        cleared</p>
    </li>
  );
}

function SitePage(p: { site: Site }) {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const v = viewerOf(data, state);
  const board = useBoard(p.site);
  const n = (c: SiteClearance): number => board.filter((w) => w.state === c)
    .length;
  return (
    <GovPage id="site-h" title={p.site.name}
      lede={`${p.site.client}. The assignment runs to ${formatDate(
        p.site.assignmentEnds, lang)}. The people come from the roster
        (read only).`}
      back={{ label: "Site passport", href: govHref("passport") }}>
      <Strip items={[["Cleared", n("cleared")], ["With a warning",
        n("warn")], ["Not cleared", n("blocked")]]} />
      <Block id="site-need" title="This site asks for">
        <p className={s.muted}>{p.site.requires.map(kindWord)
          .join(", ")}.</p>
      </Block>
      <Block id="site-list" title="Who may go">
        <ul className={s.list}>
          {board.map((w) => (
            <Worker key={w.employeeId} w={w} site={p.site}
              may={canAct(v, "passport")} />
          ))}
        </ul>
      </Block>
      <SceneNote />
    </GovPage>
  );
}

function Worker(p: { w: WorkerClearance; site: Site; may: boolean }) {
  const { data, state, dispatch } = useDemo();
  const run = useGovDo();
  const [ack, setAck] = useState(false);
  const w = p.w;
  const sent = [...state.govLog].reverse().find((e) =>
    e.kind === "dispatch" && e.siteId === p.site.id &&
    e.employeeId === w.employeeId);
  const name = data.employee(w.employeeId).name.en;
  return (
    <li className={s.card}>
      <div className={s.cardHead}>
        <h3 className={s.cardTitle}>{name}</h3>
        <StatusPill tone={TONE[w.state]}>{CLEARANCE_WORD[w.state]}
        </StatusPill>
      </div>
      {w.reasons.length > 0 && (
        <ul className={s.basis}>
          {w.reasons.map((r) => <li key={r}>{r}</li>)}
        </ul>)}
      {w.reasons.length === 0 && <p className={s.muted}>Every paper is in
        date for this assignment.</p>}
      {sent !== undefined ? (
        <div className={s.row}>
          <span>Dispatched on {sent.on}.</span>
          {p.may && (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => dispatch({ type: "gov-unlog",
                seq: sent.seq })}>Take it back</button>)}
        </div>
      ) : w.state === "blocked" ? (
        <p className={s.muted}>Cannot be sent until the papers are fixed.
          There is no override.</p>
      ) : p.may && (
        <div className={s.row}>
          {w.state === "warn" && (
            <label className={s.row}>
              <input type="checkbox" checked={ack}
                onChange={(e) => setAck(e.target.checked)} />
              I have read the warning</label>)}
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!mayDispatch(w.state, ack)}
            onClick={() => run({ kind: "dispatch", siteId: p.site.id,
              employeeId: w.employeeId, acknowledged: ack },
            "Dispatched.")}>Dispatch to this site</button>
        </div>
      )}
    </li>
  );
}
