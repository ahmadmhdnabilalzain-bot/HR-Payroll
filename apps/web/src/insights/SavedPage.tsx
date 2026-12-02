import { useMemo, useState } from "react";
import { hrefOf } from "../demo/route";
import { formatDate } from "../i18n/format";
import { DownloadPdf } from "../pdf";
import type { PdfDoc } from "../pdf/types";
import { useOptionalToast } from "../ui/Toast";
import b from "../ui/button.module.css";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import { Avatar, Card, SectionHeader, StatusChip } from "../ui/kit";
import { useViews, type ViewsApi } from "./SaveViewBar";
import { listDoc, pageTitle, restOf, settingsText, viewDoc,
  type SavedView, type ViewWhy } from "./views";
import { seedNameOf } from "./seed-names";
import type { WordKey } from "./words";
import s from "./insights.module.css";
import v from "./saved-views.module.css";
import l from "../ledger/ledger.module.css";

/** The report of a view as a PDF, or the words when it cannot be made. */
function ViewPdf(p: { views: ViewsApi; view: SavedView }) {
  const { api } = p.views;
  const { say, lang, web, soc } = api;
  const doc = useMemo((): PdfDoc | null => {
    try { return viewDoc(p.view, { lang, web, soc,
      spend: api.can("spend") }); } catch {
      return null;
    }
  }, [p.view, lang, web, soc]);
  if (doc === null) {
    return <span className={v["fail"]} role="note">
      {say("v.pdfFail")}</span>;
  }
  const data = web !== null && p.view.page !== "social" ? "website"
    : soc !== null ? "social" : "website";
  return <DownloadPdf doc={doc} label={say("v.pdf")} menu={false}
    onRun={() => {
      if (api.check({ kind: "report", data, format: "pdf" }) === null) {
        api.add({ kind: "report", data, format: "pdf" });
      }
    }} />;
}

/** `#/insights/saved`: my views and the views shared with me. */
export function SavedPage() {
  const views = useViews();
  const { api, me } = views;
  const { say, lang } = api;
  const nm = (n: string): string => seedNameOf(n, say);
  const toast = useOptionalToast();
  const [editing, setEditing] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [refused, setRefused] = useState<ViewWhy | null>(null);
  const mine = views.visible.filter((x) => x.by === me);
  const others = views.visible.filter((x) => x.by !== me);
  const done = (why: ViewWhy | null, key: WordKey, name: string): boolean => {
    setRefused(why);
    if (why === null) toast?.show(say(key, { name }));
    return why === null;
  };
  const rename = (x: SavedView): void => {
    if (done(views.act({ kind: "rename", ref: x.seq, name: text }),
      "v.did.renamed", text.trim())) setEditing(null);
  };
  const share = (x: SavedView): void => {
    done(views.act({ kind: "share", ref: x.seq }),
      x.shared ? "v.did.unshared" : "v.did.shared", nm(x.name));
  };
  const remove = (x: SavedView): void => {
    done(views.act({ kind: "delete", ref: x.seq }), "v.did.deleted",
      nm(x.name));
  };
  const row = (x: SavedView, owner: boolean) => (
    <tr key={x.seq}>
      <td>
        {editing === x.seq ? (
          <div className={v["rename"]}>
            <label htmlFor={`v-rn-${x.seq}`}>{say("v.renameField")}</label>
            <input id={`v-rn-${x.seq}`} className={l["input"]} value={text}
              onChange={(e) => setText(e.target.value)} />
            <span className={v["wrap"]}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                onClick={() => rename(x)}>{say("v.renameDo")}</button>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => { setEditing(null); setRefused(null); }}>
                {say("v.cancel")}</button>
            </span>
          </div>) : (
          <>{nm(x.name)}{x.shared && <StatusChip tone="info"
            className={v["badge"]}>{say("v.badge")}</StatusChip>}</>)}
      </td>
      <td>{pageTitle(lang, x.page)}</td>
      <td>{settingsText(lang, x.params)}</td>
      <td><span className={s["person"]}>
        <Avatar id={x.by} name={api.who(x.by)} size={24} />
        {say("v.who", { who: api.who(x.by),
          date: formatDate(x.on, lang) })}</span></td>
      <td>
        <span className={v["wrap"]}>
          <a className={`${b.btn} ${b.secondary}`}
            href={hrefOf("insights", ...restOf(x))}>{say("v.open")}</a>
          {owner && views.canSave && (
            <>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => { setEditing(x.seq); setText(x.name);
                  setRefused(null); }}>{say("v.rename")}</button>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => share(x)}>
                {say(x.shared ? "v.unshare" : "v.share")}</button>
            </>)}
          {(owner || views.gm) && views.canSave && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => remove(x)}>{say("v.delete")}</button>)}
          <ViewPdf views={views} view={x} />
        </span>
      </td>
    </tr>);
  const table = (title: WordKey, items: SavedView[], owner: boolean,
    empty: WordKey, why?: WordKey) => (
    <Card as="section" ariaLabel={say(title)}
      informational={items.length === 0}>
      <SectionHeader level={2} title={say(title)} />
      {items.length === 0 ? (
        <Empty compact art="documents" title={say(empty)}
          {...(why === undefined ? {} : { why: say(why), action: (
            <a className={`${b.btn} ${b.secondary}`}
              href={hrefOf("insights", "website")}>{say("v.noneGo")}</a>) })}
        />) : (
        <div className={s["scroll"]} role="region" tabIndex={0}
          aria-label={say(title)}>
          <table className={l["table"]}>
            <thead><tr>
              {(["name", "page", "settings", "who", "act"] as const)
                .map((k) => (<th key={k} scope="col">
                  {say(`v.col.${k}` as WordKey)}</th>))}
            </tr></thead>
            <tbody>{items.map((x) => row(x, owner))}</tbody>
          </table>
        </div>)}
    </Card>);
  return (
    <div className={l["page"]}>
      <PageHead title={say("v.title")} lede={say("v.lede")}
        actions={views.visible.length === 0 ? undefined : (
          <DownloadPdf label={say("v.listPdf")} menu={false}
            doc={() => listDoc(views.visible, { lang, who: api.who })}
            onRun={() => {
              const data = api.web !== null ? "website"
                : api.soc !== null ? "social" : null;
              if (data !== null && api.check({ kind: "report", data,
                format: "pdf" }) === null) {
                api.add({ kind: "report", data, format: "pdf" });
              }
            }} />)} />
      {refused !== null && (
        <p className={l["alert"]} role="alert">{say(`why.${refused}`)}</p>)}
      {table("v.mine", mine, true, "v.none", "v.noneWhy")}
      {table("v.sharedH", others, false, "v.noneShared")}
      <PageFoot />
    </div>
  );
}
