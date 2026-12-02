import type { ContractCheck, ContractMismatch }
  from "../../demo/data/payroll-extras-types";
import type { PersonRow } from "../../demo/data/run-types";
import type { MessageKey, Vars } from "../../i18n/t";

/** The sentence for each contract finding (values from the package). */
const MISMATCH_KEY: Record<ContractMismatch["reason"], MessageKey> = {
  "basic-differs": "swPay.gateDetailBasicDiffers",
  "outside-band": "swPay.gateDetailBasicBand",
  allowances: "swPay.gateDetailAllowances",
};

/** One line of the pre-pay gate: pass or stop, with what it found. */
export interface GateCheck {
  id: string;
  label: string;
  /** Word-file key for the label; the page translates it when set. */
  labelKey?: MessageKey;
  pass: boolean;
  /** Word-file key for the detail sentence, and its values. */
  detailKey?: MessageKey;
  detailParams?: Vars;
  /** One keyed sentence per finding, joined with a space (contract
   * mismatches). Used instead of detailKey when set. */
  detailParts?: { key: MessageKey; params: Vars }[];
  /** Where to put it right: [section, ...rest] for hrefOf. */
  to: string[];
  /** A stop-level item shown as a big red flag when it does not
   * pass (24bk): the payment account of a person paid. */
  flag?: boolean;
}

export interface GateInput {
  /** Names of the people whose bank details hold the run back. */
  blocked: string[];
  people: readonly PersonRow[];
  filePeople: number;
  limitPct: number;
  limitText: string;
  correctionsWaiting: number;
  correctionsBooked: number;
  nextRun: string;
  contracts: ContractCheck;
  holds: number;
  /** People below their full month, and unexplained absences still
   * open (absence/impact.ts); null until the notice is ready. */
  notFull?: { people: number; decide: number };
  list(names: string[]): string;
}

const abs = (v: bigint): bigint => v < 0n ? -v : v;

/** People whose net moved past the limit, or who are new this month. */
export function overLimit(ps: readonly PersonRow[], pct: number)
  : PersonRow[] {
  const limit = BigInt(pct);
  return ps.filter((p) => p.prevNet === null ||
    abs(p.change) * 100n > limit * p.prevNet);
}

/** R15: the checks that must pass before pay goes out. */
export function gateChecks(g: GateInput): GateCheck[] {
  const big = overLimit(g.people, g.limitPct);
  const unexplained = big.filter((p) => p.reasons.length === 0);
  const mism = g.contracts.mismatches;
  const bankOk = g.blocked.length === 0;
  return [
    { id: "iban", label: "Bank details for everyone paid",
      labelKey: "swPay.gateLabelBank",
      pass: bankOk, to: ["pay-run", "fix"], flag: true,
      detailKey: bankOk ? "swPay.gateDetailBankAll"
        : "swPay.gateDetailBankBlocked",
      detailParams: bankOk ? { count: g.filePeople }
        : { names: g.list(g.blocked) } },
    { id: "variance", label: "Changes over the usual limit",
      labelKey: "swPay.gateLabelVariance",
      pass: unexplained.length === 0, to: ["pay-run", "review"],
      ...(big.length === 0 ? { detailKey: "swPay.gateDetailNoneMoved",
        detailParams: { limit: g.limitText } }
        : unexplained.length === 0 ? { detailKey: "swPay.gateDetailReasons",
          detailParams: { count: big.length, pct: g.limitPct } }
        : { detailKey: "swPay.gateDetailNoReason",
          detailParams: { names: g.list(unexplained.map((p) => p.name)),
            pct: g.limitPct } }) },
    { id: "corrections", label: "Open pay corrections",
      labelKey: "swPay.gateLabelCorrections",
      pass: g.correctionsWaiting === 0, to: ["pay-run", "corrections"],
      ...(g.correctionsWaiting === 0
        ? { detailKey: "swPay.gateDetailNoneWaiting",
          detailParams: { booked: g.correctionsBooked, nextRun: g.nextRun } }
        : { detailKey: "swPay.gateDetailWaiting",
          detailParams: { count: g.correctionsWaiting } }) },
    { id: "contracts", label: "Pay matches each contract",
      labelKey: "swPay.gateLabelContracts",
      pass: mism.length === 0, to: ["people"],
      ...(mism.length === 0 ? { detailKey: "swPay.gateDetailContractsOk",
        detailParams: { count: g.contracts.checked } }
        : { detailParts: mism.map((m) => ({ key: MISMATCH_KEY[m.reason],
          params: { name: m.name, ...m.values } })) }) },
    ...(g.notFull === undefined ? [] : [{ id: "not-full",
      label: "People not paid in full",
      labelKey: "swPay.gateLabelNotFull" as MessageKey,
      pass: true, to: ["pay-run", "review"],
      ...(g.notFull.people === 0
        ? { detailKey: "absence.checkNotFullNone" as MessageKey }
        : { detailKey: "absence.checkNotFullSome" as MessageKey,
          detailParams: { n: g.notFull.people, m: g.notFull.decide } }) }]),
    { id: "holds", label: "Salary holds",
      labelKey: "swPay.gateLabelHolds" as MessageKey,
      pass: true, to: ["pay-run", "gate", "holds"],
      ...(g.holds === 0 ? { detailKey: "swPay.gateDetailHoldsNone" }
        : { detailKey: "swPay.gateDetailHoldsSome",
          detailParams: { count: g.holds } }) },
  ];
}
