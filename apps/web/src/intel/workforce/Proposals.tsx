import { fils } from "@payroll/engine";
import type { ProposalKind } from "../../demo/intel-state";
import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { decidesProposals } from "./access";
import { useMaskText } from "../../ui/mask";
import { useIntel } from "./useIntel";
import s from "./intel.module.css";

const WORD = { open: "Waiting for sign-off", "signed-off": "Signed off",
  declined: "Declined" } as const;

/**
 * The proposals this module has saved. They are not approvals: they
 * never reach the inbox or the "Waiting for a decision" count, and
 * signing one off changes nothing in pay or hiring (it records the
 * General manager's decision for HR to act on through the normal flows).
 */
export function Proposals(p: { kind: ProposalKind }) {
  const { intel, who, run, actor } = useIntel();
  const mask = useMaskText();
  const mine = intel.proposals.filter((x) => x.kind === p.kind);
  if (mine.length === 0) return null;
  const decide = decidesProposals(who);
  return (
    <div className={s.section}>
      <h2 className={s.h2}>Proposals</h2>
      <p className={s.muted}>Nothing changes in pay or hiring when a
        proposal is signed off: it records the decision for HR to book
        through the normal flows.</p>
      <ul className={s.list}>
        {mine.map((x) => (
          <li key={x.id} className={s.item}>
            <span><strong>{mask(x.title)}</strong><br />{mask(x.summary)}{" "}
              <Money value={fils(x.monthlyFils)} size="sm" /> a month
            </span>
            <span className={s.row}>
              <span className={s.mark}>{WORD[x.status]}</span>
              {x.status === "open" && decide && (<>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => run({ op: "decide", id: x.id,
                    status: "signed-off", by: actor },
                  "Signed off. Nothing in pay or hiring changed.")}>
                  Sign off</button>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => run({ op: "decide", id: x.id,
                    status: "declined", by: actor }, "Declined.")}>
                  Decline</button></>)}
            </span>
          </li>))}
      </ul>
    </div>
  );
}
