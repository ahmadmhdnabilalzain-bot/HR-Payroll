import { useState } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { ApprovalForm, FilterList } from "../ui/templates";
import { changeRows } from "../people/requests/model";
import { Stack } from "../people/papers/Status";
import { useRequests } from "../people/requests/useRequests";
import { CHANGE_STATUS, VERB } from "../people/requests/words";
import { StatusChip } from "../ui/kit";
import { kitTone } from "./tone";

/**
 * E06: change my details (and add or remove a dependant). The form goes
 * to HR's queue of profile change requests; the list shows what HR did,
 * by whom and when.
 */
export function MyChange() {
  const p = useRequests();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const fields = p.data.requests.changeFields;
  const mine = changeRows(p.data, p.state).filter((r) =>
    r.employeeId === p.me);
  return (
    <>
      <FilterList title={t("swProMeDocs.meChangeTitle")}
        lede={t("swProMeDocs.meChangeLede")}
        rows={mine} rowKey={(r) => r.id}
        columns={[
          { key: "f", label: t("swProMeDocs.meChangeColWhat"),
            render: (r) => r.field },
          { key: "n", label: t("swProMeDocs.meChangeColNew"),
            render: (r) => r.proposed },
          { key: "r", label: t("swProMeDocs.meColAskedOn"),
            render: (r) => p.when(r.raisedOn) },
          { key: "s", label: t("swProMeDocs.meColStatus"), render: (r) => {
            const [word, tone] = CHANGE_STATUS[r.status];
            return <Stack main={<StatusChip tone={kitTone(tone)}>
              {word}</StatusChip>}
              sub={r.step !== null ? p.byLine(VERB[r.status] ?? word, r.step)
                : ""} />;
          } },
        ]}
        empty={t("swProMeDocs.meChangeEmpty")}
        actions={(
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => setOpen(true)}>
            {t("swProMeDocs.meChangeBtn")}</button>
        )} />
      <ApprovalForm key={p.state.nextReq} open={open}
        title={t("swProMeDocs.meChangeBtn")} maker={p.nameOf(p.me)}
        checker={p.nameOf(p.data.requests.ownerId)}
        submitLabel={t("swProMeDocs.meSendToHr")} onClose={() => setOpen(false)}
        fields={[
          { key: "field", label: t("swProMeDocs.meChangeWhat"), kind: "select",
            required: true, options: fields.map((f) => ({ value: f.id,
              label: f.label })), initial: fields[0]?.id ?? "" },
          { key: "proposed", label: t("swProMeDocs.meChangeNewValue"),
            kind: "text", required: true,
            help: t("swProMeDocs.meChangeHelp") },
          { key: "note", label: t("swProMeDocs.meChangeAnything"),
            kind: "textarea" },
        ]}
        onSubmit={(v) => {
          p.dispatch({ type: "req-new", draft: { kind: "profile",
            employeeId: p.me, raisedOn: p.data.requests.asOf,
            values: { field: v["field"] ?? "", proposed: v["proposed"] ?? "",
              note: v["note"] ?? "" }, by: p.me, role: p.state.role } });
          p.toast.show(t("swProMeDocs.meChangeSent"));
          return null;
        }} />
    </>
  );
}
