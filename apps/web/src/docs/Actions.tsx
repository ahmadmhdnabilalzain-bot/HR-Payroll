import { useState, type FormEvent } from "react";
import { useDemo } from "../demo/state";
import { nextChatId } from "../demo/messages-state";
import { directWith } from "../messages/model";
import b from "../ui/button.module.css";
import { useLocale } from "../i18n/LocaleProvider";
import { useToast } from "../ui/Toast";
import { mayReplace, mayShare, recipients } from "./access";
import { longDate } from "./facts";
import type { DocRecord, Viewer } from "./types";
import s from "./docs.module.css";
import { Card, SectionHeader } from "../ui/kit";

/** Replace with a new version (demo: the file is not kept, only its
 * name and size, like the Files screen). Undo takes it back. */
export function Replace(p: { doc: DocRecord; viewer: Viewer }) {
  const { data, dispatch } = useDemo();
  const toast = useToast();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  if (!mayReplace(p.viewer, p.doc)) return null;
  const next = (p.doc.versions.at(-1)?.version ?? 0) + 1;
  const submit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const file = f.get("file");
    if (!(file instanceof File) || file.name === "") {
      setError("Choose the new file first.");
      return;
    }
    const end = String(f.get("ends") ?? "");
    dispatch({ type: "doc", op: { op: "add", add: { docId: p.doc.id,
      version: next, fileName: file.name, bytes: file.size,
      note: String(f.get("note") ?? "") || "New version",
      by: p.viewer.id, on: data.expiry.asOf,
      expiresOn: end === "" ? null : end } } });
    toast.show(`Version ${next} added. The file is not kept in the demo.`,
      () => dispatch({ type: "doc", op: { op: "unadd", docId: p.doc.id,
        version: next } }));
    setOpen(false);
    setError("");
  };
  return (
    <Card as="section" ariaLabel={t("swProMeDocs.docActReplaceBtn")}
        container>
      <SectionHeader level={2}
        title={t("swProMeDocs.docActNewVersionTitle")} />
      {!open ? (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setOpen(true)}>
          {t("swProMeDocs.docActReplaceBtn")}</button>
      ) : (
        <form className={s.panel} onSubmit={submit} noValidate>
          <div className={s.field}>
            <label htmlFor="doc-file">{t("swProMeDocs.docActNewFile")}</label>
            <input id="doc-file" name="file" type="file"
              accept="image/png,image/jpeg,application/pdf" />
          </div>
          {p.doc.expiresOn !== null && (
            <div className={s.field}>
              <label htmlFor="doc-ends">{t("swProMeDocs.docActNewEnd")}</label>
              <input id="doc-ends" name="ends" type="date"
                min={p.doc.expiresOn} />
            </div>
          )}
          <div className={s.field}>
            <label htmlFor="doc-note">{t("swProMeDocs.docActNote")}</label>
            <input id="doc-note" name="note" type="text" maxLength={80} />
          </div>
          {error !== "" && <p role="alert" className={s.muted}>{error}</p>}
          <div className={s.row}>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {t("swProMeDocs.docActAddVersion", { next })}</button>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setOpen(false)}>
              {t("swProMeDocs.docActCancel")}</button>
          </div>
          <p className={s.muted}>{t("swProMeDocs.docActDemo")}</p>
        </form>
      )}
    </Card>
  );
}

/** Send it to a colleague as an in-app message. Each person's own
 * access decides: someone who may not open it is not offered it. */
export function Share(p: { doc: DocRecord; viewer: Viewer }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { t } = useLocale();
  const [to, setTo] = useState("");
  if (!mayShare(p.viewer, p.doc)) return null;
  const people = recipients(data, p.viewer, p.doc);
  const send = (): void => {
    const target = people.find((x) => x.id === to);
    if (target === undefined || !target.ok) return;
    const conv = directWith(data, state, target.id);
    let id = conv?.id ?? null;
    let n = state;
    if (id === null) {
      id = nextChatId(state, "c");
      dispatch({ type: "chat-start", conv: { id, kind: "direct",
        title: null, memberIds: [p.viewer.id, target.id],
        posterIds: [p.viewer.id, target.id], pinned: false } });
      n = { ...state, nextChat: state.nextChat + 1 };
    }
    const what = `${p.doc.title}${p.doc.holderId === null ? ""
      : ` of ${p.doc.holderName}`}`;
    dispatch({ type: "chat-send", message: { id: nextChatId(n, "m"),
      conversationId: id, fromId: p.viewer.id, at: data.messages.now,
      text: `${what} (as of ${longDate(data.expiry.asOf)}). Open it ` +
        "with your own access.", files: [], refs: [{ kind: "document",
        id: p.doc.id, label: what }], replyToId: null, audience: null,
      poll: null, pinned: false } });
    dispatch({ type: "doc", op: { op: "share", share: { docId: p.doc.id,
      by: p.viewer.id, toId: target.id, on: data.expiry.asOf } } });
    toast.show(`Sent to ${target.name} in Messages.`);
    setTo("");
  };
  return (
    <Card as="section" ariaLabel={t("swProMeDocs.docActShareAria")}
        container>
      <SectionHeader level={2}
        title={t("swProMeDocs.docActShareTitle")} />
      <div className={s.field}>
        <label htmlFor="doc-to">{t("swProMeDocs.docActColleague")}</label>
        <select id="doc-to" value={to}
          onChange={(e) => setTo(e.target.value)}>
          <option value="">{t("swProMeDocs.docActChoose")}</option>
          {people.map((x) => (
            <option key={x.id} value={x.id} disabled={!x.ok}>
              {x.name} ({x.ok ? t("swProMeDocs.docActCanOpen")
                : t("swProMeDocs.docActCannotOpen")})</option>
          ))}
        </select>
      </div>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        disabled={to === ""} onClick={send}>
        {t("swProMeDocs.docActSendBtn")}</button>
      <p className={s.muted}>{t("swProMeDocs.docActShareNote")}</p>
    </Card>
  );
}
