import { hrefOf } from "../demo/route";
import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { Card } from "../ui/kit";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { Builder } from "./Builder";
import { useWorkflow } from "./useWorkflow";
import { WIRED, wiredType } from "./wired";
import w from "./workflow.module.css";

/** The request types and where each one's route stands. */
function TypeList() {
  const o = useWorkflow();
  const { say, lang } = o;
  return (
    <div className={tp.page}>
      <PageHead title={say("page.title")} lede={say("page.lede")} />
      <p className={w.quiet}>{say("list.wired", { list: WIRED.map((x) =>
        x.label[lang]).join(", ") })}</p>
      <Card container pad="none">
        <ul className={w.types} aria-label={say("list.type")}>
          {WIRED.map((x) => {
            const def = o.state.wfChains[x.type];
            const st = def === undefined ? "state.none" : def.on ? "state.on"
              : "state.off";
            return (
              <li key={x.type}>
                <a className={w.typeRow} href={hrefOf("workflow", x.type)}
                  aria-label={say("list.open", { type: x.label[lang] })}>
                  <span className={w.typeName}>{x.label[lang]}</span>
                  <span className={w.quiet}>{say(st)}</span>
                  <span className={w.quiet}>{say("list.steps")}:{" "}
                    {def?.steps.length ?? 0}</span>
                </a>
              </li>);
          })}
        </ul>
      </Card>
    </div>
  );
}

/** `#/workflow` (the types) and `#/workflow/<type>` (one route). */
export function WorkflowView(p: ViewProps) {
  const { may } = useWorkflow();
  if (!may) return <Outside />;
  const type = p.rest[0];
  if (type === undefined) return <TypeList />;
  if (p.rest.length > 1 || wiredType(type) === null) {
    return <Outside missing />;
  }
  return <Builder key={type} type={type} />;
}
