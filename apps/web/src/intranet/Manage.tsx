import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import b from "../ui/button.module.css";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit/tone";
import { Guide } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { EVERYONE, type Audience } from "./audience";
import { Frame } from "./IntranetView";
import { AudiencePicker, Notice, useAudienceText } from "./Shared";
import { canWrite, manageNews, meOf, newsState, receiptOf, seesAll, today,
  type NewsState } from "./model";
import { Rich } from "./Rich";
import { newsProblem, type NewsDraft } from "./state";
import { useSay, type WordKey } from "./words";
import s from "./intranet.module.css";

const ST: Record<NewsState, [WordKey, KitTone]> = {
  draft: ["stDraft", "neutral"], scheduled: ["stScheduled", "attention"],
  live: ["stLive", "positive"], expired: ["stExpired", "neutral"],
  unpublished: ["stUnpublished", "neutral"] };

const PROBLEM: Record<string, WordKey> = Object.fromEntries([
  ["title", "problemTitle"], ["body", "problemBody"],
  ["audience", "problemAudience"], ["date", "problemDate"],
  ["expiry", "problemExpiry"]]);

function Outside() {
  const { say } = useSay();
  return (
    <Frame id="net-h" title={say("manageTitle")} tab="manage">
      <Notice live>{say("outsideManage")}</Notice>
    </Frame>);
}

/** `#/intranet/manage`: every item, whatever its state. */
export function Manage() {
  const { data, state } = useDemo();
  const { lang, say } = useSay();
  if (!seesAll(state.role)) return <Outside />;
  const day = today(data);
  const items = manageNews(state);
  return (
    <Frame id="net-h" title={say("manageTitle")} lede={say("manageLede")}
      tab="manage" actions={canWrite(state.role) ? (
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("intranet", "manage", "new")}>{say("newNews")}</a>
      ) : undefined}>
      {!canWrite(state.role) && <Notice>{say("readOnly")}</Notice>}
      {items.length === 0 ? (
        <Guide title={say("manageNone")} why={say("manageWhy")}
          steps={[say("manageS1"), say("manageS2"), say("manageS3")]} />
      ) : (
        <Card as="section" container pad="sm">
          <ul className={s.list} data-testid="net-manage">
            {items.map((n) => {
              const [word, tone] = ST[newsState(n, day)];
              const r = receiptOf(data, n);
              return (
                <li key={n.id} className={s.line}>
                  <a href={hrefOf("intranet", "manage", n.id)}>{n.title}</a>
                  <span className={s.lineEnd}>
                    {formatDate(n.publishOn, lang)} ·{" "}
                    {say("readsLine", { read: r.read, of: r.of })}</span>
                  <StatusChip tone={tone}>{say(word)}</StatusChip>
                </li>);
            })}
          </ul>
        </Card>)}
    </Frame>
  );
}

const BLANK = (day: string): NewsDraft => ({ title: "", body: "",
  audience: EVERYONE, publishOn: day, expireOn: null, pinned: false });

