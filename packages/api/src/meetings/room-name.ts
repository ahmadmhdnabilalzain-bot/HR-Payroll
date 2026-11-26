/**
 * Pure. The media server's room name: the company and meeting ids as
 * hex without dashes, so a webhook can find the tenant without a
 * lookup and no title or name reaches the provider.
 */
const ROOM = /^m1_([0-9a-f]{32})_([0-9a-f]{32})$/;

const hex = (id: string) => id.replace(/-/g, "").toLowerCase();

function uuid(h: string): string {
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-` +
    `${h.slice(16, 20)}-${h.slice(20)}`;
}

export function roomName(companyId: string, meetingId: string): string {
  return `m1_${hex(companyId)}_${hex(meetingId)}`;
}

export function parseRoomName(s: string)
  : { companyId: string; meetingId: string } | null {
  const m = ROOM.exec(s);
  if (m === null) return null;
  return { companyId: uuid(m[1]!), meetingId: uuid(m[2]!) };
}
