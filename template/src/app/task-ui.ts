import {
  App,
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
  type McpUiHostContext,
} from "@modelcontextprotocol/ext-apps";

// --- Types ---
interface TaskFile {
  key: string;
  name: string;
  size: number;
  contentType: string;
  downloadUrl?: string;
}

interface Task {
  taskId: string;
  title: string;
  description?: string;
  status: "pending" | "done";
  kind?: "task" | "event";
  dueDate?: string;
  startDate?: string;
  endDate?: string;
  createdAt: string;
  files?: TaskFile[];
}

// --- State ---
let tasks: Task[] = [];
let filter: "all" | "pending" | "done" = "pending";
let showForm = false;
let busy = false;
let selectedTask: Task | null = null;

// --- App ---
const app = new App({ name: "TaskManager", version: "1.0.0" });

// --- DOM ---
const root = document.getElementById("root")!;
root.innerHTML = `
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: var(--font-sans, system-ui, sans-serif);
    background: var(--color-background-primary, #fff);
    color: var(--color-text-primary, #1a1a1a);
    padding: 16px;
  }
  .container {
    max-width: 480px;
    margin: 0 auto;
    padding: 16px;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }
  .header h1 {
    font-size: var(--font-heading-3-size, 20px);
    font-weight: 600;
  }
  .btn {
    padding: 8px 16px;
    font-size: var(--font-text-sm-size, 14px);
    font-weight: 500;
    border: 1px solid var(--color-border-primary, #ddd);
    border-radius: var(--border-radius-sm, 4px);
    cursor: pointer;
    transition: background 0.15s;
    background: var(--color-background-secondary, #f5f5f5);
    color: var(--color-text-primary, #1a1a1a);
  }
  .btn:hover { background: var(--color-background-tertiary, #e5e5e5); }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn-primary {
    background: var(--color-accent-primary, #2563eb);
    color: #fff;
    border-color: var(--color-accent-primary, #2563eb);
  }
  .btn-primary:hover { opacity: 0.9; }
  .btn-danger {
    color: var(--color-text-danger, #dc2626);
    border: none;
    background: none;
    padding: 4px 8px;
    font-size: 16px;
  }
  .btn-danger:hover { opacity: 0.7; }
  .btn-icon {
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px;
    color: var(--color-text-secondary, #666);
    font-size: 18px;
    display: flex;
    align-items: center;
  }
  .btn-icon:hover { color: var(--color-text-primary, #1a1a1a); }
  .filters {
    display: flex;
    gap: 4px;
    margin-bottom: 16px;
    border-bottom: 1px solid var(--color-border-primary, #ddd);
    padding-bottom: 8px;
  }
  .filter-btn {
    padding: 6px 14px;
    font-size: var(--font-text-sm-size, 13px);
    border: none;
    border-radius: var(--border-radius-sm, 4px);
    cursor: pointer;
    background: transparent;
    color: var(--color-text-secondary, #666);
    font-weight: 500;
  }
  .filter-btn.active {
    background: var(--color-background-secondary, #f0f0f0);
    color: var(--color-text-primary, #1a1a1a);
  }
  .filter-btn:hover { background: var(--color-background-secondary, #f0f0f0); }
  .task-list { list-style: none; }
  .task-item {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 12px 8px;
    border-bottom: 1px solid var(--color-border-primary, #eee);
    cursor: pointer;
    border-radius: var(--border-radius-sm, 4px);
    transition: background 0.1s;
  }
  .task-item:hover { background: var(--color-background-secondary, #f8f8f8); }
  .task-item:last-child { border-bottom: none; }
  .task-check {
    margin-top: 3px;
    width: 18px;
    height: 18px;
    cursor: pointer;
    accent-color: var(--color-accent-primary, #2563eb);
    flex-shrink: 0;
  }
  .task-content { flex: 1; min-width: 0; }
  .task-title {
    font-size: var(--font-text-base-size, 15px);
    font-weight: 500;
    word-break: break-word;
  }
  .task-title.done {
    text-decoration: line-through;
    color: var(--color-text-secondary, #999);
  }
  .task-desc {
    font-size: var(--font-text-sm-size, 13px);
    color: var(--color-text-secondary, #666);
    margin-top: 2px;
    word-break: break-word;
  }
  .task-meta {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-top: 4px;
    font-size: 12px;
    color: var(--color-text-secondary, #999);
  }
  .task-due { font-weight: 500; }
  .task-due.overdue { color: var(--color-text-danger, #dc2626); }
  .task-files-count {
    font-size: 12px;
    color: var(--color-text-secondary, #999);
  }
  .task-chevron {
    color: var(--color-text-secondary, #ccc);
    font-size: 18px;
    align-self: center;
    flex-shrink: 0;
  }
  .empty {
    text-align: center;
    padding: 40px 16px;
    color: var(--color-text-secondary, #999);
    font-size: var(--font-text-sm-size, 14px);
  }
  .form {
    background: var(--color-background-secondary, #f8f8f8);
    border: 1px solid var(--color-border-primary, #ddd);
    border-radius: var(--border-radius-md, 8px);
    padding: 16px;
    margin-bottom: 16px;
  }
  .form-row { margin-bottom: 12px; }
  .form-row:last-child { margin-bottom: 0; }
  .form-row label {
    display: block;
    font-size: var(--font-text-sm-size, 13px);
    font-weight: 500;
    margin-bottom: 4px;
    color: var(--color-text-secondary, #666);
  }
  .form-row input, .form-row textarea {
    width: 100%;
    padding: 8px 12px;
    font-size: var(--font-text-base-size, 14px);
    border: 1px solid var(--color-border-primary, #ddd);
    border-radius: var(--border-radius-sm, 4px);
    background: var(--color-background-primary, #fff);
    color: var(--color-text-primary, #1a1a1a);
    font-family: inherit;
  }
  .form-row textarea { resize: vertical; min-height: 60px; }
  .form-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 12px;
  }
  .loading {
    text-align: center;
    padding: 20px;
    color: var(--color-text-secondary, #999);
  }

  /* Detail view */
  .detail-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
  }
  .detail-header h2 {
    font-size: var(--font-heading-3-size, 20px);
    font-weight: 600;
    flex: 1;
  }
  .detail-field {
    margin-bottom: 12px;
  }
  .detail-label {
    font-size: var(--font-text-sm-size, 13px);
    font-weight: 500;
    color: var(--color-text-secondary, #666);
    margin-bottom: 2px;
  }
  .detail-value {
    font-size: var(--font-text-base-size, 14px);
    word-break: break-word;
  }
  .detail-value.empty {
    color: var(--color-text-secondary, #999);
    font-style: italic;
    text-align: left;
    padding: 0;
  }
  .status-badge {
    display: inline-block;
    padding: 2px 10px;
    border-radius: 12px;
    font-size: 13px;
    font-weight: 500;
  }
  .status-badge.pending {
    background: var(--color-background-secondary, #fef3c7);
    color: #92400e;
  }
  .status-badge.done {
    background: var(--color-background-secondary, #d1fae5);
    color: #065f46;
  }
  .file-list { list-style: none; margin-top: 4px; }
  .file-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 0;
    border-bottom: 1px solid var(--color-border-primary, #eee);
    font-size: var(--font-text-sm-size, 14px);
  }
  .file-item:last-child { border-bottom: none; }
  .file-info { flex: 1; min-width: 0; }
  .file-name { font-weight: 500; word-break: break-word; }
  .file-size {
    font-size: 12px;
    color: var(--color-text-secondary, #999);
  }
  .file-download {
    color: var(--color-accent-primary, #2563eb);
    text-decoration: none;
    font-size: 13px;
    cursor: pointer;
    background: none;
    border: none;
    font-family: inherit;
    padding: 4px 8px;
    border-radius: var(--border-radius-sm, 4px);
  }
  .file-download:hover { text-decoration: underline; }
  .kind-badge {
    display: inline-block;
    padding: 1px 6px;
    border-radius: 8px;
    font-size: 11px;
    font-weight: 600;
    vertical-align: middle;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }
  .kind-badge.event {
    background: color-mix(in srgb, var(--color-accent-primary, #2563eb) 15%, transparent);
    color: var(--color-accent-primary, #2563eb);
  }

  /* Animations */
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes slideInRight {
    from { opacity: 0; transform: translateX(20px); }
    to { opacity: 1; transform: translateX(0); }
  }
  @keyframes slideInLeft {
    from { opacity: 0; transform: translateX(-20px); }
    to { opacity: 1; transform: translateX(0); }
  }
  #list-view.animate-in { animation: slideInLeft 0.2s ease-out; }
  #detail-view.animate-in { animation: slideInRight 0.2s ease-out; }
  .task-item { animation: fadeIn 0.2s ease-out both; }
  .form { animation: fadeIn 0.2s ease-out; }
  #save-area { animation: fadeIn 0.15s ease-out; }
  .detail-field { animation: fadeIn 0.2s ease-out both; }
  .detail-field:nth-child(2) { animation-delay: 0.03s; }
  .detail-field:nth-child(3) { animation-delay: 0.06s; }
  .detail-field:nth-child(4) { animation-delay: 0.09s; }
  .detail-field:nth-child(5) { animation-delay: 0.12s; }
  .detail-field:nth-child(6) { animation-delay: 0.15s; }
  .btn { transition: background 0.15s, opacity 0.15s, transform 0.1s; }
  .btn:active { transform: scale(0.97); }
  .btn-icon { transition: color 0.15s, transform 0.1s; }
  .btn-icon:active { transform: scale(0.9); }
  .filter-btn { transition: background 0.15s, color 0.15s; }
  .status-badge { transition: background 0.2s, color 0.2s; }
  .task-check { transition: transform 0.15s; }
  .task-check:active { transform: scale(0.85); }
  .detail-value input, .detail-value textarea {
    transition: border-color 0.15s, box-shadow 0.15s;
  }
  .detail-value input:focus, .detail-value textarea:focus {
    outline: none;
    border-color: var(--color-accent-primary, #2563eb);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-accent-primary, #2563eb) 20%, transparent);
  }

  /* Spinner & loading states */
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  .spinner {
    display: inline-block;
    width: 14px;
    height: 14px;
    border: 2px solid var(--color-border-primary, #ddd);
    border-top-color: var(--color-accent-primary, #2563eb);
    border-radius: 50%;
    animation: spin 0.6s linear infinite;
    vertical-align: middle;
  }
  .btn .spinner { border-top-color: currentColor; margin-right: 6px; }

  /* Skeleton shimmer */
  @keyframes shimmer {
    0% { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  .skeleton {
    background: linear-gradient(
      90deg,
      var(--color-background-secondary, #e5e5e5) 25%,
      var(--color-background-tertiary, #f0f0f0) 50%,
      var(--color-background-secondary, #e5e5e5) 75%
    );
    background-size: 200% 100%;
    animation: shimmer 1.5s ease-in-out infinite;
    border-radius: var(--border-radius-sm, 4px);
  }
  .skeleton-line {
    height: 14px;
    margin-bottom: 8px;
  }
  .skeleton-line-sm { height: 12px; width: 40%; }
  .skeleton-line-md { height: 14px; width: 70%; }
  .skeleton-line-lg { height: 18px; width: 55%; }
  .skeleton-block { height: 38px; }
  .skeleton-area { height: 68px; }
</style>
<div class="container" id="app-container">
  <div id="list-view">
    <div class="header">
      <h1>My Tasks</h1>
      <button class="btn btn-primary" id="new-task-btn">+ New Task</button>
    </div>
    <div id="form-area"></div>
    <div class="filters" id="filters">
      <button class="filter-btn" data-filter="all">All</button>
      <button class="filter-btn active" data-filter="pending">Pending</button>
      <button class="filter-btn" data-filter="done">Done</button>
    </div>
    <div id="task-list-area">
      <div style="padding:8px 0">
        ${[1,2,3].map(() => `
        <div style="display:flex;align-items:center;gap:12px;padding:12px 8px;border-bottom:1px solid var(--color-border-primary,#eee)">
          <div class="skeleton" style="width:18px;height:18px;border-radius:4px;flex-shrink:0"></div>
          <div style="flex:1">
            <div class="skeleton skeleton-line-md" style="margin-bottom:6px"></div>
            <div class="skeleton skeleton-line-sm"></div>
          </div>
        </div>`).join("")}
      </div>
    </div>
  </div>
  <div id="detail-view" style="display:none"></div>
</div>
`;

