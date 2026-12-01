import type { StockState } from "./model";

/**
 * The start state: what the demo company already has going on, so no
 * Stock screen opens empty. A transfer finished and one on its way (the
 * movements out and in are history in seed.ts), a hold on notebooks for
 * a training room, a count of the site store half done, one of the main
 * store closed, two reorder requests. None of it
 * posts: a finished transfer posts nothing, an open one posts nothing
 * until it arrives short, a hold and a count post nothing until booked.
 * The counters start after the seeded rows. Quantities and values here
 * are the ones seed.ts works out; stock-seed.test.ts proves they agree.
 */
const MAKER = "emp-027";

export const SEED_STATE: StockState = {
  items: [], edits: {}, moves: [], places: [],
  xfers: [
    { id: "xfer-1", itemId: "item-s6", qty: 10, from: "loc-s1",
      to: "loc-s4", date: "2026-10-12", value: 12_000, status: "received",
      recvQty: 10, recvValue: 12_000, shortValue: 0, closed: "2026-10-13",
      note: "Pens to the shelf bin", by: MAKER, on: "2026-10-13" },
    { id: "xfer-2", itemId: "item-s26", qty: 6, from: "loc-s7",
      to: "loc-s1", date: "2026-10-24", value: 19_200,
      status: "in-transit", recvQty: 0, recvValue: 0, shortValue: 0,
      closed: "", note: "Gloves for the main store", by: MAKER,
      on: "2026-10-24" },
  ],
  res: [
    { id: "res-1", itemId: "item-s8", locId: "loc-s3", qty: 8,
      ref: "Training room set-up", date: "2026-10-20",
      until: "2026-11-15", status: "held", closed: "", by: MAKER,
      on: "2026-10-20" },
  ],
  counts: [
    { id: "count-1", locId: "loc-s2", date: "2026-10-26", mark: 1,
      lines: [
        { itemId: "item-s3", snap: 52, snapValue: 33_800, counted: 52 },
        { itemId: "item-s20", snap: 14, snapValue: 12_600, counted: 13 },
        { itemId: "item-s22", snap: 20, snapValue: 22_000, counted: null },
        { itemId: "item-s24", snap: 24, snapValue: 28_800, counted: null },
        { itemId: "item-s25", snap: 12, snapValue: 7_200, counted: null },
      ], status: "open", closed: "", made: {},
      note: "Monthly count of the site store", by: MAKER,
      on: "2026-10-26" },
    { id: "count-2", locId: "loc-s1", date: "2026-10-23", mark: 1,
      lines: [
        { itemId: "item-s11", snap: 24, snapValue: 8_400, counted: 16 },
        { itemId: "item-s13", snap: 45, snapValue: 11_250, counted: 45 },
        { itemId: "item-s14", snap: 15, snapValue: 42_000, counted: 16 },
        { itemId: "item-s15", snap: 8, snapValue: 36_000, counted: 8 },
        { itemId: "item-s17", snap: 13, snapValue: 28_600, counted: 13 },
      ], status: "closed", closed: "2026-10-25",
      made: { "item-s11": "mov-s53", "item-s14": "mov-s54" },
      note: "Main store count, tape and USB sticks corrected",
      by: MAKER, on: "2026-10-25" },
  ],
  reqs: [
    { id: "req-1", date: "2026-10-19", lines: [{ itemId: "item-s6",
      qty: 12 }], via: "stock", status: "closed", by: MAKER,
      on: "2026-10-19" },
    { id: "req-2", date: "2026-10-26", lines: [{ itemId: "item-s2",
      qty: 8 }, { itemId: "item-s20", qty: 30 }], via: "stock",
      status: "open", by: MAKER, on: "2026-10-26" },
  ],
  next: { item: 1, move: 1, place: 1, xfer: 3, res: 2, count: 3, req: 3 },
};
