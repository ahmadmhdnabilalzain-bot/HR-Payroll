/**
 * What a person does on the Access, Connections and Data screens in
 * the demo. It lives in the one demo store (demo/state.tsx) and is
 * kept for the tab only, like everything else (demo/persist.ts). Each
 * entry names who did it,
 * in which role, and on which demo date.
 */
export interface Stamp {
  by: string;
  role: string;
  on: string;
}

export interface AccessSlice {
  /** User id to who kept their access during the review. */
  accessKept: Record<string, Stamp>;
  /** The review signed off in the demo, if it has been. */
  accessSignoff: Stamp | null;
  /** API key id to who revoked it. */
  keysRevoked: Record<string, Stamp>;
  /** Webhook delivery id to who sent it again. */
  hooksResent: Record<string, Stamp>;
  /** Webhook delivery id to who replayed it (any delivery). */
  hooksReplayed: Record<string, Stamp>;
  /** Endpoints added in this demo, in the order they were added. */
  hooksAdded: AddedHook[];
  /** Endpoint id to who saw its signing secret, once. */
  hooksSecretShown: Record<string, Stamp>;
}

/** An endpoint added through the add flow (the secret is not kept). */
export interface AddedHook {
  id: string;
  name: string;
  url: string;
  events: string[];
  secretMasked: string;
  /** SHA-256 of the signing secret: the only form of it kept. */
  secretDigest: string;
  /** The employee id of who added it, and when (the demo date). */
  byId: string;
  stamp: Stamp;
}

export type AccessAction =
  | { type: "access-keep"; ids: string[]; stamp: Stamp }
  | { type: "access-unkeep"; ids: string[] }
  | { type: "access-signoff"; stamp: Stamp }
  | { type: "access-unsign" }
  | { type: "key-revoke"; id: string; stamp: Stamp }
  | { type: "key-restore"; id: string }
  | { type: "hook-resend"; id: string; stamp: Stamp }
  | { type: "hook-unresend"; id: string }
  | { type: "hook-replay"; id: string; stamp: Stamp }
  | { type: "hook-add"; hook: AddedHook }
  | { type: "hook-secret-shown"; id: string; stamp: Stamp };

export const ACCESS_INITIAL: AccessSlice = { accessKept: {},
  accessSignoff: null, keysRevoked: {}, hooksResent: {},
  hooksReplayed: {}, hooksAdded: [], hooksSecretShown: {} };

function without<T>(r: Record<string, T>, ...ids: string[])
  : Record<string, T> {
  return Object.fromEntries(Object.entries(r).filter(([k]) =>
    !ids.includes(k)));
}

export function reduceAccess<S extends AccessSlice>(s: S,
  a: AccessAction): S {
  switch (a.type) {
    case "access-keep":
      return { ...s, accessKept: { ...s.accessKept,
        ...Object.fromEntries(a.ids.map((id) => [id, a.stamp])) } };
    case "access-unkeep":
      return { ...s, accessKept: without(s.accessKept, ...a.ids),
        accessSignoff: null };
    case "access-signoff": return { ...s, accessSignoff: a.stamp };
    case "access-unsign": return { ...s, accessSignoff: null };
    case "key-revoke":
      return { ...s, keysRevoked: { ...s.keysRevoked, [a.id]: a.stamp } };
    case "key-restore":
      return { ...s, keysRevoked: without(s.keysRevoked, a.id) };
    case "hook-resend":
      return { ...s, hooksResent: { ...s.hooksResent, [a.id]: a.stamp } };
    case "hook-unresend":
      return { ...s, hooksResent: without(s.hooksResent, a.id) };
    case "hook-replay":
      return { ...s, hooksReplayed: { ...s.hooksReplayed,
        [a.id]: a.stamp } };
    case "hook-add":
      return { ...s, hooksAdded: [...s.hooksAdded, a.hook] };
    case "hook-secret-shown":
      return { ...s, hooksSecretShown: { ...s.hooksSecretShown,
        [a.id]: a.stamp } };
  }
}
