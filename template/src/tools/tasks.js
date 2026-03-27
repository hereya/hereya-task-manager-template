"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerTaskTools = registerTaskTools;
const server_1 = require("@modelcontextprotocol/ext-apps/server");
const zod_1 = require("zod");
const promises_1 = __importDefault(require("node:fs/promises"));
const node_path_1 = __importDefault(require("node:path"));
const ulid_js_1 = require("../lib/ulid.js");
const db_js_1 = require("../lib/db.js");
const s3_js_1 = require("../lib/s3.js");
const RESOURCE_URI = "ui://tasks/task-app.html";
const DIST_DIR = __dirname.endsWith(node_path_1.default.join("src", "tools"))
    ? node_path_1.default.join(__dirname, "..", "..", "dist")
    : __dirname;
function getUserId(authInfo) {
    const extra = authInfo?.extra;
    return extra?.userId ?? "";
}
function formatFileSize(bytes) {
    if (bytes < 1024)
        return `${bytes} B`;
    if (bytes < 1024 * 1024)
        return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function formatDateTime(dt) {
    const d = new Date(dt);
    if (isNaN(d.getTime()))
        return dt;
    return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
function formatTaskText(task) {
    const lines = [
        `Title: ${task.title}`,
        `Type: ${task.kind ?? "task"}`,
        `Status: ${task.status}`,
        `ID: ${task.taskId}`,
    ];
    if (task.kind === "event") {
        if (task.startDate)
            lines.push(`Start: ${formatDateTime(task.startDate)}`);
        if (task.endDate)
            lines.push(`End: ${formatDateTime(task.endDate)}`);
    }
    else {
        if (task.dueDate)
            lines.push(`Due: ${task.dueDate.includes("T") ? formatDateTime(task.dueDate) : task.dueDate}`);
    }
    if (task.description)
        lines.push(`Description: ${task.description}`);
    if (task.files.length > 0) {
        lines.push(`Files: ${task.files.map((f) => `${f.name} (${formatFileSize(f.size)})`).join(", ")}`);
    }
    lines.push(`Created: ${task.createdAt.split("T")[0]}`);
    return lines.join("\n");
}
function formatTaskList(tasks, dateRange) {
    const pending = tasks.filter((t) => t.status === "pending").length;
    const done = tasks.filter((t) => t.status === "done").length;
    let summary = `${tasks.length} item${tasks.length !== 1 ? "s" : ""} (${pending} pending, ${done} done)`;
    if (dateRange) {
        if (dateRange.dateFrom && dateRange.dateTo) {
            summary += dateRange.dateFrom === dateRange.dateTo
                ? ` — ${dateRange.dateFrom}`
                : ` — ${dateRange.dateFrom} to ${dateRange.dateTo}`;
        }
        else if (dateRange.dateTo) {
            summary += ` — up to ${dateRange.dateTo}`;
        }
        else if (dateRange.dateFrom) {
            summary += ` — from ${dateRange.dateFrom}`;
        }
    }
    if (tasks.length === 0)
        return summary;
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
    status: zod_1.z
        .enum(["pending", "done", "all"])
        .optional()
        .describe("Filter by status. Default: pending"),
    kind: zod_1.z
        .enum(["task", "event", "all"])
        .optional()
        .describe("Filter by kind. Default: all"),
    dateFrom: zod_1.z
        .string()
        .optional()
        .describe("Start of date range (YYYY-MM-DD). Default: unbounded"),
    dateTo: zod_1.z
        .string()
        .optional()
        .describe("End of date range (YYYY-MM-DD). Default: today"),
    allDates: zod_1.z
        .boolean()
        .optional()
        .describe("When true, return items regardless of date. Overrides dateFrom/dateTo. Default: false"),
};
async function listTasksHandler({ status, kind, dateFrom, dateTo, allDates }, authInfo) {
    const userId = getUserId(authInfo);
    const statusFilter = status === "all" ? undefined : (status ?? "pending");
    const kindFilter = kind === "all" || !kind ? undefined : kind;
    let effectiveDateFrom;
    let effectiveDateTo;
    if (!allDates) {
        const today = new Date().toISOString().substring(0, 10);
        effectiveDateFrom = dateFrom;
        effectiveDateTo = dateTo ?? today;
    }
    const tasks = await (0, db_js_1.listTasks)(userId, {
        status: statusFilter,
        kind: kindFilter,
        dateFrom: effectiveDateFrom,
        dateTo: effectiveDateTo,
    });
    const dateRange = allDates ? undefined : { dateFrom: effectiveDateFrom, dateTo: effectiveDateTo };
    return { tasks, dateRange };
}
function registerTaskTools(server) {
    // --- list-tasks (with UI) ---
    server.registerTool("list-tasks", {
        title: "List Tasks",
        description: "Lists your tasks and events with interactive UI. By default shows pending items due today or earlier (including undated items). " +
            "Use dateFrom/dateTo for a specific date range, or allDates=true to list everything regardless of date.",
        inputSchema: listTasksInputSchema,
        _meta: {
            ui: { resourceUri: RESOURCE_URI },
            "ui/resourceUri": RESOURCE_URI,
        },
    }, async ({ status, kind, dateFrom, dateTo, allDates }, { authInfo }) => {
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
    });
    // --- list-tasks-text (no UI) ---
    server.registerTool("list-tasks-text", {
        title: "List Tasks (Text Only)",
        description: "Lists your tasks and events as plain text without UI. Same filtering as list-tasks. " +
            "Use this when you only need the data without rendering the interactive task manager.",
        inputSchema: listTasksInputSchema,
    }, async ({ status, kind, dateFrom, dateTo, allDates }, { authInfo }) => {
        const { tasks, dateRange } = await listTasksHandler({ status, kind, dateFrom, dateTo, allDates }, authInfo);
        return {
            content: [{ type: "text", text: formatTaskList(tasks, dateRange) }],
        };
    });
    // --- get-task ---
    (0, server_1.registerAppTool)(server, "get-task", {
        title: "Get Task",
        description: "Gets a task by ID with presigned download URLs for attachments",
        inputSchema: {
            taskId: zod_1.z.string().describe("Task ID"),
        },
        _meta: { ui: { resourceUri: RESOURCE_URI } },
    }, async ({ taskId }, { authInfo }) => {
        const userId = getUserId(authInfo);
        const task = await (0, db_js_1.getTask)(userId, taskId);
        if (!task) {
            return {
                content: [{ type: "text", text: `Task not found (${taskId}).` }],
                isError: true,
            };
        }
        const filesWithUrls = await Promise.all(task.files.map(async (f) => {
            const downloadUrl = await (0, s3_js_1.getDownloadUrl)(f.key);
            return { ...f, downloadUrl };
        }));
        const lines = [
            `Title: ${task.title}`,
            `Type: ${task.kind ?? "task"}`,
            `Status: ${task.status}`,
            `ID: ${task.taskId}`,
        ];
        if (task.kind === "event") {
            if (task.startDate)
                lines.push(`Start: ${task.startDate}`);
            if (task.endDate)
                lines.push(`End: ${task.endDate}`);
        }
        else {
            if (task.dueDate)
                lines.push(`Due: ${task.dueDate.includes("T") ? formatDateTime(task.dueDate) : task.dueDate}`);
        }
        if (task.description)
            lines.push(`Description: ${task.description}`);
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
    });
    // --- create-task ---
    (0, server_1.registerAppTool)(server, "create-task", {
        title: "Create Task",
        description: "Creates a new task or event. Use kind='event' with startDate/endDate for events.",
        inputSchema: {
            title: zod_1.z.string().describe("Task or event title"),
            description: zod_1.z.string().optional().describe("Description"),
            kind: zod_1.z.enum(["task", "event"]).optional().describe("Kind: 'task' (default) or 'event'"),
            dueDate: zod_1.z.string().optional().describe("Due date for tasks (YYYY-MM-DD or YYYY-MM-DDTHH:mm for a specific time)"),
            startDate: zod_1.z.string().optional().describe("Start datetime for events (ISO 8601, e.g. 2026-03-14T09:00)"),
            endDate: zod_1.z.string().optional().describe("End datetime for events (ISO 8601, e.g. 2026-03-14T17:00)"),
        },
        _meta: { ui: { resourceUri: RESOURCE_URI } },
    }, async ({ title, description, kind, dueDate, startDate, endDate }, { authInfo }) => {
        const userId = getUserId(authInfo);
        const now = new Date().toISOString();
        const task = {
            userId,
            taskId: (0, ulid_js_1.ulid)(),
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
        await (0, db_js_1.createTask)(task);
        return {
            content: [{ type: "text", text: `Task created:\n\n${formatTaskText(task)}` }],
            structuredContent: { task },
        };
    });
    // --- update-task ---
    server.registerTool("update-task", {
        title: "Update Task",
        description: "Updates a task or event's kind, status, title, description, dates, or files. Set kind to convert between task and event.",
        inputSchema: {
            taskId: zod_1.z.string().describe("Task ID"),
            kind: zod_1.z.enum(["task", "event"]).optional().describe("Convert between task and event"),
            status: zod_1.z.enum(["pending", "done"]).optional().describe("New status"),
            title: zod_1.z.string().optional().describe("New title"),
            description: zod_1.z.string().optional().describe("New description"),
            dueDate: zod_1.z.string().optional().describe("New due date (YYYY-MM-DD or YYYY-MM-DDTHH:mm for a specific time)"),
            startDate: zod_1.z.string().optional().describe("New start datetime (events, ISO 8601)"),
            endDate: zod_1.z.string().optional().describe("New end datetime (events, ISO 8601)"),
            files: zod_1.z.array(zod_1.z.object({
                key: zod_1.z.string(),
                name: zod_1.z.string(),
                size: zod_1.z.number(),
                contentType: zod_1.z.string(),
            })).optional().describe("Updated files list"),
        },
    }, async ({ taskId, kind, status, title, description, dueDate, startDate, endDate, files }, { authInfo }) => {
        const userId = getUserId(authInfo);
        const updates = {};
        const changes = [];
        if (kind !== undefined) {
            updates.kind = kind;
            changes.push(`kind → ${kind}`);
        }
        if (status !== undefined) {
            updates.status = status;
            changes.push(`status → ${status}`);
        }
        if (title !== undefined) {
            updates.title = title;
            changes.push(`title → "${title}"`);
        }
        if (description !== undefined) {
            updates.description = description;
            changes.push("description updated");
        }
        if (dueDate !== undefined) {
            updates.dueDate = dueDate;
            changes.push(`due date → ${dueDate}`);
        }
        if (startDate !== undefined) {
            updates.startDate = startDate;
            changes.push(`start date → ${startDate}`);
        }
        if (endDate !== undefined) {
            updates.endDate = endDate;
            changes.push(`end date → ${endDate}`);
        }
        if (files !== undefined) {
            updates.files = files;
            changes.push(`${files.length} file(s)`);
        }
        const task = await (0, db_js_1.updateTask)(userId, taskId, updates);
        return {
            content: [{ type: "text", text: `Task updated (${changes.join(", ")}):\n\n${formatTaskText(task)}` }],
            structuredContent: { task },
        };
    });
    // --- delete-task ---
    (0, server_1.registerAppTool)(server, "delete-task", {
        title: "Delete Task",
        description: "Deletes a task",
        inputSchema: {
            taskId: zod_1.z.string().describe("Task ID"),
        },
        _meta: { ui: { resourceUri: RESOURCE_URI } },
    }, async ({ taskId }, { authInfo }) => {
        const userId = getUserId(authInfo);
        await (0, db_js_1.deleteTask)(userId, taskId);
        return {
            content: [{ type: "text", text: `Task deleted (${taskId}).` }],
            structuredContent: { deletedTaskId: taskId },
        };
    });
    // --- get-upload-url ---
    server.registerTool("get-upload-url", {
        title: "Get Upload URL",
        description: "Gets a presigned S3 URL for uploading a file attachment",
        inputSchema: {
            taskId: zod_1.z.string().describe("Task ID"),
            fileName: zod_1.z.string().describe("File name"),
            contentType: zod_1.z.string().describe("MIME type"),
        },
    }, async ({ taskId, fileName, contentType }, { authInfo }) => {
        const userId = getUserId(authInfo);
        const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
        const fileKey = `${userId}/${taskId}/${(0, ulid_js_1.ulid)()}-${sanitized}`;
        const uploadUrl = await (0, s3_js_1.getUploadUrl)(fileKey, contentType);
        return {
            content: [{ type: "text", text: `Upload URL for "${fileName}" (expires in 15 min):\n${uploadUrl}\n\nFile key: ${fileKey}\nPUT the file content to the URL with Content-Type: ${contentType}` }],
            structuredContent: { uploadUrl, fileKey },
        };
    });
    // --- get-download-url ---
    server.registerTool("get-download-url", {
        title: "Get Download URL",
        description: "Gets a presigned S3 URL for downloading a file attachment",
        inputSchema: {
            fileKey: zod_1.z.string().describe("S3 file key"),
        },
    }, async ({ fileKey }) => {
        const downloadUrl = await (0, s3_js_1.getDownloadUrl)(fileKey);
        return {
            content: [{ type: "text", text: `Download URL (expires in 15 min):\n${downloadUrl}` }],
            structuredContent: { downloadUrl },
        };
    });
    // --- Resource: task-app.html ---
    (0, server_1.registerAppResource)(server, RESOURCE_URI, RESOURCE_URI, { mimeType: server_1.RESOURCE_MIME_TYPE }, async () => {
        const html = await promises_1.default.readFile(node_path_1.default.join(DIST_DIR, "task-app.html"), "utf-8");
        return {
            contents: [
                { uri: RESOURCE_URI, mimeType: server_1.RESOURCE_MIME_TYPE, text: html },
            ],
        };
    });
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidGFza3MuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyJ0YXNrcy50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7OztBQTBJQSw4Q0FtUkM7QUEzWkQsa0VBQWlIO0FBQ2pILDZCQUF3QjtBQUN4QixnRUFBa0M7QUFDbEMsMERBQTZCO0FBQzdCLDRDQUFzQztBQUN0Qyx3Q0FBc0Y7QUFDdEYsd0NBQTREO0FBRzVELE1BQU0sWUFBWSxHQUFHLDBCQUEwQixDQUFDO0FBRWhELE1BQU0sUUFBUSxHQUFHLFNBQVMsQ0FBQyxRQUFRLENBQUMsbUJBQUksQ0FBQyxJQUFJLENBQUMsS0FBSyxFQUFFLE9BQU8sQ0FBQyxDQUFDO0lBQzVELENBQUMsQ0FBQyxtQkFBSSxDQUFDLElBQUksQ0FBQyxTQUFTLEVBQUUsSUFBSSxFQUFFLElBQUksRUFBRSxNQUFNLENBQUM7SUFDMUMsQ0FBQyxDQUFDLFNBQVMsQ0FBQztBQUVkLFNBQVMsU0FBUyxDQUFDLFFBQWlCO0lBQ2xDLE1BQU0sS0FBSyxHQUFJLFFBQWdELEVBQUUsS0FBSyxDQUFDO0lBQ3ZFLE9BQVEsS0FBSyxFQUFFLE1BQWlCLElBQUksRUFBRSxDQUFDO0FBQ3pDLENBQUM7QUFFRCxTQUFTLGNBQWMsQ0FBQyxLQUFhO0lBQ25DLElBQUksS0FBSyxHQUFHLElBQUk7UUFBRSxPQUFPLEdBQUcsS0FBSyxJQUFJLENBQUM7SUFDdEMsSUFBSSxLQUFLLEdBQUcsSUFBSSxHQUFHLElBQUk7UUFBRSxPQUFPLEdBQUcsQ0FBQyxLQUFLLEdBQUcsSUFBSSxDQUFDLENBQUMsT0FBTyxDQUFDLENBQUMsQ0FBQyxLQUFLLENBQUM7SUFDbEUsT0FBTyxHQUFHLENBQUMsS0FBSyxHQUFHLENBQUMsSUFBSSxHQUFHLElBQUksQ0FBQyxDQUFDLENBQUMsT0FBTyxDQUFDLENBQUMsQ0FBQyxLQUFLLENBQUM7QUFDcEQsQ0FBQztBQUVELFNBQVMsY0FBYyxDQUFDLEVBQVU7SUFDaEMsTUFBTSxDQUFDLEdBQUcsSUFBSSxJQUFJLENBQUMsRUFBRSxDQUFDLENBQUM7SUFDdkIsSUFBSSxLQUFLLENBQUMsQ0FBQyxDQUFDLE9BQU8sRUFBRSxDQUFDO1FBQUUsT0FBTyxFQUFFLENBQUM7SUFDbEMsT0FBTyxDQUFDLENBQUMsY0FBYyxDQUFDLFNBQVMsRUFBRSxFQUFFLFNBQVMsRUFBRSxRQUFRLEVBQUUsU0FBUyxFQUFFLE9BQU8sRUFBRSxDQUFDLENBQUM7QUFDbEYsQ0FBQztBQUVELFNBQVMsY0FBYyxDQUFDLElBQVU7SUFDaEMsTUFBTSxLQUFLLEdBQUc7UUFDWixVQUFVLElBQUksQ0FBQyxLQUFLLEVBQUU7UUFDdEIsU0FBUyxJQUFJLENBQUMsSUFBSSxJQUFJLE1BQU0sRUFBRTtRQUM5QixXQUFXLElBQUksQ0FBQyxNQUFNLEVBQUU7UUFDeEIsT0FBTyxJQUFJLENBQUMsTUFBTSxFQUFFO0tBQ3JCLENBQUM7SUFDRixJQUFJLElBQUksQ0FBQyxJQUFJLEtBQUssT0FBTyxFQUFFLENBQUM7UUFDMUIsSUFBSSxJQUFJLENBQUMsU0FBUztZQUFFLEtBQUssQ0FBQyxJQUFJLENBQUMsVUFBVSxjQUFjLENBQUMsSUFBSSxDQUFDLFNBQVMsQ0FBQyxFQUFFLENBQUMsQ0FBQztRQUMzRSxJQUFJLElBQUksQ0FBQyxPQUFPO1lBQUUsS0FBSyxDQUFDLElBQUksQ0FBQyxRQUFRLGNBQWMsQ0FBQyxJQUFJLENBQUMsT0FBTyxDQUFDLEVBQUUsQ0FBQyxDQUFDO0lBQ3ZFLENBQUM7U0FBTSxDQUFDO1FBQ04sSUFBSSxJQUFJLENBQUMsT0FBTztZQUFFLEtBQUssQ0FBQyxJQUFJLENBQUMsUUFBUSxJQUFJLENBQUMsT0FBTyxDQUFDLFFBQVEsQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDLENBQUMsY0FBYyxDQUFDLElBQUksQ0FBQyxPQUFPLENBQUMsQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDLE9BQU8sRUFBRSxDQUFDLENBQUM7SUFDbkgsQ0FBQztJQUNELElBQUksSUFBSSxDQUFDLFdBQVc7UUFBRSxLQUFLLENBQUMsSUFBSSxDQUFDLGdCQUFnQixJQUFJLENBQUMsV0FBVyxFQUFFLENBQUMsQ0FBQztJQUNyRSxJQUFJLElBQUksQ0FBQyxLQUFLLENBQUMsTUFBTSxHQUFHLENBQUMsRUFBRSxDQUFDO1FBQzFCLEtBQUssQ0FBQyxJQUFJLENBQUMsVUFBVSxJQUFJLENBQUMsS0FBSyxDQUFDLEdBQUcsQ0FBQyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsR0FBRyxDQUFDLENBQUMsSUFBSSxLQUFLLGNBQWMsQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDLEdBQUcsQ0FBQyxDQUFDLElBQUksQ0FBQyxJQUFJLENBQUMsRUFBRSxDQUFDLENBQUM7SUFDcEcsQ0FBQztJQUNELEtBQUssQ0FBQyxJQUFJLENBQUMsWUFBWSxJQUFJLENBQUMsU0FBUyxDQUFDLEtBQUssQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDLENBQUMsRUFBRSxDQUFDLENBQUM7SUFDdkQsT0FBTyxLQUFLLENBQUMsSUFBSSxDQUFDLElBQUksQ0FBQyxDQUFDO0FBQzFCLENBQUM7QUFFRCxTQUFTLGNBQWMsQ0FBQyxLQUFhLEVBQUUsU0FBa0Q7SUFDdkYsTUFBTSxPQUFPLEdBQUcsS0FBSyxDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsQ0FBQyxDQUFDLE1BQU0sS0FBSyxTQUFTLENBQUMsQ0FBQyxNQUFNLENBQUM7SUFDbkUsTUFBTSxJQUFJLEdBQUcsS0FBSyxDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsRUFBRSxFQUFFLENBQUMsQ0FBQyxDQUFDLE1BQU0sS0FBSyxNQUFNLENBQUMsQ0FBQyxNQUFNLENBQUM7SUFDN0QsSUFBSSxPQUFPLEdBQUcsR0FBRyxLQUFLLENBQUMsTUFBTSxRQUFRLEtBQUssQ0FBQyxNQUFNLEtBQUssQ0FBQyxDQUFDLENBQUMsQ0FBQyxHQUFHLENBQUMsQ0FBQyxDQUFDLEVBQUUsS0FBSyxPQUFPLGFBQWEsSUFBSSxRQUFRLENBQUM7SUFFeEcsSUFBSSxTQUFTLEVBQUUsQ0FBQztRQUNkLElBQUksU0FBUyxDQUFDLFFBQVEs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IH0gZnJvbSBcIkBtb2RlbGNvbnRleHRwcm90b2NvbC9zZGsvc2VydmVyL21jcC5qc1wiO1xuaW1wb3J0IHR5cGUgeyBDYWxsVG9vbFJlc3VsdCwgUmVhZFJlc291cmNlUmVzdWx0IH0gZnJvbSBcIkBtb2RlbGNvbnRleHRwcm90b2NvbC9zZGsvdHlwZXMuanNcIjtcbmltcG9ydCB7IHJlZ2lzdGVyQXBwVG9vbCwgcmVnaXN0ZXJBcHBSZXNvdXJjZSwgUkVTT1VSQ0VfTUlNRV9UWVBFIH0gZnJvbSBcIkBtb2RlbGNvbnRleHRwcm90b2NvbC9leHQtYXBwcy9zZXJ2ZXJcIjtcbmltcG9ydCB7IHogfSBmcm9tIFwiem9kXCI7XG5pbXBvcnQgZnMgZnJvbSBcIm5vZGU6ZnMvcHJvbWlzZXNcIjtcbmltcG9ydCBwYXRoIGZyb20gXCJub2RlOnBhdGhcIjtcbmltcG9ydCB7IHVsaWQgfSBmcm9tIFwiLi4vbGliL3VsaWQuanNcIjtcbmltcG9ydCB7IGdldFRhc2ssIGxpc3RUYXNrcywgY3JlYXRlVGFzaywgdXBkYXRlVGFzaywgZGVsZXRlVGFzayB9IGZyb20gXCIuLi9saWIvZGIuanNcIjtcbmltcG9ydCB7IGdldFVwbG9hZFVybCwgZ2V0RG93bmxvYWRVcmwgfSBmcm9tIFwiLi4vbGliL3MzLmpzXCI7XG5pbXBvcnQgdHlwZSB7IFRhc2ssIFRhc2tGaWxlIH0gZnJvbSBcIi4uL2xpYi90eXBlcy5qc1wiO1xuXG5jb25zdCBSRVNPVVJDRV9VUkkgPSBcInVpOi8vdGFza3MvdGFzay1hcHAuaHRtbFwiO1xuXG5jb25zdCBESVNUX0RJUiA9IF9fZGlybmFtZS5lbmRzV2l0aChwYXRoLmpvaW4oXCJzcmNcIiwgXCJ0b29sc1wiKSlcbiAgPyBwYXRoLmpvaW4oX19kaXJuYW1lLCBcIi4uXCIsIFwiLi5cIiwgXCJkaXN0XCIpXG4gIDogX19kaXJuYW1lO1xuXG5mdW5jdGlvbiBnZXRVc2VySWQoYXV0aEluZm86IHVua25vd24pOiBzdHJpbmcge1xuICBjb25zdCBleHRyYSA9IChhdXRoSW5mbyBhcyB7IGV4dHJhPzogUmVjb3JkPHN0cmluZywgdW5rbm93bj4gfSk/LmV4dHJhO1xuICByZXR1cm4gKGV4dHJhPy51c2VySWQgYXMgc3RyaW5nKSA/PyBcIlwiO1xufVxuXG5mdW5jdGlvbiBmb3JtYXRGaWxlU2l6ZShieXRlczogbnVtYmVyKTogc3RyaW5nIHtcbiAgaWYgKGJ5dGVzIDwgMTAyNCkgcmV0dXJuIGAke2J5dGVzfSBCYDtcbiAgaWYgKGJ5dGVzIDwgMTAyNCAqIDEwMjQpIHJldHVybiBgJHsoYnl0ZXMgLyAxMDI0KS50b0ZpeGVkKDEpfSBLQmA7XG4gIHJldHVybiBgJHsoYnl0ZXMgLyAoMTAyNCAqIDEwMjQpKS50b0ZpeGVkKDEpfSBNQmA7XG59XG5cbmZ1bmN0aW9uIGZvcm1hdERhdGVUaW1lKGR0OiBzdHJpbmcpOiBzdHJpbmcge1xuICBjb25zdCBkID0gbmV3IERhdGUoZHQpO1xuICBpZiAoaXNOYU4oZC5nZXRUaW1lKCkpKSByZXR1cm4gZHQ7XG4gIHJldHVybiBkLnRvTG9jYWxlU3RyaW5nKHVuZGVmaW5lZCwgeyBkYXRlU3R5bGU6IFwibWVkaXVtXCIsIHRpbWVTdHlsZTogXCJzaG9ydFwiIH0pO1xufVxuXG5mdW5jdGlvbiBmb3JtYXRUYXNrVGV4dCh0YXNrOiBUYXNrKTogc3RyaW5nIHtcbiAgY29uc3QgbGluZXMgPSBbXG4gICAgYFRpdGxlOiAke3Rhc2sudGl0bGV9YCxcbiAgICBgVHlwZTogJHt0YXNrLmtpbmQgPz8gXCJ0YXNrXCJ9YCxcbiAgICBgU3RhdHVzOiAke3Rhc2suc3RhdHVzfWAsXG4gICAgYElEOiAke3Rhc2sudGFza0lkfWAsXG4gIF07XG4gIGlmICh0YXNrLmtpbmQgPT09IFwiZXZlbnRcIikge1xuICAgIGlmICh0YXNrLnN0YXJ0RGF0ZSkgbGluZXMucHVzaChgU3RhcnQ6ICR7Zm9ybWF0RGF0ZVRpbWUodGFzay5zdGFydERhdGUpfWApO1xuICAgIGlmICh0YXNrLmVuZERhdGUpIGxpbmVzLnB1c2goYEVuZDogJHtmb3JtYXREYXRlVGltZSh0YXNrLmVuZERhdGUpfWApO1xuICB9IGVsc2Uge1xuICAgIGlmICh0YXNrLmR1ZURhdGUpIGxpbmVzLnB1c2goYER1ZTogJHt0YXNrLmR1ZURhdGUuaW5jbHVkZXMoXCJUXCIpID8gZm9ybWF0RGF0ZVRpbWUodGFzay5kdWVEYXRlKSA6IHRhc2suZHVlRGF0ZX1gKTtcbiAgfVxuICBpZiAodGFzay5kZXNjcmlwdGlvbikgbGluZXMucHVzaChgRGVzY3JpcHRpb246ICR7dGFzay5kZXNjcmlwdGlvbn1gKTtcbiAgaWYgKHRhc2suZmlsZXMubGVuZ3RoID4gMCkge1xuICAgIGxpbmVzLnB1c2goYEZpbGVzOiAke3Rhc2suZmlsZXMubWFwKChmKSA9PiBgJHtmLm5hbWV9ICgke2Zvcm1hdEZpbGVTaXplKGYuc2l6ZSl9KWApLmpvaW4oXCIsIFwiKX1gKTtcbiAgfVxuICBsaW5lcy5wdXNoKGBDcmVhdGVkOiAke3Rhc2suY3JlYXRlZEF0LnNwbGl0KFwiVFwiKVswXX1gKTtcbiAgcmV0dXJuIGxpbmVzLmpvaW4oXCJcXG5cIik7XG59XG5cbmZ1bmN0aW9uIGZvcm1hdFRhc2tMaXN0KHRhc2tzOiBUYXNrW10sIGRhdGVSYW5nZT86IHsgZGF0ZUZyb20/OiBzdHJpbmc7IGRhdGVUbz86IHN0cmluZyB9KTogc3RyaW5nIHtcbiAgY29uc3QgcGVuZGluZyA9IHRhc2tzLmZpbHRlcigodCkgPT4gdC5zdGF0dXMgPT09IFwicGVuZGluZ1wiKS5sZW5ndGg7XG4gIGNvbnN0IGRvbmUgPSB0YXNrcy5maWx0ZXIoKHQpID0+IHQuc3RhdHVzID09PSBcImRvbmVcIikubGVuZ3RoO1xuICBsZXQgc3VtbWFyeSA9IGAke3Rhc2tzLmxlbmd0aH0gaXRlbSR7dGFza3MubGVuZ3RoICE9PSAxID8gXCJzXCIgOiBcIlwifSAoJHtwZW5kaW5nfSBwZW5kaW5nLCAke2RvbmV9IGRvbmUpYDtcblxuICBpZiAoZGF0ZVJhbmdlKSB7XG4gICAgaWYgKGRhdGVSYW5nZS5kYXRlRnJvbSAmJiBkYXRlUmFuZ2UuZGF0ZVRvKSB7XG4gICAgICBzdW1tYXJ5ICs9IGRhdGVSYW5nZS5kYXRlRnJvbSA9PT0gZGF0ZVJhbmdlLmRhdGVUb1xuICAgICAgICA/IGAg4oCUICR7ZGF0ZVJhbmdlLmRhdGVGcm9tfWBcbiAgICAgICAgOiBgIOKAlCAke2RhdGVSYW5nZS5kYXRlRnJvbX0gdG8gJHtkYXRlUmFuZ2UuZGF0ZVRvfWA7XG4gICAgfSBlbHNlIGlmIChkYXRlUmFuZ2UuZGF0ZVRvKSB7XG4gICAgICBzdW1tYXJ5ICs9IGAg4oCUIHVwIHRvICR7ZGF0ZVJhbmdlLmRhdGVUb31gO1xuICAgIH0gZWxzZSBpZiAoZGF0ZVJhbmdlLmRhdGVGcm9tKSB7XG4gICAgICBzdW1tYXJ5ICs9IGAg4oCUIGZyb20gJHtkYXRlUmFuZ2UuZGF0ZUZyb219YDtcbiAgICB9XG4gIH1cblxuICBpZiAodGFza3MubGVuZ3RoID09PSAwKSByZXR1cm4gc3VtbWFyeTtcblxuICBjb25zdCBsaW5lcyA9IHRhc2tzLm1hcCgodCkgPT4ge1xuICAgIGNvbnN0IGNoZWNrID0gdC5zdGF0dXMgPT09IFwiZG9uZVwiID8gXCJbeF1cIiA6IFwiWyBdXCI7XG4gICAgY29uc3Qga2luZCA9ICh0LmtpbmQgPz8gXCJ0YXNrXCIpID09PSBcImV2ZW50XCIgPyBcIltldmVudF0gXCIgOiBcIlwiO1xuICAgIGNvbnN0IGRhdGVzID0gdC5raW5kID09PSBcImV2ZW50XCJcbiAgICAgID8gKHQuc3RhcnREYXRlID8gYCAoJHt0LnN0YXJ0RGF0ZX0ke3QuZW5kRGF0ZSA/IGAg4oaSICR7dC5lbmREYXRlfWAgOiBcIlwifSlgIDogXCJcIilcbiAgICAgIDogKHQuZHVlRGF0ZSA/IGAgKGR1ZSAke3QuZHVlRGF0ZX0pYCA6IFwiXCIpO1xuICAgIGNvbnN0IGZpbGVzID0gdC5maWxlcy5sZW5ndGggPiAwID8gYCBbJHt0LmZpbGVzLmxlbmd0aH0gZmlsZSR7dC5maWxlcy5sZW5ndGggIT09IDEgPyBcInNcIiA6IFwiXCJ9XWAgOiBcIlwiO1xuICAgIHJldHVybiBgJHtjaGVja30gJHtraW5kfSR7dC50aXRsZX0ke2RhdGVzfSR7ZmlsZXN9IChpZDogJHt0LnRhc2tJZH0pYDtcbiAgfSk7XG5cbiAgcmV0dXJuIGAke3N1bW1hcnl9XFxuXFxuJHtsaW5lcy5qb2luKFwiXFxuXCIpfWA7XG59XG5cbmNvbnN0IGxpc3RUYXNrc0lucHV0U2NoZW1hID0ge1xuICBzdGF0dXM6IHpcbiAgICAuZW51bShbXCJwZW5kaW5nXCIsIFwiZG9uZVwiLCBcImFsbFwiXSlcbiAgICAub3B0aW9uYWwoKVxuICAgIC5kZXNjcmliZShcIkZpbHRlciBieSBzdGF0dXMuIERlZmF1bHQ6IHBlbmRpbmdcIiksXG4gIGtpbmQ6IHpcbiAgICAuZW51bShbXCJ0YXNrXCIsIFwiZXZlbnRcIiwgXCJhbGxcIl0pXG4gICAgLm9wdGlvbmFsKClcbiAgICAuZGVzY3JpYmUoXCJGaWx0ZXIgYnkga2luZC4gRGVmYXVsdDogYWxsXCIpLFxuICBkYXRlRnJvbTogelxuICAgIC5zdHJpbmcoKVxuICAgIC5vcHRpb25hbCgpXG4gICAgLmRlc2NyaWJlKFwiU3RhcnQgb2YgZGF0ZSByYW5nZSAoWVlZWS1NTS1ERCkuIERlZmF1bHQ6IHVuYm91bmRlZFwiKSxcbiAgZGF0ZVRvOiB6XG4gICAgLnN0cmluZygpXG4gICAgLm9wdGlvbmFsKClcbiAgICAuZGVzY3JpYmUoXCJFbmQgb2YgZGF0ZSByYW5nZSAoWVlZWS1NTS1ERCkuIERlZmF1bHQ6IHRvZGF5XCIpLFxuICBhbGxEYXRlczogelxuICAgIC5ib29sZWFuKClcbiAgICAub3B0aW9uYWwoKVxuICAgIC5kZXNjcmliZShcIldoZW4gdHJ1ZSwgcmV0dXJuIGl0ZW1zIHJlZ2FyZGxlc3Mgb2YgZGF0ZS4gT3ZlcnJpZGVzIGRhdGVGcm9tL2RhdGVUby4gRGVmYXVsdDogZmFsc2VcIiksXG59O1xuXG5hc3luYyBmdW5jdGlvbiBsaXN0VGFza3NIYW5kbGVyKFxuICB7IHN0YXR1cywga2luZCwgZGF0ZUZyb20sIGRhdGVUbywgYWxsRGF0ZXMgfTogeyBzdGF0dXM/OiBzdHJpbmc7IGtpbmQ/OiBzdHJpbmc7IGRhdGVGcm9tPzogc3RyaW5nOyBkYXRlVG8/OiBzdHJpbmc7IGFsbERhdGVzPzogYm9vbGVhbiB9LFxuICBhdXRoSW5mbzogdW5rbm93blxuKSB7XG4gIGNvbnN0IHVzZXJJZCA9IGdldFVzZXJJZChhdXRoSW5mbyk7XG4gIGNvbnN0IHN0YXR1c0ZpbHRlciA9IHN0YXR1cyA9PT0gXCJhbGxcIiA/IHVuZGVmaW5lZCA6ICgoc3RhdHVzID8/IFwicGVuZGluZ1wiKSBhcyBcInBlbmRpbmdcIiB8IFwiZG9uZVwiKTtcbiAgY29uc3Qga2luZEZpbHRlciA9IGtpbmQgPT09IFwiYWxsXCIgfHwgIWtpbmQgPyB1bmRlZmluZWQgOiAoa2luZCBhcyBcInRhc2tcIiB8IFwiZXZlbnRcIik7XG5cbiAgbGV0IGVmZmVjdGl2ZURhdGVGcm9tOiBzdHJpbmcgfCB1bmRlZmluZWQ7XG4gIGxldCBlZmZlY3RpdmVEYXRlVG86IHN0cmluZyB8IHVuZGVmaW5lZDtcblxuICBpZiAoIWFsbERhdGVzKSB7XG4gICAgY29uc3QgdG9kYXkgPSBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCkuc3Vic3RyaW5nKDAsIDEwKTtcbiAgICBlZmZlY3RpdmVEYXRlRnJvbSA9IGRhdGVGcm9tO1xuICAgIGVmZmVjdGl2ZURhdGVUbyA9IGRhdGVUbyA/PyB0b2RheTtcbiAgfVxuXG4gIGNvbnN0IHRhc2tzID0gYXdhaXQgbGlzdFRhc2tzKHVzZXJJZCwge1xuICAgIHN0YXR1czogc3RhdHVzRmlsdGVyLFxuICAgIGtpbmQ6IGtpbmRGaWx0ZXIsXG4gICAgZGF0ZUZyb206IGVmZmVjdGl2ZURhdGVGcm9tLFxuICAgIGRhdGVUbzogZWZmZWN0aXZlRGF0ZVRvLFxuICB9KTtcblxuICBjb25zdCBkYXRlUmFuZ2UgPSBhbGxEYXRlcyA/IHVuZGVmaW5lZCA6IHsgZGF0ZUZyb206IGVmZmVjdGl2ZURhdGVGcm9tLCBkYXRlVG86IGVmZmVjdGl2ZURhdGVUbyB9O1xuICByZXR1cm4geyB0YXNrcywgZGF0ZVJhbmdlIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlclRhc2tUb29scyhzZXJ2ZXI6IE1jcFNlcnZlcikge1xuICAvLyAtLS0gbGlzdC10YXNrcyAod2l0aCBVSSkgLS0tXG4gIHNlcnZlci5yZWdpc3RlclRvb2woXG4gICAgXCJsaXN0LXRhc2tzXCIsXG4gICAge1xuICAgICAgdGl0bGU6IFwiTGlzdCBUYXNrc1wiLFxuICAgICAgZGVzY3JpcHRpb246XG4gICAgICAgIFwiTGlzdHMgeW91ciB0YXNrcyBhbmQgZXZlbnRzIHdpdGggaW50ZXJhY3RpdmUgVUkuIEJ5IGRlZmF1bHQgc2hvd3MgcGVuZGluZyBpdGVtcyBkdWUgdG9kYXkgb3IgZWFybGllciAoaW5jbHVkaW5nIHVuZGF0ZWQgaXRlbXMpLiBcIiArXG4gICAgICAgIFwiVXNlIGRhdGVGcm9tL2RhdGVUbyBmb3IgYSBzcGVjaWZpYyBkYXRlIHJhbmdlLCBvciBhbGxEYXRlcz10cnVlIHRvIGxpc3QgZXZlcnl0aGluZyByZWdhcmRsZXNzIG9mIGRhdGUuXCIsXG4gICAgICBpbnB1dFNjaGVtYTogbGlzdFRhc2tzSW5wdXRTY2hlbWEsXG4gICAgICBfbWV0YToge1xuICAgICAgICB1aTogeyByZXNvdXJjZVVyaTogUkVTT1VSQ0VfVVJJIH0sXG4gICAgICAgIFwidWkvcmVzb3VyY2VVcmlcIjogUkVTT1VSQ0VfVVJJLFxuICAgICAgfSxcbiAgICB9LFxuICAgIGFzeW5jICh7IHN0YXR1cywga2luZCwgZGF0ZUZyb20sIGRhdGVUbywgYWxsRGF0ZXMgfSwgeyBhdXRoSW5mbyB9KTogUHJvbWlzZTxDYWxsVG9vbFJlc3VsdD4gPT4ge1xuICAgICAgY29uc3QgeyB0YXNrcywgZGF0ZVJhbmdlIH0gPSBhd2FpdCBsaXN0VGFza3NIYW5kbGVyKHsgc3RhdHVzLCBraW5kLCBkYXRlRnJvbSwgZGF0ZVRvLCBhbGxEYXRlcyB9LCBhdXRoSW5mbyk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBjb250ZW50OiBbeyB0eXBlOiBcInRleHRcIiwgdGV4dDogZm9ybWF0VGFza0xpc3QodGFza3MsIGRhdGVSYW5nZSkgfV0sXG4gICAgICAgIHN0cnVjdHVyZWRDb250ZW50OiB7XG4gICAgICAgICAgdGFza3MsXG4gICAgICAgICAgY291bnRzOiB7XG4gICAgICAgICAgICB0b3RhbDogdGFza3MubGVuZ3RoLFxuICAgICAgICAgICAgcGVuZGluZzogdGFza3MuZmlsdGVyKCh0KSA9PiB0LnN0YXR1cyA9PT0gXCJwZW5kaW5nXCIpLmxlbmd0aCxcbiAgICAgICAgICAgIGRvbmU6IHRhc2tzLmZpbHRlcigodCkgPT4gdC5zdGF0dXMgPT09IFwiZG9uZVwiKS5sZW5ndGgsXG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIH07XG4gICAgfVxuICApO1xuXG4gIC8vIC0tLSBsaXN0LXRhc2tzLXRleHQgKG5vIFVJKSAtLS1cbiAgc2VydmVyLnJlZ2lzdGVyVG9vbChcbiAgICBcImxpc3QtdGFza3MtdGV4dFwiLFxuICAgIHtcbiAgICAgIHRpdGxlOiBcIkxpc3QgVGFza3MgKFRleHQgT25seSlcIixcbiAgICAgIGRlc2NyaXB0aW9uOlxuICAgICAgICBcIkxpc3RzIHlvdXIgdGFza3MgYW5kIGV2ZW50cyBhcyBwbGFpbiB0ZXh0IHdpdGhvdXQgVUkuIFNhbWUgZmlsdGVyaW5nIGFzIGxpc3QtdGFza3MuIFwiICtcbiAgICAgICAgXCJVc2UgdGhpcyB3aGVuIHlvdSBvbmx5IG5lZWQgdGhlIGRhdGEgd2l0aG91dCByZW5kZXJpbmcgdGhlIGludGVyYWN0aXZlIHRhc2sgbWFuYWdlci5cIixcbiAgICAgIGlucHV0U2NoZW1hOiBsaXN0VGFza3NJbnB1dFNjaGVtYSxcbiAgICB9LFxuICAgIGFzeW5jICh7IHN0YXR1cywga2luZCwgZGF0ZUZyb20sIGRhdGVUbywgYWxsRGF0ZXMgfSwgeyBhdXRoSW5mbyB9KTogUHJvbWlzZTxDYWxsVG9vbFJlc3VsdD4gPT4ge1xuICAgICAgY29uc3QgeyB0YXNrcywgZGF0ZVJhbmdlIH0gPSBhd2FpdCBsaXN0VGFza3NIYW5kbGVyKHsgc3RhdHVzLCBraW5kLCBkYXRlRnJvbSwgZGF0ZVRvLCBhbGxEYXRlcyB9LCBhdXRoSW5mbyk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBjb250ZW50OiBbeyB0eXBlOiBcInRleHRcIiwgdGV4dDogZm9ybWF0VGFza0xpc3QodGFza3MsIGRhdGVSYW5nZSkgfV0sXG4gICAgICB9O1xuICAgIH1cbiAgKTtcblxuICAvLyAtLS0gZ2V0LXRhc2sgLS0tXG4gIHJlZ2lzdGVyQXBwVG9vbChcbiAgICBzZXJ2ZXIsXG4gICAgXCJnZXQtdGFza1wiLFxuICAgIHtcbiAgICAgIHRpdGxlOiBcIkdldCBUYXNrXCIsXG4gICAgICBkZXNjcmlwdGlvbjogXCJHZXRzIGEgdGFzayBieSBJRCB3aXRoIHByZXNpZ25lZCBkb3dubG9hZCBVUkxzIGZvciBhdHRhY2htZW50c1wiLFxuICAgICAgaW5wdXRTY2hlbWE6IHtcbiAgICAgICAgdGFza0lkOiB6LnN0cmluZygpLmRlc2NyaWJlKFwiVGFzayBJRFwiKSxcbiAgICAgIH0sXG4gICAgICBfbWV0YTogeyB1aTogeyByZXNvdXJjZVVyaTogUkVTT1VSQ0VfVVJJIH0gfSxcbiAgICB9LFxuICAgIGFzeW5jICh7IHRhc2tJZCB9LCB7IGF1dGhJbmZvIH0pOiBQcm9taXNlPENhbGxUb29sUmVzdWx0PiA9PiB7XG4gICAgICBjb25zdCB1c2VySWQgPSBnZXRVc2VySWQoYXV0aEluZm8pO1xuICAgICAgY29uc3QgdGFzayA9IGF3YWl0IGdldFRhc2sodXNlcklkLCB0YXNrSWQpO1xuICAgICAgaWYgKCF0YXNrKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgY29udGVudDogW3sgdHlwZTogXCJ0ZXh0XCIsIHRleHQ6IGBUYXNrIG5vdCBmb3VuZCAoJHt0YXNrSWR9KS5gIH1dLFxuICAgICAgICAgIGlzRXJyb3I6IHRydWUsXG4gICAgICAgIH07XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGZpbGVzV2l0aFVybHMgPSBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgdGFzay5maWxlcy5tYXAoYXN5bmMgKGYpID0+IHtcbiAgICAgICAgICBjb25zdCBkb3dubG9hZFVybCA9IGF3YWl0IGdldERvd25sb2FkVXJsKGYua2V5KTtcbiAgICAgICAgICByZXR1cm4geyAuLi5mLCBkb3dubG9hZFVybCB9O1xuICAgICAgICB9KVxuICAgICAgKTtcblxuICAgICAgY29uc3QgbGluZXMgPSBbXG4gICAgICAgIGBUaXRsZTogJHt0YXNrLnRpdGxlfWAsXG4gICAgICAgIGBUeXBlOiAke3Rhc2sua2luZCA/PyBcInRhc2tcIn1gLFxuICAgICAgICBgU3RhdHVzOiAke3Rhc2suc3RhdHVzfWAsXG4gICAgICAgIGBJRDogJHt0YXNrLnRhc2tJZH1gLFxuICAgICAgXTtcbiAgICAgIGlmICh0YXNrLmtpbmQgPT09IFwiZXZlbnRcIikge1xuICAgICAgICBpZiAodGFzay5zdGFydERhdGUpIGxpbmVzLnB1c2goYFN0YXJ0OiAke3Rhc2suc3RhcnREYXRlfWApO1xuICAgICAgICBpZiAodGFzay5lbmREYXRlKSBsaW5lcy5wdXNoKGBFbmQ6ICR7dGFzay5lbmREYXRlfWApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgaWYgKHRhc2suZHVlRGF0ZSkgbGluZXMucHVzaChgRHVlOiAke3Rhc2suZHVlRGF0ZS5pbmNsdWRlcyhcIlRcIikgPyBmb3JtYXREYXRlVGltZSh0YXNrLmR1ZURhdGUpIDogdGFzay5kdWVEYXRlfWApO1xuICAgICAgfVxuICAgICAgaWYgKHRhc2suZGVzY3JpcHRpb24pIGxpbmVzLnB1c2goYERlc2NyaXB0aW9uOiAke3Rhc2suZGVzY3JpcHRpb259YCk7XG4gICAgICBpZiAoZmlsZXNXaXRoVXJscy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGxpbmVzLnB1c2goYFxcbkZpbGVzOmApO1xuICAgICAgICBmb3IgKGNvbnN0IGYgb2YgZmlsZXNXaXRoVXJscykge1xuICAgICAgICAgIGxpbmVzLnB1c2goYCAgLSAke2YubmFtZX0gKCR7Zm9ybWF0RmlsZVNpemUoZi5zaXplKX0pOiAke2YuZG93bmxvYWRVcmx9YCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGxpbmVzLnB1c2goYENyZWF0ZWQ6ICR7dGFzay5jcmVhdGVkQXQuc3BsaXQoXCJUXCIpWzBdfWApO1xuXG4gICAgICByZXR1cm4ge1xuICAgICAgICBjb250ZW50OiBbeyB0eXBlOiBcInRleHRcIiwgdGV4dDogbGluZXMuam9pbihcIlxcblwiKSB9XSxcbiAgICAgICAgc3RydWN0dXJlZENvbnRlbnQ6IHsgdGFzazogeyAuLi50YXNrLCBmaWxlczogZmlsZXNXaXRoVXJscyB9IH0sXG4gICAgICB9O1xuICAgIH1cbiAgKTtcblxuICAvLyAtLS0gY3JlYXRlLXRhc2sgLS0tXG4gIHJlZ2lzdGVyQXBwVG9vbChcbiAgICBzZXJ2ZXIsXG4gICAgXCJjcmVhdGUtdGFza1wiLFxuICAgIHtcbiAgICAgIHRpdGxlOiBcIkNyZWF0ZSBUYXNrXCIsXG4gICAgICBkZXNjcmlwdGlvbjogXCJDcmVhdGVzIGEgbmV3IHRhc2sgb3IgZXZlbnQuIFVzZSBraW5kPSdldmVudCcgd2l0aCBzdGFydERhdGUvZW5kRGF0ZSBmb3IgZXZlbnRzLlwiLFxuICAgICAgaW5wdXRTY2hlbWE6IHtcbiAgICAgICAgdGl0bGU6IHouc3RyaW5nKCkuZGVzY3JpYmUoXCJUYXNrIG9yIGV2ZW50IHRpdGxlXCIpLFxuICAgICAgICBkZXNjcmlwdGlvbjogei5zdHJpbmcoKS5vcHRpb25hbCgpLmRlc2NyaWJlKFwiRGVzY3JpcHRpb25cIiksXG4gICAgICAgIGtpbmQ6IHouZW51bShbXCJ0YXNrXCIsIFwiZXZlbnRcIl0pLm9wdGlvbmFsKCkuZGVzY3JpYmUoXCJLaW5kOiAndGFzaycgKGRlZmF1bHQpIG9yICdldmVudCdcIiksXG4gICAgICAgIGR1ZURhdGU6IHouc3RyaW5nKCkub3B0aW9uYWwoKS5kZXNjcmliZShcIkR1ZSBkYXRlIGZvciB0YXNrcyAoWVlZWS1NTS1ERCBvciBZWVlZLU1NLUREVEhIOm1tIGZvciBhIHNwZWNpZmljIHRpbWUpXCIpLFxuICAgICAgICBzdGFydERhdGU6IHouc3RyaW5nKCkub3B0aW9uYWwoKS5kZXNjcmliZShcIlN0YXJ0IGRhdGV0aW1lIGZvciBldmVudHMgKElTTyA4NjAxLCBlLmcuIDIwMjYtMDMtMTRUMDk6MDApXCIpLFxuICAgICAgICBlbmREYXRlOiB6LnN0cmluZygpLm9wdGlvbmFsKCkuZGVzY3JpYmUoXCJFbmQgZGF0ZXRpbWUgZm9yIGV2ZW50cyAoSVNPIDg2MDEsIGUuZy4gMjAyNi0wMy0xNFQxNzowMClcIiksXG4gICAgICB9LFxuICAgICAgX21ldGE6IHsgdWk6IHsgcmVzb3VyY2VVcmk6IFJFU09VUkNFX1VSSSB9IH0sXG4gICAgfSxcbiAgICBhc3luYyAoeyB0aXRsZSwgZGVzY3JpcHRpb24sIGtpbmQsIGR1ZURhdGUsIHN0YXJ0RGF0ZSwgZW5kRGF0ZSB9LCB7IGF1dGhJbmZvIH0pOiBQcm9taXNlPENhbGxUb29sUmVzdWx0PiA9PiB7XG4gICAgICBjb25zdCB1c2VySWQgPSBnZXRVc2VySWQoYXV0aEluZm8pO1xuICAgICAgY29uc3Qgbm93ID0gbmV3IERhdGUoKS50b0lTT1N0cmluZygpO1xuICAgICAgY29uc3QgdGFzazogVGFzayA9IHtcbiAgICAgICAgdXNlcklkLFxuICAgICAgICB0YXNrSWQ6IHVsaWQoKSxcbiAgICAgICAgdGl0bGUsXG4gICAgICAgIGRlc2NyaXB0aW9uLFxuICAgICAgICBzdGF0dXM6IFwicGVuZGluZ1wiLFxuICAgICAgICBraW5kOiBraW5kID8/IFwidGFza1wiLFxuICAgICAgICBkdWVEYXRlLFxuICAgICAgICBzdGFydERhdGUsXG4gICAgICAgIGVuZERhdGUsXG4gICAgICAgIGNyZWF0ZWRBdDogbm93LFxuICAgICAgICB1cGRhdGVkQXQ6IG5vdyxcbiAgICAgICAgZmlsZXM6IFtdLFxuICAgICAgfTtcbiAgICAgIGF3YWl0IGNyZWF0ZVRhc2sodGFzayk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBjb250ZW50OiBbeyB0eXBlOiBcInRleHRcIiwgdGV4dDogYFRhc2sgY3JlYXRlZDpcXG5cXG4ke2Zvcm1hdFRhc2tUZXh0KHRhc2spfWAgfV0sXG4gICAgICAgIHN0cnVjdHVyZWRDb250ZW50OiB7IHRhc2sgfSxcbiAgICAgIH07XG4gICAgfVxuICApO1xuXG4gIC8vIC0tLSB1cGRhdGUtdGFzayAtLS1cbiAgc2VydmVyLnJlZ2lzdGVyVG9vbChcbiAgICBcInVwZGF0ZS10YXNrXCIsXG4gICAge1xuICAgICAgdGl0bGU6IFwiVXBkYXRlIFRhc2tcIixcbiAgICAgIGRlc2NyaXB0aW9uOiBcIlVwZGF0ZXMgYSB0YXNrIG9yIGV2ZW50J3Mga2luZCwgc3RhdHVzLCB0aXRsZSwgZGVzY3JpcHRpb24sIGRhdGVzLCBvciBmaWxlcy4gU2V0IGtpbmQgdG8gY29udmVydCBiZXR3ZWVuIHRhc2sgYW5kIGV2ZW50LlwiLFxuICAgICAgaW5wdXRTY2hlbWE6IHtcbiAgICAgICAgdGFza0lkOiB6LnN0cmluZygpLmRlc2NyaWJlKFwiVGFzayBJRFwiKSxcbiAgICAgICAga2luZDogei5lbnVtKFtcInRhc2tcIiwgXCJldmVudFwiXSkub3B0aW9uYWwoKS5kZXNjcmliZShcIkNvbnZlcnQgYmV0d2VlbiB0YXNrIGFuZCBldmVudFwiKSxcbiAgICAgICAgc3RhdHVzOiB6LmVudW0oW1wicGVuZGluZ1wiLCBcImRvbmVcIl0pLm9wdGlvbmFsKCkuZGVzY3JpYmUoXCJOZXcgc3RhdHVzXCIpLFxuICAgICAgICB0aXRsZTogei5zdHJpbmcoKS5vcHRpb25hbCgpLmRlc2NyaWJlKFwiTmV3IHRpdGxlXCIpLFxuICAgICAgICBkZXNjcmlwdGlvbjogei5zdHJpbmcoKS5vcHRpb25hbCgpLmRlc2NyaWJlKFwiTmV3IGRlc2NyaXB0aW9uXCIpLFxuICAgICAgICBkdWVEYXRlOiB6LnN0cmluZygpLm9wdGlvbmFsKCkuZGVzY3JpYmUoXCJOZXcgZHVlIGRhdGUgKFlZWVktTU0tREQgb3IgWVlZWS1NTS1ERFRISDptbSBmb3IgYSBzcGVjaWZpYyB0aW1lKVwiKSxcbiAgICAgICAgc3RhcnREYXRlOiB6LnN0cmluZygpLm9wdGlvbmFsKCkuZGVzY3JpYmUoXCJOZXcgc3RhcnQgZGF0ZXRpbWUgKGV2ZW50cywgSVNPIDg2MDEpXCIpLFxuICAgICAgICBlbmREYXRlOiB6LnN0cmluZygpLm9wdGlvbmFsKCkuZGVzY3JpYmUoXCJOZXcgZW5kIGRhdGV0aW1lIChldmVudHMsIElTTyA4NjAxKVwiKSxcbiAgICAgICAgZmlsZXM6IHouYXJyYXkoei5vYmplY3Qoe1xuICAgICAgICAgIGtleTogei5zdHJpbmcoKSxcbiAgICAgICAgICBuYW1lOiB6LnN0cmluZygpLFxuICAgICAgICAgIHNpemU6IHoubnVtYmVyKCksXG4gICAgICAgICAgY29udGVudFR5cGU6IHouc3RyaW5nKCksXG4gICAgICAgIH0pKS5vcHRpb25hbCgpLmRlc2NyaWJlKFwiVXBkYXRlZCBmaWxlcyBsaXN0XCIpLFxuICAgICAgfSxcbiAgICB9LFxuICAgIGFzeW5jICh7IHRhc2tJZCwga2luZCwgc3RhdHVzLCB0aXRsZSwgZGVzY3JpcHRpb24sIGR1ZURhdGUsIHN0YXJ0RGF0ZSwgZW5kRGF0ZSwgZmlsZXMgfSwgeyBhdXRoSW5mbyB9KTogUHJvbWlzZTxDYWxsVG9vbFJlc3VsdD4gPT4ge1xuICAgICAgY29uc3QgdXNlcklkID0gZ2V0VXNlcklkKGF1dGhJbmZvKTtcbiAgICAgIGNvbnN0IHVwZGF0ZXM6IFJlY29yZDxzdHJpbmcsIHVua25vd24+ID0ge307XG4gICAgICBjb25zdCBjaGFuZ2VzOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgaWYgKGtpbmQgIT09IHVuZGVmaW5lZCkgeyB1cGRhdGVzLmtpbmQgPSBraW5kOyBjaGFuZ2VzLnB1c2goYGtpbmQg4oaSICR7a2luZH1gKTsgfVxuICAgICAgaWYgKHN0YXR1cyAhPT0gdW5kZWZpbmVkKSB7IHVwZGF0ZXMuc3RhdHVzID0gc3RhdHVzOyBjaGFuZ2VzLnB1c2goYHN0YXR1cyDihpIgJHtzdGF0dXN9YCk7IH1cbiAgICAgIGlmICh0aXRsZSAhPT0gdW5kZWZpbmVkKSB7IHVwZGF0ZXMudGl0bGUgPSB0aXRsZTsgY2hhbmdlcy5wdXNoKGB0aXRsZSDihpIgXCIke3RpdGxlfVwiYCk7IH1cbiAgICAgIGlmIChkZXNjcmlwdGlvbiAhPT0gdW5kZWZpbmVkKSB7IHVwZGF0ZXMuZGVzY3JpcHRpb24gPSBkZXNjcmlwdGlvbjsgY2hhbmdlcy5wdXNoKFwiZGVzY3JpcHRpb24gdXBkYXRlZFwiKTsgfVxuICAgICAgaWYgKGR1ZURhdGUgIT09IHVuZGVmaW5lZCkgeyB1cGRhdGVzLmR1ZURhdGUgPSBkdWVEYXRlOyBjaGFuZ2VzLnB1c2goYGR1ZSBkYXRlIOKGkiAke2R1ZURhdGV9YCk7IH1cbiAgICAgIGlmIChzdGFydERhdGUgIT09IHVuZGVmaW5lZCkgeyB1cGRhdGVzLnN0YXJ0RGF0ZSA9IHN0YXJ0RGF0ZTsgY2hhbmdlcy5wdXNoKGBzdGFydCBkYXRlIOKGkiAke3N0YXJ0RGF0ZX1gKTsgfVxuICAgICAgaWYgKGVuZERhdGUgIT09IHVuZGVmaW5lZCkgeyB1cGRhdGVzLmVuZERhdGUgPSBlbmREYXRlOyBjaGFuZ2VzLnB1c2goYGVuZCBkYXRlIOKGkiAke2VuZERhdGV9YCk7IH1cbiAgICAgIGlmIChmaWxlcyAhPT0gdW5kZWZpbmVkKSB7IHVwZGF0ZXMuZmlsZXMgPSBmaWxlczsgY2hhbmdlcy5wdXNoKGAke2ZpbGVzLmxlbmd0aH0gZmlsZShzKWApOyB9XG5cbiAgICAgIGNvbnN0IHRhc2sgPSBhd2FpdCB1cGRhdGVUYXNrKHVzZXJJZCwgdGFza0lkLCB1cGRhdGVzKTtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIGNvbnRlbnQ6IFt7IHR5cGU6IFwidGV4dFwiLCB0ZXh0OiBgVGFzayB1cGRhdGVkICgke2NoYW5nZXMuam9pbihcIiwgXCIpfSk6XFxuXFxuJHtmb3JtYXRUYXNrVGV4dCh0YXNrKX1gIH1dLFxuICAgICAgICBzdHJ1Y3R1cmVkQ29udGVudDogeyB0YXNrIH0sXG4gICAgICB9O1xuICAgIH1cbiAgKTtcblxuICAvLyAtLS0gZGVsZXRlLXRhc2sgLS0tXG4gIHJlZ2lzdGVyQXBwVG9vbChcbiAgICBzZXJ2ZXIsXG4gICAgXCJkZWxldGUtdGFza1wiLFxuICAgIHtcbiAgICAgIHRpdGxlOiBcIkRlbGV0ZSBUYXNrXCIsXG4gICAgICBkZXNjcmlwdGlvbjogXCJEZWxldGVzIGEgdGFza1wiLFxuICAgICAgaW5wdXRTY2hlbWE6IHtcbiAgICAgICAgdGFza0lkOiB6LnN0cmluZygpLmRlc2NyaWJlKFwiVGFzayBJRFwiKSxcbiAgICAgIH0sXG4gICAgICBfbWV0YTogeyB1aTogeyByZXNvdXJjZVVyaTogUkVTT1VSQ0VfVVJJIH0gfSxcbiAgICB9LFxuICAgIGFzeW5jICh7IHRhc2tJZCB9LCB7IGF1dGhJbmZvIH0pOiBQcm9taXNlPENhbGxUb29sUmVzdWx0PiA9PiB7XG4gICAgICBjb25zdCB1c2VySWQgPSBnZXRVc2VySWQoYXV0aEluZm8pO1xuICAgICAgYXdhaXQgZGVsZXRlVGFzayh1c2VySWQsIHRhc2tJZCk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBjb250ZW50OiBbeyB0eXBlOiBcInRleHRcIiwgdGV4dDogYFRhc2sgZGVsZXRlZCAoJHt0YXNrSWR9KS5gIH1dLFxuICAgICAgICBzdHJ1Y3R1cmVkQ29udGVudDogeyBkZWxldGVkVGFza0lkOiB0YXNrSWQgfSxcbiAgICAgIH07XG4gICAgfVxuICApO1xuXG4gIC8vIC0tLSBnZXQtdXBsb2FkLXVybCAtLS1cbiAgc2VydmVyLnJlZ2lzdGVyVG9vbChcbiAgICBcImdldC11cGxvYWQtdXJsXCIsXG4gICAge1xuICAgICAgdGl0bGU6IFwiR2V0IFVwbG9hZCBVUkxcIixcbiAgICAgIGRlc2NyaXB0aW9uOiBcIkdldHMgYSBwcmVzaWduZWQgUzMgVVJMIGZvciB1cGxvYWRpbmcgYSBmaWxlIGF0dGFjaG1lbnRcIixcbiAgICAgIGlucHV0U2NoZW1hOiB7XG4gICAgICAgIHRhc2tJZDogei5zdHJpbmcoKS5kZXNjcmliZShcIlRhc2sgSURcIiksXG4gICAgICAgIGZpbGVOYW1lOiB6LnN0cmluZygpLmRlc2NyaWJlKFwiRmlsZSBuYW1lXCIpLFxuICAgICAgICBjb250ZW50VHlwZTogei5zdHJpbmcoKS5kZXNjcmliZShcIk1JTUUgdHlwZVwiKSxcbiAgICAgIH0sXG4gICAgfSxcbiAgICBhc3luYyAoeyB0YXNrSWQsIGZpbGVOYW1lLCBjb250ZW50VHlwZSB9LCB7IGF1dGhJbmZvIH0pOiBQcm9taXNlPENhbGxUb29sUmVzdWx0PiA9PiB7XG4gICAgICBjb25zdCB1c2VySWQgPSBnZXRVc2VySWQoYXV0aEluZm8pO1xuICAgICAgY29uc3Qgc2FuaXRpemVkID0gZmlsZU5hbWUucmVwbGFjZSgvW15hLXpBLVowLTkuXy1dL2csIFwiX1wiKTtcbiAgICAgIGNvbnN0IGZpbGVLZXkgPSBgJHt1c2VySWR9LyR7dGFza0lkfS8ke3VsaWQoKX0tJHtzYW5pdGl6ZWR9YDtcbiAgICAgIGNvbnN0IHVwbG9hZFVybCA9IGF3YWl0IGdldFVwbG9hZFVybChmaWxlS2V5LCBjb250ZW50VHlwZSk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBjb250ZW50OiBbeyB0eXBlOiBcInRleHRcIiwgdGV4dDogYFVwbG9hZCBVUkwgZm9yIFwiJHtmaWxlTmFtZX1cIiAoZXhwaXJlcyBpbiAxNSBtaW4pOlxcbiR7dXBsb2FkVXJsfVxcblxcbkZpbGUga2V5OiAke2ZpbGVLZXl9XFxuUFVUIHRoZSBmaWxlIGNvbnRlbnQgdG8gdGhlIFVSTCB3aXRoIENvbnRlbnQtVHlwZTogJHtjb250ZW50VHlwZX1gIH1dLFxuICAgICAgICBzdHJ1Y3R1cmVkQ29udGVudDogeyB1cGxvYWRVcmwsIGZpbGVLZXkgfSxcbiAgICAgIH07XG4gICAgfVxuICApO1xuXG4gIC8vIC0tLSBnZXQtZG93bmxvYWQtdXJsIC0tLVxuICBzZXJ2ZXIucmVnaXN0ZXJUb29sKFxuICAgIFwiZ2V0LWRvd25sb2FkLXVybFwiLFxuICAgIHtcbiAgICAgIHRpdGxlOiBcIkdldCBEb3dubG9hZCBVUkxcIixcbiAgICAgIGRlc2NyaXB0aW9uOiBcIkdldHMgYSBwcmVzaWduZWQgUzMgVVJMIGZvciBkb3dubG9hZGluZyBhIGZpbGUgYXR0YWNobWVudFwiLFxuICAgICAgaW5wdXRTY2hlbWE6IHtcbiAgICAgICAgZmlsZUtleTogei5zdHJpbmcoKS5kZXNjcmliZShcIlMzIGZpbGUga2V5XCIpLFxuICAgICAgfSxcbiAgICB9LFxuICAgIGFzeW5jICh7IGZpbGVLZXkgfSk6IFByb21pc2U8Q2FsbFRvb2xSZXN1bHQ+ID0+IHtcbiAgICAgIGNvbnN0IGRvd25sb2FkVXJsID0gYXdhaXQgZ2V0RG93bmxvYWRVcmwoZmlsZUtleSk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBjb250ZW50OiBbeyB0eXBlOiBcInRleHRcIiwgdGV4dDogYERvd25sb2FkIFVSTCAoZXhwaXJlcyBpbiAxNSBtaW4pOlxcbiR7ZG93bmxvYWRVcmx9YCB9XSxcbiAgICAgICAgc3RydWN0dXJlZENvbnRlbnQ6IHsgZG93bmxvYWRVcmwgfSxcbiAgICAgIH07XG4gICAgfVxuICApO1xuXG4gIC8vIC0tLSBSZXNvdXJjZTogdGFzay1hcHAuaHRtbCAtLS1cbiAgcmVnaXN0ZXJBcHBSZXNvdXJjZShcbiAgICBzZXJ2ZXIsXG4gICAgUkVTT1VSQ0VfVVJJLFxuICAgIFJFU09VUkNFX1VSSSxcbiAgICB7IG1pbWVUeXBlOiBSRVNPVVJDRV9NSU1FX1RZUEUgfSxcbiAgICBhc3luYyAoKTogUHJvbWlzZTxSZWFkUmVzb3VyY2VSZXN1bHQ+ID0+IHtcbiAgICAgIGNvbnN0IGh0bWwgPSBhd2FpdCBmcy5yZWFkRmlsZShcbiAgICAgICAgcGF0aC5qb2luKERJU1RfRElSLCBcInRhc2stYXBwLmh0bWxcIiksXG4gICAgICAgIFwidXRmLThcIlxuICAgICAgKTtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIGNvbnRlbnRzOiBbXG4gICAgICAgICAgeyB1cmk6IFJFU09VUkNFX1VSSSwgbWltZVR5cGU6IFJFU09VUkNFX01JTUVfVFlQRSwgdGV4dDogaHRtbCB9LFxuICAgICAgICBdLFxuICAgICAgfTtcbiAgICB9XG4gICk7XG59XG4iXX0=