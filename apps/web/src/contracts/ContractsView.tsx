import type { ViewProps } from "../kernel/ui";
import { Page } from "./Bits";
import { ContractForm } from "./ContractForm";
import { ContractPage } from "./ContractPage";
import { LibraryPage } from "./Library";
import { ObligationsPage } from "./Obligations";
import { Overview } from "./Overview";
import { RegisterPage } from "./Register";
import { SetupPage } from "./Setup";
import { useContracts, type Contracts } from "./useContracts";
import s from "./contracts.module.css";

function Routed(p: { c: Contracts; rest: string[] }) {
  const { c } = p;
  const [a, b, d] = p.rest;
  if (a === "register") return <RegisterPage c={c}
    {...(b === undefined ? {} : { preset: b })} />;
  if (a === "new") return <ContractForm c={c} id=""
    {...(b === undefined ? {} : { tpl: b })} />;
  if (a === "contract" && b !== undefined) {
    return d === "edit" ? <ContractForm c={c} id={b} />
      : <ContractPage c={c} id={b} {...(d === undefined ? {}
        : { section: d })} />;
  }
  if (a === "obligations") return <ObligationsPage c={c}
    {...(b === undefined ? {} : { filter: b })} />;
  if (a === "library") return <LibraryPage c={c} />;
  if (a === "setup") return <SetupPage c={c} />;
  return <Overview c={c} />;
}

/** `#/contracts/...`: the one view of the module; it guards the seat. */
export function ContractsView(p: ViewProps) {
  const c = useContracts();
  if (!c.allowed) {
    return <Page title={c.say("na.title")}>
      <p className={s.muted}>{c.say("na.body")}</p></Page>;
  }
  return <Routed c={c} rest={p.rest} />;
}
