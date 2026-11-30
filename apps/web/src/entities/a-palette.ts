import type { ActionDef } from "../shell/actions/types";
import { meOf } from "../payrun/flow/view";
import { mayChange } from "./state";

/**
 * Group view hides its own pages while it is off, so the switch would
 * be hard to find. This palette action ("group view") is how HR and
 * the General manager reach it: it offers to switch it on or off, and
 * asks first because it changes a setting.
 */
export const groupViewAction: ActionDef = {
  id: "group-view",
  examples: ["Switch on Group view"],
  can: (c) => mayChange(c.state, false),
  offers(c, q) {
    if (!q.has("group") || !q.has("view", "entities")) return [];
    const on = c.state.entities.groupView;
    const word = on ? "off" : "on";
    return [{ key: "group-view", icon: "users", changesState: true,
      score: 160, title: `Switch ${word} Group view`,
      preview: on ? "Hides the other companies of the group again; the " +
        "default company view is unchanged." : "Shows the other " +
        "companies of the group in their own currencies, and the " +
        "entity switcher in the top bar.",
      run: () => {
        c.dispatch({ type: "ent-view", on: !on,
          by: meOf(c.data, c.state) });
        return { message: `Group view is ${word}.` };
      } }];
  },
};
