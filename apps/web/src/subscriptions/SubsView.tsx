import type { ViewProps } from "../kernel/ui";
import { Page } from "./Bits";
import { Billing } from "./Billing";
import { ContractForm } from "./ContractForm";
import { ContractPage } from "./ContractPage";
import { ContractList } from "./Contracts";
import { Overview } from "./Overview";
import { Plans } from "./Plans";
import { Renewals } from "./Renewals";
import { Statements } from "./Statements";
import { useSubs } from "./useSubs";
import s from "./subscriptions.module.css";

/** `#/subscriptions/...`: the one view of the module; it guards the seat. */
export function SubsView(p: ViewProps) {
  const subs = useSubs();
  const [a, b] = p.rest;
  const opt = b === undefined ? {} : { id: b };
  if (!subs.allowed) {
    return <Page title={subs.say("na.title")}>
      <p className={s.muted}>{subs.say("na.body")}</p></Page>;
  }
  if (a === "contracts") {
    if (b === "new") return <ContractForm subs={subs} />;
    return b === undefined ? <ContractList subs={subs} />
      : <ContractPage subs={subs} id={b} />;
  }
  if (a === "billing") return <Billing subs={subs} />;
  if (a === "renewals") return <Renewals subs={subs} {...opt} />;
  if (a === "plans") return <Plans subs={subs} />;
  if (a === "statements") return <Statements subs={subs} {...opt} />;
  return <Overview subs={subs} />;
}
