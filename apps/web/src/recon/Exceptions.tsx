import { useState } from "react";
import type { ReconException, ReconPeriod } from "../demo/data/recon-types";
import { useDemo } from "../demo/state";
import { formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { RowChevron } from "../ui/RowLink";
import { useRowLink } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import { Status } from "../pay/parts";
import { dayMonth } from "../pay/derive";
import {
  acceptProposal,
  bulkable,
  exHref,
  mayPrepare,
  useRecon,
  useWho,
} from "./model";
import s from "./recon.module.css";

type Seg = "open" | "settled" | "all";

/** One exception: what it is, since when, its difference, one tap. */
function Row(p: { e: ReconException; period: ReconPeriod }) {
  const { lang } = useLocale();
  const toast = useToast();
  const who = useWho();
  const { data, state, dispatch } = useDemo();
  const link = useRowLink({ href: exHref(p.period, p.e.id) });
  const e = p.e;
  const word = data.recon.classWord[e.klass];
  const done = e.resolution;
  const may = mayPrepare(state) && !state.recon.signed[p.period];
  return (
    <li {...link} className={`${link.className} ${s.item}`}
      data-exception={e.id}>
      <span className={s.itemMain}>
        <span className={s.itemTitle}>{e.title}</span>
        <span className={s.itemSub}>{word}, since {dayMonth(e.since, lang)}
          {done !== null && done.auto !== undefined
            ? ", settled by a rule" : ""}</span>
      </span>
      <Money value={e.difference} size="sm" signed />
      <span className={s.acts}>
        {done !== null ? (
          <Status tone="done">{data.recon.resolutionWord[done.kind]}</Status>
        ) : may && bulkable(e) ? (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => {
              dispatch({ type: "recon-resolve", period: p.period,
                entries: [acceptProposal(e, who)] });
              toast.show(`${e.proposal.label}: done`, () => dispatch(
                { type: "recon-unresolve", period: p.period,
                  ids: [e.id] }));
            }}>{e.proposal.label}</button>
        ) : (
          <Status tone="check">{e.proposal.label}</Status>
        )}
        <RowChevron />
      </span>
    </li>
  );
}

/**
 * Every exception, each with its proposed fix as one tap. "Accept all
 * proposals" settles every exception that needs no choice from you
 * (a re-issue needs a corrected account, so it waits). All of it can
 * be undone from the toast or the record.
 */
export function Exceptions(p: { period: ReconPeriod }) {
  const { lang } = useLocale();
  const toast = useToast();
  const who = useWho();
  const { state, dispatch } = useDemo();
  const r = useRecon(p.period);
  const [seg, setSeg] = useState<Seg>("open");
  const all = r.result.exceptions;
  const openN = all.filter((e) => e.resolution === null).length;
  const shown = all.filter((e) => seg === "all" ? true
    : seg === "open" ? e.resolution === null : e.resolution !== null);
  const bulk = all.filter(bulkable);
  const may = mayPrepare(state) && !r.locked;
  if (r.loaded === null) return null;
  return (
    <section className={s.stack} aria-label="Exceptions">
      <div className={s.cardHead}>
        <h2 className={s.h2}>Exceptions</h2>
        {may && bulk.length > 0 && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => {
              dispatch({ type: "recon-resolve", period: p.period,
                entries: bulk.map((e) => acceptProposal(e, who)) });
              toast.show(`${formatNumber(bulk.length, lang)} proposed ` +
                "fixes accepted", () => dispatch({ type: "recon-unresolve",
                period: p.period, ids: bulk.map((e) => e.id) }));
            }}>Accept all {formatNumber(bulk.length, lang)} proposals
          </button>
        )}
      </div>
      <div className={s.periods} role="group" aria-label="Filter">
        {(["open", "settled", "all"] as const).map((x) => (
          <button key={x} type="button" className={s.chip}
            aria-pressed={seg === x} onClick={() => setSeg(x)}>
            {x === "open" ? `Open (${formatNumber(openN, lang)})`
              : x === "settled" ? `Settled (${formatNumber(
                all.length - openN, lang)})`
                : `All (${formatNumber(all.length, lang)})`}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className={s.note}>{seg === "open"
          ? "Every exception is settled." : "Nothing here."}</p>
      ) : (
        <ul className={s.list}>
          {shown.map((e) => <Row key={e.id} e={e} period={p.period} />)}
        </ul>
      )}
    </section>
  );
}