const listView = document.getElementById("list-view")!;
const detailView = document.getElementById("detail-view")!;
const formArea = document.getElementById("form-area")!;
const taskListArea = document.getElementById("task-list-area")!;
const newTaskBtn = document.getElementById("new-task-btn")!;

// --- Helpers ---
const MIN_SKELETON_MS = 400;
function withMinDelay<T>(promise: Promise<T>): Promise<T> {
  const start = Date.now();
  return promise.then(async (v) => {
    const remaining = MIN_SKELETON_MS - (Date.now() - start);
    if (remaining > 0) await new Promise((r) => setTimeout(r, remaining));
    return v;
  });
}

function esc(s: string): string {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

function formatDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function toDatetimeLocalValue(iso: string | undefined): string {
  if (!iso) return "";
  // If already in datetime-local format (YYYY-MM-DDTHH:mm), return as-is
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(iso)) return iso.slice(0, 16);
  // If just a date, append 00:00
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso + "T00:00";
  return iso;
}

function isOverdue(dueDate: string): boolean {
  if (dueDate.includes("T")) return new Date(dueDate) < new Date();
  return new Date(dueDate + "T23:59:59") < new Date();
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function filteredTasks(): Task[] {
  if (filter === "all") return tasks;
  return tasks.filter((t) => t.status === filter);
}

// --- Render: List View ---
function renderTasks() {
  const list = filteredTasks();
  if (list.length === 0) {
    taskListArea.innerHTML = `<div class="empty">${tasks.length === 0 ? "No tasks yet. Create one!" : "No tasks match this filter."}</div>`;
    return;
  }

  taskListArea.innerHTML = `<ul class="task-list">${list
    .map(
      (t, i) => `
    <li class="task-item" data-id="${t.taskId}" style="animation-delay:${i * 0.03}s">
      <input type="checkbox" class="task-check" ${t.status === "done" ? "checked" : ""} ${busy ? "disabled" : ""} />
      <div class="task-content">
        <div class="task-title ${t.status === "done" ? "done" : ""}">${(t.kind ?? "task") === "event" ? `<span class="kind-badge event">Event</span> ` : ""}${esc(t.title)}</div>
        ${t.description ? `<div class="task-desc">${esc(t.description)}</div>` : ""}
        <div class="task-meta">
          ${(t.kind ?? "task") === "event"
            ? (t.startDate ? `<span class="task-due">${formatDateTime(t.startDate)}${t.endDate ? ` — ${formatDateTime(t.endDate)}` : ""}</span>` : "")
            : (t.dueDate ? `<span class="task-due ${isOverdue(t.dueDate) && t.status !== "done" ? "overdue" : ""}">Due ${t.dueDate.includes("T") ? formatDateTime(t.dueDate) : formatDate(t.dueDate)}</span>` : "")}
          ${t.files && t.files.length > 0 ? `<span class="task-files-count">${t.files.length} file${t.files.length !== 1 ? "s" : ""}</span>` : ""}
        </div>
      </div>
      <span class="task-chevron">&#x203A;</span>
    </li>`
    )
    .join("")}</ul>`;

  // Checkbox: toggle status
  taskListArea.querySelectorAll(".task-check").forEach((cb) => {
    cb.addEventListener("change", (e) => {
      e.stopPropagation();
      const item = (e.target as HTMLElement).closest(".task-item")!;
      const taskId = item.getAttribute("data-id")!;
      const checked = (e.target as HTMLInputElement).checked;
      toggleStatus(taskId, checked ? "done" : "pending");
    });
    cb.addEventListener("click", (e) => e.stopPropagation());
  });

  // Row click: open detail
  taskListArea.querySelectorAll(".task-item").forEach((item) => {
    item.addEventListener("click", () => {
      const taskId = (item as HTMLElement).getAttribute("data-id")!;
      openDetail(taskId);
    });
  });
}

function renderFilters() {
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.classList.toggle("active", (btn as HTMLElement).dataset.filter === filter);
  });
}

