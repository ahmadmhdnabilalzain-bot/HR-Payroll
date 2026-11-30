import type { JobId } from "../core/views";

/** Every screen the app can show. `id` opens one item of a job. */
export type Route =
  | { name: "signin" }
  | { name: "home" }
  | { name: "job"; job: JobId; id?: string }
  | { name: "payslip"; id: string }
  | { name: "settings" };

export interface NavState { stack: readonly Route[] }

export type NavAction =
  | { type: "push"; route: Route }
  | { type: "pop" }
  | { type: "replaceRoot"; route: Route };

export const initialNav: NavState = { stack: [{ name: "signin" }] };

/** The route on top of the stack (there is always one). */
export function currentRoute(s: NavState): Route {
  const top = s.stack[s.stack.length - 1];
  if (top === undefined) throw new Error("empty navigation stack");
  return top;
}

const same = (a: Route, b: Route): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** Pure: pushing the route already on top does nothing; pop never
 *  removes the root; replaceRoot resets the stack to one route. */
export function navReducer(s: NavState, a: NavAction): NavState {
  switch (a.type) {
    case "push":
      return same(currentRoute(s), a.route)
        ? s : { stack: [...s.stack, a.route] };
    case "pop":
      return s.stack.length <= 1 ? s : { stack: s.stack.slice(0, -1) };
    case "replaceRoot":
      return { stack: [a.route] };
  }
}
