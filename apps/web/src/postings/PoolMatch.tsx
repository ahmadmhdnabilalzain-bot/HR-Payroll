import { useState } from "react";
import { navigate } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import { useStore } from "../intel/people/store";
import { intelStore } from "../intel/people/state";
import { hubHref } from "../recruiting/nav";
import { Card, SectionHeader } from "../ui/kit";
import { PageHead } from "../ui/templates";
import { maySee } from "./access";
import { ExplainDrawer } from "./ExplainDrawer";
import { openReqs } from "./log";
import { rank, type Scored } from "./match";
import { MatchTable } from "./MatchTable";
import { alumniPeople, keepUntilOf, poolPeople } from "./people";
import { usePost } from "./usePost";
import s from "./postings.module.css";

/**
 * `#/people/recruiting/pool-match[/<requisition>]`: for an open
 * requisition, suggestions from the talent pool and from alumni, with
 * the rule shown and an explanation of every score. Inviting someone
 * records the step; the app sends nothing.
 */
export function PoolMatch(p: { reqKey?: string | undefined }) {
  const { t } = useLocale();
  const { data, state } = usePost();
  const intel = useStore(intelStore);
  const [open, setOpen] = useState<Scored | null>(null);
  if (!maySee(state.role)) return null;
  const reqs = openReqs(data, state);
  const req = reqs.find((r) => r.key === p.reqKey) ?? reqs[0];
  const back = { label: t("postings.back"), href: hubHref() };
  const head = (
    <PageHead id="pm-h" title={t("postings.matchTitle")}
      lede={t("postings.matchLede")} back={back} />);
  if (req === undefined) return (
    <section className={s.page} aria-labelledby="pm-h">{head}
      <p className={s.quiet}>{t("postings.noReq")}</p></section>);
  const pool = rank(req, poolPeople(data, state, req));
  const alumniOn = intel.settings.flags.alumni;
  const alumni = alumniOn ? rank(req, alumniPeople(intel.alumni)) : [];
  const table = (caption: string, hits: Scored[]) => hits.length === 0
    ? <p className={s.quiet}>{t("postings.noMatch")}</p>
    : <MatchTable caption={caption} hits={hits} reqKey={req.key}
      role={req.title} onExplain={setOpen} />;
  return (
    <section className={s.page} aria-labelledby="pm-h">
      {head}
      <Card as="section" labelledBy="pm-rule" pad="md">
        <SectionHeader level={2} id="pm-rule"
          title={t("postings.ruleHead")} />
        <p className={s.note}>{t("postings.rule")}</p>
        <label className={s.field}>{t("postings.reqLabel")}
          <select value={req.key} onChange={(e) => navigate("people",
            "recruiting", "pool-match", e.target.value)}>
            {reqs.map((r) => <option key={r.key} value={r.key}>
              {r.title}, {r.departmentText}</option>)}
          </select></label>
      </Card>
      <Card as="section" labelledBy="pm-pool" pad="none">
        <div className={s.cardHead}>
          <SectionHeader level={2} id="pm-pool"
            title={t("postings.poolHead")} />
        </div>
        {table(t("postings.poolCaption"), pool)}
      </Card>
      <Card as="section" labelledBy="pm-alumni" pad="none">
        <div className={s.cardHead}>
          <SectionHeader level={2} id="pm-alumni"
            title={t("postings.alumniHead")} />
        </div>
        {alumniOn ? table(t("postings.alumniCaption"), alumni)
          : <p className={s.quiet}>{t("postings.alumniOff")}</p>}
      </Card>
      <ExplainDrawer hit={open} role={req.title} onClose={() => setOpen(null)}
        until={open === null ? null : keepUntilOf(data, state,
          open.who.id)} />
    </section>
  );
}
