import { useLocale } from "../i18n/LocaleProvider";
import { hubHref } from "../recruiting/nav";
import { PageHead } from "../ui/templates";
import { maySee, mayAct } from "./access";
import { BOARDS } from "./boards";
import { careersHref } from "./careers";
import { openReqs } from "./log";
import { PostingRows } from "./PostingRows";
import { usePost } from "./usePost";
import s from "./postings.module.css";

/**
 * `#/people/recruiting/postings`: one posting record for every open
 * requisition and board, with Post, Close and Repost. HR acts and the
 * General manager reads; each step writes an audit line.
 */
export function Postings() {
  const { t, lang } = useLocale();
  const { data, state } = usePost();
  if (!maySee(state.role)) return null;
  const reqs = openReqs(data, state);
  return (
    <section className={s.page} aria-labelledby="pst-h">
      <PageHead id="pst-h" title={t("postings.title")}
        lede={t("postings.lede")}
        back={{ label: t("postings.back"), href: hubHref() }} />
      {!mayAct(state) && <p className={s.note}>{t("postings.readOnly")}</p>}
      <div className={s.block}>
        <h2 className={s.h2}>{t("postings.boardsHead")}</h2>
        <ul className={s.explain}>
          {BOARDS.map((bd) => <li key={bd.id}><strong>{bd.name[lang]}
          </strong>. {t("postings.kindDemo")}</li>)}
        </ul>
        <p className={s.quiet}>{t("postings.buildRule")}</p>
        <p className={s.quiet}>{t("postings.careerNote")}{" "}
          <a className={s.link} href={careersHref()}>
            {t("postings.careerLink")}</a></p>
      </div>
      {reqs.length === 0 ? <p className={s.quiet}>{t("postings.empty")}</p>
        : <PostingRows reqs={reqs} />}
    </section>
  );
}
