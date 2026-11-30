/**
 * Upload scanning hook. This file defines the seam only: no scanning
 * product is bundled or named. A deployment that wants scanning injects
 * its own `UploadScanner` through `HandlerDeps.uploadScanner`.
 */

export type ScanVerdict = "clean" | "infected" | "error";

export interface ScanResult {
  verdict: ScanVerdict;
  /** Server-side only (logs). Never sent to the client. */
  signature?: string;
}

export interface ScanInfo {
  mime: string;
  name: string;
}

export interface UploadScanner {
  /**
   * False when nothing is really scanned. Audit and status output must
   * then never say that a file was scanned.
   */
  readonly configured: boolean;
  /** A short label for audit data (never a file name). */
  readonly label: string;
  scan(bytes: Uint8Array, info: ScanInfo): Promise<ScanResult>;
}

/** The default: no scanning at all. "clean" here means "not scanned". */
export const NoScanner: UploadScanner = {
  configured: false,
  label: "none",
  scan: async () => ({ verdict: "clean" }),
};

/** How long a configured scanner may take before the upload fails. */
export const SCAN_TIMEOUT_MS = 15_000;

// The standard EICAR antivirus test string, split so that this source
// file is not itself a test sample.
const EICAR_A = "X5O!P%@AP[4\\PZX54(P^)7CC)7}$";
const EICAR_B = "EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*";
export const EICAR_TEST_STRING = EICAR_A + EICAR_B;

const contains = (hay: Uint8Array, needle: string): boolean =>
  Buffer.from(hay).includes(Buffer.from(needle, "latin1"));

/**
 * TEST ONLY. Flags bytes holding the EICAR test string or a configured
 * marker. It is not a malware scanner and detects nothing else.
 */
export class TestMarkerScanner implements UploadScanner {
  readonly configured = true;
  readonly label = "test-marker";
  constructor(private readonly marker?: string) {}
  async scan(bytes: Uint8Array): Promise<ScanResult> {
    if (contains(bytes, EICAR_TEST_STRING)) {
      return { verdict: "infected", signature: "test-eicar" };
    }
    if (this.marker !== undefined && this.marker !== "" &&
      contains(bytes, this.marker)) {
      return { verdict: "infected", signature: "test-marker" };
    }
    return { verdict: "clean" };
  }
}

/** TEST ONLY. A scanner that always throws, to test failing closed. */
export const ThrowingTestScanner: UploadScanner = {
  configured: true,
  label: "test-throwing",
  scan: async () => { throw new Error("scanner unavailable (test)"); },
};

/** TEST ONLY. A scanner that never answers, to test the timeout. */
export const HangingTestScanner: UploadScanner = {
  configured: true,
  label: "test-hanging",
  scan: () => new Promise<ScanResult>(() => undefined),
};

/**
 * Runs the scanner with a timeout. A throw, a timeout and an "error"
 * verdict all come back as "error"; the caller fails closed.
 */
export async function runScan(s: UploadScanner, bytes: Uint8Array,
  info: ScanInfo, timeoutMs = SCAN_TIMEOUT_MS): Promise<ScanResult> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const limit = new Promise<ScanResult>((resolve) => {
      timer = setTimeout(() => resolve({ verdict: "error" }), timeoutMs);
    });
    return await Promise.race([s.scan(bytes, info), limit]);
  } catch {
    return { verdict: "error" };
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
