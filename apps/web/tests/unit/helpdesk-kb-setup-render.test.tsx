import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { afterEach, describe, expect, it, vi } from "vitest";
import { deskAccess, mayManage, mayOpen, mayView, mayWork, seatOfState }
  from "../../src/helpdesk/access";
import type { DeskAction } from "../../src/helpdesk/actions";
import { nowOf } from "../../src/helpdesk/clock";
import { ArticleForm, ArticleList, ArticlePage }
  from "../../src/helpdesk/Articles";
import { DESK_INITIAL, type Article, type DeskState }
  from "../../src/helpdesk/model";
import { SetupPage } from "../../src/helpdesk/SetupPage";
import { reduceDesk, type DeskHost } from "../../src/helpdesk/state";
import { sayIn } from "../../src/helpdesk/words";
import { VisitList } from "../../src/helpdesk/Visits";
import { queueOf, world } from "../../src/helpdesk/world";

const h = vi.hoisted(() => ({ desk: null as unknown }));
vi.mock("../../src/helpdesk/useDesk", () => ({ useDesk: () => h.desk }));
// The shared head reads the demo's route and seat; this harness has
// neither, so it stands in with the same title and actions.
vi.mock("../../src/ui/templates/PageHead", () => ({
  PageHead: (p: { title: string; actions?: ReactNode }) => (
    <header data-d="head"><h1>{p.title}</h1>{p.actions}</header>),
}));

afterEach(cleanup);

type Seat = "manager" | "agent" | "requester" | "it" | "read";
const PEOPLE = ["emp-011", "emp-012", "emp-013", "emp-014"].map((id, i) => ({
  id, name: { en: ["Aisha Demo", "Bilal Demo", "Chen Demo", "Dana Demo"][i]!,
    ar: ["عائشة", "بلال", "تشن", "دانة"][i]! } }));

let state: DeskState = DESK_INITIAL;
const acts: DeskAction[] = [];

const DRAFT: Article = { id: "art-d1", title: { en: "Draft on parking",
  ar: "مسودة" }, body: { en: "Park at the back.", ar: "" }, tags: ["car"],
audience: "staff", published: false, views: 0, helpful: 0, notHelpful: 0,
updatedOn: "2026-10-20" };
const CUST_DRAFT: Article = { ...DRAFT, id: "art-d2", audience: "customers",
  title: { en: "Draft for customers", ar: "" } };

function Harness(p: { seat: Seat; lang: "en" | "ar"; init?: DeskState;
  children: (desk: unknown) => ReactNode }) {
  const [st, setSt] = useState<DeskHost>({
    helpdesk: p.init ?? DESK_INITIAL,
    role: p.seat === "manager" ? "hr" : p.seat === "it" ? "it"
      : "employee",
    seatGrants: (p.seat === "agent" ? ["service_agent"] : []) as never,
    readOnly: p.seat === "read", nextTask: 1 });
  state = st.helpdesk;
  const { lang } = p;
  const d = st.helpdesk;
  const access = deskAccess(seatOfState(st));
  const w = world(d);
  const desk = {
    state: { helpdesk: d }, lang, say: sayIn(lang), me: "emp-011", access,
    w, now: nowOf("2026-10-27", d.clockOffset), settings: d.settings,
    canWork: mayWork(access), canManage: mayManage(access),
    isRequester: access === "requester", allowed: mayView(access),
    canOpen: (k: "customer" | "staff") => mayOpen(access, k),
    sees: (t: { kind: string }) => access === "it" ? t.kind === "staff"
      : access !== "requester",
    data: { people: { people: () => PEOPLE } },
    who: (id: string | null) => PEOPLE.find((x) => x.id === id)
      ?.name[lang] ?? "",
    day: (iso: string | null) => iso ?? "",
    queueName: (id: string) => queueOf(w, id)?.name[lang] ?? id,
    act: (a: DeskAction) => {
      acts.push(a);
      setSt((s) => reduceDesk(s, a));
    },
  };
  h.desk = desk;
  return <>{p.children(desk)}</>;
}

const show = (seat: Seat, ui: (d: never) => ReactNode,
  lang: "en" | "ar" = "en", init?: DeskState) => {
  acts.length = 0;
  return render(<LocaleProvider><Harness seat={seat} lang={lang}
    {...(init === undefined ? {} : { init })}>
    {(d) => ui(d as never)}</Harness></LocaleProvider>);
};

