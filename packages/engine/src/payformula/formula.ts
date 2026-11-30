import { EngineError } from "../errors";
import {
  divFixed, fromCount, mulFixed, parseNumber, round2,
} from "./fixed";

/**
 * The safe formula language of pay elements: numbers, variables
 * (element codes and the month's facts such as PAID_DAYS), + - * /,
 * brackets and the functions MIN, MAX, ROUND, IF, GT, GE, LT, LE, EQ.
 * It is parsed by hand into a tree and evaluated in fixed point (see
 * fixed.ts); nothing is ever passed to `eval`, so a formula cannot
 * reach anything outside the variables it is given. Money variables
 * are AED, so `MIN(BASIC * 0.05, 120)` caps at AED 120.
 *
 * IF(condition, then, else) treats a condition above zero as true;
 * comparisons are the functions GT, GE, LT, LE and EQ, giving 1 or 0.
 * Errors are EngineError with a stable FORMULA_* code.
 */
export type Node =
  | { type: "num"; value: bigint }
  | { type: "var"; name: string }
  | { type: "neg"; arg: Node }
  | { type: "bin"; op: "+" | "-" | "*" | "/"; left: Node; right: Node }
  | { type: "call"; name: string; args: Node[] };

const FUNCTIONS: Readonly<Record<string, number>> = { MIN: 2, MAX: 2,
  ROUND: 1, IF: 3, GT: 2, GE: 2, LT: 2, LE: 2, EQ: 2 };
export const FORMULA_FUNCTIONS: readonly string[] = Object.keys(FUNCTIONS);

const TOKEN = /\s*(?:(\d+(?:\.\d+)?)|([A-Za-z_][A-Za-z0-9_]*)|([-+*/(),]))/y;

interface Token { kind: "num" | "name" | "sym"; text: string }

function bad(code: string, detail: Record<string, string> = {}):
  EngineError {
  return new EngineError(code, code, detail);
}

function tokenize(source: string, maxLength: number): Token[] {
  if (source.length > maxLength) {
    throw bad("FORMULA_TOO_LONG", { max: String(maxLength) });
  }
  const tokens: Token[] = [];
  const re = new RegExp(TOKEN.source, "y");
  while (re.lastIndex < source.length) {
    if (/^\s*$/.test(source.slice(re.lastIndex))) break;
    const start = re.lastIndex;
    const m = re.exec(source);
    if (m === null) {
      throw bad("FORMULA_CHARACTER",
        { text: source.slice(start).trim().slice(0, 12) });
    }
    if (m[1] !== undefined) tokens.push({ kind: "num", text: m[1] });
    else if (m[2] !== undefined) {
      tokens.push({ kind: "name", text: m[2].toUpperCase() });
    } else tokens.push({ kind: "sym", text: m[3] ?? "" });
  }
  return tokens;
}

/** Recursive-descent parser: expression > term > factor. */
class Parser {
  private index = 0;
  constructor(private readonly tokens: Token[]) {}

  parse(): Node {
    if (this.tokens.length === 0) throw bad("FORMULA_EMPTY");
    const node = this.expression();
    const rest = this.tokens[this.index];
    if (rest !== undefined) {
      throw bad("FORMULA_UNEXPECTED", { text: rest.text });
    }
    return node;
  }

  private peek(): Token | undefined { return this.tokens[this.index]; }

  private take(text: string): boolean {
    if (this.peek()?.text !== text) return false;
    this.index += 1;
    return true;
  }

  private chain(next: () => Node, ops: readonly string[]): Node {
    let node = next();
    for (let t = this.peek()?.text; t !== undefined && ops.includes(t);
      t = this.peek()?.text) {
      this.index += 1;
      node = { type: "bin", op: t as "+" | "-" | "*" | "/", left: node,
        right: next() };
    }
    return node;
  }

  private expression(): Node {
    return this.chain(() => this.term(), ["+", "-"]);
  }

  private term(): Node {
    return this.chain(() => this.factor(), ["*", "/"]);
  }

  private factor(): Node {
    const token = this.peek();
    if (token === undefined) throw bad("FORMULA_ENDS_EARLY");
    this.index += 1;
    if (token.kind === "num") {
      return { type: "num", value: parseNumber(token.text) };
    }
    if (token.text === "-") return { type: "neg", arg: this.factor() };
    if (token.text === "(") {
      const inner = this.expression();
      if (!this.take(")")) throw bad("FORMULA_BRACKET");
      return inner;
    }
    if (token.kind === "name") {
      return this.take("(") ? this.call(token.text)
        : { type: "var", name: token.text };
    }
    throw bad("FORMULA_UNEXPECTED", { text: token.text });
  }

  private call(name: string): Node {
    const arity = FUNCTIONS[name];
    if (arity === undefined) throw bad("FORMULA_FUNCTION", { name });
    const args: Node[] = [];
    if (!this.take(")")) {
      do args.push(this.expression()); while (this.take(","));
      if (!this.take(")")) throw bad("FORMULA_BRACKET", { name });
    }
    if (args.length !== arity) {
      throw bad("FORMULA_ARITY", { name, count: String(arity) });
    }
    return { type: "call", name, args };
  }
}

/** Parses a formula; throws EngineError FORMULA_* saying what is wrong. */
export function parseFormula(source: string, maxLength: number): Node {
  return new Parser(tokenize(source, maxLength)).parse();
}

function walk(node: Node, names: Set<string>): void {
  if (node.type === "var") names.add(node.name);
  else if (node.type === "neg") walk(node.arg, names);
  else if (node.type === "bin") {
    walk(node.left, names);
    walk(node.right, names);
  } else if (node.type === "call") node.args.forEach((a) => walk(a, names));
}

/** Every variable a formula uses (to check and to order elements). */
export function formulaVariables(source: string, maxLength: number):
  string[] {
  const names = new Set<string>();
  walk(parseFormula(source, maxLength), names);
  return [...names];
}

const flag = (v: boolean): bigint => fromCount(v ? 1 : 0);

function applyCall(name: string, v: bigint[]): bigint {
  const [a = 0n, b = 0n, c = 0n] = v;
  switch (name) {
    case "MIN": return a < b ? a : b;
    case "MAX": return a > b ? a : b;
    case "ROUND": return round2(a);
    case "IF": return a > 0n ? b : c;
    case "GT": return flag(a > b);
    case "GE": return flag(a >= b);
    case "LT": return flag(a < b);
    case "LE": return flag(a <= b);
    default: return flag(a === b);
  }
}

/** Variable values in fixed point (see fixed.ts). */
export type Variables = ReadonlyMap<string, bigint>;

function evaluateNode(node: Node, vars: Variables): bigint {
  switch (node.type) {
    case "num": return node.value;
    case "var": {
      const value = vars.get(node.name);
      if (value === undefined) {
        throw bad("FORMULA_UNKNOWN_NAME", { name: node.name });
      }
      return value;
    }
    case "neg": return -evaluateNode(node.arg, vars);
    case "call":
      return applyCall(node.name, node.args.map((a) => evaluateNode(a, vars)));
    case "bin": {
      const l = evaluateNode(node.left, vars);
      const r = evaluateNode(node.right, vars);
      if (node.op === "+") return l + r;
      if (node.op === "-") return l - r;
      if (node.op === "*") return mulFixed(l, r);
      return divFixed(l, r, 0n);
    }
  }
}

/** Evaluates a formula; the result is fixed point (fromFils/toFils). */
export function evaluateFormula(source: string, vars: Variables,
  maxLength: number): bigint {
  return evaluateNode(parseFormula(source, maxLength), vars);
}
