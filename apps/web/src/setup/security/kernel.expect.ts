/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.security-ip", "setup.security-sign-in-code",
    "setup.security-support", "setup.security-uae-pass",
  ],
  reducers: [
    "signin-net-toggle", "signin-net-add", "signin-net-remove",
    "signin-net-save", "signin-net-discard",
    "signin-code-switch", "signin-code-send", "signin-code-digit",
    "signin-code-checked", "signin-code-tick", "signin-code-reset",
    "uaepass-switch", "uaepass-link",
    "support-grant", "support-revoke", "support-visit",
  ],
  stateKeys: [
    "signInSaved", "signInDraft", "signInNext", "signInCode", "uaePass",
    "supportSeats", "supportReasons", "supportLog",
  ],
  slices: 5,
};
