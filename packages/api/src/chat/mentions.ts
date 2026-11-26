const TOKEN =
  /<@([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})>/g;

/** Pure: `<@uuid>` tokens of members, unique, in order of appearance. */
export function parseMentions(body: string, members: Set<string>)
  : string[] {
  const out: string[] = [];
  for (const m of body.matchAll(TOKEN)) {
    const id = m[1]!;
    if (members.has(id) && !out.includes(id)) out.push(id);
  }
  return out;
}