const withDrafts: DeskState = { ...DESK_INITIAL,
  articles: [DRAFT, CUST_DRAFT] };
const h1 = (name: string | RegExp) => screen.getByRole("heading",
  { level: 1, name });
const RAW = /\b(kb|vis|set|core)\.[a-z]/;

// jsdom has no modal dialog: stand in for it (as the decline sheet tests do).
HTMLDialogElement.prototype.showModal = function show() {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close = function close() {
  this.removeAttribute("open");
};

describe("help articles list", () => {
  it("shows a requester only published staff and both articles", () => {
    show("requester", (d) => <ArticleList desk={d} />, "en", withDrafts);
    expect(h1("Help articles")).toBeTruthy();
    expect(screen.getByText("Connect to the office VPN from home"))
      .toBeTruthy();
    expect(screen.queryByText("Reset your online banking password"))
      .toBeNull();
    expect(screen.queryByText("Draft on parking")).toBeNull();
    expect(screen.queryByText("Draft for customers")).toBeNull();
    expect(screen.queryByRole("link", { name: "New article" })).toBeNull();
    const opts = within(screen.getByLabelText("Who it is for"))
      .getAllByRole("option").map((o) => o.textContent);
    expect(opts).not.toContain("Customers");
  });

  it("shows an agent every published audience but no drafts", () => {
    show("agent", (d) => <ArticleList desk={d} />, "en", withDrafts);
    expect(screen.getByText("Reset your online banking password"))
      .toBeTruthy();
    expect(screen.getByText("Connect to the office VPN from home"))
      .toBeTruthy();
    expect(screen.queryByText("Draft on parking")).toBeNull();
    const link = screen.getByRole("link",
      { name: "Report a lost or stolen card" });
    expect(link.getAttribute("href")).toBe("#/helpdesk/articles/art-s2");
  });

  it("shows a manager the drafts, marked, and a new link", () => {
    show("manager", (d) => <ArticleList desk={d} />, "en", withDrafts);
    expect(screen.getByText("Draft on parking")).toBeTruthy();
    expect(screen.getAllByText("Draft")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "New article" })
      .getAttribute("href")).toBe("#/helpdesk/articles/new");
  });

  it("searches by title and filters by audience", () => {
    show("manager", (d) => <ArticleList desk={d} />);
    fireEvent.change(screen.getByLabelText("Search the articles"),
      { target: { value: "vpn" } });
    expect(screen.getByText("Connect to the office VPN from home"))
      .toBeTruthy();
    expect(screen.queryByText("Download an account statement")).toBeNull();
    fireEvent.change(screen.getByLabelText("Search the articles"),
      { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Who it is for"),
      { target: { value: "customers" } });
    expect(screen.getByText("Download an account statement")).toBeTruthy();
    expect(screen.queryByText("Connect to the office VPN from home"))
      .toBeNull();
    fireEvent.change(screen.getByLabelText("Search the articles"),
      { target: { value: "zzzz" } });
    expect(screen.getByText("No article matches.")).toBeTruthy();
  });

  it("searches in Arabic", () => {
    show("agent", (d) => <ArticleList desk={d} />, "ar");
    fireEvent.change(screen.getByLabelText("ابحث في المقالات"),
      { target: { value: "الشبكة" } });
    expect(screen.getByText("الاتصال بالشبكة الخاصة للمكتب من المنزل"))
      .toBeTruthy();
    expect(screen.queryByText("تنزيل كشف الحساب")).toBeNull();
  });
});

