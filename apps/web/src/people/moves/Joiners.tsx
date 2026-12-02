import type { JoinerChecklistView } from "../../demo/data/moves-types";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Card } from "../../ui/kit";
import { FilterList, KeyValues, RecordTabs } from "../../ui/templates";
import { Money } from "../../ui/Money";
import { Checklist } from "./Checklist";
import { Dot } from "./Dot";
import { Missing } from "./Missing";
import { itemsNow, progressOf } from "./view";
import { packTab } from "../esign/Sign";
import { PreDayOne } from "../../preboarding/DayOne";

const hrefJoiner = (id: string): string =>
  hrefOf("people", "moves", "joiners", id);

/** Joiner checklists (P14): who is joining, and what is still to do. */
export function Joiners(p: { id?: string | undefined }) {
  return p.id === undefined ? <JoinerList /> : <JoinerRecord id={p.id} />;
}

function useProgress() {
  const { state } = useDemo();
  return (j: JoinerChecklistView) =>
    progressOf(itemsNow(j.id, j.items, state));
}

function JoinerList() {
  const { data } = useDemo();
  const { t } = useLocale();
  const progress = useProgress();
  const rows = data.moves.joiners();
  const left = (j: JoinerChecklistView): number => {
    const x = progress(j);
    return x.of - x.done;
  };
  return (
    <FilterList title={t("swHiring.jnTitle")} rows={rows}
      lede={t("swHiring.jnLede")}
      rowKey={(j) => j.id} searchText={(j) => `${j.personName} ${j.title}`}
      rowHref={(j) => hrefJoiner(j.id)}
      segments={[{ id: "all", label: t("swHiring.gAll"),
        match: () => true },
        { id: "todo", label: t("swHiring.gStillToDo"),
          match: (j) => left(j) > 0 },
        { id: "ready", label: t("swHiring.jnReady"),
          match: (j) => left(j) === 0 }]}
      columns={[
        { key: "n", label: t("swHiring.gPerson"),
          render: (j) => j.personName },
        { key: "r", label: t("swHiring.gRole"), render: (j) => j.title },
        { key: "d", label: t("swHiring.jnJoins"),
          render: (j) => j.joiningDate.display },
        { key: "p", label: t("swHiring.gChecklist"), end: true,
          render: (j) => {
          const x = progress(j);
          return (
            <Dot tone={x.done === x.of ? "ok" : "neutral"}>
              {t("swHiring.gProgress", { done: x.done, total: x.of })}
            </Dot>
          );
        } }]}
      empty={t("swHiring.jnEmpty")}
    />
  );
}

function JoinerRecord(p: { id: string }) {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const j = data.moves.joiners().find((x) => x.id === p.id);
  if (j === undefined) return <Missing what="joiner" />;
  const rows = itemsNow(j.id, j.items, state);
  const x = progressOf(rows);
  const late = rows.filter((r) => r.state === "overdue").length;
  const cand = data.moves.candidates().find((c) => c.id === j.candidateId);
  const offer = data.moves.offers().find((o) => o.id === cand?.offerId);
  return (
    <RecordTabs title={j.personName} lede={j.title}
      back={{ label: t("swHiring.jnTitle"),
        href: hrefOf("people", "moves", "joiners") }}
      stats={[{ label: t("swHiring.jnJoins"), value: j.joiningDate.display },
        { label: t("swHiring.gDone"), value: t("swHiring.gOfCount",
          { done: x.done, total: x.of }) },
        { label: t("swHiring.gOverdue"), value: late }]}
      tabs={[
        { id: "checklist", label: t("swHiring.gChecklist"), render: () => (
          <>
            <Checklist listId={j.id} items={j.items}
              subject={j.personName} />
            <PreDayOne joinerId={j.id} />
          </>
        ) },
        { id: "hire", label: t("swHiring.jnTabHire"), render: () => (
          <Card variant="flat" pad="md" container><KeyValues items={[
            { label: t("swHiring.gRole"), value: j.title },
            { label: t("swHiring.jnJoins"), value: j.joiningDate.display },
            { label: t("swHiring.jnOffer"), value: offer === undefined
              ? t("swHiring.jnNoneOnFile")
              : <a href={hrefOf("people", "moves", "offers", offer.id)}>
                {offer.number}</a> },
            { label: t("swHiring.gMonthlyPay"), value: offer === undefined
              ? t("swHiring.gNone") : <Money value={offer.gross} /> },
            { label: t("swHiring.jnStaffList"), value: j.employeeId === null
              ? t("swHiring.jnNotListed")
              : <a href={hrefOf("people", j.employeeId)}>
                {t("swHiring.gOpenProfile")}</a> }]}
          /></Card>
        ) }, packTab(j.employeeId ?? cand?.offerId)]} />
  );
}
