import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerTaskTools } from "./tasks.js";

export function registerTools(server: McpServer) {
  registerTaskTools(server);
}
