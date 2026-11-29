/** WPS SIF layout parameters. Data only, no logic. */
export interface SifLayout {
  readonly personIdLength: number;
  readonly employerIdLength: number;
  readonly accountLength: number;
  readonly routingLength: number;
  readonly referenceMaxLength: number;
  readonly minPayStart: string;
  readonly lineEnding: string;
  readonly currency: string;
  readonly source: string;
  readonly status: "secondary";
  /**
   * How a failed IBAN mod-97 check is reported (default "warning": the
   * sample files in the layout guides carry dummy IBANs).
   */
  readonly ibanChecksum?: "warning" | "error";
}

export const defaultLayout: SifLayout = {
  personIdLength: 14,
  employerIdLength: 13,
  accountLength: 23,
  routingLength: 9,
  referenceMaxLength: 35,
  minPayStart: "2010-10-01",
  lineEnding: "\r\n",
  currency: "AED",
  source:
    "DIB WPS file format guide v1.1 and Emirates Islamic WPS guide " +
    "(docs/research/2026-11-25-wps-sif-layout.md)",
  status: "secondary",
};

/**
 * The layout a file for a real payment is checked against: the same,
 * but an IBAN that fails mod 97 is an error, not a warning.
 */
export const strictLayout: SifLayout = { ...defaultLayout,
  ibanChecksum: "error" };
