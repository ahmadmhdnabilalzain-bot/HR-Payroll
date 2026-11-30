import { PACKS, resolvePack } from "@payroll/tenant";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CommissionsView } from "../../src/commissions/CommissionsView";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { setTenantConfig } from "../../src/tenant/tenant";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/**
 * The statements, cancelled-policy and report screens of the
 * commissions module carry the "Not a payroll" label (LEDGER 24bf, audit
 * row 4240): commission is recorded as owed and paid as an Other
 * payment, never through the month's pay run.
 */
const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

afterEach(cleanup);

describe("commissions: Not a payroll", () => {
  for (const page of ["statements", "clawbacks", "report"]) {
    it(`${page} says so`, async () => {
      const r = resolvePack(PACKS["najma"]!);
      if (!r.ok) throw new Error("pack");
      setTenantConfig(r.config);
      render(<LocaleProvider><DemoProvider source={buildDemoSource()}>
        <ToastProvider><CommissionsView rest={[page]} />
        </ToastProvider></DemoProvider></LocaleProvider>);
      const label = await screen.findAllByTestId("not-payroll");
      expect(label[0]?.textContent).toBe("Not a payroll");
    });
  }
});
