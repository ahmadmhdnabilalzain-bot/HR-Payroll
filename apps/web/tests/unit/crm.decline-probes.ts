import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import type { DeclineProbe } from "./decline-probes";

/** CRM's decline probe: a quotation signed off by a sales manager. */
const PAY_MAKER = "emp-028";
const PAY_CHECKER = "emp-001";
const PAY_DAY = "2026-10-27";
const made = { quote: "" };
const after = (...as: Parameters<typeof reduce>[1][]): DemoState =>
  as.reduce<DemoState>((s, a) => reduce(s, a), { ...INITIAL, role: "hr" });

export default {
  "crm-quote-decide": {
    start: () => {
      const s = after({ type: "crm-opp-save", by: PAY_MAKER, on: PAY_DAY,
        opp: { id: "", name: "Cafe cards", companyId: null, contactId: null,
          offerType: "card", value: 500_000, closeBy: "2026-12-01",
          values: {}, note: "", termMonths: null } },
      { type: "crm-quote-save", by: PAY_MAKER, on: PAY_DAY, quote: { id: "",
        oppId: "opp-0001", validUntil: "", note: "", lines: [{
          offerType: "card", description: "Card set-up", qtyMilli: 1000,
          unit: 60_000_000, discountBp: 0 }] } });
      const id = s.crm.quotes.at(-1)?.id ?? "";
      made.quote = id;
      const sent = reduce(s, { type: "crm-quote-submit", id, by: PAY_MAKER,
        on: PAY_DAY });
      return { ...sent, role: "gm", seatGrants: [] };
    },
    decline: (reason) => ({ type: "crm-quote-decide", id: made.quote,
      verdict: "decline", reason, by: PAY_CHECKER, on: PAY_DAY }),
  },
} satisfies Record<string, DeclineProbe>;
