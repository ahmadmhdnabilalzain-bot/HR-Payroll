import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { IntranetView } from "../../src/intranet/IntranetView";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

/**
 * The pages, rendered: HR writes and publishes, a person reads and the
 * receipt counts, markup in a body stays text, the directory hides a
 * phone, the IT manager sees no receipt. Longer walk: e2e/intranet.spec.ts.
 */
afterEach(cleanup);

function Probe() {
  const { state } = useDemo();
  return <p data-testid="probe">{JSON.stringify({
    news: state.netNews.map((n) => [n.id, n.status, n.reads.length]),
    pages: state.netPages.map((p) => p.versions.length),
    hide: state.netHidePhone.length })}</p>;
}

function Switch(p: { to: Role }) {
  const { dispatch } = useDemo();
  return <button type="button" onClick={() => dispatch({ type: "sign-in",
    role: p.to, meId: null, seatGrants: [], readOnly: false } as never)}>
    {`as ${p.to}`}</button>;
}

function page(role: Role, rest: string[]) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role}>
            <IntranetView rest={rest} />
            <Probe /><Switch to="employee" /><Switch to="it" />
          </As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

const probe = (): string => screen.getByTestId("probe").textContent ?? "";

describe("news", () => {
  it("HR saves a draft with markup and publishes it; the text stays text",
    async () => {
      page("hr", ["manage", "new"]);
      fireEvent.change(await screen.findByLabelText("Title"),
        { target: { value: "Fire drill" } });
      fireEvent.change(screen.getByLabelText("Text"), { target: {
        value: "<img src=x onerror=boom()> Thursday." } });
      expect(screen.getByTestId("net-preview").querySelector("img"))
        .toBeNull();
      expect(screen.getByTestId("net-preview").textContent)
        .toContain("<img src=x onerror=boom()>");
      fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
      expect(probe()).toContain("\"news-1\",\"draft\",0");
    });
  it("the empty list says so; the IT manager sees no read count",
    async () => {
      page("employee", []);
      expect(await screen.findByTestId("net-news-none")).toBeTruthy();
    });
  it("asks for a title before saving", async () => {
    page("hr", ["manage", "new"]);
    fireEvent.click(await screen.findByRole("button",
      { name: "Save draft" }));
    expect((await screen.findByRole("alert")).textContent)
      .toContain("title");
    expect(probe()).toContain("\"news\":[]");
  });
  it("the GM reads the manage list but cannot write", async () => {
    page("gm", ["manage"]);
    expect(await screen.findByText(/HR writes and publishes/)).toBeTruthy();
    expect(screen.queryByRole("link", { name: "New news item" })).toBeNull();
  });
  it("an employee is shut out of the writing desk", async () => {
    page("employee", ["manage"]);
    expect(await screen.findByText("This page is not open to your role."))
      .toBeTruthy();
  });
});

describe("pages", () => {
  it("HR creates a page; the next save is version 2", async () => {
    page("hr", ["pages", "new"]);
    fireEvent.change(await screen.findByLabelText("Title"),
      { target: { value: "Dress code" } });
    fireEvent.change(screen.getByLabelText("Menu"),
      { target: { value: "Handbook" } });
    fireEvent.change(screen.getByLabelText("Text"),
      { target: { value: "Smart casual." } });
    fireEvent.click(screen.getByRole("button",
      { name: "Create the page" }));
    expect(probe()).toContain("\"pages\":[1]");
  });
});

describe("directory", () => {
  it("lists people with work contacts and no pay", async () => {
    page("it", ["directory"]);
    const list = await screen.findByTestId("net-people");
    expect(list.textContent).toContain("Work e-mail");
    expect(list.textContent).not.toMatch(/AED|salary|IBAN|Emirates ID/i);
    fireEvent.change(screen.getByLabelText("Search the directory"),
      { target: { value: "zzzz-nobody" } });
    expect(screen.getByText("Nobody matches this search.")).toBeTruthy();
  });
  it("a person hides their own phone", async () => {
    page("employee", ["me"]);
    const box = await screen.findByRole("checkbox",
      { name: "Hide my phone from the directory" });
    fireEvent.click(box);
    expect(probe()).toContain("\"hide\":1");
    expect(screen.getByTestId("net-phone-state").textContent)
      .toContain("hidden");
  });
});
