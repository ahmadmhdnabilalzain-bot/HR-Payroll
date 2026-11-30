import { AE_IBAN_LENGTH, ibanChecksumOk, type BankDetail }
  from "@payroll/contract";
import { CodedError } from "../coded-error";

/**
 * A supplier's UAE IBAN as it is entered: 23 characters and the ISO
 * 13616 mod 97 check (the one the salary-file validator uses; a
 * contract test pins that the two agree). The refusal names the rule,
 * never the number. A foreign detail has no IBAN and is not checked
 * here.
 */
export function assertSupplierIban(bank: BankDetail | null): void {
  if (bank === null || bank.kind !== "ae-iban") return;
  if (bank.iban.length !== AE_IBAN_LENGTH) {
    throw new CodedError("SUPPLIER_IBAN_INVALID",
      "A UAE IBAN has 23 characters", { rule: "length" });
  }
  if (!ibanChecksumOk(bank.iban)) {
    throw new CodedError("SUPPLIER_IBAN_INVALID",
      "The IBAN check digits are wrong (mod 97)", { rule: "mod97" });
  }
}