describe("help article page", () => {
  it("counts a helpful vote once and says thanks", () => {
    show("requester", (d) => <ArticlePage desk={d} id="art-s4" />);
    expect(h1("Connect to the office VPN from home")).toBeTruthy();
    expect(screen.getByText(/18 of 20 found it helpful/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Yes" }));
    expect(screen.getByText("Thank you. Your answer is recorded."))
      .toBeTruthy();
    expect(screen.queryByRole("button", { name: "Yes" })).toBeNull();
    expect(acts[0]).toMatchObject({ type: "hd-article-vote",
      id: "art-s4", helpful: true, by: "emp-011" });
    expect(screen.getByText(/19 of 21 found it helpful/)).toBeTruthy();
  });

  it("counts a not helpful vote", () => {
    show("agent", (d) => <ArticlePage desk={d} id="art-s4" />);
    fireEvent.click(screen.getByRole("button", { name: "No" }));
    expect(screen.getByText(/18 of 21 found it helpful/)).toBeTruthy();
  });

  it("does not open a draft or a customer article for a requester",
    () => {
      show("requester", (d) => <ArticlePage desk={d} id="art-d1" />, "en",
        withDrafts);
      expect(h1("This article is not available")).toBeTruthy();
      expect(screen.getByRole("link", { name: "Back to the articles" })
        .getAttribute("href")).toBe("#/helpdesk/articles");
      cleanup();
      show("requester", (d) => <ArticlePage desk={d} id="art-s1" />);
      expect(h1("This article is not available")).toBeTruthy();
    });

  it("lets a manager unpublish and publish", () => {
    show("manager", (d) => <ArticlePage desk={d} id="art-s4" />);
    expect(screen.getByRole("link", { name: "Edit" }).getAttribute("href"))
      .toBe("#/helpdesk/articles/art-s4/edit");
    fireEvent.click(screen.getByRole("button", { name: "Unpublish" }));
    expect(acts[0]).toMatchObject({ type: "hd-article-publish",
      id: "art-s4", published: false });
    expect(screen.getByText("Draft")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    expect(screen.queryByText("Draft")).toBeNull();
  });

  it("falls back to English when there is no Arabic text", () => {
    show("manager", (d) => <ArticlePage desk={d} id="art-d1" />, "ar",
      withDrafts);
    expect(screen.getByText("Park at the back.")).toBeTruthy();
    expect(screen.getByText(/ليس لهذه المقالة نص/)).toBeTruthy();
  });
});

describe("help article form", () => {
  it("refuses an empty form with both messages", () => {
    show("manager", (d) => <ArticleForm desk={d} />);
    fireEvent.click(screen.getByRole("button", { name: "Save as draft" }));
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("Write a title in English.");
    expect(alert.textContent).toContain("Write the text in English.");
    expect(acts).toHaveLength(0);
  });

  it("saves and publishes, then links to the article", () => {
    show("manager", (d) => <ArticleForm desk={d} />);
    fireEvent.change(screen.getByLabelText("Title (English)"),
      { target: { value: "Order a cheque book" } });
    fireEvent.change(screen.getByLabelText("Text (English)"),
      { target: { value: "Ask at your branch." } });
    fireEvent.change(screen.getByLabelText("Tags (separated by commas)"),
      { target: { value: "Cheque, Branch" } });
    fireEvent.change(screen.getByLabelText("Audience"),
      { target: { value: "customers" } });
    fireEvent.click(screen.getByRole("button",
      { name: "Save and publish" }));
    expect(screen.getByText("Saved and published.")).toBeTruthy();
    const a = state.articles[0]!;
    expect(a).toMatchObject({ id: "art-0001", published: true,
      audience: "customers", tags: ["cheque", "branch"] });
    expect(screen.getByRole("link", { name: "Open the article" })
      .getAttribute("href")).toBe("#/helpdesk/articles/art-0001");
  });

  it("saves as a draft and edits an existing article", () => {
    show("manager", (d) => <ArticleForm desk={d} id="art-s4" />);
    expect((screen.getByLabelText("Title (English)") as HTMLInputElement)
      .value).toBe("Connect to the office VPN from home");
    fireEvent.change(screen.getByLabelText("Title (English)"),
      { target: { value: "VPN from home" } });
    fireEvent.click(screen.getByRole("button", { name: "Save as draft" }));
    expect(state.articles[0]).toMatchObject({ id: "art-s4",
      published: false, helpful: 18 });
    expect(state.articles[0]!.title.en).toBe("VPN from home");
    expect(screen.getByText("Saved as a draft.")).toBeTruthy();
  });

  it("is closed to a non-manager", () => {
    show("agent", (d) => <ArticleForm desk={d} />);
    expect(h1("This article is not available")).toBeTruthy();
  });
});

describe("site visits", () => {
  const visit = () => state.visits[0]!;

  it("lists the visit with a real ticket link", () => {
    show("agent", (d) => <VisitList desk={d} />);
    expect(h1("Site visits")).toBeTruthy();
    expect(screen.getByText("Al Ain branch, back office")).toBeTruthy();
    expect(screen.getByRole("link", { name: "HD-0004" })
      .getAttribute("href")).toBe("#/helpdesk/tickets/tk-s4");
    expect(screen.getAllByText("Asked for")).toHaveLength(2);
    expect(screen.getByText(/field-service module can take the booking/))
      .toBeTruthy();
  });

  it("books with an assignee, then marks done", () => {
    show("agent", (d) => <VisitList desk={d} />);
    fireEvent.click(screen.getByRole("button",
      { name: "Book Al Ain branch, back office" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm booking" }));
    expect(screen.getByRole("alert").textContent).toBe(
      "Choose who goes first.");
    expect(acts).toHaveLength(0);
    fireEvent.change(screen.getByLabelText(
      "Who goes to Al Ain branch, back office"),
    { target: { value: "emp-013" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm booking" }));
    expect(visit()).toMatchObject({ state: "booked", assignee: "emp-013" });
    expect(screen.getAllByText("Booked")).toHaveLength(2);
    expect(screen.getByText("Goes: Chen Demo")).toBeTruthy();
    fireEvent.click(screen.getByRole("button",
      { name: "Mark done: Al Ain branch, back office" }));
    expect(visit()).toMatchObject({ state: "done", assignee: "emp-013" });
    expect(screen.queryByRole("button", { name: /^Book / })).toBeNull();
  });

  it("declines a visit", () => {
    show("manager", (d) => <VisitList desk={d} />);
    fireEvent.click(screen.getByRole("button",
      { name: "Decline Al Ain branch, back office" }));
    fireEvent.change(screen.getByLabelText("Reason"),
      { target: { value: "The branch is closed that day." } });
    fireEvent.click(screen.getByRole("button", { name: "Decline" }));
    expect(visit().state).toBe("declined");
    expect(screen.getAllByText("Declined")).toHaveLength(2);
  });

  it("filters by state", () => {
    show("agent", (d) => <VisitList desk={d} />);
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByText("No site visits to show.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Asked for" }));
    expect(screen.getByText("Al Ain branch, back office")).toBeTruthy();
  });

  it("shows the IT manager none, and a read seat no actions", () => {
    show("it", (d) => <VisitList desk={d} />);
    expect(h1("Site visits")).toBeTruthy();
    expect(screen.getByText(/Site visits belong to customer tickets/))
      .toBeTruthy();
    expect(screen.queryByText("Al Ain branch, back office")).toBeNull();
    cleanup();
    show("read", (d) => <VisitList desk={d} />);
    expect(screen.getByText("Al Ain branch, back office")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Book / })).toBeNull();
  });
});

const section = (name: RegExp) => within(
  screen.getByRole("heading", { level: 2, name }).closest("section")!);

/** The unit hint the SLA fields carry in their label. */
const E = " (for example 90m or 4h)";

describe("setup", () => {
  it("is closed to a seat that cannot manage", () => {
    show("agent", (d) => <SetupPage desk={d} />);
    expect(h1("The service desk is not open to this seat")).toBeTruthy();
    expect(screen.queryByText("Queues")).toBeNull();
  });

  it("shows the four sections with anchors and a real contents list",
    () => {
      show("manager", (d) => <SetupPage desk={d} />);
      expect(h1("Queues and SLA")).toBeTruthy();
      const toc = within(screen.getByRole("navigation",
        { name: "On this page" }));
      expect(toc.getAllByRole("link")).toHaveLength(4);
      for (const id of ["queues", "policies", "hours", "canned"]) {
        expect(document.getElementById(id)).toBeTruthy();
      }
      expect(screen.getByRole("button",
        { name: "How a new ticket finds its queue" })).toBeTruthy();
    });

  it("opens the routing explanation", () => {
    show("manager", (d) => <SetupPage desk={d} />);
    fireEvent.click(screen.getByRole("button",
      { name: "How a new ticket finds its queue" }));
    expect(screen.getAllByText(/routing keywords appear/).length)
      .toBeGreaterThan(0);
  });

  it("saves a queue edit", () => {
    show("manager", (d) => <SetupPage desk={d} />);
    const q = section(/^Queues$/);
    fireEvent.click(q.getByRole("button",
      { name: "Edit the queue Customer service" }));
    fireEvent.change(q.getByLabelText("Name (English)"),
      { target: { value: "Customer care" } });
    fireEvent.change(q.getByLabelText(/^Routing keywords/),
      { target: { value: "Statement, CARD , fee" } });
    fireEvent.change(q.getByLabelText("Assignment"),
      { target: { value: "least-loaded" } });
    fireEvent.click(q.getByRole("button", { name: "Save queue" }));
    expect(state.queues[0]).toMatchObject({ id: "q-s1", auto:
      "least-loaded", keywords: ["statement", "card", "fee"],
    lead: "emp-011" });
    expect(state.queues[0]!.name.en).toBe("Customer care");
    expect(q.getByText("Customer care")).toBeTruthy();
    expect(q.queryByRole("button", { name: "Save queue" })).toBeNull();
  });

  it("refuses a lead who is not a member", () => {
    show("manager", (d) => <SetupPage desk={d} />);
    const q = section(/^Queues$/);
    fireEvent.click(q.getByRole("button",
      { name: "Edit the queue Customer service" }));
    fireEvent.click(q.getByRole("checkbox", { name: "Aisha Demo" }));
    expect(q.getByRole("alert").textContent).toContain(
      "The lead must be one of the members.");
    const save = q.getByRole("button", { name: "Save queue" });
    expect((save as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(save);
    expect(acts).toHaveLength(0);
    expect(state.queues).toHaveLength(0);
  });

  it("adds a new queue", () => {
    show("manager", (d) => <SetupPage desk={d} />);
    const q = section(/^Queues$/);
    fireEvent.click(q.getByRole("button", { name: "Add a queue" }));
    expect((q.getByRole("button",
      { name: "Save queue" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(q.getByLabelText("Name (English)"),
      { target: { value: "Card disputes" } });
    fireEvent.click(q.getByRole("checkbox", { name: "Bilal Demo" }));
    fireEvent.change(q.getByLabelText("Lead"),
      { target: { value: "emp-012" } });
    fireEvent.change(q.getByLabelText(/^Routing keywords/),
      { target: { value: "Dispute, chargeback" } });
    fireEvent.click(q.getByRole("button", { name: "Save queue" }));
    expect(state.queues[0]).toMatchObject({ id: "q-0001",
      kind: "customer", members: ["emp-012"], lead: "emp-012",
      policyId: "sla-s1", keywords: ["dispute", "chargeback"] });
    expect(q.getByText("Card disputes")).toBeTruthy();
  });

  it("saves a policy edit and shows the new target", () => {
    show("manager", (d) => <SetupPage desk={d} />);
    const p = section(/^SLA policies$/);
    fireEvent.click(p.getByRole("button",
      { name: "Edit the policy Standard (working hours)" }));
    fireEvent.change(p.getByLabelText(`Normal: first response${E}`),
      { target: { value: "3h 20m" } });
    fireEvent.click(p.getByRole("button", { name: "Save policy" }));
    expect(state.policies[0]!.targets.normal).toEqual({ firstMin: 200,
      resolveMin: 960 });
    expect(p.getAllByText("3 h 20 min").length).toBeGreaterThan(0);
  });

  it("refuses a resolution below the first response", () => {
    show("manager", (d) => <SetupPage desk={d} />);
    const p = section(/^SLA policies$/);
    fireEvent.click(p.getByRole("button",
      { name: "Edit the policy Standard (working hours)" }));
    fireEvent.change(p.getByLabelText(`High: resolution${E}`),
      { target: { value: "30" } });
    expect(p.getByRole("alert").textContent).toContain(
      "High: the resolution must be at least the first response.");
    fireEvent.click(p.getByRole("button", { name: "Save policy" }));
    expect(acts).toHaveLength(0);
    fireEvent.change(p.getByLabelText(`High: resolution${E}`),
      { target: { value: "abc" } });
    expect(p.getByRole("alert").textContent).toContain(
      "High: use a length of time");
  });

  it("adds a policy", () => {
    show("manager", (d) => <SetupPage desk={d} />);
    const p = section(/^SLA policies$/);
    fireEvent.click(p.getByRole("button", { name: "Add a policy" }));
    fireEvent.change(p.getByLabelText("Name (English)"),
      { target: { value: "Gold" } });
    fireEvent.change(p.getByLabelText("Calendar"),
      { target: { value: "always" } });
    fireEvent.click(p.getByRole("button", { name: "Save policy" }));
    expect(state.policies[0]).toMatchObject({ id: "sla-0001",
      calendar: "always" });
  });

  it("saves the working hours and shows what they mean", () => {
    show("manager", (d) => <SetupPage desk={d} />);
    const hrs = section(/^Working hours$/);
    expect(hrs.getByText(/about 1.8 working days/)).toBeTruthy();
    fireEvent.click(hrs.getByRole("checkbox", { name: "Sunday" }));
    fireEvent.change(hrs.getByLabelText("Ends at"),
      { target: { value: "16:00" } });
    fireEvent.change(hrs.getByLabelText(/^Warn at/),
      { target: { value: "80" } });
    expect(hrs.getByText(/about 2 working days/)).toBeTruthy();
    fireEvent.click(hrs.getByRole("button",
      { name: "Save working hours" }));
    expect(state.settings).toEqual({ workDays: [0, 1, 2, 3, 4, 5],
      startMin: 480, endMin: 960, warnPct: 80 });
  });

  it("refuses an end before the start", () => {
    show("manager", (d) => <SetupPage desk={d} />);
    const hrs = section(/^Working hours$/);
    fireEvent.change(hrs.getByLabelText("Ends at"),
      { target: { value: "07:00" } });
    expect(hrs.getByRole("alert").textContent).toContain(
      "The end must be after the start.");
    expect((hrs.getByRole("button", { name: "Save working hours" }) as
      HTMLButtonElement).disabled).toBe(true);
  });

  it("adds, edits and removes a canned reply", () => {
    show("manager", (d) => <SetupPage desk={d} />);
    const c = section(/^Canned replies$/);
    fireEvent.click(c.getByRole("button", { name: "Add a reply" }));
    fireEvent.change(c.getByLabelText("Title (English)"),
      { target: { value: "Thanks" } });
    fireEvent.change(c.getByLabelText("Text (English)"),
      { target: { value: "Thank you for waiting." } });
    fireEvent.change(c.getByLabelText("Applies to"),
      { target: { value: "q-s2" } });
    fireEvent.click(c.getByRole("button", { name: "Save reply" }));
    expect(state.canned[0]).toMatchObject({ id: "can-0001",
      queueId: "q-s2" });
    fireEvent.click(c.getByRole("button",
      { name: "Edit the reply Thanks" }));
    fireEvent.change(c.getByLabelText("Title (English)"),
      { target: { value: "Many thanks" } });
    fireEvent.click(c.getByRole("button", { name: "Save reply" }));
    expect(state.canned[0]!.title.en).toBe("Many thanks");
    expect(c.getByText("Digital banking support")).toBeTruthy();
    fireEvent.click(c.getByRole("button",
      { name: "Remove the reply Many thanks" }));
    expect(c.queryByText("Many thanks")).toBeNull();
    expect(c.getByText("We are looking into it")).toBeTruthy();
  });

  it("refuses a canned reply with no text", () => {
    show("manager", (d) => <SetupPage desk={d} />);
    const c = section(/^Canned replies$/);
    fireEvent.click(c.getByRole("button", { name: "Add a reply" }));
    expect(c.getByRole("alert").textContent).toContain(
      "Write the text in English.");
    expect((c.getByRole("button", { name: "Save reply" }) as
      HTMLButtonElement).disabled).toBe(true);
  });
});

describe("Arabic", () => {
  const noRaw = (): void => {
    expect(document.body.textContent).not.toMatch(RAW);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  };

  it("draws every screen without a raw key", () => {
    const screens: [Seat, (d: never) => ReactNode][] = [
      ["manager", (d) => <ArticleList desk={d} />],
      ["manager", (d) => <ArticlePage desk={d} id="art-d1" />],
      ["manager", (d) => <ArticleForm desk={d} />],
      ["requester", (d) => <ArticlePage desk={d} id="art-d1" />],
      ["agent", (d) => <VisitList desk={d} />],
      ["it", (d) => <VisitList desk={d} />],
      ["manager", (d) => <SetupPage desk={d} />],
      ["agent", (d) => <SetupPage desk={d} />]];
    for (const [seat, ui] of screens) {
      show(seat, ui, "ar", withDrafts);
      noRaw();
      cleanup();
    }
  });

  it("draws the editors and errors in Arabic", () => {
    show("manager", (d) => <SetupPage desk={d} />, "ar");
    fireEvent.click(screen.getByRole("button", { name: "إضافة رد" }));
    fireEvent.click(screen.getByRole("button", { name: "إضافة طابور" }));
    fireEvent.click(screen.getByRole("button", { name: "إضافة سياسة" }));
    noRaw();
    expect(screen.getAllByRole("alert").length).toBeGreaterThan(0);
  });

  it("books in Arabic", () => {
    show("agent", (d) => <VisitList desk={d} />, "ar");
    fireEvent.click(screen.getByRole("button", { name: /^حجز / }));
    noRaw();
    fireEvent.click(screen.getByRole("button", { name: "تأكيد الحجز" }));
    expect(screen.getByRole("alert").textContent).toBe(
      "اختر من يذهب أولاً.");
  });
});
