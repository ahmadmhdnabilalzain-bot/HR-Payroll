import type { AlertRule } from "@payroll/monitor";
import { Outside } from "../shell/Outside";
import b from "../ui/button.module.css";
import { Card, StatusChip } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { Tabs } from "./Tabs";
import { useMon } from "./useMon";
import m from "./monitor.module.css";

const REPEAT: AlertRule = { id: "repeat-3-in-10", name: "Three in ten " +
  "minutes", kind: "threshold", count: 3, minutes: 10,
notify: { kind: "seat", id: "it" }, enabled: true };

/**
 * `#/monitor/rules`: each rule, switched on or off, plus one repeat
 * rule to add. Saving writes a new version (the log is only added to).
 */
export function RulesPage() {
  const o = useMon();
  const { say } = o;
  const toast = useToast();
  if (!o.work) return <Outside />;
  const save = (rules: AlertRule[]): void => {
    o.add({ kind: "rules", rules });
    toast.show(say("r.saved", { n: o.version + 1 }));
  };
  const word = (r: AlertRule): string => r.kind === "new"
    ? say("r.kind.new") : say("r.kind.threshold",
      { count: r.count, minutes: r.minutes });
  const has = o.rules.some((r) => r.id === REPEAT.id);
  return (
    <div className={m.page}>
      <PageHead title={say("r.title")} lede={say("r.lede")} />
      <Tabs here="rules" />
      <Card as="section" ariaLabel={say("r.title")} container>
        <div className={m.body}>
          <p className={m.note}>{say("noPay")}</p>
          <p data-testid="rules-version">{say("r.version",
            { n: o.version })}</p>
          <ul className={m.list} data-testid="rules-list">
            {o.rules.map((r) => (
              <li key={r.id} className={`${m.item} ${m.itemAct}`}>
                <span className={m.main}>
                  <span>{r.name}: {word(r)}</span>
                  <span className={m.note}>{say("r.notify",
                    { id: r.notify.id })} · <StatusChip
                    tone={r.enabled ? "positive" : "neutral"} quiet>
                    {r.enabled ? say("r.on") : say("r.off")}</StatusChip>
                  </span>
                </span>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  aria-label={say("r.toggle", { name: r.name })}
                  onClick={() => save(o.rules.map((x) => x.id === r.id
                    ? { ...x, enabled: !x.enabled } : x))}>
                  {r.enabled ? say("r.off") : say("r.on")}</button>
              </li>))}
          </ul>
          <div className={m.acts}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={has}
              onClick={() => save([...o.rules, REPEAT])}>{say("r.add")}
            </button>
          </div>
        </div>
      </Card>
      <PageFoot />
    </div>
  );
}
