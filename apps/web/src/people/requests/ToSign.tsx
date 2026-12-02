import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import { FilterList } from "../../ui/templates";
import { Stack } from "../papers/Status";
import { ChainDecision, chainLine, signsNext } from "./chain";
import { KitStatus } from "./KitStatus";
import { accessRows, type AccessRow } from "./model";
import { useRequests } from "./useRequests";
import { ACCESS_STATUS } from "./words";

/** The chained requests the viewer signs next or has signed. */
export function toSign(p: ReturnType<typeof useRequests>): AccessRow[] {
  return accessRows(p.data, p.state).filter((r) => r.chain !== null &&
    (signsNext(p, r.chain) || r.chain.steps.some((x) => x.by === p.me)));
}

/**
 * `#/home/sign`: access and role-change requests waiting for the
 * viewer's signature (line manager, HR or IT), for every signed-in
 * person. Linked from the person menu and the approvals lists.
 */
export function AccessToSign() {
  const p = useRequests();
  const { t } = useLocale();
  const rows = toSign(p);
  return (
    <FilterList title={t("swRequests.tsTitle")}
      lede={t("swRequests.tsLede")}
      rows={rows} rowKey={(r) => r.id}
      searchText={(r) => `${r.roleLabel} ${p.nameOf(r.employeeId)}`}
      avatar={(r) => ({ id: r.employeeId, name: p.nameOf(r.employeeId) })}
      rowActions={(r) => <ChainDecision p={p} r={r} />}
      segments={[
        { id: "todo", label: t("swRequests.tsSegToSign"), match: (r) =>
          signsNext(p, r.chain) },
        { id: "all", label: t("swRequests.segAll"), match: () => true },
      ]}
      columns={[
        { key: "t", label: t("swRequests.colPerson"), render: (r) => (
          <Stack main={p.nameOf(r.employeeId)}
            sub={p.roleOf(r.employeeId)} />) },
        { key: "o", label: t("swRequests.tsColAsked"),
          render: (r) => r.roleLabel },
        { key: "w", label: t("swRequests.colWhy"),
          render: (r) => r.reason },
        { key: "s", label: t("swRequests.colStatus"), render: (r) => {
          const [key, tone] = ACCESS_STATUS[r.status];
          return <Stack main={<KitStatus word={t(key)} tone={tone} />}
            sub={r.chain === null ? "" : chainLine(p, r.chain)} />;
        } },
      ]}
      empty={t("swRequests.tsEmpty")} />
  );
}

export const TO_SIGN_HREF = hrefOf("home", "sign");
