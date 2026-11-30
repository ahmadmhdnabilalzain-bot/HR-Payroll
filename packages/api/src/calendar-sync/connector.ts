/**
 * Calendar connectors (LEA-021). A connector lists busy events in a
 * range and creates, updates and deletes an event under a stable
 * external uid. Only the labelled Demo calendar works: it is in memory.
 * Google and Outlook are registered as not connected; they hold no
 * network code and no credential, and nothing here claims a live link.
 */
export type ConnectorId = "demo" | "google" | "outlook";

export interface BusyEvent {
  /** Stable external uid, the same on every run. */
  uid: string;
  personId: string;
  /** ISO days, end inclusive. */
  start: string;
  end: string;
  /** Always busy time; no leave type, no reason. */
  title: "Out of office" | "Busy";
}

export interface EventInput {
  uid: string;
  personId: string;
  start: string;
  end: string;
  title: BusyEvent["title"];
}

export type ConnectorStatus =
  | { connected: true }
  | { connected: false; reason: string };

export interface CalendarConnector {
  readonly id: ConnectorId;
  readonly label: string;
  status(): ConnectorStatus;
  list(personId: string, from: string, to: string):
    Promise<BusyEvent[]>;
  create(e: EventInput): Promise<BusyEvent>;
  update(e: EventInput): Promise<BusyEvent>;
  remove(personId: string, uid: string): Promise<boolean>;
}

export const NEEDS_REGISTRATION =
  "Not connected: needs the client's own app registration";

export class ConnectorNotConnected extends Error {
  constructor(readonly connector: ConnectorId) {
    super(NEEDS_REGISTRATION);
    this.name = "ConnectorNotConnected";
  }
}

/** The labelled Demo calendar: in memory, no network. */
export function demoCalendarConnector(seed: readonly BusyEvent[] = []):
  CalendarConnector {
  const store = new Map<string, BusyEvent>();
  const key = (p: string, u: string): string => `${p}|${u}`;
  for (const e of seed) store.set(key(e.personId, e.uid), { ...e });
  const put = (e: EventInput): BusyEvent => {
    const v: BusyEvent = { uid: e.uid, personId: e.personId,
      start: e.start, end: e.end, title: e.title };
    store.set(key(e.personId, e.uid), v);
    return { ...v };
  };
  return {
    id: "demo", label: "Demo calendar",
    status: () => ({ connected: true }),
    list: async (personId, from, to) => [...store.values()]
      .filter((e) => e.personId === personId && e.start <= to
        && e.end >= from)
      .sort((a, b) => a.start.localeCompare(b.start)
        || a.uid.localeCompare(b.uid)).map((e) => ({ ...e })),
    create: async (e) => put(e),
    update: async (e) => {
      if (!store.has(key(e.personId, e.uid))) {
        throw new Error("EVENT_NOT_FOUND");
      }
      return put(e);
    },
    remove: async (p, u) => store.delete(key(p, u)),
  };
}

/** A registered provider with no connection: every call refuses. */
function notConnected(id: "google" | "outlook", label: string):
  CalendarConnector {
  const no = async (): Promise<never> => {
    throw new ConnectorNotConnected(id);
  };
  return { id, label,
    status: () => ({ connected: false, reason: NEEDS_REGISTRATION }),
    list: no, create: no, update: no, remove: no };
}

export const googleCalendarConnector = (): CalendarConnector =>
  notConnected("google", "Google Calendar");
export const outlookCalendarConnector = (): CalendarConnector =>
  notConnected("outlook", "Outlook calendar");

/** The registry: the Demo calendar plus the two unconnected entries. */
export function calendarConnectors(demo: CalendarConnector =
  demoCalendarConnector()): CalendarConnector[] {
  return [demo, googleCalendarConnector(), outlookCalendarConnector()];
}