function renderForm() {
  if (!showForm) {
    formArea.innerHTML = "";
    return;
  }

  formArea.innerHTML = `
    <div class="form">
      <div class="form-row">
        <label>Type</label>
        <div style="display:flex;gap:4px">
          <button class="filter-btn active" id="f-kind-task" type="button">Task</button>
          <button class="filter-btn" id="f-kind-event" type="button">Event</button>
        </div>
      </div>
      <div class="form-row">
        <label for="f-title">Title</label>
        <input type="text" id="f-title" placeholder="What needs to be done?" />
      </div>
      <div class="form-row">
        <label for="f-desc">Description</label>
        <textarea id="f-desc" placeholder="Optional details..."></textarea>
      </div>
      <div class="form-row" id="f-due-row">
        <label for="f-due">Due Date</label>
        <input type="datetime-local" id="f-due" />
      </div>
      <div class="form-row" id="f-start-row" style="display:none">
        <label for="f-start">Start</label>
        <input type="datetime-local" id="f-start" />
      </div>
      <div class="form-row" id="f-end-row" style="display:none">
        <label for="f-end">End</label>
        <input type="datetime-local" id="f-end" />
      </div>
      <div class="form-actions">
        <button class="btn" id="cancel-btn">Cancel</button>
        <button class="btn btn-primary" id="create-btn" ${busy ? "disabled" : ""}>Create</button>
      </div>
    </div>
  `;

  let formKind: "task" | "event" = "task";
  const kindTaskBtn = document.getElementById("f-kind-task")!;
  const kindEventBtn = document.getElementById("f-kind-event")!;
  const dueRow = document.getElementById("f-due-row")!;
  const startRow = document.getElementById("f-start-row")!;
  const endRow = document.getElementById("f-end-row")!;

  function setFormKind(k: "task" | "event") {
    formKind = k;
    kindTaskBtn.classList.toggle("active", k === "task");
    kindEventBtn.classList.toggle("active", k === "event");
    dueRow.style.display = k === "task" ? "" : "none";
    startRow.style.display = k === "event" ? "" : "none";
    endRow.style.display = k === "event" ? "" : "none";
  }
  kindTaskBtn.addEventListener("click", () => setFormKind("task"));
  kindEventBtn.addEventListener("click", () => setFormKind("event"));

  document.getElementById("cancel-btn")!.addEventListener("click", () => {
    showForm = false;
    renderForm();
  });

  document.getElementById("create-btn")!.addEventListener("click", () => handleCreate(formKind));

  document.getElementById("f-title")!.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleCreate(formKind);
  });
}

