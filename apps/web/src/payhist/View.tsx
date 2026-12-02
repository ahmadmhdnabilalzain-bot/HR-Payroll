import { Card } from "../ui/kit";
import { PageHead } from "../ui/templates";
import type { ViewProps } from "../kernel/ui";
import { BankRecordPage, BanksPage } from "./Banks";
import { ImportPage } from "./Import";
import { PersonPage } from "./Person";
import { useHist } from "./useHist";
import s from "./payhist.module.css";

/** `#/payhist/...`: the import, a person's history, the bank records
 * and one bank record. It guards the seat. */
export function PayHistView(p: ViewProps) {
  const o = useHist();
  const [a, c] = p.rest;
  if (!o.allowed) {
    return (
      <div className={s.wrap}>
        <PageHead title={o.say("na.title")} />
        <Card informational pad="md">
          <p className={s.note}>{o.say("na.body")}</p>
        </Card>
      </div>
    );
  }
  if (a === "person" && c !== undefined) {
    return <PersonPage o={o} id={c} />;
  }
  if (a === "banks") {
    return c === undefined || c === "" ? <BanksPage o={o} />
      : <BankRecordPage o={o} id={c} />;
  }
  return <ImportPage o={o} />;
}
