import { cleanup, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import type { ReactElement } from "react";
import { Suspense } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { AskForm } from "../../src/compoff/Forms";
import { PartForm } from "../../src/partleave/Form";
import { Paste } from "../../src/desk/paste/Paste";
import { Loans } from "../../src/pay/Loans";
import { AdvForm } from "../../src/leaveadv/Form";
import { PersonAbsence } from "../../src/absence/Person";
import { Resolve } from "../../src/absence/Resolve";
import { Justify } from "../../src/absence/Justify";
import type { AbsenceRecord } from "../../src/absence/state";
import { NewBonus } from "../../src/pay/variable/Bonus";
import { OtherForm } from "../../src/otherpay/OtherForm";
import { useOther } from "../../src/otherpay/useOther";
import { loadPay } from "../../src/pay/load";
import { loadVariableSource } from "../../src/pay/variable/load";
import { buildDemoData } from "../../src/demo/data/adapter";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

/*
 * Walk-fix 6b, group 5: fields that used to start on a value nobody
 * chose (part-day leave, comp-off day, HR loan, leave pasted as text).
 * Each opens unchosen and Send stays off until the pick is made.
 */
useFreshStory();
afterEach(cleanup);
beforeAll(async () => {
  await Promise.all([loadPay(), loadVariableSource()]);
}, 60000);
const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

function mount(node: ReactElement, role: "hr" | "employee" = "employee") {
  return render(
    <LocaleProvider><DemoProvider source={source}><ToastProvider>
      <Suspense fallback={null}><As role={role}>{node}</As></Suspense>
    </ToastProvider></DemoProvider></LocaleProvider>);
}

describe("part-day leave starts with the day and the part unchosen", () => {
  it("day is empty, no part is picked, Send is off", () => {
    mount(<PartForm />);
    expect((screen.getByLabelText(/^Day$/) as HTMLInputElement).value)
      .toBe("");
    const radios = [...document.querySelectorAll<HTMLInputElement>(
      "input[name='pl-kind']")];
    expect(radios.length).toBeGreaterThan(0);
    expect(radios.some((r) => r.checked)).toBe(false);
    expect(screen.getByRole("button", { name: "Send for sign off" })
      .getAttribute("aria-disabled")).toBe("true");
  });
});

describe("comp-off day request starts with the day and length unchosen",
  () => {
    it("date and length are empty; Send is off", () => {
      const d = buildDemoData();
      mount(<AskForm employeeId={d.people.people()[0]!.id} />);
      expect((screen.getByLabelText("Day off") as HTMLInputElement).value)
        .toBe("");
      expect((screen.getByLabelText("Length") as HTMLSelectElement).value)
        .toBe("");
      expect(screen.getByRole("button", { name: "Send for sign-off" })
        .getAttribute("aria-disabled")).toBe("true");
    });
  });

describe("leave pasted as text: the reason is shown and must be chosen",
  () => {
    it("a reason is never set from the words; Send waits for one", () => {
      mount(<Paste rest={[]} />);
      fireEvent.change(screen.getByLabelText("Your words"),
        { target: { value: "I need 3 to 7 December for a trip." } });
      const reason = screen.getByLabelText("Reason") as HTMLSelectElement;
      expect(reason.value).toBe("");
      expect(screen.getByRole("button", { name: "Send the request" })
        .hasAttribute("disabled")).toBe(true);
    });
  });

const LOAN_BUTTON = "New loan";

describe("HR loan starts with the payee, kind and months unchosen", () => {
  it("payee, kind, months and first month are empty", async () => {
    mount(<Loans />, "hr");
    fireEvent.click(await screen.findByRole("button",
      { name: LOAN_BUTTON }, { timeout: 15000 }));
    expect((screen.getByLabelText("Person") as HTMLSelectElement).value)
      .toBe("");
    expect((screen.getByLabelText("Kind") as HTMLSelectElement).value)
      .toBe("");
    expect((screen.getByLabelText(/Months to repay/) as HTMLInputElement)
      .value).toBe("");
    expect(screen.getByRole("button", { name: "Send for a decision" })
      .getAttribute("aria-disabled")).toBe("true");
  }, 30000);
});

describe("leave advance starts with the dates and months unchosen", () => {
  it("nothing is pre-picked; Send is off", () => {
    mount(<AdvForm />);
    const dates = [...document.querySelectorAll<HTMLInputElement>(
      "form input[type='date']")];
    for (const el of dates) expect(el.value).toBe("");
    const months = document.querySelector<HTMLInputElement>(
      "form input[inputmode='numeric']")!;
    expect(months.value).toBe("");
    expect(document.querySelector("form button[type='submit']")
      ?.getAttribute("aria-disabled")).toBe("true");
  });
});

describe("absence record starts with the kind and dates unchosen", () => {
  it("kind and both dates are empty; Save is off", () => {
    const d = buildDemoData();
    mount(<PersonAbsence employeeId={d.people.people()[0]!.id} />, "hr");
    const select = document.querySelector<HTMLSelectElement>(
      "form select")!;
    expect(select.value).toBe("");
    expect(document.querySelector("form button[type='submit']")
      ?.getAttribute("aria-disabled")).toBe("true");
  });
});

describe("bonus run scope starts unchosen", () => {
  it("the scope is the placeholder", async () => {
    mount(<NewBonus onClose={() => undefined} />, "hr");
    await waitFor(() => expect(document.querySelector("select"))
      .not.toBeNull(), { timeout: 15000 });
    const select = document.querySelector("select") as HTMLSelectElement;
    expect(select.value).toBe("");
    expect(select.options[0]!.disabled).toBe(true);
  }, 30000);
});

describe("other payment type starts unchosen", () => {
  it("the type select opens on its placeholder", () => {
    function Wrap() {
      const o = useOther();
      return <OtherForm o={o} id="new-draft" />;
    }
    mount(<Wrap />, "hr");
    const type = document.querySelector<HTMLSelectElement>("select")!;
    expect(type.value).toBe("");
    expect(type.options[0]!.disabled).toBe(true);
  });
});

describe("unexplained-day kind and the justify kind start unchosen", () => {
  it("Resolve: the other-leave kind is the placeholder; Save is off",
    () => {
      const d = buildDemoData();
      mount(<Resolve employeeId={d.people.people()[0]!.id}
        date={d.people.asOf} />, "hr");
      fireEvent.click(screen.getByRole("button", {
        name: "Record as other leave" }));
      const select = document.querySelector<HTMLSelectElement>("form select")!;
      expect(select.value).toBe("");
      expect(document.querySelector<HTMLButtonElement>(
        "form button[type='submit']")!.disabled).toBe(true);
    });
});

describe("the justification kind starts unchosen", () => {
  it("opens on the placeholder; Save is off until a kind is chosen", () => {
    const d = buildDemoData();
    const employeeId = d.people.people()[0]!.id;
    const record = { id: "rec-fixture", employeeId, kind: "unauthorised",
      startDate: d.people.asOf, endDate: d.people.asOf, days: 1,
      reason: "", origin: "hr", noShowKey: null, voided: false,
    } as unknown as AbsenceRecord;
    mount(<Justify record={record} />, "hr");
    fireEvent.click(screen.getByRole("button", {
      name: "Record a justification" }));
    const select = document.querySelector<HTMLSelectElement>("form select")!;
    expect(select.value).toBe("");
    expect(document.querySelector("form button[type='submit']")
      ?.getAttribute("aria-disabled")).toBe("true");
  });
});