// --- Render: Detail View ---
function renderDetail() {
  const task = selectedTask;
  if (!task) return;

  const files = task.files ?? [];

  detailView.innerHTML = `
    <div class="detail-header">
      <button class="btn-icon" id="back-btn" title="Back to list">&#x2190;</button>
      <h2>${esc(task.title)}</h2>
    </div>

    <div class="detail-field">
      <div class="detail-label">Type</div>
      <div class="detail-value" style="display:flex;align-items:center;gap:8px">
        <span>${(task.kind ?? "task") === "event" ? "Event" : "Task"}</span>
        <button class="btn" id="convert-kind-btn" style="border:1px solid var(--color-border-primary,#ddd);padding:4px 12px;font-size:13px" ${busy ? "disabled" : ""}>Convert to ${(task.kind ?? "task") === "event" ? "Task" : "Event"}</button>
      </div>
    </div>

    <div class="detail-field">
      <div class="detail-label">Status</div>
      <div class="detail-value" style="display:flex;align-items:center;gap:8px">
        <span class="status-badge ${task.status}">${task.status === "done" ? "Completed" : "Pending"}</span>
        <button class="btn" id="toggle-status-btn" style="border:1px solid var(--color-border-primary,#ddd);padding:4px 12px;font-size:13px" ${busy ? "disabled" : ""}>${task.status === "done" ? "Mark as Pending" : "Mark as Done"}</button>
      </div>
    </div>

    <div class="detail-field">
      <div class="detail-label">Title</div>
      <div class="detail-value">
        <input type="text" id="edit-title" value="${esc(task.title)}" style="width:100%;padding:8px 12px;border:1px solid var(--color-border-primary,#ddd);border-radius:6px;font-size:inherit;font-family:inherit;background:var(--color-background-primary,#fff);color:var(--color-text-primary,#1a1a1a)" />
      </div>
    </div>

    ${(task.kind ?? "task") === "event" ? `
    <div class="detail-field">
      <div class="detail-label">Start</div>
      <div class="detail-value">
        <input type="datetime-local" id="edit-start" value="${toDatetimeLocalValue(task.startDate)}" style="padding:8px 12px;border:1px solid var(--color-border-primary,#ddd);border-radius:6px;font-size:inherit;font-family:inherit;background:var(--color-background-primary,#fff);color:var(--color-text-primary,#1a1a1a)" />
      </div>
    </div>
    <div class="detail-field">
      <div class="detail-label">End</div>
      <div class="detail-value">
        <input type="datetime-local" id="edit-end" value="${toDatetimeLocalValue(task.endDate)}" style="padding:8px 12px;border:1px solid var(--color-border-primary,#ddd);border-radius:6px;font-size:inherit;font-family:inherit;background:var(--color-background-primary,#fff);color:var(--color-text-primary,#1a1a1a)" />
      </div>
    </div>` : `
    <div class="detail-field">
      <div class="detail-label">Due Date</div>
      <div class="detail-value">
        <input type="datetime-local" id="edit-due" value="${toDatetimeLocalValue(task.dueDate)}" style="padding:8px 12px;border:1px solid var(--color-border-primary,#ddd);border-radius:6px;font-size:inherit;font-family:inherit;background:var(--color-background-primary,#fff);color:var(--color-text-primary,#1a1a1a)" />
      </div>
    </div>`}

    <div class="detail-field">
      <div class="detail-label">Description</div>
      <div class="detail-value">
        <textarea id="edit-desc" style="width:100%;padding:8px 12px;border:1px solid var(--color-border-primary,#ddd);border-radius:6px;font-size:inherit;font-family:inherit;background:var(--color-background-primary,#fff);color:var(--color-text-primary,#1a1a1a);resize:vertical;min-height:60px" placeholder="No description">${task.description ? esc(task.description) : ""}</textarea>
      </div>
    </div>

    <div id="save-area" style="display:none;margin-bottom:12px">
      <button class="btn" id="save-btn" style="border:1px solid var(--color-border-primary,#ddd);padding:6px 16px;font-size:14px;background:var(--color-background-primary,#fff)">Save Changes</button>
    </div>

    <div class="detail-field">
      <div class="detail-label">Files</div>
      ${files.length > 0
        ? `<ul class="file-list">${files.map((f) => `
          <li class="file-item">
            <div class="file-info">
              <div class="file-name">${esc(f.name)}</div>
              <div class="file-size">${formatFileSize(f.size)}</div>
            </div>
            ${f.downloadUrl
              ? `<button class="file-download" data-url="${esc(f.downloadUrl)}">Download</button>`
              : ""}
          </li>`).join("")}</ul>`
        : `<div class="detail-value empty">No files attached</div>`}
    </div>

    <div class="detail-field">
      <div class="detail-label">Created</div>
      <div class="detail-value">${task.createdAt.split("T")[0]}</div>
    </div>

    <div id="delete-area" style="margin-top:20px;padding-top:16px;border-top:1px solid var(--color-border-primary,#ddd)">
      <button class="btn btn-danger" id="delete-btn" style="border:1px solid var(--color-text-danger,#dc2626);padding:8px 16px;font-size:14px" ${busy ? "disabled" : ""}>Delete Task</button>
    </div>
  `;

  document.getElementById("back-btn")!.addEventListener("click", closeDetail);
  document.getElementById("convert-kind-btn")!.addEventListener("click", () => {
    const newKind = (task.kind ?? "task") === "event" ? "task" : "event";
    updateTask({ taskId: task.taskId, kind: newKind });
  });
  document.getElementById("toggle-status-btn")!.addEventListener("click", () => {
    toggleStatus(task.taskId, task.status === "done" ? "pending" : "done");
  });

  // Inline editing: show save button when fields change
  const editTitle = document.getElementById("edit-title") as HTMLInputElement;
  const editDesc = document.getElementById("edit-desc") as HTMLTextAreaElement;
  const editDue = document.getElementById("edit-due") as HTMLInputElement | null;
  const editStart = document.getElementById("edit-start") as HTMLInputElement | null;
  const editEnd = document.getElementById("edit-end") as HTMLInputElement | null;
  const saveArea = document.getElementById("save-area")!;
  const isEvent = (task.kind ?? "task") === "event";
  const showSave = () => {
    let changed = editTitle.value.trim() !== task.title
      || editDesc.value !== (task.description ?? "");
    if (isEvent) {
      changed = changed
        || (editStart?.value ?? "") !== (task.startDate ?? "")
        || (editEnd?.value ?? "") !== (task.endDate ?? "");
    } else {
      changed = changed || (editDue?.value ?? "") !== toDatetimeLocalValue(task.dueDate);
    }
    saveArea.style.display = changed ? "block" : "none";
  };
  editTitle.addEventListener("input", showSave);
  editDesc.addEventListener("input", showSave);
  editDue?.addEventListener("change", showSave);
  editStart?.addEventListener("change", showSave);
  editEnd?.addEventListener("change", showSave);
  document.getElementById("save-btn")!.addEventListener("click", () => {
    const title = editTitle.value.trim();
    if (!title) return;
    const updates: Record<string, string> = { taskId: task.taskId, title };
    const desc = editDesc.value;
    if (desc !== (task.description ?? "")) updates.description = desc;
    if (isEvent) {
      const start = editStart?.value ?? "";
      if (start !== (task.startDate ?? "")) updates.startDate = start;
      const end = editEnd?.value ?? "";
      if (end !== (task.endDate ?? "")) updates.endDate = end;
    } else {
      let due = editDue?.value ?? "";
      // Strip time if midnight (00:00) — treat as date-only
      if (due.endsWith("T00:00")) due = due.substring(0, 10);
      if (due !== (task.dueDate ?? "")) updates.dueDate = due;
    }
    updateTask(updates);
  });

  document.getElementById("delete-btn")!.addEventListener("click", () => {
    const area = document.getElementById("delete-area")!;
    area.innerHTML = `
      <span style="font-size:14px;margin-right:12px">Delete this task?</span>
      <button class="btn btn-danger" id="confirm-delete-btn" style="border:1px solid var(--color-text-danger,#dc2626);padding:8px 16px;font-size:14px">Confirm</button>
      <button class="btn" id="cancel-delete-btn" style="border:1px solid var(--color-border-primary,#ddd);padding:8px 16px;font-size:14px;margin-left:8px">Cancel</button>
    `;
    document.getElementById("confirm-delete-btn")!.addEventListener("click", () => removeTask(task.taskId));
    document.getElementById("cancel-delete-btn")!.addEventListener("click", () => renderDetail());
  });

  detailView.querySelectorAll<HTMLButtonElement>(".file-download").forEach((btn) => {
    btn.addEventListener("click", () => {
      const url = btn.dataset.url;
      if (url) app.openLink({ url });
    });
  });
}

