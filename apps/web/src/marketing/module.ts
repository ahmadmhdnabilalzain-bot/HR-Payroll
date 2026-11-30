import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { mktAudit } from "./audit";
import { MKT_INITIAL, type MktSlice } from "./model";
import { MKT_TYPES, type MktAction } from "./actions";
import { reduceMkt } from "./state";

declare module "../demo/state" {
  interface DemoState extends MktSlice {}
  interface ActionMap { marketing: MktAction }
  interface SectionMap { marketing: true }
}

const TYPES = Object.fromEntries(MKT_TYPES.map((t) => [t, true])) as
  Record<MktAction["type"], true>;

/**
 * Marketing (gap 2, LEDGER 24ea, 24dm): campaigns by e-mail, message and
 * social post to audiences drawn from CRM segments, templates, a
 * schedule and a sign-off, capture forms and tracked links that make
 * CRM leads, attribution of leads to campaigns, funnel and cost per
 * lead (spend is typed in), events and webinars with registration, a
 * content calendar, and a performance dashboard for the three
 * categories (social media, search and the website, AI assistants) fed
 * by DEMO adapters only. ON in the master; a client copy deletes the
 * folder. It requires nothing; finance never imports it; CRM is reached
 * only through ports.ts and wiring/marketing-crm.adapter.ts.
 */
export default defineModule({
  id: "marketing",
  title: "Marketing",
  sections: ["marketing"],
  slices: () => [
    slice<MktAction>({ id: "marketing", initial: { marketing: MKT_INITIAL },
      types: TYPES, reduce: reduceMkt }),
  ],
  areas: () => [{ group: "marketing", areas: AREAS }],
  audit: () => [audit<MktAction>(TYPES, (a, c) => mktAudit(a, c))],
});
