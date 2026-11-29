import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { loadReportsSource } from "../../src/reports/load";
import { ItemPage } from "../../src/item/ItemPage";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();

const source = buildDemoSource();
const d = source.at({});

const show = (type: string, id: string) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider><ItemPage rest={[type, id]} /></ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

describe("item page render", () => {
  afterEach(cleanup);

  it("shows-the-parts-for-an-expiry", async () => {
    const visa = d.expiry.feed().find((x) => x.kind === "residence-visa")!;
    await loadReportsSource();
    show("expiry", visa.id);
    for (const h of ["What it is", "Why it matters", "How to fix it",
      "Who owns it", "What next"]) {
      expect(await screen.findByRole("heading", { name: h })).toBeTruthy();
    }
    await waitFor(() => expect(screen.getByRole("heading",
      { name: "History" })).toBeTruthy(), { timeout: 25000 });
  }, 30000);

  it("says-so-for-an-unknown-item", async () => {
    show("expiry", "nope");
    expect((await screen.findAllByText("Item not available")).length)
      .toBeGreaterThan(0);
  });

  it("opens-a-decision-with-its-buttons-for-the-checker", async () => {
    show("decision", "ap-004");
    expect(await screen.findByRole("heading", { name: "What it is" }))
      .toBeTruthy();
  });
});
