import { fils } from "@payroll/engine";
import type { PortAdapterInfo } from "../port";
import type { RemittancePartnerPort } from "./port";
import { SAMPLE_CURRENCIES, SAMPLE_FEE_FILS } from "./seed";

/**
 * DEMO ADAPTER ("Demo adapter" on the screen). It quotes from a made-up
 * sample sheet and sends nothing to anyone: `instruct` only returns a
 * made-up reference. A named licensed exchange partner replaces it later.
 */
export function demoPartner(asOf: string): RemittancePartnerPort {
  const info: PortAdapterInfo = { id: "demo-partner", demo: true, asOf };
  return {
    info,
    currencies: () => SAMPLE_CURRENCIES.map((x) => ({ code: x.code,
      name: x.name })),
    quote: (r) => {
      const cur = SAMPLE_CURRENCIES.find((x) => x.code === r.currency);
      return cur === undefined ? null : { adapter: info,
        currency: cur.code, rateMicro: cur.rateMicro,
        fee: fils(SAMPLE_FEE_FILS), sample: true };
    },
    instruct: (r) => ({ adapter: info, reference: `DEMO-${r.ref}`,
      sent: false }),
  };
}
