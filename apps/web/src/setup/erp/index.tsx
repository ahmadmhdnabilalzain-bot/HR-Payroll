import { Suspense } from "react";
import type { ViewProps } from "../../views";
import { SetupLoading } from "../wait";
import { Erp } from "./Erp";

/** `#/setup/erp/<page>`: the WP26 ERP, ledger and Teams pages. */
export function SetupErp(p: ViewProps) {
  return (
    <Suspense fallback={<SetupLoading />}>
      <Erp page={p.rest[1] ?? ""} />
    </Suspense>
  );
}
