/**
 * The supplier verification HOOK. The finance spec (3.7) summarises a
 * 2026 payables control from the rulebook: per supplier a legal name,
 * a TRN, an address and risk indicators. This slice only raises the
 * list of what to verify and checks the one thing it can without the
 * ledger, the shape of the TRN. It states nothing about compliance, and
 * the article-level field list is not copied here. A later finance slice
 * replaces `demoSupplierCheck` with the supplier master.
 */
export interface SupplierInput { name: string; trn: string;
  address: string }

export type ItemState = "to-verify" | "shape-ok" | "shape-off";

export interface SupplierItem { id: "name" | "trn" | "address" | "risk";
  label: string; state: ItemState; note: string }

export interface SupplierCheck {
  verify(s: SupplierInput): SupplierItem[];
}

export const demoSupplierCheck: SupplierCheck = {
  verify(s) {
    const digits = s.trn.replace(/\D/g, "");
    return [
      { id: "name", label: "Legal name", state: "to-verify", note: s.name ===
        "" ? "Not read. Enter it." : "Compare with the trade licence." },
      { id: "trn", label: "TRN", state: s.trn === "" ? "to-verify"
        : digits.length === 15 ? "shape-ok" : "shape-off",
      note: s.trn === "" ? "Not read. Enter it." : digits.length === 15
        ? "15 digits. Whether it is registered is not checked here."
        : `${digits.length} digits; a TRN has 15.` },
      { id: "address", label: "Address", state: "to-verify", note:
        s.address === "" ? "Not read. Enter it." : "Compare with the " +
          "licence." },
      { id: "risk", label: "Risk indicators", state: "to-verify", note:
        "Comes with the supplier record in the finance slice." },
    ];
  },
};
