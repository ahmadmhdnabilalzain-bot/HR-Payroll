import { resolveSector } from "@payroll/tenant";
import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { Intake } from "../../src/helpdesk/Intake";
import { MyForm, MyPage, MyRequests } from "../../src/helpdesk/My";
import { sortTickets, TicketList } from "../../src/helpdesk/Tickets";
import { TicketPage } from "../../src/helpdesk/TicketPage";
import { useDesk, type Desk } from "../../src/helpdesk/useDesk";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { setTenantConfig } from "../../src/tenant/tenant";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();

type SeatName = "hr" | "agent" | "it" | "read" | "requester" | "owner";
const SEATS: Record<SeatName, { role: Role; me: string | null;
  grants: string[]; ro: boolean }> = {
  hr: { role: "hr", me: null, grants: [], ro: false },
  agent: { role: "employee", me: "emp-011", grants: ["service_agent"],
    ro: false },
  it: { role: "it", me: null, grants: [], ro: false },
  read: { role: "employee", me: "emp-020", grants: [], ro: true },
  requester: { role: "employee", me: "emp-013", grants: [], ro: false },
  owner: { role: "employee", me: "emp-015", grants: [], ro: false },
};

type Pre = unknown[];
let last: Desk | undefined;

function Boot(p: { seat: SeatName; lang: "en" | "ar"; pre?: Pre;
  children: ReactNode }) {
  const { dispatch } = useDemo();
  const { setLang } = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const x = SEATS[p.seat];
    setLang(p.lang);
    dispatch({ type: "sign-in", role: "hr", meId: null, grants: [],
      readOnly: false } as never);
    for (const a of p.pre ?? []) dispatch(a as never);
    dispatch({ type: "sign-in", role: x.role, meId: x.me,
      grants: x.grants as never, readOnly: x.ro } as never);
    setReady(true);
  }, [dispatch, setLang, p.seat, p.lang]);
  return ready ? <>{p.children}</> : null;
}

function Scr(p: { pick: (d: Desk) => ReactNode }) {
  const desk = useDesk();
  last = desk;
  return <>{p.pick(desk)}</>;
}