// --- Actions ---
async function loadTasks() {
  busy = true;
  try {
    const result = await withMinDelay(app.callServerTool({
      name: "list-tasks",
      arguments: { status: "all" },
    }));
    const sc = result.structuredContent as { tasks?: Task[] } | undefined;
    if (sc?.tasks) tasks = sc.tasks;
    renderTasks();
  } catch (err) {
    console.error("loadTasks failed:", err);
    taskListArea.innerHTML = `<div class="empty">Failed to load tasks.</div>`;
  } finally {
    busy = false;
  }
}

function renderDetailSkeleton(title?: string) {
  detailView.innerHTML = `
    <div class="detail-header">
      <button class="btn-icon" id="back-btn" title="Back to list">&#x2190;</button>
      <h2>${title ? esc(title) : `<div class="skeleton skeleton-line-lg" style="display:inline-block;width:200px;height:22px;vertical-align:middle"></div>`}</h2>
    </div>
    <div class="detail-field">
      <div class="detail-label">Status</div>
      <div class="detail-value"><div class="skeleton skeleton-line" style="width:120px"></div></div>
    </div>
    <div class="detail-field">
      <div class="detail-label">Title</div>
      <div class="detail-value"><div class="skeleton skeleton-block"></div></div>
    </div>
    <div class="detail-field">
      <div class="detail-label">Due Date</div>
      <div class="detail-value"><div class="skeleton skeleton-block" style="width:180px"></div></div>
    </div>
    <div class="detail-field">
      <div class="detail-label">Description</div>
      <div class="detail-value"><div class="skeleton skeleton-area"></div></div>
    </div>
    <div class="detail-field">
      <div class="detail-label">Files</div>
      <div class="detail-value"><div class="skeleton skeleton-line-md"></div></div>
    </div>
    <div class="detail-field">
      <div class="detail-label">Created</div>
      <div class="detail-value"><div class="skeleton skeleton-line-sm"></div></div>
    </div>
  `;
  document.getElementById("back-btn")!.addEventListener("click", () => {
    busy = false;
    closeDetail();
  });
}

