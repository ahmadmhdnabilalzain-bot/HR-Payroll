import { useLocale } from "../i18n/LocaleProvider";
import { formatDate } from "../i18n/format";
import { itemHref } from "../item/href";
import type { ReqView } from "../recruiting/reqs";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { StatusPill, type StatusTone } from "../ui/templates";
import { mayAct } from "./access";
import { BOARDS, type Board } from "./boards";
import { postingOf, tryBuild, type PostingView, type PostStatus }
  from "./log";
import { usePost } from "./usePost";
import { failWord } from "./words";
import s from "./postings.module.css";

const TONE: Record<PostStatus, StatusTone> = { draft: "neutral",
  posted: "ok", closed: "done", failed: "stop" };

const verb = (v: PostingView): "post" | "close" | "repost" =>
  v.status === "posted" ? "close" : v.status === "draft" ? "post"
    : "repost";

/** The table of postings: a row for each open requisition and board. */
export function PostingRows(p: { reqs: readonly ReqView[] }) {
  const { t, lang } = useLocale();
  const { data, state, send } = usePost();
  const act = mayAct(state);
  const detail = (v: PostingView): string => {
    const date = v.on === null ? "" : formatDate(v.on, lang);
    if (v.status === "posted") return t("postings.detailPosted",
      { date, ref: v.ref ?? "" });
    if (v.status === "closed") return t("postings.detailClosed", { date });
    if (v.status === "failed") return t("postings.detailFailed", { date,
      reason: failWord(t, v.reason ?? "no-title") });
    return t("postings.detailDraft");
  };
  const step = (r: ReqView, bd: Board, v: PostingView): void => {
    const vars = { role: r.title, board: bd.name[lang] };
    if (v.status === "posted") {
      send({ kind: "close", reqKey: r.key, boardId: bd.id },
        t("postings.didClose", vars));
      return;
    }
    const res = tryBuild(data, state, r, bd.id);
    const repost = v.status !== "draft";
    send({ kind: "post", reqKey: r.key, boardId: bd.id, repost,
      outcome: res.ok ? { ok: true } : { ok: false, reason: res.reason } },
    res.ok ? t(repost ? "postings.didRepost" : "postings.didPost", vars)
      : t("postings.didFail", { ...vars,
        reason: failWord(t, res.reason) }));
  };
  return (
    <Card pad="none">
    <div className={s.scroll} role="region" tabIndex={0}
      aria-label={t("postings.tableCaption")}>
      <table className={s.table}>
        <caption className="visually-hidden">
          {t("postings.tableCaption")}</caption>
        <thead><tr>
          <th scope="col">{t("postings.colReq")}</th>
          <th scope="col">{t("postings.colBoard")}</th>
          <th scope="col">{t("postings.colStatus")}</th>
          <th scope="col">{t("postings.colDetail")}</th>
          <th scope="col">{t("postings.colAction")}</th>
        </tr></thead>
        <tbody>
          {p.reqs.flatMap((r) => BOARDS.map((bd) => {
            const v = postingOf(state.postLog, r.key, bd.id);
            const kind = verb(v);
            return (
              <tr key={`${r.key}-${bd.id}`}>
                <th scope="row"><a className={s.link}
                  href={itemHref("rec-requisition", r.key)}>{r.title}</a>
                <div className={s.quiet}>{r.departmentText}</div></th>
                <td>{bd.name[lang]}</td>
                <td><StatusPill tone={TONE[v.status]}>
                  {t(`postings.${v.status}`)}</StatusPill></td>
                <td>{detail(v)}</td>
                <td>{act ? (
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    aria-label={t(`postings.${kind}Label`,
                      { role: r.title, board: bd.name[lang] })}
                    onClick={() => step(r, bd, v)}>
                    {t(`postings.${kind}`)}</button>
                ) : <span className={s.quiet}>-</span>}</td>
              </tr>);
          }))}
        </tbody>
      </table>
    </div>
    </Card>
  );
}
