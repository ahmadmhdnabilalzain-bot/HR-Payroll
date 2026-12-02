import { Card } from "../ui/kit";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import t0 from "../ui/templates/templates.module.css";
import { useSay } from "./words";
import l from "../ledger/ledger.module.css";
import x from "./gexport.module.css";

/**
 * Setup, ERP connection (`#/setup/erp/erp`): plainly, that no live
 * connector is on. Nothing here is a switch: a connector is added for a
 * client when they name their system (LEDGER 24bx backlog row). Two
 * real links, to what is available now.
 */
export function ErpNote() {
  const say = useSay();
  return (
    <div className={t0.page}>
      <PageHead title={say("e.title")}
        state={{ word: say("e.state") }} />
      <Card container pad="md">
        <div className={x.stack}>
          <p role="status">{say("e.notice")}</p>
          <div className={l.acts}>
            <a className={`${b.btn} ${b.primary}`}
              href="#/ledger/export">{say("e.openExport")}</a>
            <a className={`${b.btn} ${b.secondary}`}
              href="#/setup/erp/gl">{say("e.openAccounting")}</a>
          </div>
        </div>
      </Card>
    </div>
  );
}
