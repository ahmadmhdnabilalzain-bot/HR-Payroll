export * from "./contract";
export { createMcpServer } from "./server";
export type { McpServer, McpServerOptions, ToolDescriptor }
  from "./server";
export type { McpBackend } from "./backend";
export { createDemoBackend, demoSeat } from "./demo-backend";
export { runStdio } from "./stdio";
