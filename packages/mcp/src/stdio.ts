import type { Readable, Writable } from "node:stream";
import { createInterface } from "node:readline";
import { parseLine, type JsonRpcResponse } from "./jsonrpc";
import type { McpServer } from "./server";

/**
 * Newline-delimited JSON-RPC over a stream pair. Output carries ONLY
 * protocol lines (one JSON object per line); nothing else is written.
 * Resolves when the input ends and every reply has been written.
 */
export async function runStdio(server: McpServer, input: Readable,
  output: Writable): Promise<void> {
  const send = (r: JsonRpcResponse): void => {
    output.write(`${JSON.stringify(r)}\n`);
  };
  let chain: Promise<void> = Promise.resolve();
  const rl = createInterface({ input, crlfDelay: Infinity });
  rl.on("line", (line) => {
    if (line.trim() === "") return;
    chain = chain.then(async () => {
      const p = parseLine(line);
      if (!p.ok) { send(p.reply); return; }
      const r = await server.handle(p.msg);
      if (r !== null) send(r);
    });
  });
  await new Promise<void>((resolve) => rl.on("close", resolve));
  await chain;
}
