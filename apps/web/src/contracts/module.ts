import { audit, defineModule, slice } from "../kernel/define";
import { AREAS } from "./areas";
import { contractsAudit } from "./audit";
import type { ContractsSlice } from "./model";
import { CONTRACTS_INITIAL } from "./seed";
import { CONTRACTS_TYPES, reduceContracts, type ContractsAction }
  from "./state";
import { contractsNotes, contractsTasks } from "./work";

declare module "../demo/state" {
  interface DemoState extends ContractsSlice {}
  interface ActionMap { contracts: ContractsAction }
  interface SectionMap { contracts: true }
}

const TYPES = Object.fromEntries(CONTRACTS_TYPES.map((t) => [t, true])) as
  Record<ContractsAction["type"], true>;

/**
 * Contract lifecycle: a register of customer, supplier, employee-related,
 * lease and service contracts, an internal sign-off record, obligations,
 * and an expiry and renewal dashboard. ON in the master (LEDGER 24dm); a
 * client copy deletes the folder and the wiring/contracts-*.adapter.ts
 * files. It requires nothing and posts nothing to the books. Finance,
 * CRM, purchase and payables never import it: it reaches the documents,
 * CRM, purchase and supplier records only through ports.ts.
 */
export default defineModule({
  id: "contracts",
  title: "Contracts",
  sections: ["contracts"],
  slices: () => [
    slice<ContractsAction>({ id: "contracts",
      initial: { contracts: CONTRACTS_INITIAL }, types: TYPES,
      reduce: reduceContracts }),
  ],
  areas: () => [{ group: "contracts", areas: AREAS }],
  audit: () => [
    audit<ContractsAction>(TYPES, (a, c) => contractsAudit(a, c)),
  ],
  notes: () => [
    { id: "contracts", place: "main",
      provide: (d, s) => contractsNotes(d, s) },
  ],
  tasks: () => [
    { id: "contracts", provide: (d, s) => contractsTasks(d, s) },
  ],
});
