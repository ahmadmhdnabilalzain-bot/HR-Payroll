import { Suspense } from "react";
import type { ViewProps } from "../../views";
import { SetupLoading } from "../wait";
import { Connect } from "./Connect";

/** `#/setup/more/<page>`: the WP19 Setup connection pages. */
export function SetupMore(p: ViewProps) {
  const page = p.rest[1] ?? "";
  return (
    <Suspense fallback={<SetupLoading />}>
      <Connect page={page} />
    </Suspense>
  );
}
