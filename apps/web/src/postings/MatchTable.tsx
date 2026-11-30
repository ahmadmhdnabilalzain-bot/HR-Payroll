import { useLocale } from "../i18n/LocaleProvider";
import { formatDate } from "../i18n/format";
import b from "../ui/button.module.css";
import { mayAct } from "./access";
import { invitedOn } from "./log";
import type { Scored } from "./match";
import { usePost } from "./usePost";
import { listWord } from "./words";
import s from "./postings.module.css";

/** One list of suggestions: the people, their score, why, and Invite. */
export function MatchTable(p: { caption: string; hits: readonly Scored[];
  reqKey: string; role: string; onExplain(h: Scored): void }) {
  const { t, lang } = useLocale();
  const { state, send } = usePost();
  const act = mayAct(state);
  return (
    <div className={s.scroll} role="region" tabIndex={0}
      aria-label={p.caption}>
      <table className={s.table}>
        <caption className="visually-hidden">{p.caption}</caption>
        <thead><tr>
          <th scope="col">{t("postings.colPerson")}</th>
          <th scope="col">{t("postings.colLast")}</th>
          <th scope="col">{t("postings.colScore")}</th>
          <th scope="col">{t("postings.colWhy")}</th>
          <th scope="col">{t("postings.colAction")}</th>
        </tr></thead>
        <tbody>
          {p.hits.map((h) => {
            const who = h.who;
            const done = invitedOn(state, p.reqKey, who.source, who.id);
            return (
              <tr key={`${who.source}-${who.id}`}>
                <th scope="row">{who.name}</th>
                <td>{who.roleText}</td>
                <td>{t("postings.scoreOf", { score: h.score })}</td>
                <td>{[h.parts.sameJob > 0 ? t("postings.whySame") : "",
                  h.parts.shared.length > 0 ? t("postings.whySkills",
                    { list: listWord(t, h.parts.shared, lang) }) : "",
                  h.parts.sameDept > 0 ? t("postings.whyDept") : ""]
                  .filter((x) => x !== "").join(". ")}</td>
                <td><div className={s.row}>
                  <button type="button" className={`${b.btn} ${
                    b.secondary}`} aria-label={t("postings.explainLabel",
                    { person: who.name })} onClick={() => p.onExplain(h)}>
                    {t("postings.explain")}</button>
                  {done !== null ? <span className={s.quiet}>
                    {t("postings.invited", { date: formatDate(done, lang) })}
                  </span> : act && (
                    <button type="button" className={`${b.btn} ${
                      b.primary}`} aria-label={t("postings.inviteLabel",
                      { person: who.name, role: p.role })}
                    onClick={() => send({ kind: "invite", reqKey: p.reqKey,
                      source: who.source, personId: who.id },
                    t("postings.didInvite", { role: p.role }))}>
                      {t("postings.invite")}</button>)}
                </div></td>
              </tr>);
          })}
        </tbody>
      </table>
    </div>
  );
}
