import { STAGE_WORD, type Chain } from "../../demo/access-chain";
import { useLocale } from "../../i18n/LocaleProvider";
import type { HistoryItem } from "../papers/History";
import { RowDeclineDecision } from "./DeclineRow";
import type { AccessRow } from "./model";
import { stepBy } from "./model";
import type { Requests } from "./useRequests";

/**
 * The signing of an access or role-change request (demo/access-chain):
 * line manager, HR, then IT, each a named person. Only the next signer
 * acts; every step is a store action with an undo and an audit entry.
 */
export function signChain(p: Requests, r: AccessRow, ok: boolean,
  reason = ""): void {
  const step = stepBy(p.data, p.state, ok ? "signed" : "declined", reason);
  p.dispatch({ type: "req-chain-step", id: r.id, step });
  p.toast.show(ok ? `Signed: ${r.roleLabel} for ` +
    `${p.nameOf(r.employeeId)}.` : "Access request declined.",
  () => p.dispatch({ type: "req-chain-undo", id: r.id }));
}

/** The viewer signs next. */
export const signsNext = (p: Requests, c: Chain | null): boolean =>
  c?.next?.personId === p.me;

/** "Waiting for Arjun Menon, Operations manager (line manager), step 1
 * of 3", or how it ended. */
export function chainLine(p: Requests, c: Chain): string {
  if (c.next === null) {
    return c.status === "granted" ? "Signed by all three: role given"
      : "Declined";
  }
  return `Waiting for ${p.nameOf(c.next.personId)}, ` +
    `${p.roleOf(c.next.personId)} (${STAGE_WORD[c.next.stage]}), step ` +
    `${String(c.steps.length + 1)} of ${String(c.signers.length)}`;
}

/** One line per signer: signed (who, role, when), declined or waiting. */
export function chainHistory(p: Requests, r: AccessRow, c: Chain)
  : HistoryItem[] {
  const raised: HistoryItem = { text: `Asked for by ` +
    `${p.nameOf(r.employeeId)}, ${p.roleOf(r.employeeId)}`,
  when: p.when(r.raisedOn), tone: "info" };
  const steps = c.signers.map((sg, i): HistoryItem => {
    const st = c.steps[i];
    const stage = STAGE_WORD[sg.stage];
    if (st === undefined) {
      return { text: `${stage}: ${p.nameOf(sg.personId)}, ` +
        `${p.roleOf(sg.personId)}, not signed yet`, tone: "quiet" };
    }
    const word = st.status === "signed" ? "Signed" : "Declined";
    return { text: `${stage}: ${p.byLine(word, st)}`,
      tone: st.status === "signed" ? "ok" : "quiet" };
  });
  return [raised, ...steps.slice(0, c.steps.length +
    (c.status === "waiting" ? 1 : 0))];
}

/** The row's sign or decline, for the next signer only. */
export function ChainDecision(props: { p: Requests; r: AccessRow }) {
  const { p, r } = props;
  const { t } = useLocale();
  const c = r.chain;
  if (c === null) return null;
  const last = c.steps.at(-1);
  return (
    <RowDeclineDecision open={c.status === "waiting"} mine={signsNext(p, c)}
      waitingFor={c.next === null ? undefined : p.nameOf(c.next.personId)}
      yes={{ label: t("swRequests.btnSign"),
        run: () => signChain(p, r, true) }}
      declineLabel={t("swRequests.btnDecline")}
      onDecline={(why) => signChain(p, r, false, why)}
      undo={last !== undefined && last.by === p.me
        ? () => p.dispatch({ type: "req-chain-undo", id: r.id })
        : undefined} />
  );
}
