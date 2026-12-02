import type { SmsConnector } from "../../src/security/sms-connector";

/**
 * A test connector that keeps each text, so a test can read the code that
 * would have been texted. It lives here, under tests, and no route or
 * production module imports it: a plain-text code is never reachable from
 * the running API. Messages are dropped after the newest fifty.
 */
export interface SentText {
  to: string;
  text: string;
}

const KEEP = 50;
const SIX_DIGITS = /\b(\d{6})\b/;

export class RecordingSmsConnector implements SmsConnector {
  private readonly messages: SentText[] = [];

  async send(to: string, text: string): Promise<void> {
    this.messages.push({ to, text });
    if (this.messages.length > KEEP) this.messages.shift();
  }

  /** A copy of the outbox, oldest first. */
  outbox(): readonly SentText[] {
    return [...this.messages];
  }

  /** The six-digit code in the last text to `phone`, or null. */
  lastCodeFor(phone: string): string | null {
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const m = this.messages[i];
      if (m === undefined || m.to !== phone) continue;
      return SIX_DIGITS.exec(m.text)?.[1] ?? null;
    }
    return null;
  }
}
