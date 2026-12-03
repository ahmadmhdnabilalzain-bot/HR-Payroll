/** The structured message the Worker asks Email Service to send. */
export interface OutgoingEmail {
  to: string;
  from: { email: string; name: string };
  subject: string;
  text: string;
}

export interface Env {
  /** Restricted at upload to the one verified recipient. */
  EMAIL: { send(message: OutgoingEmail): Promise<unknown> };
  /** The receiving address, set as a secret. Never written in the repository. */
  MONITOR_TO?: string;
  /** Holds the last known state. */
  STATE: {
    get(key: string): Promise<string | null>;
    put(key: string, value: string): Promise<void>;
  };
}
