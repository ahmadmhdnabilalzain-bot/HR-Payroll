import { useState } from "react";
import { accessSigners, STAGE_WORD } from "../demo/access-chain";
import { useLocale } from "../i18n/LocaleProvider";
import { chainLine } from "../people/requests/chain";
import b from "../ui/button.module.css";
import { ApprovalForm, FilterList } from "../ui/templates";
import { Stack } from "../people/papers/Status";
import { accessRows } from "../people/requests/model";
import { useRequests } from "../people/requests/useRequests";
import { ACCESS_STATUS, VERB } from "../people/requests/words";
import { StatusChip } from "../ui/kit";
import { kitTone } from "./tone";

/** E15: ask for access or a role change; your line manager, HR, then
 * IT sign it (demo/access-chain.ts), each step a named person. */
export function MyAccess() {
  const p = useRequests();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const roles = p.data.requests.requestableRoles;
  const mine = accessRows(p.data, p.state).filter((r) =>
    r.employeeId === p.me);
  const chain = accessSigners(p.data, p.me);
  const first = p.nameOf(chain[0]?.personId ?? p.data.requests.ownerId);
  const signers = chain.map((x) => `${p.nameOf(x.personId)} ` +
    `(${STAGE_WORD[x.stage]})`).join(t("swProMeDocs.meAccessThen"));
  return (
    <>
      <FilterList title={t("swProMeDocs.meRequestAccess")}
        lede={t("swProMeDocs.meAccessLede")}
        rows={mine} rowKey={(r) => r.id}
        columns={[
          { key: "r", label: t("swProMeDocs.meAccessColRole"),
            render: (r) => r.roleLabel },
          { key: "w", label: t("swProMeDocs.meAccessColWhy"),
            render: (r) => r.reason },
          { key: "o", label: t("swProMeDocs.meColAskedOn"),
            render: (r) => p.when(r.raisedOn) },
          { key: "s", label: t("swProMeDocs.meColStatus"), render: (r) => {
            const [key, tone] = ACCESS_STATUS[r.status];
            const word = t(key);
            return <Stack main={<StatusChip tone={kitTone(tone)}>
              {word}</StatusChip>}
              sub={r.chain !== null ? chainLine(p, r.chain)
                : r.step !== null
                  ? p.byLine(t(VERB[r.status] ?? key), r.step) : ""} />;
          } },
        ]}
        empty={t("swProMeDocs.meAccessEmpty")}
        actions={(
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => setOpen(true)}>
            {t("swProMeDocs.meRequestAccess")}</button>
        )} />
      <ApprovalForm key={p.state.nextReq} open={open}
        title={t("swProMeDocs.meRequestAccess")} maker={p.nameOf(p.me)}
        checker={signers}
        submitLabel={t("swProMeDocs.meAccessSend")}
          onClose={() => setOpen(false)}
        fields={[
          { key: "role", label: t("swProMeDocs.meAccessColRole"),
            kind: "select", required: true,
            options: roles.map((x) => ({ value: x.id, label: x.label })),
            initial: roles[0]?.id ?? "" },
          { key: "reason", label: t("swProMeDocs.meAccessWhy"),
            kind: "textarea",
            required: true },
        ]}
        onSubmit={(v) => {
          p.dispatch({ type: "req-new", draft: { kind: "access",
            employeeId: p.me, raisedOn: p.data.requests.asOf,
            values: { role: v["role"] ?? "", reason: v["reason"] ?? "" },
            by: p.me, role: p.state.role } });
          p.toast.show(t("swProMeDocs.meAccessSent", { first }));
          return null;
        }} />
    </>
  );
}
