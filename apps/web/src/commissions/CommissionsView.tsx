import { useEffect } from "react";
import { navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { Outside } from "../pay/parts";
import { NotPayroll } from "./NotPayroll";
import { Money } from "../ui/Money";
import { FilterList, StatusPill } from "../ui/templates";
import type { ViewProps } from "../views";
import { Clawbacks } from "./Clawbacks";
import { DeclineReason } from "../ui/decline/DeclineReason";
import { listDoc } from "./docs";
import { STATUS_TONE, STATUS_WORD, useMonth } from "./Month";
import { Report } from "./Report";
import { CommissionSettings } from "./Settings";
import {
  AGENT_MONTH_TEXT,
  AGENT_NOT_MODELLED,
  KIND_WORD,
  statements,
  windowDays,
  type AgentStatement,
} from "./source";

/**
 * `#/commissions/statements`: the month's agent and broker statements.
 * `#/commissions/clawbacks`: cancelled policies. `#/commissions/report`:
 * the month by line of business. HR and the General manager only; a
 * statement opens as an item page (`#/item/agent-statement/<id>`).
 */
export function CommissionsView(p: ViewProps) {
  const { state } = useDemo();
  const [page] = p.rest;
  const allowed = state.role === "hr" || state.role === "gm";
  useEffect(() => {
    if (page === undefined && allowed) navigate("commissions", "statements");
  }, [page, allowed]);
  if (!allowed) return <Outside />;
  switch (page) {
    case undefined: return null;
    case "statements": return <Statements />;
    case "clawbacks": return <Clawbacks />;
    case "report": return <Report />;
    case "settings": return <CommissionSettings />;
    default: return <Outside />;
  }
}

function Statements() {
  const { month, status, actions, line, reason } = useMonth();
  const { state } = useDemo();
  const { t } = useLocale();
  const days = windowDays(state);
  const rows = statements(days);
  return (
    <FilterList title={t("swMisc.comTitle")}
      lede={`${t("swMisc.comStatementsLede", { month: AGENT_MONTH_TEXT })} ` +
        AGENT_NOT_MODELLED}
      meta={<span><StatusPill tone={STATUS_TONE[status]}>
        {STATUS_WORD[status]}</StatusPill> <NotPayroll /> {line}
        <DeclineReason reason={reason} /></span>}
      rows={rows} rowKey={(x) => x.payee.id} summary={[]}
      searchText={(x) => `${x.payee.name} ${KIND_WORD[x.payee.kind]}`}
      rowHref={(x) => itemHref("agent-statement", x.payee.id)}
      columns={[
        { key: "who", label: t("swMisc.comColPayee"), render: (x:
          AgentStatement) => (
          <span>{x.payee.name}
            <small>{KIND_WORD[x.payee.kind]}, {x.payee.reference}</small>
          </span>) },
        { key: "c", label: t("swMisc.comColCommission"), end: true,
          render: (x) => <Money value={x.commission} size="sm" /> },
        { key: "g", label: t("swMisc.comColGivenBack"), end: true,
          render: (x) => x.clawback === 0n ? t("swMisc.comNone")
            : <Money value={x.clawback} size="sm" /> },
        { key: "o", label: t("swMisc.comColOwed"), end: true,
          render: (x) => <Money value={x.payable} size="sm" /> },
        { key: "f", label: t("swMisc.comColCarried"), end: true,
          render: (x) => x.carriedOut === 0n ? t("swMisc.comNone")
            : <Money value={x.carriedOut} size="sm" /> },
      ]}
      pdf={(shown) => listDoc(shown, month, days)}
      empty={t("swMisc.comNoPayee")} actions={actions} />
  );
}
