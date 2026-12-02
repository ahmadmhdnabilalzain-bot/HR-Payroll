import { Money } from "../../ui/Money";
import { PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { STAGE_LABEL } from "../../recruiting/cand";
import { CardsSummary, ScoreView } from "./blocks";
import { useAssess, MeetingLink, whenText } from "./parts";
import { bundleFor, visible } from "./results";
import { Outside } from "../../shell/Outside";
import { GuideEmpty } from "./GuideEmpty";
import s from "./assess.module.css";

export const candidateHref = (id: string): string =>
  `#/talent-assess/candidate/${id}`;

/** `#/talent-assess/results`: one row per candidate the seat may see. */
export function Results() {
  const { say, data, state, world } = useAssess();
  const rows = visible(data, state).map((v) => ({ cand: v.cand,
    b: bundleFor(world, v.cand.id) }))
    .filter((r) => r.b.slots.length + r.b.assessments.length > 0);
  return (
    <div className={t.page}>
      <PageHead title={say("res.title")} lede={say("res.lede")} />
      {rows.length === 0 ? <GuideEmpty a="res" /> : (
        <Card container pad="none">
          <div className={s.tableScroll}>
          <table className={s.table}>
            <thead><tr>
              <th scope="col">{say("res.cand")}</th>
              <th scope="col">{say("res.interviews")}</th>
              <th scope="col">{say("res.avg")}</th>
              <th scope="col">{say("res.assess")}</th>
              <th scope="col"><span hidden>{say("res.open")}</span></th>
            </tr></thead>
            <tbody>
              {rows.map(({ cand, b }) => {
                const avgs = b.slots.flatMap((x) => x.summary.average === null
                  ? [] : [x.summary.average]);
                const sc = b.assessments.flatMap((x) => x.score === null
                  ? [] : [x.score]);
                return (
                  <tr key={cand.id} data-cand={cand.id}>
                    <td>{cand.name}</td>
                    <td>{b.slots.length}</td>
                    <td>{avgs.length === 0 ? say("res.dash")
                      : Math.round((avgs.reduce((p, c) => p + c, 0) /
                        avgs.length) * 10) / 10}</td>
                    <td>{sc.length === 0 ? say("res.dash")
                      : sc.map((x) => `${x.percent}%`).join(", ")}</td>
                    <td><a className={s.link} href={candidateHref(cand.id)}>
                      {say("res.open")}</a></td>
                  </tr>);
              })}
            </tbody>
          </table>
          </div>
        </Card>)}
    </div>
  );
}

/** `#/talent-assess/candidate/<id>`: everything for one candidate. */
export function CandidateResults(p: { id: string }) {
  const a = useAssess();
  const { say, data, state, world, lang, nameOf } = a;
  const v = visible(data, state).find((x) => x.cand.id === p.id);
  if (v === undefined) return <Outside missing back={{
    label: say("cand.back"), href: "#/talent-assess/results" }} />;
  const b = bundleFor(world, p.id);
  const c = v.cand;
  return (
    <div className={t.page}>
      <PageHead title={say("cand.title", { name: c.name })}
        lede={say("cand.lede")}
        back={{ label: say("cand.back"),
          href: "#/talent-assess/results" }} />
      <p className={s.text}>{say("cand.stage",
        { stage: STAGE_LABEL[c.stageNow] })}</p>
      {v.rights.private ? (
        <Card as="section" ariaLabel={say("cand.private")} informational
          pad="md">
          <div className={s.stack}>
            <SectionHeader level={2} title={say("cand.private")} />
            <p className={s.text}>{say("cand.nat",
              { value: c.nationality })}</p>
            <p className={s.text}>{say("cand.contact",
              { value: `${c.email}, ${c.phone}` })}</p>
            <p className={s.text}>{say("cand.expect")}: <Money
              value={c.expectation} size="sm" /></p>
          </div>
        </Card>) : null}
      <Card as="section" labelledBy="cand-slots" container pad="md">
        <div className={s.stack}>
          <SectionHeader id="cand-slots" title={say("cand.slots")} />
          {b.slots.length === 0 ? <p className={s.muted}>
            {say("int.empty")}</p> : (
            <ul className={s.list}>
              {b.slots.map((r) => (
                <Card as="li" key={r.slot.id} variant="flat" container
                  pad="sm">
                  <div className={s.stack}>
                    <span className={s.text}>{whenText(r.slot.startsAt, lang,
                      say)}</span>
                    <p className={s.muted}>{say("int.panel", { names:
                      r.slot.panelIds.map(nameOf).join(", ") })}</p>
                    <MeetingLink slot={r.slot} say={say} />
                    <CardsSummary sum={r.summary} say={say} lang={lang}
                      nameOf={nameOf} />
                  </div>
                </Card>))}
            </ul>)}
        </div>
      </Card>
      <Card as="section" labelledBy="cand-assess" container pad="md">
        <div className={s.stack}>
          <SectionHeader id="cand-assess" title={say("cand.assessments")} />
          {b.assessments.length === 0 ? <p className={s.muted}>
            {say("score.none")}</p> : (
            <ul className={s.list}>
              {b.assessments.map((r) => (
                <Card as="li" key={r.assignId} variant="flat" container
                  pad="sm">
                  <div className={s.stack}>
                    <SectionHeader level={3} title={r.setTitle} />
                    <ScoreView score={r.score} mark={b.passMark} say={say} />
                  </div>
                </Card>))}
            </ul>)}
        </div>
      </Card>
    </div>
  );
}
