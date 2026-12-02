import { useState } from "react";
import { useDemo } from "../../demo/state";
import { Button } from "../../ui/Button";
import { Drawer } from "../../ui/Drawer";
import { Card, SectionHeader } from "../../ui/kit";
import { reqByKey } from "../../recruiting/reqs";
import { useLocale } from "../../i18n/LocaleProvider";
import { skillWord } from "../../postings/words";
import { skillsOf } from "../../postings/skills";
import { maySucc } from "./model";
import { href } from "./parts";
import { needSkills, rankPool, type Member } from "./match";
import { useSucc } from "./use";
import s from "./succession.module.css";

/**
 * On a requisition page: the talent pools' members whose skills or
 * grade fit the requisition, best first, with the rule behind the
 * points. Shown only while the succession and succession extras
 * switches are on, and to HR and the General manager. A suggestion:
 * nothing is sent to anyone.
 */
export function PoolSuggest(p: { reqKey: string }) {
  const { state } = useDemo();
  // Off, or not HR and the General manager: nothing is read at all.
  if (!state.talentOn.succession || !state.talentOn.succext ||
    !maySucc(state.role)) return null;
  return <PoolPanel reqKey={p.reqKey} />;
}

function PoolPanel(p: { reqKey: string }) {
  const o = useSucc();
  const { data, state } = o;
  const { t, lang } = useLocale();
  const [rule, setRule] = useState(false);
  const req = reqByKey(data, state, p.reqKey);
  if (req === null) return null;
  const need = { skills: needSkills(req.jobKey, req.departmentId),
    grade: req.grade };
  const members: Member[] = o.view.members.map((m) => {
    const person = data.people.person(m.personId);
    const jobKey = data.grades.roleOf(m.personId)?.jobKey ?? "";
    return { personId: m.personId, poolId: m.poolId,
      skills: skillsOf(jobKey, person?.departmentId ?? ""),
      grade: person?.grade ?? 0 };
  });
  const groups = o.view.pools.map((pool) => ({ pool,
    fits: rankPool(need, pool, members) })).filter((g) => g.fits.length > 0);
  return (
    <Card as="section" labelledBy="sx-reqpool" container pad="md"
      className={s.section}>
      <SectionHeader id="sx-reqpool" title={o.say("reqPool")} />
      <p className={s.muted}>{o.say("reqPoolLede")}</p>
      {groups.length === 0 ? <p className={s.muted}>{o.say("reqPoolNone")}
        </p> : (
        <ul className={s.list}>
          {groups.flatMap((g) => g.fits.map((f) => (
            <li key={`${g.pool.id}-${f.personId}`} className={s.row}>
              <span className={s.text}>
                <a className={`${s.link} ${s.head}`}
                  href={href("person", f.personId)}>
                  {o.name(f.personId)}</a>
                <span className={s.muted}>{o.say("reqFit", { pool: g.pool.name,
                  n: f.score, shared: f.shared.map((x) => skillWord(t, x))
                    .join(lang === "ar" ? "، " : ", "), gap: f.gradeGap })}
                </span>
              </span>
            </li>)))}
        </ul>)}
      <div className={s.actions}>
        <Button variant="quiet" onClick={() => setRule(true)}>
          {o.say("why")}</Button>
      </div>
      <Drawer open={rule} onClose={() => setRule(false)}
        title={o.say("why")} lede={o.say("reqPoolLede")}>
        <p className={s.muted}>{o.say("reqRule")}</p>
      </Drawer>
    </Card>
  );
}
