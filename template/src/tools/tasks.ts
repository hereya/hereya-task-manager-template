import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult, ReadResourceResult } from "@modelcontextprotocol/sdk/types.js";
import { registerAppTool, registerAppResource, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { z } from "zod";
import fs from "node:fs/promises";
import path from "node:path";
import { ulid } from "../lib/ulid.js";
import { getTask, listTasks, createTask, updateTask, deleteTask } from "../lib/db.js";
import { getUploadUrl, getDownloadUrl } from "../lib/s3.js";
import type { Task, TaskFile } from "../lib/types.js";

const RESOURCE_URI = "ui://tasks/task-app.html";

const DIST_DIR = __dirname.endsWith(path.join("src", "tools"))
  ? path.join(__dirname, "..", "..", "dist")
  : __dirname;

function getUserId(authInfo: unknown): string {
  const extra = (authInfo as { extra?: Record<string, unknown> })?.extra;
  return (extra?.userId as string) ?? "";
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDateTime(dt: string): string {
  const d = new Date(dt);
  if (isNaN(d.getTime())) return dt;
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function formatTaskText(task: Task): string {
  const lines = [
    `Title: ${task.title}`,
    `Type: ${task.kind ?? "task"}`,
    `Status: ${task.status}`,
    `ID: ${task.taskId}`,
  ];
  if (task.kind === "event") {
    if (task.startDate) lines.push(`Start: ${formatDateTime(task.startDate)}`);
    if (task.endDate) lines.push(`End: ${formatDateTime(task.endDate)}`);
  } else {
    if (task.dueDate) lines.push(`Due: ${task.dueDate.includes("T") ? formatDateTime(task.dueDate) : task.dueDate}`);
  }
  if (task.description) lines.push(`Description: ${task.description}`);
  if (task.files.length > 0) {
    lines.push(`Files: ${task.files.map((f) => `${f.name} (${formatFileSize(f.size)})`).join(", ")}`);
  }
  lines.push(`Created: ${task.createdAt.split("T")[0]}`);
  return lines.join("\n");
}

function formatTaskList(tasks: Task[], dateRange?: { dateFrom?: string; dateTo?: string }): string {
  const pending = tasks.filter((t) => t.status === "pending").length;
  const done = tasks.filter((t) => t.status === "done").length;
  let summary = `${tasks.length} item${tasks.length !== 1 ? "s" : ""} (${pending} pending, ${done} done)`;

  if (dateRange) {
    if (dateRange.dateFrom && dateRange.dateTo) {
      summary += dateRange.dateFrom === dateRange.dateTo
        ? ` — ${dateRange.dateFrom}`
        : ` — ${dateRange.dateFrom} to ${dateRange.dateTo}`;
    } else if (dateRange.dateTo) {
      summary += ` — up to ${dateRange.dateTo}`;
    } else if (dateRange.dateFrom) {
      summary += ` — from ${dateRange.dateFrom}`;
    }
  }

  if (tasks.length === 0) return summary;

  const lines = tasks.map((t) => {
    const check = t.status === "done" ? "[x]" : "[ ]";
    const kind = (t.kind ?? "task") === "event" ? "[event] " : "";
    const dates = t.kind === "event"
      ? (t.startDate ? ` (${t.startDate}${t.endDate ? ` → ${t.endDate}` : ""})` : "")
      : (t.dueDate ? ` (due ${t.dueDate})` : "");
    const files = t.files.length > 0 ? ` [${t.files.length} file${t.files.length !== 1 ? "s" : ""}]` : "";
    return `${check} ${kind}${t.title}${dates}${files} (id: ${t.taskId})`;
  });

  return `${summary}\n\n${lines.join("\n")}`;
}

const listTasksInputSchema = {
  status: z
    .enum(["pending", "done", "all"])
    .optional()
    .describe("Filter by status. Default: pending"),
  kind: z
    .enum(["task", "event", "all"])
    .optional()
    .describe("Filter by kind. Default: all"),
  dateFrom: z
    .string()
    .optional()
    .describe("Start of date range (YYYY-MM-DD). Default: unbounded"),
  dateTo: z
    .string()
    .optional()
    .describe("End of date range (YYYY-MM-DD). Default: today"),
  allDates: z
    .boolean()
    .optional()
    .describe("When true, return items regardless of date. Overrides dateFrom/dateTo. Default: false"),
};

async function listTasksHandler(
  { status, kind, dateFrom, dateTo, allDates }: { status?: string; kind?: string; dateFrom?: string; dateTo?: string; allDates?: boolean },
  authInfo: unknown
) {
  const userId = getUserId(authInfo);
  const statusFilter = status === "all" ? undefined : ((status ?? "pending") as "pending" | "done");
  const kindFilter = kind === "all" || !kind ? undefined : (kind as "task" | "event");

  let effectiveDateFrom: string | undefined;
  let effectiveDateTo: string | undefined;

  if (!allDates) {
    const today = new Date().toISOString().substring(0, 10);
    effectiveDateFrom = dateFrom;
    effectiveDateTo = dateTo ?? today;
  }

  const tasks = await listTasks(userId, {
    status: statusFilter,
    kind: kindFilter,
    dateFrom: effectiveDateFrom,
    dateTo: effectiveDateTo,
  });

  const dateRange = allDates ? undefined : { dateFrom: effectiveDateFrom, dateTo: effectiveDateTo };
  return { tasks, dateRange };
}

export function registerTaskTools(server: McpServer) {
  // --- list-tasks (with UI) ---
  server.registerTool(
    "list-tasks",
    {
      title: "List Tasks",
      description:
        "Lists your tasks and events with interactive UI. By default shows pending items due today or earlier (including undated items). " +
        "Use dateFrom/dateTo for a specific date range, or allDates=true to list everything regardless of date.",
      inputSchema: listTasksInputSchema,
      _meta: {
        ui: { resourceUri: RESOURCE_URI },
        "ui/resourceUri": RESOURCE_URI,
      },
    },
    async ({ status, kind, dateFrom, dateTo, allDates }, { authInfo }): Promise<CallToolResult> => {
      const { tasks, dateRange } = await listTasksHandler({ status, kind, dateFrom, dateTo, allDates }, authInfo);
      return {
        content: [{ type: "text", text: formatTaskList(tasks, dateRange) }],
        structuredContent: {
          tasks,
          counts: {
            total: tasks.length,
            pending: tasks.filter((t) => t.status === "pending").length,
            done: tasks.filter((t) => t.status === "done").length,
          },
        },
      };
    }
  );

  // --- list-tasks-text (no UI) ---
  server.registerTool(
    "list-tasks-text",
    {
      title: "List Tasks (Text Only)",
      description:
        "Lists your tasks and events as plain text without UI. Same filtering as list-tasks. " +
        "Use this when you only need the data without rendering the interactive task manager.",
      inputSchema: listTasksInputSchema,
    },
    async ({ status, kind, dateFrom, dateTo, allDates }, { authInfo }): Promise<CallToolResult> => {
      const { tasks, dateRange } = await listTasksHandler({ status, kind, dateFrom, dateTo, allDates }, authInfo);
      return {
        content: [{ type: "text", text: formatTaskList(tasks, dateRange) }],
      };
    }
  );

  // --- get-task ---
  registerAppTool(
    server,
    "get-task",
    {
      title: "Get Task",
      description: "Gets a task by ID with presigned download URLs for attachments",
      inputSchema: {
        taskId: z.string().describe("Task ID"),
      },
      _meta: { ui: { resourceUri: RESOURCE_URI } },
    },
    async ({ taskId }, { authInfo }): Promise<CallToolResult> => {
      const userId = getUserId(authInfo);
      const task = await getTask(userId, taskId);
      if (!task) {
        return {
          content: [{ type: "text", text: `Task not found (${taskId}).` }],
          isError: true,
        };
      }

      const filesWithUrls = await Promise.all(
        task.files.map(async (f) => {
          const downloadUrl = await getDownloadUrl(f.key);
          return { ...f, downloadUrl };
        })
      );

      const lines = [
        `Title: ${task.title}`,
        `Type: ${task.kind ?? "task"}`,
        `Status: ${task.status}`,
        `ID: ${task.taskId}`,
      ];
      if (task.kind === "event") {
        if (task.startDate) lines.push(`Start: ${task.startDate}`);
        if (task.endDate) lines.push(`End: ${task.endDate}`);
      } else {
        if (task.dueDate) lines.push(`Due: ${task.dueDate.includes("T") ? formatDateTime(task.dueDate) : task.dueDate}`);
      }
      if (task.description) lines.push(`Description: ${task.description}`);
      if (filesWithUrls.length > 0) {
        lines.push(`\nFiles:`);
        for (const f of filesWithUrls) {
          lines.push(`  - ${f.name} (${formatFileSize(f.size)}): ${f.downloadUrl}`);
        }
      }
      lines.push(`Created: ${task.createdAt.split("T")[0]}`);

      return {
        content: [{ type: "text", text: lines.join("\n") }],
        structuredContent: { task: { ...task, files: filesWithUrls } },
      };
    }
  );

  // --- create-task ---
  registerAppTool(
    server,
    "create-task",
    {
      title: "Create Task",
      description: "Creates a new task or event. Use kind='event' with startDate/endDate for events.",
      inputSchema: {
        title: z.string().describe("Task or event title"),
        description: z.string().optional().describe("Description"),
        kind: z.enum(["task", "event"]).optional().describe("Kind: 'task' (default) or 'event'"),
        dueDate: z.string().optional().describe("Due date for tasks (YYYY-MM-DD or YYYY-MM-DDTHH:mm for a specific time)"),
        startDate: z.string().optional().describe("Start datetime for events (ISO 8601, e.g. 2026-03-14T09:00)"),
        endDate: z.string().optional().describe("End datetime for events (ISO 8601, e.g. 2026-03-14T17:00)"),
      },
      _meta: { ui: { resourceUri: RESOURCE_URI } },
    },
    async ({ title, description, kind, dueDate, startDate, endDate }, { authInfo }): Promise<CallToolResult> => {
      const userId = getUserId(authInfo);
      const now = new Date().toISOString();
      const task: Task = {
        userId,
        taskId: ulid(),
        title,
        description,
        status: "pending",
        kind: kind ?? "task",
        dueDate,
        startDate,
        endDate,
        createdAt: now,
        updatedAt: now,
        files: [],
      };
      await createTask(task);
      return {
        content: [{ type: "text", text: `Task created:\n\n${formatTaskText(task)}` }],
        structuredContent: { task },
      };
    }
  );

  // --- update-task ---
  server.registerTool(
    "update-task",
    {
      title: "Update Task",
      description: "Updates a task or event's kind, status, title, description, dates, or files. Set kind to convert between task and event.",
      inputSchema: {
        taskId: z.string().describe("Task ID"),
        kind: z.enum(["task", "event"]).optional().describe("Convert between task and event"),
        status: z.enum(["pending", "done"]).optional().describe("New status"),
        title: z.string().optional().describe("New title"),
        description: z.string().optional().describe("New description"),
        dueDate: z.string().optional().describe("New due date (YYYY-MM-DD or YYYY-MM-DDTHH:mm for a specific time)"),
        startDate: z.string().optional().describe("New start datetime (events, ISO 8601)"),
        endDate: z.string().optional().describe("New end datetime (events, ISO 8601)"),
        files: z.array(z.object({
          key: z.string(),
          name: z.string(),
          size: z.number(),
          contentType: z.string(),
        })).optional().describe("Updated files list"),
      },
    },
    async ({ taskId, kind, status, title, description, dueDate, startDate, endDate, files }, { authInfo }): Promise<CallToolResult> => {
      const userId = getUserId(authInfo);
      const updates: Record<string, unknown> = {};
      const changes: string[] = [];
      if (kind !== undefined) { updates.kind = kind; changes.push(`kind → ${kind}`); }
      if (status !== undefined) { updates.status = status; changes.push(`status → ${status}`); }
      if (title !== undefined) { updates.title = title; changes.push(`title → "${title}"`); }
      if (description !== undefined) { updates.description = description; changes.push("description updated"); }
      if (dueDate !== undefined) { updates.dueDate = dueDate; changes.push(`due date → ${dueDate}`); }
      if (startDate !== undefined) { updates.startDate = startDate; changes.push(`start date → ${startDate}`); }
      if (endDate !== undefined) { updates.endDate = endDate; changes.push(`end date → ${endDate}`); }
      if (files !== undefined) { updates.files = files; changes.push(`${files.length} file(s)`); }

      const task = await updateTask(userId, taskId, updates);
      return {
        content: [{ type: "text", text: `Task updated (${changes.join(", ")}):\n\n${formatTaskText(task)}` }],
        structuredContent: { task },
      };
    }
  );

  // --- delete-task ---
  registerAppTool(
    server,
    "delete-task",
    {
      title: "Delete Task",
      description: "Deletes a task",
      inputSchema: {
        taskId: z.string().describe("Task ID"),
      },
      _meta: { ui: { resourceUri: RESOURCE_URI } },
    },
    async ({ taskId }, { authInfo }): Promise<CallToolResult> => {
      const userId = getUserId(authInfo);
      await deleteTask(userId, taskId);
      return {
        content: [{ type: "text", text: `Task deleted (${taskId}).` }],
        structuredContent: { deletedTaskId: taskId },
      };
    }
  );

  // --- get-upload-url ---
  server.registerTool(
    "get-upload-url",
    {
      title: "Get Upload URL",
      description: "Gets a presigned S3 URL for uploading a file attachment",
      inputSchema: {
        taskId: z.string().describe("Task ID"),
        fileName: z.string().describe("File name"),
        contentType: z.string().describe("MIME type"),
      },
    },
    async ({ taskId, fileName, contentType }, { authInfo }): Promise<CallToolResult> => {
      const userId = getUserId(authInfo);
      const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
      const fileKey = `${userId}/${taskId}/${ulid()}-${sanitized}`;
      const uploadUrl = await getUploadUrl(fileKey, contentType);
      return {
        content: [{ type: "text", text: `Upload URL for "${fileName}" (expires in 15 min):\n${uploadUrl}\n\nFile key: ${fileKey}\nPUT the file content to the URL with Content-Type: ${contentType}` }],
        structuredContent: { uploadUrl, fileKey },
      };
    }
  );

  // --- get-download-url ---
  server.registerTool(
    "get-download-url",
    {
      title: "Get Download URL",
      description: "Gets a presigned S3 URL for downloading a file attachment",
      inputSchema: {
        fileKey: z.string().describe("S3 file key"),
      },
    },
    async ({ fileKey }): Promise<CallToolResult> => {
      const downloadUrl = await getDownloadUrl(fileKey);
      return {
        content: [{ type: "text", text: `Download URL (expires in 15 min):\n${downloadUrl}` }],
        structuredContent: { downloadUrl },
      };
    }
  );

  // --- Resource: task-app.html ---
  registerAppResource(
    server,
    RESOURCE_URI,
    RESOURCE_URI,
    { mimeType: RESOURCE_MIME_TYPE },
    async (): Promise<ReadResourceResult> => {
      const html = await fs.readFile(
        path.join(DIST_DIR, "task-app.html"),
        "utf-8"
      );
      return {
        contents: [
          { uri: RESOURCE_URI, mimeType: RESOURCE_MIME_TYPE, text: html },
        ],
      };
    }
  );
}
