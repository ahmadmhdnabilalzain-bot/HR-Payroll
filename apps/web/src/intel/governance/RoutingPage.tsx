import {
  ROUTE_RULE,
  SIGN_ROLE_TEXT,
  TRIGGER_WORD,
} from "../../demo/data/governance";
import { openApprovals } from "../../demo/approvals";
import { useDemo } from "../../demo/state";
import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { StatusChip, Card } from "../../ui/kit";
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
  const { t } = useLocale();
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
    <GovPage id="route-h" title={t("swIntelGov.routeTitle")}
      state={todo > 0 ? { word: t("swW2B.routeNeedPerson",
        { n: String(todo) }), tone: "warning" }
        : { word: t("swW2B.routeAllRouted"), tone: "success" }}
      lede={t("swIntelGov.routeLede")}
      back={{ label: t("swIntelGov.govName"), href: govHref() }}>
      <Strip items={[[t("swIntelGov.routeSamples"), rows.length],
        [t("swIntelGov.routeRerouted"), moved],
        [t("swIntelGov.routeNeedDecision"), todo]]} />
      <Card variant="tinted" informational pad="none">
        <p className={s.note}>{t("swIntelGov.routeRule", { rule: ROUTE_RULE,
        sla })}</p>
      </Card>
      <Block id="route-live" title={t("swIntelGov.routeLiveTitle")}
        informational>
        <p className={s.muted}>{t("swIntelGov.routeLive", { n: live.length,
          state: needing === 0 ? t("swIntelGov.routeLiveNone")
            : t("swIntelGov.routeLiveSome", { n: needing }) })}</p>
      </Block>
      <Block id="route-queue" title={t("swIntelGov.routeQueue")}>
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
  const { t } = useLocale();
  const { data, dispatch } = useDemo();
  const run = useGovDo();
  const { sample, verdict, applied, confirmed } = p.r;
  const name = (id: string | null): string => id === null
    ? t("swIntelGov.routeNobody")
    : data.employee(id).name.en;
  const role = sample.chain[sample.index]!;
  const chain = sample.chain.map((x) => SIGN_ROLE_TEXT[x])
    .join(` ${t("swIntelGov.routeThen")} `);
  return (
    <Card as="li" variant="flat" pad="md" container>
      <div className={s.cardHead}>
        <h3 className={s.cardTitle}>{sample.title}</h3>
        <StatusChip tone={verdict.kind === "ok" ? "positive"
          : applied !== null || confirmed !== null ? "positive"
            : "attention"}>
          {verdict.kind === "ok" ? t("swIntelGov.routeOnTrack")
            : applied !== null ? t("swIntelGov.routeRerouted")
              : confirmed !== null ? t("swIntelGov.routeConfirmed")
                : verdict.kind === "reroute"
                  ? t("swIntelGov.routeNeedsStandIn")
                  : t("swIntelGov.routeNeedsOwner")}</StatusChip>
      </div>
      <p className={s.muted}>{t("swIntelGov.routeSigns", { chain,
        role: SIGN_ROLE_TEXT[role], hours: sample.waitingHours })}</p>
      {verdict.kind === "ok" && (
        <>
          <p>{t("swIntelGov.routeCanAct", { name: name(verdict.holder) })}</p>
          <div className={s.row}>
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("setup", "who-signs")}>
              {t("swIntelGov.routeOpenWho")}</a>
          </div>
        </>)}
      {verdict.kind === "reroute" && (
        <>
          <p>{t("swIntelGov.routeReroute", { from: name(verdict.from),
            why: TRIGGER_WORD[verdict.because], to: name(verdict.to),
            role: SIGN_ROLE_TEXT[verdict.toRole] })}</p>
          <p className={s.muted}>{verdict.rule}</p>
          {applied !== null ? (
            <div className={s.row}>
              <span>{t("swIntelGov.routeReroutedOn", { on: applied.on })}</span>
              {p.may && <button type="button"
                className={`${b.btn} ${b.quiet}`} onClick={() => dispatch({
                  type: "gov-unlog", seq: applied.seq })}>
                  {t("swIntelGov.undo")}</button>}
            </div>
          ) : p.may && (
            <div className={s.row}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => run({ kind: "route-apply",
                  stepId: sample.id, to: verdict.to,
                  rule: verdict.rule }, t("swIntelGov.routeToast"))}>
                {t("swIntelGov.routeRouteTo", { name: name(verdict.to) })}
              </button>
            </div>)}
        </>
      )}
      {verdict.kind === "proposal" && (
        <>
          <p>{t("swIntelGov.routeNoStandIn", { from: name(verdict.from),
            why: TRIGGER_WORD[verdict.because] })}</p>
          <p className={s.muted}>{verdict.need}</p>
          {confirmed !== null ? (
            <div className={s.row}>
              <span>{t("swIntelGov.routeOwnerAsked", {
                on: confirmed.on })}</span>
              {p.may && <button type="button"
                className={`${b.btn} ${b.quiet}`} onClick={() => dispatch({
                  type: "gov-unlog", seq: confirmed.seq })}>
                  {t("swIntelGov.undo")}</button>}
            </div>
          ) : (
            <div className={s.row}>
              {p.may && <button type="button"
                className={`${b.btn} ${b.primary}`} onClick={() => run({
                  kind: "route-confirm", stepId: sample.id },
                t("swIntelGov.routeConfirmToast"))}>
                  {t("swIntelGov.routeConfirmBtn")}</button>}
              <a className={`${b.btn} ${b.secondary}`}
                href={hrefOf("setup", "who-signs")}>
                {t("swIntelGov.routeOpenWho")}</a>
            </div>)}
        </>
      )}
    </Card>
  );
}