async function openDetail(taskId: string) {
  if (busy) return;
  busy = true;

  // Immediately transition to detail with skeleton
  const task = tasks.find((t) => t.taskId === taskId);
  listView.style.display = "none";
  detailView.style.display = "block";
  detailView.classList.remove("animate-in");
  void detailView.offsetWidth;
  detailView.classList.add("animate-in");
  renderDetailSkeleton(task?.title);

  try {
    const result = await withMinDelay(app.callServerTool({
      name: "get-task",
      arguments: { taskId },
    }));
    const sc = result.structuredContent as { task?: Task } | undefined;
    if (sc?.task) {
      selectedTask = sc.task;
      busy = false;
      renderDetail();
    }
  } catch (err) {
    console.error("openDetail failed:", err);
    closeDetail();
  } finally {
    busy = false;
  }
}

function closeDetail() {
  selectedTask = null;
  detailView.style.display = "none";
  listView.style.display = "block";
  listView.classList.remove("animate-in");
  void listView.offsetWidth;
  listView.classList.add("animate-in");
  renderTasks();
}

async function removeTask(taskId: string) {
  if (busy) return;
  busy = true;

  const confirmBtn = document.getElementById("confirm-delete-btn") as HTMLButtonElement | null;
  if (confirmBtn) {
    confirmBtn.disabled = true;
    confirmBtn.innerHTML = `<span class="spinner"></span> Deleting...`;
  }
  const cancelBtn = document.getElementById("cancel-delete-btn") as HTMLButtonElement | null;
  if (cancelBtn) cancelBtn.disabled = true;

  try {
    await app.callServerTool({
      name: "delete-task",
      arguments: { taskId },
    });
    tasks = tasks.filter((t) => t.taskId !== taskId);
    closeDetail();
  } catch (err) {
    console.error("removeTask failed:", err);
  } finally {
    busy = false;
  }
}

