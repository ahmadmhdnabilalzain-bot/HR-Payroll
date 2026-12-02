import type { ChatMessage } from "../demo/data/messages-types";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { Icon } from "../ui/Icon";
import { useToast } from "../ui/Toast";
import { Files, Refs } from "./Bubble";
import { acksOf, meOf, pollOf, seenBy, timeOf } from "./model";
import m from "./messages.module.css";

/**
 * An announcement in the company channel: who posted it, for whom,
 * the words, a poll if it has one, and Acknowledge. The poster sees
 * "Seen by n of m" and how many acknowledged.
 */
export function Announcement(p: { msg: ChatMessage;
  mask(t: string): string }) {
  const { t } = useLocale();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = meOf(data, state);
  const x = p.msg;
  const from = data.employee(x.fromId);
  const mine = x.fromId === me;
  const acks = acksOf(data, state, x);
  const acked = acks.includes(me);
  const seen = seenBy(data, state, x);
  const poll = pollOf(data, state, x);
  const votes = poll?.reduce((n, o) => n + o.votes, 0) ?? 0;
  const poster = state.role === "hr" || state.role === "gm";
  return (
    <Card as="article" container className={m.announce}
      ariaLabel={t("swRecon.msgAnnouncementFrom",
        { name: from.name.en })}>
      <header className={m.announceHead}>
        <span className={m.from}>{from.name.en}</span>
        <span className={m.muted}>{from.role.en}</span>
        {x.pinned && (
          <span className={m.chip}><Icon name="pin" size={14} />
            {t("swRecon.msgPinned")}</span>
        )}
        <span className={m.chip}>{t("swRecon.msgTo", {
          audience: x.audience === null || x.audience.kind === "all"
            ? t("swRecon.msgEveryone") : x.audience.label })}</span>
      </header>
      <p className={m.text}>{p.mask(x.text)}</p>
      {x.files.length > 0 && <Files files={x.files} mask={p.mask} />}
      {x.refs.length > 0 && <Refs refs={x.refs} mask={p.mask} />}
      {poll !== null && (
        <fieldset className={m.poll}>
          <legend className={m.pollQ}>{x.poll?.question}</legend>
          {poll.map((o) => (
            <button key={o.id} type="button" className={m.option}
              aria-pressed={o.mine} onClick={() => dispatch({
                type: "chat-vote", by: me, messageId: x.id,
                optionId: o.id })}
              style={{ "--share": votes === 0 ? 0 : o.votes / votes } as
                React.CSSProperties}>
              <span className={m.optionLabel}>{o.label}</span>
              <span className={m.optionCount}>{o.votes}</span>
            </button>
          ))}
          <p className={m.muted}>
            {t("swRecon.msgVotes", { count: votes })}</p>
        </fieldset>
      )}
      <footer className={m.announceFoot}>
        <time dateTime={x.at}>{`${data.messages.dayText(x.at)}, ` +
          timeOf(x.at)}</time>
        {(mine || poster) && (
          <span>{t("swRecon.msgSeenAcked", { seen: seen.seen,
            of: seen.of, acked: acks.length })}</span>
        )}
        {!mine && (acked ? (
          <span className={m.acked}><Icon name="check" size={14} />
            {t("swRecon.msgAcknowledged")}</span>
        ) : (
          <button type="button" className={`${b.btn} ${b.secondary}
            ${m.ack}`} onClick={() => {
            dispatch({ type: "chat-ack", by: me, messageId: x.id,
              at: data.messages.now });
            toast.show(t("swRecon.msgAckToast"));
          }}>{t("swRecon.msgAcknowledge")}</button>
        ))}
      </footer>
    </Card>
  );
}