/** `#/intranet/manage/new` or `/<id>`: write, save, publish. */
export function NewsEdit(p: { id: string | null }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { lang, say } = useSay();
  const audText = useAudienceText();
  const item = p.id === null ? undefined
    : state.netNews.find((x) => x.id === p.id);
  const [d, setD] = useState<NewsDraft>(() => item === undefined
    ? BLANK(today(data)) : { title: item.title, body: item.body,
      audience: item.audience, publishOn: item.publishOn,
      expireOn: item.expireOn, pinned: item.pinned });
  const [bad, setBad] = useState<string | null>(null);
  const hr = canWrite(state.role);
  if (!seesAll(state.role)) return <Outside />;
  if (p.id !== null && item === undefined) {
    return (
      <Frame id="net-h" title={say("manageTitle")} tab="manage">
        <Notice live>{say("notFound")}</Notice>
      </Frame>);
  }
  const me = meOf(data, state);
  const on = today(data);
  const set = (v: Partial<NewsDraft>): void => setD({ ...d, ...v });
  const save = (): boolean => {
    const why = newsProblem(d);
    setBad(why);
    if (why !== null) return false;
    dispatch({ type: "net-news-save", id: p.id, draft: d, on, by: me });
    return true;
  };
  const status = item?.status ?? "draft";
  return (
    <Frame id="net-h" title={p.id === null ? say("newNews")
      : say("editNews")} tab="manage" back={{ label: say("manageTitle"),
      href: hrefOf("intranet", "manage") }}>
      <form className={s.form} onSubmit={(e) => {
        e.preventDefault();
        if (!hr || !save()) return;
        toast.show(say("savedNews"));
        if (p.id === null) {
          navigate("intranet", "manage", `news-${state.netSeq}`);
        }
      }}>
        {!hr && <Notice>{say("readOnly")}</Notice>}
        <div className={s.field}>
          <label className={s.label} htmlFor="net-title">
            {say("fTitle")}</label>
          <input id="net-title" className={s.input} value={d.title}
            disabled={!hr} maxLength={160}
            onChange={(e) => set({ title: e.target.value })} />
        </div>
        <div className={s.field}>
          <label className={s.label} htmlFor="net-text">
            {say("fBody")}</label>
          <textarea id="net-text" className={s.area} value={d.body}
            disabled={!hr} aria-describedby="net-text-help"
            onChange={(e) => set({ body: e.target.value })} />
          <p id="net-text-help" className={s.muted}>
            {say("fBodyHelp")}</p>
        </div>
        <AudiencePicker id="net-aud" value={d.audience} disabled={!hr}
          onChange={(audience: Audience) => set({ audience })} />
        <div className={s.field}>
          <label className={s.label} htmlFor="net-from">
            {say("fPublishOn")}</label>
          <input id="net-from" type="date" className={s.input}
            value={d.publishOn} disabled={!hr}
            onChange={(e) => set({ publishOn: e.target.value })} />
        </div>
        <div className={s.field}>
          <label className={s.label} htmlFor="net-until">
            {say("fExpireOn")}</label>
          <input id="net-until" type="date" className={s.input}
            value={d.expireOn ?? ""} disabled={!hr}
            onChange={(e) => set({ expireOn: e.target.value === ""
              ? null : e.target.value })} />
        </div>
        <label className={s.check}>
          <input type="checkbox" checked={d.pinned} disabled={!hr}
            onChange={(e) => set({ pinned: e.target.checked })} />
          {say("fPinned")}
        </label>
        {bad !== null && (
          <p className={s.error} role="alert">
            {say(PROBLEM[bad] ?? "problemTitle")}</p>)}
        {hr && (
          <div className={s.row}>
            <button type="submit" className={`${b.btn} ${b.secondary}`}>
              {p.id === null ? say("saveDraft") : say("saveChanges")}
            </button>
            {p.id !== null && status !== "published" && (
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => {
                  if (!save()) return;
                  dispatch({ type: "net-news-publish", id: p.id as string,
                    on, by: me });
                  toast.show(say("publishedNews"));
                }}>{say("publish")}</button>)}
            {p.id !== null && status === "published" && (
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => {
                  dispatch({ type: "net-news-unpublish",
                    id: p.id as string, on, by: me });
                  toast.show(say("unpublishedNews"));
                }}>{say("unpublish")}</button>)}
          </div>)}
      </form>
      <Card as="section" container labelledBy="net-prev">
        <div className={s.block}>
          <SectionHeader id="net-prev" title={say("preview")} />
          <p className={s.muted}>{say("to", { who: audText(d.audience) })}
            {` · ${formatDate(d.publishOn || on, lang)}`}</p>
          <Rich body={d.body} testId="net-preview" />
        </div>
      </Card>
    </Frame>
  );
}
