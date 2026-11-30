import type { PortAdapterInfo } from "../port";

/**
 * The WEATHER PORT: the one door through which the midday-break page
 * reads heat. It carries a day and a heat index, nothing else: no
 * person, no location of a person, no device, no private content. The
 * page never sends anything out through it. A real adapter would read
 * the national weather centre's feed and needs the client's own access;
 * the only adapter in this repository is the labelled demo one.
 */
export interface HeatReading {
  /** ISO day. */
  day: string;
  /** The heat index for the day, in degrees Celsius, whole numbers. */
  heatIndex: number;
}

export interface WeatherPort {
  info: PortAdapterInfo;
  /** Readings for each day from `from` to `to`, both included. */
  readings(from: string, to: string): readonly HeatReading[];
}
