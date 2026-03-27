import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export function registerPrompts(server: McpServer) {
  server.registerPrompt("list-tasks", {
    title: "List Tasks",
    description: "List tasks and/or events filtered by status and kind",
    argsSchema: {
      status: z.enum(["pending", "done", "all"]).optional().describe("Filter by status (default: pending)"),
      kind: z.enum(["task", "event", "all"]).optional().describe("Filter by kind (default: all)"),
      dueBefore: z.string().optional().describe("Only include tasks due on or before this date (YYYY-MM-DD)"),
    },
  }, async ({ status, kind, dueBefore }) => {
    const parts: string[] = ["List my"];
    if (status && status !== "all") parts.push(status);
    if (kind && kind !== "all") parts.push(`${kind}s`);
    else parts.push("tasks and events");
    if (dueBefore) parts.push(`due on or before ${dueBefore}`);
    return {
      messages: [{ role: "user" as const, content: { type: "text" as const, text: parts.join(" ") } }],
    };
  });

  server.registerPrompt("create-task", {
    title: "Create Task",
    description: "Create a new task with optional due date",
    argsSchema: {
      title: z.string().describe("Task title"),
      description: z.string().optional().describe("Task description"),
      dueDate: z.string().optional().describe("Due date (YYYY-MM-DD)"),
    },
  }, async ({ title, description, dueDate }) => {
    let text = `Create a task titled "${title}"`;
    if (description) text += ` with description "${description}"`;
    if (dueDate) text += ` with due date ${dueDate}`;
    return {
      messages: [{ role: "user" as const, content: { type: "text" as const, text } }],
    };
  });

  server.registerPrompt("create-event", {
    title: "Create Event",
    description: "Create a new event with start and end datetimes",
    argsSchema: {
      title: z.string().describe("Event title"),
      startDate: z.string().optional().describe("Start datetime (ISO 8601, e.g. 2026-03-14T09:00)"),
      endDate: z.string().optional().describe("End datetime (ISO 8601, e.g. 2026-03-14T17:00)"),
    },
  }, async ({ title, startDate, endDate }) => {
    let text = `Create an event titled "${title}"`;
    if (startDate) text += ` starting ${startDate}`;
    if (endDate) text += ` ending ${endDate}`;
    return {
      messages: [{ role: "user" as const, content: { type: "text" as const, text } }],
    };
  });

  server.registerPrompt("task-summary", {
    title: "Task Summary",
    description: "Get a summary of all tasks and events with counts and overdue items",
  }, async () => ({
    messages: [{ role: "user" as const, content: { type: "text" as const, text: "Give me a summary of my tasks and events — how many pending, done, any overdue tasks, and upcoming events" } }],
  }));
}
