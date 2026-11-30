import { Skeleton, SkeletonGroup } from "../ui/Skeleton";
import { Suspense } from "react";
import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { LoanForm } from "./Form";
import { LoanList } from "./List";
import { LoanRecord } from "./RecordPage";

/** `#/loanask`, `#/loanask/new` and `#/loanask/<id>`. The form reads
 * the pay record (open loans), which loads as its own chunk. */
export function LoanAskView(p: ViewProps) {
  const [a, b] = p.rest;
  if (b !== undefined) return <Outside missing />;
  if (a === undefined) return <LoanList />;
  if (a === "new") {
    return (
      <Suspense fallback={<SkeletonGroup><Skeleton /></SkeletonGroup>}>
        <LoanForm />
      </Suspense>
    );
  }
  return <LoanRecord id={a} />;
}
