# @payroll/mcp

A read-only MCP server over the fictional demo company (Zarqan Demo
Bank). It speaks newline-delimited JSON-RPC on stdin and stdout. It
changes nothing, has no network listener and calls no model.

One process serves one seat. The seat is set when the process starts,
never by the client. It applies the same seat and amount-masking rules
as the Assistant. Design: `docs/specs/ai-provider-and-mcp.md`.

## Files

- `src/contract.ts`: the spec. Tool names, `TOOL_POLICY`,
  `DIRECTORY_FIELDS`, `NEVER_RETURNED`, the audit type.
- `src/main.ts`: the command. Reads flags and env, starts the server.
- `src/server.ts`: `createMcpServer()`. Handles the protocol, checks the
  seat, audits every call.
- `src/stdio.ts`: `runStdio()`. Reads lines, writes only protocol lines.
- `src/jsonrpc.ts`: JSON-RPC parsing and error codes.
- `src/policy.ts`: the one place seat rules apply. Who sees whom, which
  fields, money, the output clean-up.
- `src/backend.ts`: the narrow typed readers a tool may use.
- `src/demo-backend.ts`: backend and seat personas from
  `@payroll/demo-data`.
- `src/tools/*.ts`: one file per tool.
- `src/report-catalogue.json`: the reports `find_report` searches.

## Run it

From the repository root, after `pnpm install`:

```
pnpm --filter @payroll/mcp start -- --seat hr
pnpm --filter @payroll/mcp start -- --seat employee --hide-amounts
```

- `--seat` is one of `employee`, `manager`, `hr`, `gm`, `it`. Without
  it the seat is `MUBINFLOW_MCP_SEAT`, then `employee`. An unknown seat
  exits with code 2.
- `--hide-amounts` masks every amount, for every seat.
- stdout carries only protocol lines. Audit lines go to stderr, or to
  the file named by `MUBINFLOW_MCP_AUDIT_FILE` (appended, one JSON
  object per line).
- A pnpm run prints a banner on stdout. A client needs clean stdout, so
  give pnpm the `--silent` flag (as below) or run `npx tsx` on
  `src/main.ts` yourself.

Quick check by hand:

```
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' \
  | pnpm --silent --filter @payroll/mcp start -- --seat it
```

## Client configuration

For a desktop MCP client that starts servers from a JSON file. Replace
the path with the absolute path of your checkout.

```json
{
  "mcpServers": {
    "mubinflow-hr": {
      "command": "pnpm",
      "args": ["--silent", "--dir", "/path/to/HR-Payroll",
        "--filter", "@payroll/mcp", "start", "--",
        "--seat", "hr", "--hide-amounts"],
      "env": {
        "MUBINFLOW_MCP_AUDIT_FILE": "/path/to/mcp-audit.jsonl"
      }
    }
  }
}
```

Add one entry per seat if you want to compare them. Drop
`--hide-amounts` to see amounts. `MUBINFLOW_MCP_AUDIT_FILE` is optional.

## Tools

All five carry the hints `readOnlyHint: true` and
`destructiveHint: false`. `tools/list` shows only the tools the seat
may call. Calling another one returns a refusal and no data.

| Tool | Seats | Input |
|---|---|---|
| `search_people` | all | `query`, `limit` |
| `explain_payslip` | not it | `line` (optional) |
| `leave_balance` | all | none |
| `open_approvals` | manager, hr, gm | none |
| `find_report` | hr, gm | `query` |

- `search_people`: the directory, limited to the people the seat may
  see and the fields it may read. `query` is text, required, up to 100
  characters. `limit` is 1 to 25, default 10.
- `explain_payslip`: the seat's own latest payslip, line by line, with
  the rule behind each line. Seats: employee, manager, hr, gm. `line`
  is words from a line label.
- `leave_balance`: the seat's own annual leave balance and booked days.
- `open_approvals`: requests waiting for this seat's decision.
- `find_report`: the report catalogue, limited to reports the seat may
  open. `query` is text, required, up to 200 characters.

## Seats and masking

- employee: finds itself. Fields: id, name, department, job. Pay: own
  payslip.
- manager: finds itself and the people it approves for. Adds email.
  Pay: own payslip.
- hr and gm: find everyone. Add number, location, nationality and
  joining date. Pay: own payslip only.
- it: finds everyone. Fields: id, name, department, job, email. Pay:
  none. The payslip tool refuses.

- Hide amounts: every amount becomes `AED ••••••`, in every field and
  in free text, for every seat. The `fils` value is left out.
- Never returned to any seat: `emiratesId`, `iban`, `passport`,
  `basicMonthly`, `allowances`, `labourPersonId`. A test scans every
  output for them.
- Identifiers in text (email, phone, ID, IBAN, card, passport) are
  cleaned from every string the tools return.
- A seat reads its own records for payslip, leave and approvals. The
  persona for each seat is chosen in `src/demo-backend.ts`.

## Audit

One JSON line per tool call, never the arguments or the data:

```json
{"on":"2026-10-27","seat":"hr","tool":"leave_balance",
 "outcome":"ok","masked":false}
```

(Each line is one object on one line; it is wrapped here.)

`outcome` is `ok`, `refused` or `error`. `on` is the demo's date, not
a clock reading.

## Tests

```
pnpm --filter @payroll/mcp test
pnpm --filter @payroll/mcp typecheck
```

- `tests/seats.test.ts`: each tool for each seat; IT sees no pay.
- `tests/masking.test.ts`: Hide amounts masks every output.
- `tests/protocol.test.ts`: the JSON-RPC and stdio behaviour.

## Limits

- Read only. There is no tool that writes, sends or signs.
- Fictional data only. It does not connect to a real company.
- One seat per process. To use another seat, start another process.
- No network: stdio only, no login, no listener.
- Not a model. It answers tool calls; it does not interpret words.
