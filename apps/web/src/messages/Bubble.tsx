import type {
  ChatFile,
  ChatMessage,
  ChatRef,
  Conversation,
} from "../demo/data/messages-types";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Icon } from "../ui/Icon";
import { entityTag, nameOf, spansEntities } from "./cross";
import { meOf, receiptOf, refHref, seenBy, timeOf } from "./model";
import { RECEIPT_KEY } from "./words";
import m from "./messages.module.css";

/**
 * One chat message: the words, sample files, links to items, a quoted
 * reply, the time and, under the viewer's latest, Sent, Delivered or
 * Seen. Every word on screen and in labels goes through `mask` (hide
 * amounts masks any AED figure in what people write).
 */
export function Bubble(p: { msg: ChatMessage; conv: Conversation;
  mask(t: string): string; replyOf: ChatMessage | null;
  showName: boolean; last: boolean; onReply(): void }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const me = meOf(data, state);
  const x = p.msg;
  const mine = x.fromId === me;
  const from = nameOf(data, x.fromId);
  const tag = entityTag(data, state, x.fromId,
    spansEntities(data, state, p.conv));
  const group = p.conv.kind !== "direct";
  const receipt = ((): string | null => {
    if (!mine || !p.last) return null;
    if (!group) return t(RECEIPT_KEY[receiptOf(data, state, x)]);
    const v = seenBy(data, state, x);
    return v.seen === 0 ? t(RECEIPT_KEY[receiptOf(data, state, x)])
      : t("swRecon.msgSeenBy", { seen: v.seen, of: v.of });
  })();
  return (
    <div className={m.msg} data-mine={mine}>
      {group && !mine && p.showName && (
        <span className={m.from}>{from}{" "}
          {tag !== null && <span className={m.entity}>{tag}</span>}
        </span>
      )}
      <div className={m.bubble}>
        {p.replyOf !== null && (
          <p className={m.quote}>
            <span className={m.quoteWho}>
              {p.replyOf.fromId === me ? t("swRecon.msgYou")
                : nameOf(data, p.replyOf.fromId)}
            </span>
            <span className={m.quoteText}>{p.mask(p.replyOf.text)}</span>
          </p>
        )}
        {x.text !== "" && <p className={m.text}>{p.mask(x.text)}</p>}
        {x.files.length > 0 && <Files files={x.files} mask={p.mask} />}
        {x.refs.length > 0 && <Refs refs={x.refs} mask={p.mask} />}
      </div>
      <span className={m.meta}>
        <span className="visually-hidden">
          {mine ? t("swRecon.msgYou") : from}{", "}
        </span>
        <time dateTime={x.at}>{timeOf(x.at)}</time>
        {receipt !== null && <span className={m.receipt}>{receipt}</span>}
        <button type="button" className={m.replyBtn} onClick={p.onReply}
          aria-label={t("swRecon.msgReplyTo", { who: mine
            ? t("swRecon.msgYourMessage") : from })}>
          <Icon name="reply" size={14} />
          <span aria-hidden="true">{t("swRecon.msgReply")}</span>
        </button>
      </span>
    </div>
  );
}

/** Sample attachments: a name and a size; nothing is stored. */
export function Files(p: { files: ChatFile[]; mask(t: string): string }) {
  const { t } = useLocale();
  return (
    <ul className={m.files} aria-label={t("swRecon.msgAttachments")}>
      {p.files.map((f) => (
        <li key={f.name} className={m.file}
          title={t("swRecon.msgSampleFile")}>
          <Icon name={f.type === "Image" ? "eye" : "file"} />
          <span className={m.fileName}>{p.mask(f.name)}</span>
          <span className={m.fileSize}>{f.sizeText}</span>
        </li>
      ))}
    </ul>
  );
}

/** Links to a request, task, payslip line or document. Only what the
 * viewer may open is a link; the rest is a plain chip. */
export function Refs(p: { refs: ChatRef[]; mask(t: string): string }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  return (
    <ul className={m.refs} aria-label={t("swRecon.msgLinkedItems")}>
      {p.refs.map((r) => {
        const href = refHref(data, state, r);
        const label = p.mask(r.label);
        return (
          <li key={`${r.kind}:${r.id}:${r.label}`}>
            {href === null ? (
              <span className={m.ref}>{label}</span>
            ) : (
              <a className={m.ref} href={href} data-item-link={r.kind}>
                <span>{label}</span>
                <Icon name="arrowEnd" size={14} />
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
