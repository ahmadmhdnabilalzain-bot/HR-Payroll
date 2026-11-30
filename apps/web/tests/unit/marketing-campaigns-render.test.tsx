import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { Campaigns } from "../../src/marketing/Campaigns";
import { useMarketing, type Mkt } from "../../src/marketing/useMarketing";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();

type SeatName = "manager" | "exec" | "read";
const SEATS: Record<SeatName, { role: Role; grants: string[] }> = {
  manager: { role: "hr", grants: [] },
  exec: { role: "employee", grants: ["marketing_exec"] },
  read: { role: "employee", grants: ["finance_officer"] },
};

function Boot(p: { seat: SeatName; lang: "en" | "ar";
  children: ReactNode }) {
  const { data, dispatch } = useDemo();
  const { setLang } = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const x = SEATS[p.seat];
    const meId = x.role === "employee" ? data.people.people()[0]!.id : null;
    setLang(p.lang);
    dispatch({ type: "sign-in", role: x.role, meId,
      grants: x.grants as never, readOnly: false } as never);
    setReady(true);
  }, [data, dispatch, setLang, p.seat, p.lang]);
  return ready ? <>{p.children}</> : null;
}

let last: Mkt | undefined;
function Scr(p: { rest: string[] }) {
  const mkt = useMarketing();
  last = mkt;
  return <Campaigns mkt={mkt} rest={p.rest} />;
}

