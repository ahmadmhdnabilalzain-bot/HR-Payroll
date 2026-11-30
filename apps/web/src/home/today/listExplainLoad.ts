import { use } from "react";

type Chunk = typeof import("./listExplain");

let pending: Promise<Chunk> | null = null;

/** The list workings load as their own small chunk, once. */
function load(): Promise<Chunk> {
  if (pending === null) {
    const p = import("./listExplain");
    void p.then((value) => Object.assign(p, { status: "fulfilled", value }));
    pending = p;
  }
  return pending;
}

/** Suspends the first time; wrap the user in <Suspense>. */
export function useListExplain(): Chunk {
  return use(load());
}
