import { hrefOf } from "../../demo/route";
import { FilterList } from "../../ui/templates";
import { Stack, Status } from "../papers/Status";
import { ChainDecision, chainLine, signsNext } from "./chain";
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
  const rows = toSign(p);
  return (
    <FilterList title="Access requests to sign"
      lede={"Requests for access or a role change. The person's line " +
        "manager signs first, then HR, then IT sets the role up. You sign " +
        "only your own step; each step is in the audit trail."}
      rows={rows} rowKey={(r) => r.id}
      searchText={(r) => `${r.roleLabel} ${p.nameOf(r.employeeId)}`}
      avatar={(r) => ({ id: r.employeeId, name: p.nameOf(r.employeeId) })}
      rowActions={(r) => <ChainDecision p={p} r={r} />}
      segments={[
        { id: "todo", label: "To sign", match: (r) =>
          signsNext(p, r.chain) },
        { id: "all", label: "All", match: () => true },
      ]}
      columns={[
        { key: "t", label: "Person", render: (r) => (
          <Stack main={p.nameOf(r.employeeId)}
            sub={p.roleOf(r.employeeId)} />) },
        { key: "o", label: "Asked for", render: (r) => r.roleLabel },
        { key: "w", label: "Why", render: (r) => r.reason },
        { key: "s", label: "Status", render: (r) => {
          const [word, tone] = ACCESS_STATUS[r.status];
          return <Stack main={<Status word={word} tone={tone} />}
            sub={r.chain === null ? "" : chainLine(p, r.chain)} />;
        } },
      ]}
      empty={"Nothing to sign. Requests for access arrive here when it " +
        "is your step."} />
  );
}

export const TO_SIGN_HREF = hrefOf("home", "sign");
