import type { ViewProps } from "../kernel/ui";
import { ActivityList } from "./Activities";
import { Page } from "./bits";
import {
  CompanyForm, CompanyList, CompanyPage, ContactForm, ContactList,
  ContactPage,
} from "./Contacts";
import { LeadForm, LeadList, LeadPage } from "./Leads";
import { NudgeView } from "./Nudges";
import { OppForm, OppPage } from "./Opportunity";
import { Overview } from "./Overview";
import { PipelineView } from "./Pipeline";
import { QuoteEditor, QuoteList, QuotePage } from "./Quotes";
import { RenewalList } from "./Renewals";
import { ReportPage, ReportsHome } from "./Reports";
import { TemplatesPage } from "./Templates";
import { useCrm, type Crm } from "./useCrm";
import s from "./crm.module.css";

function Wall(p: { crm: Crm }) {
  return <Page title={p.crm.say("core.na.title")}>
    <p className={s.muted}>{p.crm.say("core.na.body")}</p></Page>;
}

/** `#/crm/...`: the one view of the module; it guards the seat. */
export function CrmView(p: ViewProps) {
  const crm = useCrm();
  const [a, b, c] = p.rest;
  if (!crm.allowed) return <Wall crm={crm} />;
  switch (a) {
    case "leads":
      if (b === undefined) return <LeadList crm={crm} />;
      if (b === "new") return <LeadForm crm={crm} />;
      return c === "edit" ? <LeadForm crm={crm} id={b} />
        : <LeadPage crm={crm} id={b} />;
    case "contacts":
      if (b === undefined) return <ContactList crm={crm} />;
      if (b === "new") return <ContactForm crm={crm} />;
      return <ContactPage crm={crm} id={b} />;
    case "companies":
      if (b === undefined) return <CompanyList crm={crm} />;
      if (b === "new") return <CompanyForm crm={crm} />;
      return <CompanyPage crm={crm} id={b} />;
    case "pipeline":
      return <PipelineView crm={crm} mode={b === "list" ? "list"
        : "board"} rest={p.rest.slice(1)} />;
    case "opportunities":
      if (b === "new") return <OppForm crm={crm} />;
      if (b === undefined) return <PipelineView crm={crm} mode="board"
        rest={[]} />;
      return c === "edit" ? <OppForm crm={crm} id={b} />
        : <OppPage crm={crm} id={b} />;
    case "activities": return <ActivityList crm={crm} />;
    case "quotes":
      if (b === undefined) return <QuoteList crm={crm} />;
      if (b === "new") return <QuoteEditor crm={crm}
        {...(c === undefined ? {} : { oppId: c })} />;
      return <QuotePage crm={crm} id={b} />;
    case "renewals": return <RenewalList crm={crm} />;
    case "nudges": return <NudgeView crm={crm} />;
    case "reports":
      return b === undefined ? <ReportsHome crm={crm} />
        : <ReportPage crm={crm} id={b} />;
    case "templates": return <TemplatesPage crm={crm} />;
    default: return <Overview crm={crm} />;
  }
}
