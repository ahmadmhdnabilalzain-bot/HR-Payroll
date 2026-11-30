import { Suspense, useEffect } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { hrHandling } from "../people/expiry/model";
import { useTimeData } from "../time/shared";
import b from "../ui/button.module.css";
import { PageHead, StatusPill } from "../ui/templates";
import { useMaskText } from "../ui/mask";
import { OpenItemDocument } from "../docs/OpenDocument";
import { FixPanel } from "./Fix";
import { History } from "./History";
import { parseItem, type ItemKind } from "./href";
import { NextSteps } from "./NextSteps";
import { ownerSpec, stakeOf } from "./owners";
import { resolveItem } from "./resolve";
import { ownerOfItem } from "./steps";
import type { ItemModel } from "./types";
import { daysBetween, jobOf, nameOf } from "./util";
import s from "./item.module.css";

/**
 * The item page (`#/item/<type>/<id>`): what it is, why it matters,
 * since when, how to fix it with the action in place, who owns it,
 * the next steps, and its history at the side (below on a phone).
 */
export function ItemPage({ rest }: { rest: string[] }) {
  const item = parseItem(rest);
  if (item === null) return <Gone why="This link does not open an item." />;
  return item.type === "task" ? <WithTime type={item.type} id={item.id} />
    : <Body type={item.type} id={item.id} time={null} />;
}

/** Tasks live in the Time data, which loads on its own. */
function WithTime(p: { type: ItemKind; id: string }) {
  return <Body type={p.type} id={p.id} time={useTimeData()} />;
}

function Gone(p: { why: string }) {
  return (
    <section aria-labelledby="item-h" className={s.page}>
      <PageHead id="item-h" title="Item not available" lede={p.why}
        back={{ label: "Home", href: hrefOf("home") }} />
      <a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}>
        Go to Home</a>
    </section>
  );
}

function Body(p: { type: ItemKind; id: string;
  time: ReturnType<typeof useTimeData> | null }) {
  const { data, state, dispatch } = useDemo();
  const c = { d: data, s: state, time: p.time, lang: useLocale().lang };
  const found = resolveItem(c, p.type, p.id);
  const noteId = found.status === "ok" ? found.model.noteId : undefined;
  const unread = noteId !== undefined && !state.notesRead.includes(noteId);
  useEffect(() => {
    if (noteId !== undefined && unread) {
      dispatch({ type: "notes-read", ids: [noteId] });
    }
  }, [noteId, unread, dispatch]);
  if (found.status === "missing") {
    return <Gone why="It may have been closed, or the link is old." />;
  }
  if (found.status === "denied") {
    return <Gone why="This one is not yours to open. Ask whoever owns it." />;
  }
  return <View m={found.model} />;
}

const TONE = { open: "warn", done: "done" } as const;

function View({ m }: { m: ItemModel }) {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const mask = useMaskText();
  return (
    <section aria-labelledby="item-h" className={s.page}>
      <PageHead id="item-h" title={mask(m.title)} lede={m.label}
        back={{ label: "Home", href: hrefOf("home") }}
        badge={<StatusPill tone={TONE[m.state]}>{m.stateWord}</StatusPill>} />
      {m.via !== undefined && (
        <p className={s.via}>Opened from the notification: {mask(m.via)}</p>
      )}
      <div className={s.layout}>
        <div className={s.main}>
          <Block id="what" title="What it is"><p>{mask(m.what)}</p></Block>
          <Block id="why" title="Why it matters"><p>{mask(m.why)}</p>
          </Block>
          {m.since !== null && (
            <Block id="since" title="Since when">
              <p>{m.since.word} {formatDate(m.since.iso, lang)}
                {sinceWords(m.since.iso, data.people.asOf)}.</p>
            </Block>
          )}
          <Block id="fix" title={m.fixTitle ?? "How to fix it"}>
            {m.how.length > 0 && (
              <ol className={s.how}>
                {m.how.map((x) => <li key={x}>{mask(x)}</li>)}
              </ol>
            )}
            <FixPanel m={m} />
            {m.record !== null && (
              <p><a className={`${b.btn} ${b.secondary}`} href={m.record.href}>
                {m.record.label}</a></p>
            )}
            <OpenItemDocument type={m.type} id={m.id} />
          </Block>
          <Owner m={m} />
          <NextSteps m={m} />
        </div>
        <Suspense fallback={<p className={s.quiet}>Loading the history.</p>}>
          <History m={m} />
        </Suspense>
      </div>
      <span hidden data-item-type={m.type} data-role={state.role} />
    </section>
  );
}

function sinceWords(iso: string, asOf: string): string {
  const n = daysBetween(iso, asOf);
  if (n === 0) return ", today";
  return n > 0 ? `, ${n} day${n === 1 ? "" : "s"} ago`
    : `, in ${-n} day${n === -1 ? "" : "s"}`;
}

function Block(p: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className={s.block} aria-labelledby={`item-${p.id}`}>
      <h2 id={`item-${p.id}`} className={s.h2}>{p.title}</h2>
      {p.children}
    </section>
  );
}

/** The responsibility table: who acts, who is told, how long it takes. */
function Owner({ m }: { m: ItemModel }) {
  const { data, state } = useDemo();
  const spec = ownerSpec(data, m.ownerKey);
  const roles = data.signing.roleText;
  const owner = ownerOfItem(data, m);
  const me = personFor(data, state.role);
  const stake = m.ownerLabel === undefined
    ? stakeOf(spec, state.role, owner, me)
    : owner !== null && owner === me ? "acts" : "other";
  const actor = m.ownerLabel ?? roles[spec.owner];
  const informed = spec.informed.map((r) => roles[r]).join(", ");
  const handling = state.role === "gm" && spec.owner === "hr"
    ? hrHandling(data, state) : null;
  return (
    <Block id="owner" title="Who owns it">
      <p>{stake === "acts" ? "This one is yours."
        : stake === "informed" ? `${actor} is handling this. ` +
          "You are kept informed; nothing is waiting on you."
          : `${actor} owns this.`}
      {handling !== null && ` HR is handling: ${handling}.`}</p>
      <table className={s.table}>
        <caption className="visually-hidden">Responsibility for this item
        </caption>
        <thead><tr><th scope="col">Role</th><th scope="col">Part</th>
          <th scope="col">Person</th></tr></thead>
        <tbody>
          <tr><th scope="row">{actor}</th><td>Acts on it</td>
            <td>{owner === null ? "" : `${nameOf(data, owner)}, ` +
              jobOf(data, owner)}</td></tr>
          {spec.informed.map((r) => (
            <tr key={r}><th scope="row">{roles[r]}</th>
              <td>Kept informed</td><td /></tr>
          ))}
          {m.personId !== null && (
            <tr><th scope="row">Concerns</th><td>The person</td>
              <td>{nameOf(data, m.personId)}</td></tr>
          )}
        </tbody>
      </table>
      {spec.slaDays !== null && (
        <p className={s.quiet}>Expected within {spec.slaDays} working
          day{spec.slaDays === 1 ? "" : "s"}.
          {informed === "" ? "" : ` Told: ${informed}.`}</p>
      )}
    </Block>
  );
}
