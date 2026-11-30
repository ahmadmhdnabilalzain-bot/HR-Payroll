// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { Card, Tile, Tiles } from "../../src/ui/Card";
import { DataTable } from "../../src/ui/DataTable";

afterEach(cleanup);
const wrap = (ui: React.ReactNode) =>
  render(<LocaleProvider>{ui}</LocaleProvider>);

interface Row { id: string; name: string; amt: string }
const rows: Row[] = [{ id: "a", name: "Bill A", amt: "10.00" },
  { id: "b", name: "", amt: "20.00" }];
const cols = [
  { key: "n", head: "Name", cell: (r: Row) => r.name },
  { key: "a", head: "Amount", end: true, cell: (r: Row) => r.amt },
];

describe("DataTable", () => {
  it("end-aligns money, shows an en dash for empty, links rows", () => {
    wrap(<DataTable caption="Bills" columns={cols} rows={rows}
      rowKey={(r) => r.id} href={(r) => `#/bills/${r.id}`}
      totals={{ n: "Total", a: "30.00" }} />);
    const heads = screen.getAllByRole("columnheader");
    expect(heads[1]?.getAttribute("data-end")).toBe("true");
    expect(heads[0]?.getAttribute("data-end")).toBeNull();
    expect(screen.getByText("10.00").getAttribute("data-end")).toBe("true");
    expect(screen.getByRole("link", { name: "Bill A" })
      .getAttribute("href")).toBe("#/bills/a");
    expect(screen.getByText("–")).toBeTruthy();
    expect(screen.getByText("30.00")).toBeTruthy();
  });

  it("can name a row with a row header and carry a data hook", () => {
    wrap(<DataTable caption="Bills" columns={[
      { ...cols[0]!, rowHead: true }, cols[1]!]} rows={rows}
    rowKey={(r) => r.id}
    rowData={(r) => ({ "data-box": r.id })} />);
    expect(screen.getAllByRole("rowheader").length).toBe(2);
    expect(document.querySelector("tr[data-box=a]")).not.toBeNull();
    // The amount stays a cell at the end.
    expect(screen.getByText("10.00").tagName).toBe("TD");
  });

  it("shows the empty state instead of a bare table", () => {
    wrap(<DataTable caption="Bills" columns={cols} rows={[]}
      rowKey={(r: Row) => r.id} empty={<p>Nothing yet</p>} />);
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getByText("Nothing yet")).toBeTruthy();
  });
});

describe("Card and Tile", () => {
  it("renders a heading, and a tile that is one link", () => {
    wrap(<Card heading="Open items"><Tiles cols={2}>
      <Tile label="Left" figure="2" fact="to sign off" href="#/x" />
      <Tile label="Held" figure="1" /></Tiles></Card>);
    expect(screen.getByRole("heading", { name: "Open items" })).toBeTruthy();
    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe("#/x");
    expect(link.textContent).toContain("Left");
  });
});
