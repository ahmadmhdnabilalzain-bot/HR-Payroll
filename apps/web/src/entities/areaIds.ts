/**
 * The areas that exist only while Group view is on (nav/seats.ts hides
 * them otherwise, so the default story and its golden text are
 * untouched). Kept apart from module.ts so the navigation can read it
 * without loading the module. The Setup switch itself is reached from
 * the command palette and from `#/entities/setup`.
 */
export const GROUP_AREA_IDS = ["entities.overview", "entities.profile",
  "entities.rates", "entities.pay", "entities.ledger", "entities.moves",
  "entities.recharges", "setup.group-view"] as const;
