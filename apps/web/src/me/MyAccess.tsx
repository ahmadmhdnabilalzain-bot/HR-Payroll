import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { FilterList } from "../ui/templates";
import { Stack, Status } from "../people/papers/Status";
import { accessRows } from "../people/requests/model";
import { useRequests } from "../people/requests/useRequests";
import { ACCESS_STATUS, VERB } from "../people/requests/words";

/** E15: ask for a role you do not have; IT and HR decide. */
export function MyAccess() {
  const p = useRequests();
  const mine = accessRows(p.data, p.state).filter((r) =>
    r.employeeId === p.me);
  return (
    <>
      <FilterList title="Request access"
        lede={"Ask for a role or access you need for your work. It goes " +
          "to your line manager, then HR, then IT; track it in Request " +
          "something."}
        rows={mine} rowKey={(r) => r.id}
        columns={[
          { key: "r", label: "Role", render: (r) => r.roleLabel },
          { key: "w", label: "Why", render: (r) => r.reason },
          { key: "o", label: "Asked on", render: (r) => p.when(r.raisedOn) },
          { key: "s", label: "Status", render: (r) => {
            const [word, tone] = ACCESS_STATUS[r.status];
            return <Stack main={<Status word={word} tone={tone} />}
              sub={r.step !== null ? p.byLine(VERB[r.status] ?? word, r.step)
                : ""} />;
          } },
        ]}
        empty="You have not asked for any access. Use the button to start."
        actions={(
          <a className={`${b.btn} ${b.primary}`}
            href={hrefOf("me", "ask", "new", "tpl-access")}>
            Request a role</a>
        )} />
    </>
  );
}
