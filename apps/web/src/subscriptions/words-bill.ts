/** Billing, renewals, plans, statements. Keys: bl.* rn.* pl.* st.* */
export const EN_BILL = {
  "bl.title": "Recurring billing",
} as const;
export const AR_BILL: Record<keyof typeof EN_BILL, string> = {
  "bl.title": "الفوترة الدورية",
};