async function handleCreate(kind: "task" | "event" = "task") {
  const titleEl = document.getElementById("f-title") as HTMLInputElement;
  const descEl = document.getElementById("f-desc") as HTMLTextAreaElement;
  const dueEl = document.getElementById("f-due") as HTMLInputElement;
  const startEl = document.getElementById("f-start") as HTMLInputElement;
  const endEl = document.getElementById("f-end") as HTMLInputElement;

  const title = titleEl.value.trim();
  if (!title) {
    titleEl.focus();
    return;
  }

  busy = true;
  const createBtn = document.getElementById("create-btn") as HTMLButtonElement | null;
  if (createBtn) {
    createBtn.disabled = true;
    createBtn.innerHTML = `<span class="spinner"></span> Creating...`;
  }

  const args: Record<string, string | undefined> = {
    title,
    kind,
    description: descEl.value.trim() || undefined,
  };
  if (kind === "event") {
    args.startDate = startEl?.value || undefined;
    args.endDate = endEl?.value || undefined;
  } else {
    const dueVal = dueEl?.value || "";
    // Strip time if midnight (00:00) — treat as date-only
    args.dueDate = dueVal ? (dueVal.endsWith("T00:00") ? dueVal.substring(0, 10) : dueVal) : undefined;
  }

  try {
    const result = await app.callServerTool({
      name: "create-task",
      arguments: args,
    });

    const sc = result.structuredContent as { task?: Task } | undefined;
    if (sc?.task) tasks.unshift(sc.task);

    showForm = false;
    renderForm();
    renderTasks();
  } catch (err) {
    console.error("createTask failed:", err);
  } finally {
    busy = false;
    renderForm();
  }
}

