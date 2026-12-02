/** The one decline sheet and its reason line (ui/decline). */
export const decline = {
  reasonLabel: "Reason",
  hint: "3 to 200 characters. The person who asked will see this reason.",
  short: "Use at least 3 characters.",
  long: "Use 200 characters or fewer.",
  cancel: "Cancel",
  reasonShown: "Reason: {reason}",
};

declare module "../types" {
  interface EnCatalogParts { decline: typeof decline }
}
