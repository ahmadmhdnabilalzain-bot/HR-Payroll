/**
 * How a text message leaves the system. This is the single place a real
 * SMS provider plugs in: a second class with `send`, wired where
 * DemoSmsConnector is wired today. Nothing else changes.
 */
export interface SmsConnector {
  send(to: string, text: string): Promise<void>;
}

export interface DemoMessage {
  to: string;
  text: string;
}

/** Messages kept for the demo panel; older ones are dropped. */
const KEEP = 50;
const SIX_DIGITS = /\b(\d{6})\b/;

/**
 * The demo connector. It never sends anything: each message is kept in
 * memory (the outbox) so the demo can show the code that would have
 * been texted. Labelled "Demo SMS connector" wherever it is shown.
 */
export class DemoSmsConnector implements SmsConnector {
  private readonly messages: DemoMessage[] = [];

  async send(to: string, text: string): Promise<void> {
    this.messages.push({ to, text });
    if (this.messages.length > KEEP) this.messages.shift();
  }

  /** A copy of the outbox, oldest first. */
  outbox(): readonly DemoMessage[] {
    return [...this.messages];
  }

  /** The six-digit code in the last message to `phone`, or null. */
  lastCodeFor(phone: string): string | null {
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const m = this.messages[i];
      if (m === undefined || m.to !== phone) continue;
      return SIX_DIGITS.exec(m.text)?.[1] ?? null;
    }
    return null;
  }
}
