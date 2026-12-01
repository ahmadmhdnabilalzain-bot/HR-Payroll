/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "entities.overview", "entities.profile", "entities.rates", "entities.pay",
    "entities.ledger", "entities.moves", "entities.recharges",
    "setup.group-view",
  ],
  sections: [
    "entities",
  ],
  reducers: [
    "ent-view", "ent-scope", "ent-active", "ent-rate-add", "ent-rate-void",
    "ent-profile-save", "ent-move", "ent-pay-set", "ent-pay-post",
    "ent-recharge",
  ],
  stateKeys: [
    "entities",
  ],
  slices: 1,
};
