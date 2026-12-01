/**
 * The Demo meeting connector: it makes a meeting link from the
 * interview's id, on a host that does not resolve. Nothing is joined,
 * no camera or microphone is used and no meeting is made. A person may
 * still type or replace the link (recruiting/meeting.ts checks it).
 */
export const CONNECTOR_HOST = "meetings.demo.invalid";

const ROOM = `https://${CONNECTOR_HOST}/room/`;

/** The same id always gives the same link. */
export const connectorLink = (interviewId: string): string =>
  `${ROOM}${encodeURIComponent(interviewId)}`;

/** Was this link made by the connector (not typed by a person)? */
export const isConnectorLink = (link: string): boolean =>
  link.startsWith(ROOM);
