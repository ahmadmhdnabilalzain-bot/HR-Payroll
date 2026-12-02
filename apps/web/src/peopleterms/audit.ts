import { audit, type AuditDef } from "../kernel/define";
import { PT_TYPES, type PtermsAction } from "./state";

/**
 * One audit line per action. Lines name the person, the version and the
 * dates; never an amount, a reason in anyone's words or an account.
 */
export const ptermsAudit = (): AuditDef => audit<PtermsAction>(PT_TYPES,
  (a, c) => {
    const name = (id: string): string => c.d.employee(id).name.en;
    const emp = (id: string) => ({ kind: "employee", id,
      label: name(id), personId: id });
    const change = (id: string) => c.s.ptChanges.find((x) => x.id === id);
    const of = (id: string): string => {
      const k = change(id);
      return k === undefined ? id : `${name(k.employeeId)} (${id})`;
    };
    const subject = (id: string) => {
      const k = change(id);
      return k === undefined ? { kind: "terms", id, label: id }
        : emp(k.employeeId);
    };
    switch (a.type) {
      case "pt-policy-save": return c.make("setup.payroll-policy-saved",
        "setup", { kind: "setting", id: "payroll-policy",
          label: "Payroll policy defaults" },
        `${c.who} saved version ${c.s.ptPolicy.length + 1} of the ` +
        `payroll policy defaults, in force from ${a.effectiveOn}.`);
      case "pt-terms-propose": return c.make("people.terms-proposed",
        "people", emp(a.employeeId),
        `${c.who} proposed new terms for ${name(a.employeeId)}, ` +
        `in force from ${a.effectiveOn} once signed off.`);
      case "pt-terms-signoff": return c.make("people.terms-signed",
        "people", subject(a.id),
        `${c.who} signed off the terms change ${of(a.id)}.`);
      case "pt-terms-decline": return c.make("people.terms-declined",
        "people", subject(a.id),
        `${c.who} declined the terms change ${of(a.id)}. A reason was ` +
        "given.");
      case "pt-terms-takeback": return c.make("people.terms-taken-back",
        "people", subject(a.id),
        `${c.who} took back the terms change ${of(a.id)}.`);
      case "pt-cat-save": return c.make("setup.categories-saved",
        "setup", { kind: "setting", id: "employee-categories",
          label: "Employee categories" },
        `${c.who} saved version ${c.s.ptCategories.length + 1} of the ` +
        "employee categories.");
      case "pt-cat-assign": return c.make("people.category-assigned",
        "people", emp(a.employeeId),
        `${c.who} placed ${name(a.employeeId)} in the category ` +
        `${a.categoryId}, from ${a.effectiveOn}.`);
      case "pt-cat-undo": return c.make("people.category-taken-back",
        "people", emp(a.employeeId),
        `${c.who} took back the last category of ${name(a.employeeId)}.`);
    }
  });
