/**
 * How a text message leaves the system. This is the single place a real
 * SMS provider plugs in: a second class with `send`, wired where
 * DemoSmsConnector is wired today. Nothing else changes.
 *
 * Only the interface is exported to the routes. The demo class keeps no
 * text: a plain-text code is never held in production memory. Tests use
 * their own recording connector (tests/helpers/sms-outbox.ts), so the
 * codes a test needs are read there and nowhere a route can reach.
 */
export interface SmsConnector {
  send(to: string, text: string): Promise<void>;
}

/**
 * The demo connector. It never sends anything, and it keeps nothing: the
 * text is dropped once `send` returns. Labelled "Demo SMS connector"
 * wherever it is shown.
 */
export class DemoSmsConnector implements SmsConnector {
  async send(_to: string, _text: string): Promise<void> {
    return;
  }
}
