import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import { LinkItem } from "../../ui/RowLink";
import { seesPlan } from "./rules";
import { pipStatus } from "./state";
import s from "./pip.module.css";
import { STATUS_TONE } from "./PipList";
import { useWho } from "./view";
import { pick, STATUS, W } from "./words";

/**
 * The plans of one employee the seat may see, as links. Meant for the
 * employee's profile (not edited here). Renders nothing while the switch
 * is off or when there is no plan to show.
 */
export function PipPanel(p: { employeeId: string }) {
  const { state } = useDemo();
  const { lang } = useLocale();
  const who = useWho();
  if (!state.perfOn.pip) return null;
  const rows = state.perfPlans.filter((x) => x.employeeId === p.employeeId
    && seesPlan(x, who));
  if (rows.length === 0) return null;
  return (
    <Card as="section" labelledBy="pip-panel-h" pad="md" container>
      <SectionHeader id="pip-panel-h" title={pick(W.panelTitle, lang)} />
      <ul className={s.list}>
        {rows.map((x) => (
          <LinkItem key={x.id} className={s.item}
            href={hrefOf("perf-pip", String(x.id))}>
            <span className={s.row}>
              <span>{pick(W.panelOpen, lang)}</span>
              <StatusChip tone={STATUS_TONE[pipStatus(x)]}>
                {pick(STATUS[pipStatus(x)], lang)}</StatusChip>
            </span>
          </LinkItem>
        ))}
      </ul>
    </Card>
  );
}
