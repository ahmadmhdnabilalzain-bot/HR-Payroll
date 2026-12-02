import { useState } from "react";
import type { HiringRequisition } from "../../demo/data/moves-types";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit";
import { useToast } from "../../ui/Toast";
import { FilterList, KeyValues, Sheet } from "../../ui/templates";
import { Dot } from "./Dot";
import { requestHref, requestOfRequisition } from "../hiring/model";
import { reqNow, REQ_WORD, stepWho, useActor, type ReqNow,
  type Tone } from "./view";
import s from "./moves.module.css";

const TONE: Record<ReqNow, Tone> = { open: "ok", "on-hold": "warn",
  filled: "neutral" };

function Band(p: { r: HiringRequisition }) {
  const { t } = useLocale();
  return (
    <>
      <Money value={p.r.basicMin.value} size="sm" />
      <span className={s.to}>{t("swHiring.gTo")}</span>
      <Money value={p.r.basicMax.value} size="sm" />
    </>
  );
}

/** Hiring: requisitions (P10). Hold and reopen record who and when. */
export function Requisitions() {
  const { data, state, dispatch } = useDemo();
  const actor = useActor();
  const toast = useToast();
  const { t } = useLocale();
  const [open, setOpen] = useState<string | null>(null);
  const rows = data.moves.requisitions();
  const set = (r: HiringRequisition, to: ReqNow): void => {
    dispatch({ type: "move-step", key: `req:${r.id}`, step: { value: to,
      from: reqNow(r, state), by: actor.id, role: actor.role,
      on: actor.on } });
    toast.show(`${r.title}: ${REQ_WORD[to].toLowerCase()}`, () =>
      dispatch({ type: "move-undo", key: `req:${r.id}` }));
  };
  const r = rows.find((x) => x.id === open) ?? null;
  const step = r === null ? undefined : state.moveSteps[`req:${r.id}`];
  const now = r === null ? "open" : reqNow(r, state);
  return (
    <>
      <FilterList title={t("swHiring.rlOpen")} rows={rows}
        lede={t("swHiring.rqLede")}
        rowKey={(x) => x.id}
        searchText={(x) => `${x.title} ${x.departmentText} ${x.locationText}`}
        segments={[{ id: "all", label: t("swHiring.gAll"),
          match: () => true },
          { id: "open", label: t("swHiring.gOpen"), match: (x) =>
            reqNow(x, state) === "open" },
          { id: "hold", label: t("swHiring.rqOnHold"), match: (x) =>
            reqNow(x, state) === "on-hold" },
          { id: "filled", label: t("swHiring.rqFilled"), match: (x) =>
            reqNow(x, state) === "filled" }]}
        columns={[
          { key: "t", label: t("swHiring.gRole"), render: (x) => (
            <button type="button" className={s.nameLink}
              onClick={() => setOpen(x.id)}>{x.title}</button>
          ) },
          { key: "d", label: t("swHiring.gDepartment"),
            render: (x) => x.departmentText },
          { key: "p", label: t("swHiring.gPlace"),
            render: (x) => x.locationText },
          { key: "o", label: t("swHiring.rqOpenings"), render: (x) =>
            t("swHiring.rqOpeningsOf", { rest: x.openingsLeft,
              total: x.openings }) },
          { key: "s", label: t("swHiring.gStatus"), end: true,
            render: (x) => (
            <Dot tone={TONE[reqNow(x, state)]}>
              {REQ_WORD[reqNow(x, state)]}
            </Dot>
          ) }]}
        empty={t("swHiring.rqEmpty")} />
      <Sheet open={r !== null} title={r?.title ?? ""}
        onClose={() => setOpen(null)}>
        {r !== null && (
          <div className={s.sheetStack}>
            <Card variant="flat" pad="md" informational>
            <KeyValues items={[
              { label: t("swHiring.gDepartment"), value: r.departmentText },
              { label: t("swHiring.gPlace"), value: r.locationText },
              { label: t("swHiring.gHiringManager"),
                value: r.hiringManagerName },
              { label: t("swHiring.rqOpened"), value: r.openedOn.display },
              { label: t("swHiring.gReason"), value: r.reason === "backfill"
                ? t("swHiring.gReplaces") : t("swHiring.gNewRole") },
              { label: t("swHiring.gBasicBand"), value: <Band r={r} /> },
              { label: t("swHiring.rqAdvertised"), value: r.published
                ? t("swHiring.gYes") : t("swHiring.gNo") }]} />
            </Card>
            <p className={s.quiet}>{r.note}</p>
            {step !== undefined && (
              <p className={s.quiet}>
                {t("swHiring.rqBy", { word: REQ_WORD[now],
                  who: stepWho(data, step) })}
              </p>
            )}
            <div className={s.panelActions}>
              <a className={`${b.btn} ${b.secondary}`}
                href={hrefOf("people", "moves", "board")}>
                {t("swHiring.rqSeeCands")}</a>
              {requestOfRequisition(data, state, r.id) !== null && (
                <a className={`${b.btn} ${b.secondary}`}
                  href={requestHref(requestOfRequisition(data, state,
                    r.id)!.id)}>{t("swHiring.rqOpenRequest")}</a>
              )}
              {step !== undefined ? (
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => dispatch({ type: "move-undo",
                    key: `req:${r.id}` })}>
                  {t("swHiring.gUndo")}</button>
              ) : now === "open" ? (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => set(r, "on-hold")}>
                  {t("swHiring.rqPutHold")}</button>
              ) : now === "on-hold" ? (
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => set(r, "open")}>
                  {t("swHiring.rqReopen")}</button>
              ) : null}
            </div>
          </div>
        )}
      </Sheet>
    </>
  );
}

/** Vacancies (P13): what is advertised, and who has applied. */
export function Vacancies() {
  const { data } = useDemo();
  const { t } = useLocale();
  const cands = data.moves.candidates();
  const rows = data.moves.vacancies();
  return (
    <FilterList title={t("swHiring.rqVacTitle")} rows={rows}
      lede={t("swHiring.rqVacLede")}
      rowKey={(x) => x.id}
      searchText={(x) => `${x.title} ${x.departmentText} ${x.locationText}`}
      rowHref={() => hrefOf("people", "moves", "board")}
      columns={[
        { key: "t", label: t("swHiring.gRole"), render: (x) => x.title },
        { key: "d", label: t("swHiring.gDepartment"),
          render: (x) => x.departmentText },
        { key: "p", label: t("swHiring.gPlace"),
          render: (x) => x.locationText },
        { key: "b", label: t("swHiring.gBasicBand"),
          render: (x) => <Band r={x} /> },
        { key: "c", label: t("swHiring.gCandidates"), end: true,
          render: (x) =>
          cands.filter((c) => c.requisitionId === x.id).length }]}
      empty={t("swHiring.rqVacEmpty")} />
  );
}
