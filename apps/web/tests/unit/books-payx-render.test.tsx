import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PayxPage } from "../../src/books/payx/Page";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();
vi.setConfig({ testTimeout: 120_000 });
const LONG = { timeout: 90_000 };

const show = (rest: string[], role: "hr" | "gm" | "it" = "gm",
  hide = false) => act(async () => { render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <As role={role} hide={hide}><PayxPage rest={rest} /></As>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>); });

afterEach(cleanup);

describe("the supplier extras page", () => {
  it("opens on the foreign-currency tab with its form", async () => {
    await show([]);
    expect(await screen.findByText("New foreign-currency bill", {}, LONG))
      .toBeTruthy();
    expect(screen.getAllByText(/not an official rate/).length)
      .toBeGreaterThan(0);
  });

  it("opens the credit note and payment file tabs", async () => {
    await show(["credit"]);
    expect(await screen.findByText("New credit note", {}, LONG))
      .toBeTruthy();
    cleanup();
    await show(["files"]);
    expect(await screen.findByText(/proposal to take to the company/, {},
      LONG)).toBeTruthy();
  });

  it("shows nothing of it to the IT manager", async () => {
    await show([], "it");
    expect(screen.queryByText("New foreign-currency bill")).toBeNull();
  });
});
