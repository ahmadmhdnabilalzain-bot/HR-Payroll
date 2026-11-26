/**
 * Pure. What leaves for a language model carries no participant name,
 * email address or long number: each distinct written form becomes a
 * placeholder (`[P1]`, `[E1]`, `[N1]`) and `restore` maps accepted
 * output back exactly. Names said aloud that are not participants'
 * are not detected (there is no name finder); the processor register,
 * not this, decides where text may go.
 */
export interface Pseudonymised {
  texts: string[];
  /** The placeholder of each participant's full name, in order. */
  people: string[];
  restore(s: string): string;
}

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+/g;
const NUMBER = /\+?\d[\d\s-]{5,}\d/g;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const nameRe = (name: string) => new RegExp(
  `(?<![\\p{L}\\p{N}])${escape(name)}(?![\\p{L}\\p{N}])`, "giu");

/** Each full name and each word of three letters or more, longest first. */
function nameParts(names: string[]): string[] {
  const out = new Set<string>();
  for (const n of names.map((x) => x.trim()).filter((x) => x.length > 1)) {
    out.add(n);
    for (const w of n.split(/\s+/)) if ([...w].length >= 3) out.add(w);
  }
  return [...out].sort((a, b) => b.length - a.length);
}

class Tokens {
  private byText = new Map<string, string>();
  readonly back = new Map<string, string>();
  private n: Record<string, number> = { P: 0, E: 0, N: 0 };
  get(kind: "P" | "E" | "N", text: string): string {
    const key = `${kind}:${text}`;
    let t = this.byText.get(key);
    if (t === undefined) {
      this.n[kind]! += 1;
      t = `[${kind}${this.n[kind]}]`;
      this.byText.set(key, t);
      this.back.set(t, text);
    }
    return t;
  }
}

export function pseudonymise(texts: string[], names: string[])
  : Pseudonymised {
  const tk = new Tokens();
  const people = names.map((n) => tk.get("P", n.trim()));
  const parts = nameParts(names);
  const out = texts.map((t) => {
    let s = t.replace(EMAIL, (m) => tk.get("E", m))
      .replace(NUMBER, (m) => tk.get("N", m));
    for (const p of parts) s = s.replace(nameRe(p), (m) => tk.get("P", m));
    return s;
  });
  return { texts: out, people,
    restore: (s) => s.replace(/\[[PEN]\d+\]/g, (t) => tk.back.get(t) ?? t) };
}