function show(seat: SeatName, lang: "en" | "ar",
  pick: (d: Desk) => ReactNode, pre?: Pre) {
  setTenantConfig(resolveSector("bank", { modules: { helpdesk: {
    enabled: true, flags: {}, settings: {} } } }));
  return render(
    <LocaleProvider>
      <DemoProvider source={buildDemoSource()}>
        <ToastProvider>
          <Boot seat={seat} lang={lang} {...(pre ? { pre } : {})}>
            <Scr pick={pick} /></Boot>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

afterEach(() => {
  cleanup();
  setTenantConfig(null);
  last = undefined;
});

const LEAK = /\b(tk|my|intake|core)\.[a-z]/;
const ticket = (id: string) => last!.w.tickets.find((t) => t.id === id)!;
const btn = (name: string | RegExp) => screen.getByRole("button", { name });
const refs = (c: HTMLElement): string[] => [...c.querySelectorAll(
  "tbody tr td:first-child a")].map((a) => a.textContent ?? "");

describe("the ticket list", () => {
  it("lists what the seat sees, worst first, with real links",
    async () => {
      const { container } = show("hr", "en", (d) => <TicketList desk={d} />);
      await screen.findByRole("heading", { level: 1, name: "Tickets" });
      const got = refs(container);
      expect(got.length).toBe(17);
      expect(got).toEqual(sortTickets(last!, last!.w.tickets)
        .map((t) => t.ref));
      expect(last!.clocks(sortTickets(last!, last!.w.tickets)[0]!).badge)
        .toBe("breached");
      for (const a of container.querySelectorAll("tbody a")) {
        expect(a.getAttribute("href")).toMatch(/^#\/helpdesk\/tickets\/tk-/);
      }
      expect(screen.getByText(/Demo time:/)).toBeTruthy();
      expect(container.querySelectorAll("a:not([href])").length).toBe(0);
    });

  it("filters by queue, status, priority, owner and past the limit",
    async () => {
      const { container } = show("hr", "en", (d) => <TicketList desk={d} />);
      await screen.findByRole("heading", { level: 1 });
      fireEvent.click(btn("IT help"));
      expect(refs(container).sort()).toEqual(["HD-0009", "HD-0010",
        "HD-0013", "HD-0017"]);
      fireEvent.click(btn("All"));
      fireEvent.change(screen.getByLabelText(/^Status/),
        { target: { value: "closed" } });
      expect(refs(container).length).toBe(4);
      fireEvent.change(screen.getByLabelText(/^Status/),
        { target: { value: "" } });
      fireEvent.change(screen.getByLabelText(/^Priority/),
        { target: { value: "urgent" } });
      expect(refs(container).sort()).toEqual(["HD-0002", "HD-0015"]);
      fireEvent.change(screen.getByLabelText(/^Priority/),
        { target: { value: "" } });
      fireEvent.change(screen.getByLabelText(/^Given to/),
        { target: { value: "none" } });
      expect(refs(container).includes("HD-0001")).toBe(true);
      expect(refs(container).includes("HD-0003")).toBe(false);
      fireEvent.change(screen.getByLabelText(/^Given to/),
        { target: { value: "" } });
      fireEvent.click(btn("Past the limit"));
      const rows = container.querySelectorAll("tbody tr");
      expect(rows.length).toBeGreaterThan(0);
      for (const r of rows) {
        expect(r.textContent).toContain("Past the limit");
      }
    });

  it("shows an empty state when nothing matches", async () => {
    const { container } = show("hr", "en", (d) => <TicketList desk={d} />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(btn("IT help"));
    fireEvent.change(screen.getByLabelText(/^Status/),
      { target: { value: "closed" } });
    expect(await screen.findByText(/No tickets match/)).toBeTruthy();
    expect(container.querySelector("table")).toBeNull();
  });

  it("the IT seat sees staff tickets only", async () => {
    const { container } = show("it", "en", (d) => <TicketList desk={d} />);
    await screen.findByRole("heading", { level: 1 });
    const got = refs(container);
    expect(got.length).toBe(6);
    expect(got.includes("HD-0001")).toBe(false);
    expect(screen.queryByRole("button", { name: "Customer service" }))
      .toBeNull();
  });
});

describe("the ticket page", () => {
  it("shows the thread, labels notes and the two explainable clocks",
    async () => {
      const { container } = show("hr", "en", (d) => (
        <TicketPage desk={d} id="tk-s3" />));
      await screen.findByRole("heading", { level: 1,
        name: /HD-0003/ });
      expect(container.querySelectorAll("h1").length).toBe(1);
      const note = container.querySelector("[data-kind='note']")!;
      expect(note.textContent).toContain("Internal note");
      expect(note.textContent).toContain("terminal id");
      expect(container.querySelector("[data-kind='reply']")!.textContent)
        .toContain("Reply to the requester");
      expect(container.querySelector("[data-kind='customer']")).not.toBeNull();
      expect(container.querySelector("[data-explain-src='hd-sla-tk-s3-first']"))
        .not.toBeNull();
      expect(container.querySelector(
        "[data-explain-src='hd-sla-tk-s3-resolve']")).not.toBeNull();
      expect(container.querySelector("[data-explain-src='hd-route-tk-s3']"))
        .not.toBeNull();
    });

  it("a missing or hidden ticket shows a page with a way back",
    async () => {
      const { container } = show("it", "en", (d) => (
        <TicketPage desk={d} id="tk-s1" />));
      await screen.findByRole("heading", { level: 1,
        name: "This ticket is not available" });
      expect(container.querySelector("a[href='#/helpdesk/tickets']"))
        .not.toBeNull();
      expect(container.textContent).not.toContain("Statement for");
    });

  it("a canned reply fills the text and a reply sets first response",
    async () => {
      show("hr", "en", (d) => <TicketPage desk={d} id="tk-s1" />);
      await screen.findByRole("heading", { level: 1 });
      expect(ticket("tk-s1").firstResponseAt).toBeNull();
      fireEvent.change(screen.getByLabelText(/^Canned reply/),
        { target: { value: "can-s1" } });
      const box = screen.getByLabelText(/^Your reply/) as HTMLTextAreaElement;
      expect(box.value).toContain("Thank you for getting in touch");
      expect(screen.getByText(/sends nothing to the requester/)).toBeTruthy();
      fireEvent.click(btn("Send and wait for the customer"));
      const t = ticket("tk-s1");
      expect(t.firstResponseAt).toBe(last!.now);
      expect(t.status).toBe("pending");
      expect(last!.w.messages.some((m) => m.ticketId === "tk-s1" &&
        m.kind === "reply" && m.cannedId === "can-s1")).toBe(true);
    });

  it("will not send an empty reply", async () => {
    show("hr", "en", (d) => <TicketPage desk={d} id="tk-s1" />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(btn("Send and keep open"));
    expect(await screen.findByText("Write a reply first.")).toBeTruthy();
    expect(ticket("tk-s1").firstResponseAt).toBeNull();
  });

  it("saves an internal note", async () => {
    const { container } = show("hr", "en", (d) => (
      <TicketPage desk={d} id="tk-s1" />));
    await screen.findByRole("heading", { level: 1 });
    fireEvent.change(screen.getByLabelText(/^Internal note \(/),
      { target: { value: "Check the archive" } });
    fireEvent.click(btn("Save the note"));
    await screen.findByText(/The requester never sees it/);
    expect(container.querySelector("[data-kind='note']")!.textContent)
      .toContain("Check the archive");
  });

  it("moves through the allowed statuses to closed", async () => {
    show("hr", "en", (d) => <TicketPage desk={d} id="tk-s1" />);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("button", { name: "Close the ticket" }))
      .toBeNull();
    fireEvent.click(btn("Mark resolved"));
    expect(ticket("tk-s1").status).toBe("resolved");
    fireEvent.click(btn("Close the ticket"));
    expect(ticket("tk-s1").status).toBe("closed");
    expect(ticket("tk-s1").survey).not.toBeNull();
  });

  it("assigns, takes it, and takes it off its owner", async () => {
    show("hr", "en", (d) => <TicketPage desk={d} id="tk-s1" />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.change(screen.getByLabelText(/^Give it to/),
      { target: { value: "emp-012" } });
    expect(ticket("tk-s1").assignee).toBe("emp-012");
    expect(ticket("tk-s1").status).toBe("open");
    fireEvent.click(btn("Take it"));
    expect(ticket("tk-s1").assignee).toBe(last!.me);
    fireEvent.click(btn("Take it off its owner"));
    expect(ticket("tk-s1").assignee).toBeNull();
  });

  it("moves queue (same kind) and changes priority", async () => {
    show("hr", "en", (d) => <TicketPage desk={d} id="tk-s1" />);
    await screen.findByRole("heading", { level: 1 });
    const q = screen.getByLabelText(/^Move to another queue/);
    expect(within(q).queryByText("IT help")).toBeNull();
    fireEvent.change(q, { target: { value: "q-s2" } });
    expect(ticket("tk-s1").queueId).toBe("q-s2");
    fireEvent.change(screen.getByLabelText(/^Priority/),
      { target: { value: "high" } });
    expect(ticket("tk-s1").priority).toBe("high");
  });

  it("escalating needs a reason", async () => {
    show("hr", "en", (d) => <TicketPage desk={d} id="tk-s1" />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(btn("Escalate"));
    expect(await screen.findByText("Give a reason before escalating."))
      .toBeTruthy();
    expect(ticket("tk-s1").escalatedTo).toBeNull();
    fireEvent.change(screen.getByLabelText(/^Why \(required\)/),
      { target: { value: "Customer is waiting on the branch" } });
    fireEvent.click(btn("Escalate"));
    expect(ticket("tk-s1").escalatedTo).not.toBeNull();
    expect(ticket("tk-s1").escalationReason).toContain("branch");
  });

  it("makes a task once, and it reaches the task list", async () => {
    show("hr", "en", (d) => <TicketPage desk={d} id="tk-s1" />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(btn("Make a task"));
    expect(await screen.findByText(
      "Give the task a title, a person and a due date.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Task title/),
      { target: { value: "Find the statement" } });
    fireEvent.click(btn("Make a task"));
    await screen.findByText("Task made");
    expect(last!.state.tasksMade.some((m) =>
      m.title === "HD-0001: Find the statement")).toBe(true);
    expect(screen.queryByRole("button", { name: "Make a task" })).toBeNull();
    expect(last!.state.tasksMade.length).toBe(1);
  });

  it("asks for a site visit and links to the visits", async () => {
    const { container } = show("hr", "en", (d) => (
      <TicketPage desk={d} id="tk-s1" />));
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(btn("Ask for a site visit"));
    expect(await screen.findByText("Name the site.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Site/),
      { target: { value: "Main branch" } });
    fireEvent.click(btn("Ask for a site visit"));
    await screen.findByText(/Site visit asked for. Now: Asked for/);
    expect(ticket("tk-s1").visitId).not.toBeNull();
    expect(container.querySelector("a[href='#/helpdesk/visits']"))
      .not.toBeNull();
  });

  it("no visit request on a staff ticket", async () => {
    show("hr", "en", (d) => <TicketPage desk={d} id="tk-s9" />);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("button", { name: "Ask for a site visit" }))
      .toBeNull();
    expect(screen.getByRole("button", { name: "Make a task" })).toBeTruthy();
  });

  it("records a customer message that reopens a waiting ticket",
    async () => {
      show("hr", "en", (d) => <TicketPage desk={d} id="tk-s4" />);
      await screen.findByRole("heading", { level: 1 });
      expect(ticket("tk-s4").status).toBe("pending");
      fireEvent.change(screen.getByLabelText(/^What the customer wrote/),
        { target: { value: "It is fixed at our end" } });
      fireEvent.click(btn("Record the message"));
      expect(ticket("tk-s4").status).toBe("open");
    });

  it("suggests the statement article with its why", async () => {
    const { container } = show("hr", "en", (d) => (
      <TicketPage desk={d} id="tk-s1" />));
    await screen.findByRole("heading", { level: 1 });
    const a = container.querySelector("a[href='#/helpdesk/articles/art-s3']");
    expect(a?.textContent).toBe("Download an account statement");
    fireEvent.click(screen.getAllByRole("button",
      { name: /Why this article/ })[0]!);
    expect((await screen.findAllByText(/statement/i)).length)
      .toBeGreaterThan(1);
  });

  it("records the satisfaction answer once", async () => {
    show("hr", "en", (d) => <TicketPage desk={d} id="tk-s12" />);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getByRole("heading", { name:
      "Record the customer's answer (Demo form)" })).toBeTruthy();
    fireEvent.click(btn("Record the answer"));
    expect(await screen.findByText("Choose a score from 1 to 5.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "4" }));
    fireEvent.click(btn("Record the answer"));
    await screen.findByText("Score: 4 of 5");
    expect(ticket("tk-s12").survey?.score).toBe(4);
  });

  it("shows an answered satisfaction score and comment", async () => {
    show("hr", "en", (d) => <TicketPage desk={d} id="tk-s6" />);
    await screen.findByText("Score: 5 of 5");
    expect(screen.getByText("Quick and clear.")).toBeTruthy();
  });

  it("explains the queue and priority the rules chose", async () => {
    show("hr", "en", (d) => <TicketPage desk={d} id="tk-s2" />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(screen.getByRole("button", {
      name: /Why this queue and priority/ }));
    expect((await screen.findAllByText(/login/)).length).toBeGreaterThan(0);
  });

  it("a read-only seat sees everything and has no action controls",
    async () => {
      const { container } = show("read", "en", (d) => (
        <TicketPage desk={d} id="tk-s3" />));
      await screen.findByRole("heading", { level: 1, name: /HD-0003/ });
      for (const n of [/^Send/, /^Escalate/, /^Take it/, /^Make a task/,
        /^Ask for a site/, /^Save the note/, /^Record/, /^Mark /, /^Close/,
        /^Move on/]) {
        expect(screen.queryByRole("button", { name: n })).toBeNull();
      }
      expect(container.querySelector("textarea, select, input")).toBeNull();
      expect(container.querySelector("[data-kind='note']")).not.toBeNull();
    });
});

const NEW: Pre = [{ type: "hd-ticket-note", id: "tk-s9",
  text: "SECRET NOTE", by: "emp-016", at: 0 }];

describe("intake", () => {
  it("adds a ticket by hand with a live preview and a link", async () => {
    const { container } = show("hr", "en", (d) => <Intake desk={d} />);
    await screen.findByRole("heading", { level: 1, name: "Add a ticket" });
    fireEvent.click(btn("Add the ticket"));
    expect(await screen.findByText(
      "Give the ticket a subject and a message.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Subject/),
      { target: { value: "Cannot see my statement" } });
    fireEvent.change(screen.getByLabelText(/^Message/),
      { target: { value: "The statement is missing, urgent" } });
    expect(screen.getByText(/Priority: Urgent \(the word "urgent"\)/))
      .toBeTruthy();
    expect(screen.getByText(/Queue: Customer service/)).toBeTruthy();
    expect(container.querySelector("a[href='#/helpdesk/articles/art-s3']"))
      .not.toBeNull();
    const before = last!.state.helpdesk.tickets.length;
    fireEvent.click(btn("Add the ticket"));
    await screen.findByText("Ticket added:");
    expect(last!.state.helpdesk.tickets.length).toBe(before + 1);
    const t = last!.state.helpdesk.tickets.at(-1)!;
    expect(t.channel).toBe("manual");
    expect(t.priority).toBe("urgent");
    expect(container.querySelector(`a[href='#/helpdesk/tickets/${t.id}']`))
      .not.toBeNull();
  });

  it("the web form is a labelled demo form", async () => {
    show("hr", "en", (d) => <Intake desk={d} />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(btn("Web form (Demo form)"));
    expect(screen.getByText(/Demo form: nothing is published/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^Subject/),
      { target: { value: "Wire transfer limit" } });
    fireEvent.change(screen.getByLabelText(/^Message/),
      { target: { value: "How do I raise it" } });
    fireEvent.click(btn("Send the form"));
    await screen.findByText("Ticket added:");
    expect(last!.state.helpdesk.tickets.at(-1)!.channel).toBe("web");
  });

  it("an e-mail with a reference joins the ticket", async () => {
    show("hr", "en", (d) => <Intake desk={d} />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(btn("E-mail in (Demo channel)"));
    fireEvent.change(screen.getByLabelText(/^From \(address\)/),
      { target: { value: "omar@dune-logistics.example" } });
    fireEvent.change(screen.getByLabelText(/^Subject/),
      { target: { value: "Re: [HD-0003] Card declined abroad" } });
    fireEvent.change(screen.getByLabelText(/^Message pasted/),
      { target: { value: "The terminal id is 4411" } });
    expect(screen.getByText("This is a reply: it joins HD-0003.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", {
      name: /How the desk reads this e-mail/ }));
    expect((await screen.findAllByText(/automatic replies/i)).length)
      .toBeGreaterThan(0);
    const n = last!.state.helpdesk.tickets.length;
    const m = last!.w.messages.filter((x) => x.ticketId === "tk-s3").length;
    fireEvent.click(btn("Read the e-mail"));
    await screen.findByText("The e-mail joined the ticket:");
    expect(last!.w.messages.filter((x) => x.ticketId === "tk-s3").length)
      .toBe(m + 1);
    expect(last!.state.helpdesk.tickets.length).toBe(n === 0 ? 1 : n);
  });

  it("an automatic reply is ignored and no ticket is made", async () => {
    show("hr", "en", (d) => <Intake desk={d} />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(btn("E-mail in (Demo channel)"));
    fireEvent.change(screen.getByLabelText(/^From \(address\)/),
      { target: { value: "robot@example.test" } });
    fireEvent.change(screen.getByLabelText(/^Subject/),
      { target: { value: "Automatic reply: out of office" } });
    fireEvent.change(screen.getByLabelText(/^Message pasted/),
      { target: { value: "I am away" } });
    fireEvent.click(btn("Read the e-mail"));
    expect((await screen.findAllByText(/Nothing was added/)).length)
      .toBe(1);
    expect(last!.state.helpdesk.tickets.length).toBe(0);
  });

  it("a new e-mail makes a ticket the rules route", async () => {
    show("hr", "en", (d) => <Intake desk={d} />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(btn("E-mail in (Demo channel)"));
    fireEvent.change(screen.getByLabelText(/^From \(address\)/),
      { target: { value: "new@example.test" } });
    fireEvent.change(screen.getByLabelText(/^Subject/),
      { target: { value: "Online banking login locked" } });
    fireEvent.change(screen.getByLabelText(/^Message pasted/),
      { target: { value: "Please help" } });
    expect(screen.getByText(/Queue: Digital banking support/)).toBeTruthy();
    fireEvent.click(btn("Read the e-mail"));
    await screen.findByText("Ticket added:");
    const t = last!.state.helpdesk.tickets.at(-1)!;
    expect(t.queueId).toBe("q-s2");
    expect(t.channel).toBe("email");
  });

  it("the IT seat enters staff tickets by hand only", async () => {
    show("it", "en", (d) => <Intake desk={d} />);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("button", { name: /E-mail in/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Web form/ })).toBeNull();
    expect(screen.queryByLabelText(/^Kind/)).toBeNull();
    expect(screen.getByText(/Queue: IT help/)).toBeTruthy();
  });
});

describe("my requests", () => {
  it("lists only the requester's own requests, with links", async () => {
    const { container } = show("requester", "en", (d) => (
      <MyRequests desk={d} />));
    await screen.findByRole("heading", { level: 1, name: "My requests" });
    const links = [...container.querySelectorAll("a[href*='/my/tk-']")];
    expect(links.map((a) => a.getAttribute("href")))
      .toEqual(["#/helpdesk/my/tk-s9"]);
    expect(container.textContent).not.toContain("HD-0010");
    expect(container.querySelector("a[href='#/helpdesk/my/new']"))
      .not.toBeNull();
  });

  it("every seat has the page, a read-only seat too", async () => {
    show("read", "en", (d) => <MyRequests desk={d} />);
    await screen.findByRole("heading", { level: 1, name: "My requests" });
    expect(screen.getByText("You have not asked for anything yet."))
      .toBeTruthy();
    expect(screen.queryByRole("link", { name: "Ask for help" })).toBeNull();
  });

  it("asks for help and links to the new request", async () => {
    const { container } = show("requester", "en", (d) => <MyForm desk={d} />);
    await screen.findByRole("heading", { level: 1, name: "Ask for help" });
    fireEvent.click(btn("Send the request"));
    expect(await screen.findByText("Give a subject and some details."))
      .toBeTruthy();
    fireEvent.change(screen.getByLabelText(/^What is it about/),
      { target: { value: "VPN will not connect from home" } });
    fireEvent.change(screen.getByLabelText(/^Details/),
      { target: { value: "I cannot connect" } });
    expect(container.textContent).toContain("Suggested articles");
    fireEvent.click(btn("Send the request"));
    await screen.findByText("Request recorded:");
    const t = last!.state.helpdesk.tickets.at(-1)!;
    expect(t.kind).toBe("staff");
    expect(t.channel).toBe("staff");
    expect(t.employeeId).toBe("emp-013");
    expect(t.queueId).toBe("q-s3");
    expect(t.subject).toContain("VPN");
    expect(container.querySelector(`a[href='#/helpdesk/my/${t.id}']`))
      .not.toBeNull();
  });

  it("the requester's page shows no internal notes and can reply",
    async () => {
      const { container } = show("requester", "en", (d) => (
        <MyPage desk={d} id="tk-s9" />), NEW);
      await screen.findByRole("heading", { level: 1, name: /HD-0009/ });
      expect(last!.w.messages.some((m) => m.text === "SECRET NOTE")).toBe(true);
      expect(container.textContent).not.toContain("SECRET NOTE");
      expect(container.textContent).not.toContain("Internal note");
      expect(container.textContent).not.toMatch(/service limit|Past the/i);
      fireEvent.change(screen.getByLabelText(/^Your message/),
        { target: { value: "It also flickers on battery" } });
      fireEvent.click(btn("Send to the desk"));
      await screen.findByText("Your message was added to the request.");
      expect(container.textContent).toContain("It also flickers on battery");
    });

  it("another person's ticket is not available", async () => {
    const { container } = show("requester", "en", (d) => (
      <MyPage desk={d} id="tk-s10" />));
    await screen.findByRole("heading", { level: 1,
      name: "This ticket is not available" });
    expect(container.textContent).not.toContain("VPN does not connect");
    expect(container.querySelector("a[href='#/helpdesk/my']")).not.toBeNull();
  });

  it("a customer ticket is not available either", async () => {
    show("requester", "en", (d) => <MyPage desk={d} id="tk-s1" />);
    await screen.findByRole("heading", { level: 1,
      name: "This ticket is not available" });
  });

  it("the requester gives their own satisfaction answer", async () => {
    show("owner", "en", (d) => <MyPage desk={d} id="tk-s12" />);
    await screen.findByRole("heading", { name: "How did we do?" });
    fireEvent.click(screen.getByRole("button", { name: "5" }));
    fireEvent.click(btn("Record the answer"));
    await screen.findByText("Score: 5 of 5");
    expect(ticket("tk-s12").survey?.by).toBe("emp-015");
  });

  it("someone else's closed request has no survey form", async () => {
    show("requester", "en", (d) => <MyPage desk={d} id="tk-s12" />);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("button", { name: "Record the answer" }))
      .toBeNull();
  });
});

describe("Arabic render has no raw keys", () => {
  const screens: [string, (d: Desk) => ReactNode, SeatName][] = [
    ["list", (d) => <TicketList desk={d} />, "hr"],
    ["ticket", (d) => <TicketPage desk={d} id="tk-s3" />, "hr"],
    ["closed ticket", (d) => <TicketPage desk={d} id="tk-s12" />, "hr"],
    ["not found", (d) => <TicketPage desk={d} id="nope" />, "hr"],
    ["intake", (d) => <Intake desk={d} />, "hr"],
    ["my list", (d) => <MyRequests desk={d} />, "requester"],
    ["my form", (d) => <MyForm desk={d} />, "requester"],
    ["my page", (d) => <MyPage desk={d} id="tk-s9" />, "requester"],
  ];
  for (const [name, pick, seat] of screens) {
    it(`${name} in Arabic`, async () => {
      const { container } = show(seat, "ar", pick);
      await screen.findByRole("heading", { level: 1 });
      const text = container.textContent ?? "";
      expect(LEAK.test(text)).toBe(false);
      expect(text).toMatch(/[؀-ۿ]/);
      expect(container.querySelectorAll("h1").length).toBe(1);
    });
  }

  it("every intake mode in Arabic", async () => {
    const { container } = show("hr", "ar", (d) => <Intake desk={d} />);
    await screen.findByRole("heading", { level: 1 });
    for (const b of container.querySelectorAll("ul button")) {
      fireEvent.click(b);
      expect(LEAK.test(container.textContent ?? "")).toBe(false);
    }
  });
});
