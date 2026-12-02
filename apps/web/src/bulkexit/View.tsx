import type { ViewProps } from "../kernel/ui";
import { Card } from "../ui/kit";
import { BatchPage } from "./BatchPage";
import { Page } from "./bits";
import { ImportPage } from "./Import";
import { ResettlePage } from "./Resettle";
import { RunPage } from "./RunPage";
import { useBulk } from "./useBulk";
import s from "./bulk.module.css";

/** `#/bulkexit/...`: the import, a batch, the resettlement runs and
 * one run. It guards the seat. */
export function BulkExitView(p: ViewProps) {
  const o = useBulk();
  const [a, c] = p.rest;
  if (!o.allowed) {
    return (
      <Page title={o.say("na.title")}>
        <Card informational pad="md">
          <p className={s.note}>{o.say("na.body")}</p>
        </Card>
      </Page>
    );
  }
  if (a === undefined || a === "") return <ImportPage o={o} />;
  if (a === "resettle") {
    return c === undefined || c === "" ? <ResettlePage o={o} />
      : <RunPage o={o} id={c} />;
  }
  return <BatchPage o={o} id={a} />;
}
