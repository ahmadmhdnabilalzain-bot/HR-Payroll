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
import { canAct, gate, viewerOf } from "./access";
import { useGovDo } from "./actions";
import { Block, GovPage, NotOpen, SceneNote, Strip, govHref } from "./bits";
import { storedSettings } from "./model";
import s from "./gov.module.css";
import { Card, StatusChip, type KitTone } from "../../ui/kit";

const TONE: Record<SiteClearance, KitTone> = { cleared: "positive",
  warn: "attention", blocked: "critical" };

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
  const { t } = useLocale();
  return (
    <GovPage id="pass-h" title={t("swIntelGov.passTitle")}
      lede={t("swIntelGov.passLede")}
      back={{ label: t("swIntelGov.govName"), href: govHref() }}>
      <ul className={s.list}>
        {SITES.map((x) => <SiteCard key={x.id} site={x} />)}
      </ul>
      <SceneNote />
    </GovPage>
  );
}

function SiteCard(p: { site: Site }) {
  const { t } = useLocale();
  const board = useBoard(p.site);
  const n = (c: SiteClearance): number => board.filter((w) => w.state === c)
    .length;
  return (
    <Card as="li" variant="flat" pad="md">
      <div className={s.cardHead}>
        <h3 className={s.cardTitle}>
          <a href={govHref("passport", p.site.id)}>{p.site.name}</a></h3>
        <span className={s.muted}>{p.site.client}</span>
      </div>
      <p className={s.muted}>{t("swIntelGov.passCounts", {
        total: board.length, cleared: n("cleared"), warn: n("warn"),
        blocked: n("blocked") })}</p>
    </Card>
  );
}

function SitePage(p: { site: Site }) {
  const { data, state } = useDemo();
  const { lang, t } = useLocale();
  const v = viewerOf(data, state);
  const board = useBoard(p.site);
  const n = (c: SiteClearance): number => board.filter((w) => w.state === c)
    .length;
  return (
    <GovPage id="site-h" title={p.site.name}
      lede={t("swIntelGov.passSiteLede", { client: p.site.client,
        date: formatDate(p.site.assignmentEnds, lang) })}
      back={{ label: t("swIntelGov.passTitle"),
        href: govHref("passport") }}>
      <Strip items={[[t("swIntelGov.passCleared"), n("cleared")],
        [t("swIntelGov.passWarned"), n("warn")],
        [t("swIntelGov.passBlocked"), n("blocked")]]} />
      <Block id="site-need" title={t("swIntelGov.passAsks")}>
        <p className={s.muted}>{p.site.requires.map(kindWord)
          .join(", ")}.</p>
      </Block>
      <Block id="site-list" title={t("swIntelGov.passWho")}>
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
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const run = useGovDo();
  const [ack, setAck] = useState(false);
  const w = p.w;
  const sent = [...state.govLog].reverse().find((e) =>
    e.kind === "dispatch" && e.siteId === p.site.id &&
    e.employeeId === w.employeeId);
  const name = data.employee(w.employeeId).name.en;
  // A worker card holds a control only when a button or box is offered.
  const acts = p.may && (sent !== undefined || w.state !== "blocked");
  return (
    <Card as="li" variant="flat" pad="md" container={acts}
      informational={!acts}>
      <div className={s.cardHead}>
        <h3 className={s.cardTitle}>{name}</h3>
        <StatusChip tone={TONE[w.state]}>{CLEARANCE_WORD[w.state]}
        </StatusChip>
      </div>
      {w.reasons.length > 0 && (
        <ul className={s.basis}>
          {w.reasons.map((r) => <li key={r}>{r}</li>)}
        </ul>)}
      {w.reasons.length === 0 && <p className={s.muted}>
        {t("swIntelGov.passAllInDate")}</p>}
      {sent !== undefined ? (
        <div className={s.row}>
          <span>{t("swIntelGov.passDispatchedOn", { on: sent.on })}</span>
          {p.may && (
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => dispatch({ type: "gov-unlog",
                seq: sent.seq })}>
                {t("swIntelGov.fixTakeBack")}</button>)}
        </div>
      ) : w.state === "blocked" ? (
        <p className={s.muted}>{t("swIntelGov.passCannotSend")}</p>
      ) : p.may && (
        <div className={s.row}>
          {w.state === "warn" && (
            <label className={s.row}>
              <input type="checkbox" checked={ack}
                onChange={(e) => setAck(e.target.checked)} />
              {t("swIntelGov.passReadWarning")}</label>)}
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!mayDispatch(w.state, ack)}
            onClick={() => run({ kind: "dispatch", siteId: p.site.id,
              employeeId: w.employeeId, acknowledged: ack },
            t("swIntelGov.passDispatchToast"))}>
            {t("swIntelGov.passDispatchBtn")}</button>
        </div>
      )}
    </Card>
  );
}
