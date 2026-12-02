import { useId, useRef, useState } from "react";
import type {
  ChatAudience,
  ChatFile,
  ChatMessage,
  ChatRef,
} from "../demo/data/messages-types";
import { useLocale } from "../i18n/LocaleProvider";
import { useDemo } from "../demo/state";
import type { T } from "../i18n/t";
import { canSeePay } from "../demo/time-off";
import { Card } from "../ui/kit";
import { Icon } from "../ui/Icon";
import { myTickets } from "./items";
import { nameOf } from "./cross";
import { meOf } from "./model";
import m from "./messages.module.css";

export interface Draft {
  text: string;
  files: ChatFile[];
  refs: ChatRef[];
  audience: ChatAudience | null;
}

/** Sample files to attach: names and sizes only, nothing uploads. */
const samplesOf = (t: T): readonly ChatFile[] => [
  { name: t("swRecon.msgSampleShift"), type: "PDF",
    sizeText: "PDF, 96 KB" },
  { name: t("swRecon.msgSamplePhoto"), type: "Image",
    sizeText: "Image, 1.2 MB" },
  { name: t("swRecon.msgSampleTimesheet"), type: "Sheet",
    sizeText: "Sheet, 24 KB" },
];

/**
 * The composer: 17 px text (16 or more: no zoom on phones), Enter sends,
 * Shift+Enter starts a new line, a 44 px send button. Attach a sample
 * file or link an item (a request, your payslip, time off). In
 * Announcements, HR and the GM choose who it is for.
 */
export function Composer(p: { announce: boolean; to: string;
  replyTo: ChatMessage | null; mask(t: string): string;
  onCancelReply(): void; onSend(d: Draft): void }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const SAMPLES = samplesOf(t);
  const [text, setText] = useState("");
  const [files, setFiles] = useState<ChatFile[]>([]);
  const [refs, setRefs] = useState<ChatRef[]>([]);
  const [menu, setMenu] = useState<"attach" | "link" | null>(null);
  const [aud, setAud] = useState("all");
  const box = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const me = meOf(data, state);
  const depts = data.people.departments();
  const links: ChatRef[] = [
    ...(canSeePay(data, state, me) && data.people.payslip(me) !== null
      ? [{ kind: "payslip-line" as const, id: me,
        label: t("swRecon.msgLinkPayslip") }] : []),
    { kind: "leave", id: "time-off", label: t("swRecon.msgLinkTimeOff") },
    ...myTickets(data, state).slice(0, 4).map((k): ChatRef => ({
      kind: "request", id: k.id, label: k.subject })),
  ];
  const ready = text.trim() !== "" || files.length > 0 || refs.length > 0;
  const send = (): void => {
    if (!ready) return;
    const dept = depts.find((d) => d.id === aud);
    const audience: ChatAudience | null = !p.announce ? null
      // i18n-ok: stored label, shown through msgEveryone
      : dept === undefined ? { kind: "all", id: null, label: "Everyone" }
        : { kind: "department", id: dept.id, label: dept.name.en };
    p.onSend({ text: text.trim(), files, refs, audience });
    setText("");
    setFiles([]);
    setRefs([]);
    setMenu(null);
    box.current?.focus();
  };
  const grow = (el: HTMLTextAreaElement): void => {
    el.style.blockSize = "auto";
    el.style.blockSize = `${String(Math.min(el.scrollHeight, 160))}px`;
  };
  return (
    <form className={m.composer} onSubmit={(e) => {
      e.preventDefault();
      send();
    }}>
      {p.replyTo !== null && (
        <div className={m.replying}>
          <Icon name="reply" size={14} />
          <span className={m.quoteText}>
            {t("swRecon.msgReplyingTo", { name: nameOf(data,
              p.replyTo.fromId), text: p.mask(p.replyTo.text) })}
          </span>
          <button type="button" className={m.iconBtn}
            aria-label={t("swRecon.msgCancelReply")} onClick={p.onCancelReply}>
            <Icon name="x" size={16} />
          </button>
        </div>
      )}
      {p.announce && (
        <label className={m.audience}>
          <span>{t("swRecon.msgToLabel")}</span>
          <select value={aud} onChange={(e) => setAud(e.target.value)}>
            <option value="all">{t("swRecon.msgEveryone")}</option>
            {depts.map((d) => (
              <option key={d.id} value={d.id}>{d.name.en}</option>
            ))}
          </select>
        </label>
      )}
      {(files.length > 0 || refs.length > 0) && (
        <ul className={m.pending} aria-label={t("swRecon.msgPending")}>
          {[...files.map((f) => ({ key: f.name, label: f.name,
            drop: () => setFiles(files.filter((x) => x !== f)) })),
          ...refs.map((r) => ({ key: r.id, label: r.label,
            drop: () => setRefs(refs.filter((x) => x !== r)) }))]
            .map((x) => (
              <li key={x.key} className={m.chip}>
                {p.mask(x.label)}
                <button type="button" className={m.chipX}
                  aria-label={t("swRecon.msgRemove",
                    { name: p.mask(x.label) })} onClick={x.drop}>
                  <Icon name="x" size={12} />
                </button>
              </li>
            ))}
        </ul>
      )}
      {menu !== null && (
        <Card pad="sm">
        <ul className={m.menu} id={`${id}-menu`}
          aria-label={menu === "attach" ? t("swRecon.msgSampleFiles")
            : t("swRecon.msgYourItems")}>
          {(menu === "attach" ? SAMPLES.map((f) => ({ key: f.name,
            label: f.name, pick: () => setFiles([...files.filter((x) =>
              x !== f), f]) })) : links.map((r) => ({ key: r.id,
            label: r.label, pick: () => setRefs([...refs.filter((x) =>
              x.id !== r.id), r]) }))).map((x) => (
            <li key={x.key}>
              <button type="button" className={m.menuItem} onClick={() => {
                x.pick();
                setMenu(null);
              }}>{p.mask(x.label)}</button>
            </li>
          ))}
        </ul>
        </Card>
      )}
      <div className={m.composeRow}>
        <button type="button" className={m.iconBtn}
          aria-label={t("swRecon.msgAttach")} aria-expanded={menu === "attach"}
          aria-controls={`${id}-menu`}
          onClick={() => setMenu(menu === "attach" ? null : "attach")}>
          <Icon name="clip" size={20} />
        </button>
        <button type="button" className={m.iconBtn}
          aria-label={t("swRecon.msgLink")}
          aria-expanded={menu === "link"} aria-controls={`${id}-menu`}
          onClick={() => setMenu(menu === "link" ? null : "link")}>
          <Icon name="arrowEnd" size={20} />
        </button>
        <label className={m.field}>
          <span className="visually-hidden">
            {p.announce ? t("swRecon.msgWriteAnnouncement")
              : t("swRecon.msgMessageTo", { to: p.to })}
          </span>
          <textarea ref={box} rows={1} value={text}
            placeholder={p.announce ? t("swRecon.msgWriteAnnouncement")
              : t("swRecon.msgMessageTo", { to: p.to })}
            enterKeyHint="send"
            onChange={(e) => {
              setText(e.target.value);
              grow(e.target);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey &&
                !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }} />
        </label>
        <button type="submit" className={m.send} data-ready={ready}
          aria-label={p.announce ? t("swRecon.msgPost")
            : t("swRecon.msgSend")} disabled={!ready}>
          <Icon name="send" size={20} />
        </button>
      </div>
    </form>
  );
}