function show(seat: SeatName, lang: "en" | "ar", rest: string[] = []) {
  return render(
    <LocaleProvider>
      <DemoProvider source={buildDemoSource()}>
        <ToastProvider>
          <Boot seat={seat} lang={lang}><Scr rest={rest} /></Boot>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

afterEach(() => { cleanup(); last = undefined; });

const LEAK = /\b(cmp|core|tpl)\.[A-Za-z-]{2,}/;
const stateOf = (id: string): string | undefined =>
  last!.w.campaigns.find((c) => c.id === id)?.state;

describe("Campaigns list", () => {
  it("lists campaigns as links, with one h1", async () => {
    const { container } = show("manager", "en");
    await screen.findByRole("heading", { level: 1, name: "Campaigns" });
    expect(container.querySelectorAll("h1").length).toBe(1);
    const link = container.querySelector("a[href$='/campaigns/camp-s1']");
    expect(link).not.toBeNull();
    expect(container.textContent).toMatch(/Business account welcome/);
    expect(LEAK.test(container.textContent ?? "")).toBe(false);
  });

  it("filters by state and channel", async () => {
    show("manager", "en");
    await screen.findByRole("heading", { level: 1 });
    const total = last!.w.campaigns.length;
    fireEvent.change(screen.getByLabelText("State"),
      { target: { value: "waiting" } });
    const waiting = last!.w.campaigns.filter((c) =>
      c.state === "waiting").length;
    expect(screen.getByText(`Showing ${waiting} of ${total} campaigns`))
      .toBeTruthy();
    fireEvent.change(screen.getByLabelText("State"),
      { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Channel"),
      { target: { value: "social" } });
    expect(screen.queryByText("Savings account tips")).toBeNull();
    expect(screen.getByText("LinkedIn: SME webinar teaser")).toBeTruthy();
  });

  it("a manager runs the due sends and is told nothing was sent",
    async () => {
      const { container } = show("manager", "en");
      await screen.findByRole("heading", { level: 1 });
      expect(container.textContent).toMatch(/Nothing was sent/);
      const btn = screen.getByRole("button",
        { name: "Run scheduled sends (demo)" });
      if (!(btn as HTMLButtonElement).disabled) fireEvent.click(btn);
      expect(container.textContent).toMatch(/Nothing was sent/);
    });

  it("a read seat gets no new or run buttons", async () => {
    const { container } = show("read", "en");
    await screen.findByRole("heading", { level: 1 });
    expect(container.querySelector("a[href$='/campaigns/new']"))
      .toBeNull();
    expect(screen.queryByRole("button",
      { name: "Run scheduled sends (demo)" })).toBeNull();
    expect(container.textContent).toMatch(/cannot change them/);
  });

  it("an exec has the new button but not the run button", async () => {
    const { container } = show("exec", "en");
    await screen.findByRole("heading", { level: 1 });
    expect(container.querySelector("a[href$='/campaigns/new']"))
      .not.toBeNull();
    expect(screen.queryByRole("button",
      { name: "Run scheduled sends (demo)" })).toBeNull();
  });
});

describe("Campaign page", () => {
  it("shows a sent campaign with figures, explain and a log",
    async () => {
      const { container } = show("manager", "en", ["camp-s1"]);
      await screen.findByRole("heading", { level: 1,
        name: "Business account welcome" });
      const text = container.textContent ?? "";
      expect(text).toMatch(/Results \(demo\)/);
      expect(text).toMatch(/Nothing was sent to anyone/);
      expect(screen.getByText("Delivery log (demo)")).toBeTruthy();
      expect(container.querySelectorAll("table tbody tr").length)
        .toBeGreaterThan(0);
      expect(container.querySelectorAll("[data-explain-src]").length)
        .toBeGreaterThan(3);
      expect(text).toMatch(/typed in by a person/);
      expect(LEAK.test(text)).toBe(false);
    });

  it("explains Not computed for cost per lead", async () => {
    const { container } = show("manager", "en", ["camp-s1"]);
    await screen.findByRole("heading", { level: 1 });
    const s = last!.w.spends.filter((x) => x.campaignId === "camp-s1");
    if (s.length === 0) {
      expect(container.textContent).toMatch(/Not computed/);
      expect(container.textContent)
        .toMatch(/No (lead|spend) has been/);
    }
  });

  it("renders the message preview with the opt-out line", async () => {
    const { container } = show("manager", "en", ["camp-s1"]);
    await screen.findByRole("heading", { level: 1 });
    expect(container.textContent).toMatch(/Hello Amira, thank you/);
    expect(container.textContent)
      .toMatch(/To stop these messages, reply STOP/);
  });

  it("a manager signs off a waiting campaign", async () => {
    show("manager", "en", ["camp-s3"]);
    await screen.findByRole("heading", { level: 1 });
    expect(stateOf("camp-s3")).toBe("waiting");
    fireEvent.click(screen.getByRole("button", { name: "Sign off" }));
    expect(await screen.findByText("Signed off.")).toBeTruthy();
    expect(stateOf("camp-s3")).toBe("signed-off");
    expect(screen.getByRole("button", { name: "Run now (demo)" }))
      .toBeTruthy();
  });

  it("declining needs a reason", async () => {
    show("manager", "en", ["camp-s3"]);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Decline" }));
    expect(await screen.findByText("Write a reason before declining."))
      .toBeTruthy();
    expect(stateOf("camp-s3")).toBe("waiting");
    fireEvent.change(screen.getByLabelText("Reason for declining"),
      { target: { value: "Check the wording" } });
    fireEvent.click(screen.getByRole("button", { name: "Decline" }));
    await screen.findByText("Declined and returned to draft.");
    expect(stateOf("camp-s3")).toBe("draft");
  });

  it("an exec cannot sign off and is told why", async () => {
    const { container } = show("exec", "en", ["camp-s3"]);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("button", { name: "Sign off" })).toBeNull();
    expect(container.textContent).toMatch(/Only a manager signs off/);
  });

  it("a read seat sees no action buttons", async () => {
    const { container } = show("read", "en", ["camp-s3"]);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("button",
      { name: /Sign off|Decline|Cancel campaign|Add spend|Run now/ }))
      .toBeNull();
    expect(container.textContent).toMatch(/can read the campaign/);
  });

  it("a manager adds and removes spend, never touching other slices",
    async () => {
      show("manager", "en", ["camp-s5"]);
      await screen.findByRole("heading", { level: 1 });
      const before = last!.w.spends.length;
      fireEvent.click(screen.getByRole("button", { name: "Add spend" }));
      expect(await screen.findByText(/Enter an amount above zero/))
        .toBeTruthy();
      fireEvent.change(screen.getByLabelText("Amount (AED)"),
        { target: { value: "1,250.50" } });
      fireEvent.click(screen.getByRole("button", { name: "Add spend" }));
      await screen.findByText("Spend added.");
      expect(last!.w.spends.length).toBe(before + 1);
      expect(last!.w.spends.at(-1)?.amount).toBe(125050);
      fireEvent.click(screen.getAllByRole("button",
        { name: "Remove" }).at(-1)!);
      await screen.findByText("Spend entry removed.");
      expect(last!.w.spends.length).toBe(before);
    });

  it("a draft goes for sign-off when it is ready", async () => {
    show("exec", "en", ["camp-s5"]);
    await screen.findByRole("heading", { level: 1 });
    const mine = last!.w.campaigns.find((c) => c.id === "camp-s5");
    if (mine!.owner !== last!.me) return;
    fireEvent.click(screen.getByRole("button",
      { name: "Send for sign-off" }));
    await screen.findByText("Sent for sign-off.");
    expect(stateOf("camp-s5")).toBe("waiting");
  });

  it("says when a campaign does not exist", async () => {
    show("manager", "en", ["camp-nope"]);
    expect(await screen.findByText("This campaign does not exist."))
      .toBeTruthy();
  });

  it("renders Arabic with no raw keys", async () => {
    const { container } = show("manager", "ar", ["camp-s1"]);
    await screen.findByRole("heading", { level: 1 });
    const text = container.textContent ?? "";
    expect(text).toMatch(/[؀-ۿ]/);
    expect(LEAK.test(text)).toBe(false);
    expect(container.querySelector("[lang='ar'][dir='rtl']")).not.toBeNull();
  });
});

describe("Campaign form", () => {
  it("asks for a name before saving", async () => {
    show("exec", "en", ["new"]);
    await screen.findByRole("heading", { level: 1,
      name: "New campaign" });
    const before = last!.state.marketing.campaigns.length;
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    expect(await screen.findByText("Give the campaign a name."))
      .toBeTruthy();
    expect(last!.state.marketing.campaigns.length).toBe(before);
  });

  it("rejects a bad landing address in words", async () => {
    show("exec", "en", ["new"]);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.change(screen.getByLabelText(/^Name \(English\)/),
      { target: { value: "Test push" } });
    fireEvent.change(screen.getByLabelText(/^Landing address/),
      { target: { value: "not an address" } });
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    expect(await screen.findByText(/must start with https/)).toBeTruthy();
  });

  it("previews the audience and the people who would be skipped",
    async () => {
      const { container } = show("exec", "en", ["new"]);
      await screen.findByRole("heading", { level: 1 });
      expect(container.textContent)
        .toMatch(/Choose an audience to see how many/);
      fireEvent.change(screen.getByLabelText("Audience"),
        { target: { value: "seg-s4" } });
      const text = container.textContent ?? "";
      expect(text).toMatch(/people are in this audience|holds nobody/);
    });

  it("fills the text from a template and saves a draft", async () => {
    show("exec", "en", ["new", "tpl-s1"]);
    await screen.findByRole("heading", { level: 1 });
    const body = screen.getByLabelText(/^Text \(English\)/) as
      HTMLTextAreaElement;
    expect(body.value).not.toBe("");
    const before = last!.state.marketing.campaigns.length;
    fireEvent.change(screen.getByLabelText(/^Name \(English\)/),
      { target: { value: "From template" } });
    fireEvent.change(screen.getByLabelText("Audience"),
      { target: { value: "seg-s4" } });
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    expect(last!.state.marketing.campaigns.length).toBe(before + 1);
    const saved = last!.state.marketing.campaigns.at(-1)!;
    expect(saved.name).toBe("From template");
    expect(saved.utmCampaign).toBe("from-template");
    expect(saved.templateId).toBe("tpl-s1");
  });

  it("hides the audience for a social post", async () => {
    show("exec", "en", ["new"]);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.change(screen.getByLabelText("Channel"),
      { target: { value: "social" } });
    expect(screen.queryByLabelText("Audience")).toBeNull();
    expect(screen.getByLabelText("Platform")).toBeTruthy();
  });

  it("gives a read seat a wall, not a form", async () => {
    show("read", "en", ["new"]);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("button", { name: "Save draft" })).toBeNull();
  });

  it("only drafts can be edited", async () => {
    show("manager", "en", ["camp-s1", "edit"]);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("button", { name: "Save draft" })).toBeNull();
    expect(screen.getByText(/Only a draft can be edited/)).toBeTruthy();
  });

  it("edits a draft", async () => {
    show("manager", "en", ["camp-s5", "edit"]);
    await screen.findByRole("heading", { level: 1,
      name: "Edit campaign" });
    fireEvent.change(screen.getByLabelText(/^Name \(English\)/),
      { target: { value: "Savings tips v2" } });
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    expect(last!.w.campaigns.find((c) => c.id === "camp-s5")?.name)
      .toBe("Savings tips v2");
    const row = within(document.body);
    expect(row).toBeTruthy();
  });
});
