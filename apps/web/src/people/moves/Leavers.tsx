import type { LeaverChecklistView } from "../../demo/data/moves-types";
import { SETTLEMENT_NOTE, SETTLEMENT_SO_FAR, settlementTotal }
  from "../../demo/figures";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Card } from "../../ui/kit";
import { Money } from "../../ui/Money";
import { FilterList, KeyValues, RecordTabs } from "../../ui/templates";
import { useKitTab } from "../../intel/ops/Overlays";
import { Equipment } from "../../it/Equipment";
import {
  intelDueValue,
  intelLeaverTabs,
} from "../../intel/people/leaverTabs";
import { assetsOf } from "../../it/model";
import { Checklist } from "./Checklist";
import { Dot } from "./Dot";
import { EndingDetails } from "./Ending";
import { Missing } from "./Missing";
import { Settlement } from "./Settlement";
import { itemsNow, progressOf } from "./view";

const hrefLeaver = (id: string): string =>
  hrefOf("people", "moves", "leavers", id);

/** Leaver checklists (P15): the leaving checklist and the settlement. */
export function Leavers(p: { id?: string | undefined }) {
  return p.id === undefined ? <LeaverList /> : <LeaverRecord id={p.id} />;
}

function LeaverList() {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const prog = (l: LeaverChecklistView) =>
    progressOf(itemsNow(l.id, l.items, state));
  return (
    <FilterList title={t("swHiring.lvTitle")} rows={data.moves.leavers()}
      lede={t("swHiring.lvLede") + " " + SETTLEMENT_NOTE}
      rowKey={(l) => l.id} searchText={(l) => `${l.personName} ${l.title}`}
      rowHref={(l) => hrefLeaver(l.employeeId)}
      segments={[{ id: "all", label: t("swHiring.gAll"),
        match: () => true },
        { id: "todo", label: t("swHiring.gStillToDo"),
          match: (l) => prog(l).done < prog(l).of }]}
      columns={[
        { key: "n", label: t("swHiring.gPerson"),
          render: (l) => l.personName },
        { key: "r", label: t("swHiring.gRole"), render: (l) => l.title },
        { key: "d", label: t("swHiring.gLastDay"),
          render: (l) => l.lastWorkingDay.display },
        { key: "s", label: SETTLEMENT_SO_FAR, end: true,
          render: (l) => <Money value={settlementTotal(
            l.settlement.total.value, state, l.employeeId)} size="sm" />
        },
        { key: "p", label: t("swHiring.gChecklist"), end: true,
          render: (l) => {
          const x = prog(l);
          return (
            <Dot tone={x.done === x.of ? "ok" : "neutral"}>
              {t("swHiring.gProgress", { done: x.done, total: x.of })}
            </Dot>
          );
        } }]}
      empty={t("swHiring.lvEmpty")}
    />
  );
}

function LeaverRecord(p: { id: string }) {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const kit = useKitTab(p.id);
  const l = data.moves.leavers().find((x) => x.employeeId === p.id);
  if (l === undefined) return <Missing what="leaver" />;
  const rows = itemsNow(l.id, l.items, state);
  const x = progressOf(rows);
  const end = data.moves.endings().find((e) => e.employeeId === p.id);
  return (
    <RecordTabs title={l.personName} lede={l.title}
      back={{ label: t("swHiring.lvTitle"),
        href: hrefOf("people", "moves", "leavers") }}
      stats={[{ label: t("swHiring.gLastDay"),
        value: l.lastWorkingDay.display },
        { label: t("swHiring.gChecklist"), value: t("swHiring.gOfCount",
          { done: x.done, total: x.of }) },
        { label: t("swHiring.lvDueBy"), value: intelDueValue(l.employeeId,
          l.settlement.dueOn.display) }]}
      tabs={[
        { id: "checklist", label: t("swHiring.gChecklist"), render: () => (
          <Checklist listId={l.id} items={l.items} subject={l.personName} />
        ) },
        { id: "equipment", label: t("swHiring.lvTabEquipment", { n:
          assetsOf(data, state, l.employeeId).length }), render: () => (
          <Equipment employeeId={l.employeeId} leaving />) },
        ...(kit === null ? [] : [kit]),
        { id: "settlement", label: t("swHiring.lvTabSettlement"),
          render: () => (
          <Settlement leaver={l} />
        ) },
        { id: "ending", label: t("swHiring.lvTabEnd"), render: () => (
          end === undefined ? (
            <Card variant="flat" pad="md" informational>
              <KeyValues items={[{ label: t("swHiring.gLastDay"),
                value: l.lastWorkingDay.display }]} />
            </Card>
          ) : <EndingDetails end={end} />
        ) },
        ...intelLeaverTabs(l.employeeId)]} />
  );
}
