import type { Message } from "./machine";

/**
 * How tabs of this browser tell each other about activity, "stay" and
 * sign-out: a BroadcastChannel, else a `storage` event. Both are
 * wrapped, so a browser that has neither (or blocks them) simply keeps
 * each tab on its own; the page works the same without it.
 */
const NAME = "session-reminder";
const KEY = "session-reminder-ping";

export interface Bus {
  post(m: Message): void;
  close(): void;
}

/** Anything another tab sends is checked before it is believed. */
export function parseMessage(v: unknown): Message | null {
  if (typeof v !== "object" || v === null) return null;
  const m = v as { type?: unknown; at?: unknown };
  if (m.type === "out") return { type: "out" };
  if ((m.type === "activity" || m.type === "stay") &&
    typeof m.at === "number" && Number.isFinite(m.at)) {
    return { type: m.type, at: m.at };
  }
  return null;
}

const NONE: Bus = { post: () => undefined, close: () => undefined };

export function openBus(onMessage: (m: Message) => void): Bus {
  try {
    if (typeof BroadcastChannel === "function") {
      const ch = new BroadcastChannel(NAME);
      ch.onmessage = (e: MessageEvent) => {
        const m = parseMessage(e.data);
        if (m !== null) onMessage(m);
      };
      return {
        post: (m) => {
          try {
            ch.postMessage(m);
          } catch {
            // A closed channel: this tab goes on alone.
          }
        },
        close: () => {
          try {
            ch.close();
          } catch {
            // Already closed.
          }
        },
      };
    }
  } catch {
    // Fall through to the storage event.
  }
  try {
    if (typeof addEventListener !== "function") return NONE;
    let n = 0;
    const on = (e: StorageEvent): void => {
      if (e.key !== KEY || e.newValue === null) return;
      try {
        const m = parseMessage(JSON.parse(e.newValue));
        if (m !== null) onMessage(m);
      } catch {
        // Not ours, or not JSON.
      }
    };
    addEventListener("storage", on);
    return {
      post: (m) => {
        try {
          // The counter makes every write a change, so it always fires.
          localStorage.setItem(KEY, JSON.stringify({ ...m, n: n++ }));
        } catch {
          // Storage blocked: this tab goes on alone.
        }
      },
      close: () => removeEventListener("storage", on),
    };
  } catch {
    return NONE;
  }
}