async function toggleStatus(taskId: string, status: "pending" | "done") {
  if (busy) return;
  busy = true;

  // Show loading on the specific row
  const row = taskListArea.querySelector(`.task-item[data-id="${taskId}"]`) as HTMLElement | null;
  if (row) row.classList.add("loading");

  // Show loading on detail view toggle button if open
  const toggleBtn = document.getElementById("toggle-status-btn") as HTMLButtonElement | null;
  if (toggleBtn) {
    toggleBtn.disabled = true;
    toggleBtn.innerHTML = `<span class="spinner"></span> ${status === "done" ? "Marking done..." : "Marking pending..."}`;
  }

  try {
    const result = await app.callServerTool({
      name: "update-task",
      arguments: { taskId, status },
    });
    const sc = result.structuredContent as { task?: Task } | undefined;
    if (sc?.task) {
      const idx = tasks.findIndex((t) => t.taskId === taskId);
      if (idx !== -1) tasks[idx] = sc.task;
      if (selectedTask?.taskId === taskId) {
        selectedTask = sc.task;
      }
    }
  } catch (err) {
    console.error("toggleStatus failed:", err);
  } finally {
    busy = false;
    renderTasks();
    if (selectedTask?.taskId === taskId) renderDetail();
  }
}

async function updateTask(updates: Record<string, string>) {
  if (busy) return;
  busy = true;

  const saveBtn = document.getElementById("save-btn") as HTMLButtonElement | null;
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.innerHTML = `<span class="spinner"></span> Saving...`;
  }

  try {
    const result = await app.callServerTool({
      name: "update-task",
      arguments: updates,
    });
    const sc = result.structuredContent as { task?: Task } | undefined;
    if (sc?.task) {
      const idx = tasks.findIndex((t) => t.taskId === sc.task!.taskId);
      if (idx !== -1) tasks[idx] = sc.task;
      if (selectedTask?.taskId === sc.task.taskId) {
        selectedTask = sc.task;
      }
    }
  } catch (err) {
    console.error("updateTask failed:", err);
  } finally {
    busy = false;
    renderTasks();
    if (selectedTask) renderDetail();
  }
}

// --- Event Listeners ---
newTaskBtn.addEventListener("click", () => {
  showForm = !showForm;
  renderForm();
  if (showForm) {
    setTimeout(() => document.getElementById("f-title")?.focus(), 50);
  }
});

document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    filter = (btn as HTMLElement).dataset.filter as typeof filter;
    renderFilters();
    renderTasks();
  });
});

// --- MCP App Handlers ---
function handleHostContext(ctx: McpUiHostContext) {
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  if (ctx.styles?.css?.fonts) applyHostFonts(ctx.styles.css.fonts);
  if (ctx.safeAreaInsets) {
    const el = document.getElementById("app-container") as HTMLElement;
    el.style.paddingTop = `${ctx.safeAreaInsets.top}px`;
    el.style.paddingRight = `${ctx.safeAreaInsets.right}px`;
    el.style.paddingBottom = `${ctx.safeAreaInsets.bottom}px`;
    el.style.paddingLeft = `${ctx.safeAreaInsets.left}px`;
  }
}

app.ontoolinput = () => {};

app.ontoolresult = (result) => {
  const sc = result.structuredContent as {
    tasks?: Task[];
    task?: Task;
    deletedTaskId?: string;
  } | undefined;

  if (sc?.tasks) {
    tasks = sc.tasks;
    renderTasks();
  } else if (sc?.task) {
    const idx = tasks.findIndex((t) => t.taskId === sc.task!.taskId);
    if (idx !== -1) tasks[idx] = sc.task;
    else tasks.unshift(sc.task);
    // Navigate to detail view via openDetail to get download URLs
    busy = false;
    openDetail(sc.task.taskId);
  } else if (sc?.deletedTaskId) {
    tasks = tasks.filter((t) => t.taskId !== sc.deletedTaskId);
    if (selectedTask?.taskId === sc.deletedTaskId) {
      closeDetail();
    } else {
      renderTasks();
    }
  }
};

app.onhostcontextchanged = handleHostContext;
app.onteardown = async () => ({});
app.onerror = console.error;

app.connect().then(() => {
  const ctx = app.getHostContext();
  if (ctx) handleHostContext(ctx);
  loadTasks();
});
