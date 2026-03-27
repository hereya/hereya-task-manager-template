"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const ext_apps_1 = require("@modelcontextprotocol/ext-apps");
// --- State ---
let tasks = [];
let filter = "pending";
let showForm = false;
let busy = false;
let selectedTask = null;
// --- App ---
const app = new ext_apps_1.App({ name: "TaskManager", version: "1.0.0" });
// --- DOM ---
const root = document.getElementById("root");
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
        ${[1, 2, 3].map(() => `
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
const listView = document.getElementById("list-view");
const detailView = document.getElementById("detail-view");
const formArea = document.getElementById("form-area");
const taskListArea = document.getElementById("task-list-area");
const newTaskBtn = document.getElementById("new-task-btn");
// --- Helpers ---
const MIN_SKELETON_MS = 400;
function withMinDelay(promise) {
    const start = Date.now();
    return promise.then(async (v) => {
        const remaining = MIN_SKELETON_MS - (Date.now() - start);
        if (remaining > 0)
            await new Promise((r) => setTimeout(r, remaining));
        return v;
    });
}
function esc(s) {
    const d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
}
function formatDate(iso) {
    const d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
function formatDateTime(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime()))
        return iso;
    return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}
function toDatetimeLocalValue(iso) {
    if (!iso)
        return "";
    // If already in datetime-local format (YYYY-MM-DDTHH:mm), return as-is
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(iso))
        return iso.slice(0, 16);
    // If just a date, append 00:00
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso))
        return iso + "T00:00";
    return iso;
}
function isOverdue(dueDate) {
    if (dueDate.includes("T"))
        return new Date(dueDate) < new Date();
    return new Date(dueDate + "T23:59:59") < new Date();
}
function formatFileSize(bytes) {
    if (bytes < 1024)
        return `${bytes} B`;
    if (bytes < 1024 * 1024)
        return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function filteredTasks() {
    if (filter === "all")
        return tasks;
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
        .map((t, i) => `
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
    </li>`)
        .join("")}</ul>`;
    // Checkbox: toggle status
    taskListArea.querySelectorAll(".task-check").forEach((cb) => {
        cb.addEventListener("change", (e) => {
            e.stopPropagation();
            const item = e.target.closest(".task-item");
            const taskId = item.getAttribute("data-id");
            const checked = e.target.checked;
            toggleStatus(taskId, checked ? "done" : "pending");
        });
        cb.addEventListener("click", (e) => e.stopPropagation());
    });
    // Row click: open detail
    taskListArea.querySelectorAll(".task-item").forEach((item) => {
        item.addEventListener("click", () => {
            const taskId = item.getAttribute("data-id");
            openDetail(taskId);
        });
    });
}
function renderFilters() {
    document.querySelectorAll(".filter-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.filter === filter);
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
    let formKind = "task";
    const kindTaskBtn = document.getElementById("f-kind-task");
    const kindEventBtn = document.getElementById("f-kind-event");
    const dueRow = document.getElementById("f-due-row");
    const startRow = document.getElementById("f-start-row");
    const endRow = document.getElementById("f-end-row");
    function setFormKind(k) {
        formKind = k;
        kindTaskBtn.classList.toggle("active", k === "task");
        kindEventBtn.classList.toggle("active", k === "event");
        dueRow.style.display = k === "task" ? "" : "none";
        startRow.style.display = k === "event" ? "" : "none";
        endRow.style.display = k === "event" ? "" : "none";
    }
    kindTaskBtn.addEventListener("click", () => setFormKind("task"));
    kindEventBtn.addEventListener("click", () => setFormKind("event"));
    document.getElementById("cancel-btn").addEventListener("click", () => {
        showForm = false;
        renderForm();
    });
    document.getElementById("create-btn").addEventListener("click", () => handleCreate(formKind));
    document.getElementById("f-title").addEventListener("keydown", (e) => {
        if (e.key === "Enter")
            handleCreate(formKind);
    });
}
// --- Render: Detail View ---
function renderDetail() {
    const task = selectedTask;
    if (!task)
        return;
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
    document.getElementById("back-btn").addEventListener("click", closeDetail);
    document.getElementById("convert-kind-btn").addEventListener("click", () => {
        const newKind = (task.kind ?? "task") === "event" ? "task" : "event";
        updateTask({ taskId: task.taskId, kind: newKind });
    });
    document.getElementById("toggle-status-btn").addEventListener("click", () => {
        toggleStatus(task.taskId, task.status === "done" ? "pending" : "done");
    });
    // Inline editing: show save button when fields change
    const editTitle = document.getElementById("edit-title");
    const editDesc = document.getElementById("edit-desc");
    const editDue = document.getElementById("edit-due");
    const editStart = document.getElementById("edit-start");
    const editEnd = document.getElementById("edit-end");
    const saveArea = document.getElementById("save-area");
    const isEvent = (task.kind ?? "task") === "event";
    const showSave = () => {
        let changed = editTitle.value.trim() !== task.title
            || editDesc.value !== (task.description ?? "");
        if (isEvent) {
            changed = changed
                || (editStart?.value ?? "") !== (task.startDate ?? "")
                || (editEnd?.value ?? "") !== (task.endDate ?? "");
        }
        else {
            changed = changed || (editDue?.value ?? "") !== toDatetimeLocalValue(task.dueDate);
        }
        saveArea.style.display = changed ? "block" : "none";
    };
    editTitle.addEventListener("input", showSave);
    editDesc.addEventListener("input", showSave);
    editDue?.addEventListener("change", showSave);
    editStart?.addEventListener("change", showSave);
    editEnd?.addEventListener("change", showSave);
    document.getElementById("save-btn").addEventListener("click", () => {
        const title = editTitle.value.trim();
        if (!title)
            return;
        const updates = { taskId: task.taskId, title };
        const desc = editDesc.value;
        if (desc !== (task.description ?? ""))
            updates.description = desc;
        if (isEvent) {
            const start = editStart?.value ?? "";
            if (start !== (task.startDate ?? ""))
                updates.startDate = start;
            const end = editEnd?.value ?? "";
            if (end !== (task.endDate ?? ""))
                updates.endDate = end;
        }
        else {
            let due = editDue?.value ?? "";
            // Strip time if midnight (00:00) — treat as date-only
            if (due.endsWith("T00:00"))
                due = due.substring(0, 10);
            if (due !== (task.dueDate ?? ""))
                updates.dueDate = due;
        }
        updateTask(updates);
    });
    document.getElementById("delete-btn").addEventListener("click", () => {
        const area = document.getElementById("delete-area");
        area.innerHTML = `
      <span style="font-size:14px;margin-right:12px">Delete this task?</span>
      <button class="btn btn-danger" id="confirm-delete-btn" style="border:1px solid var(--color-text-danger,#dc2626);padding:8px 16px;font-size:14px">Confirm</button>
      <button class="btn" id="cancel-delete-btn" style="border:1px solid var(--color-border-primary,#ddd);padding:8px 16px;font-size:14px;margin-left:8px">Cancel</button>
    `;
        document.getElementById("confirm-delete-btn").addEventListener("click", () => removeTask(task.taskId));
        document.getElementById("cancel-delete-btn").addEventListener("click", () => renderDetail());
    });
    detailView.querySelectorAll(".file-download").forEach((btn) => {
        btn.addEventListener("click", () => {
            const url = btn.dataset.url;
            if (url)
                app.openLink({ url });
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
        const sc = result.structuredContent;
        if (sc?.tasks)
            tasks = sc.tasks;
        renderTasks();
    }
    catch (err) {
        console.error("loadTasks failed:", err);
        taskListArea.innerHTML = `<div class="empty">Failed to load tasks.</div>`;
    }
    finally {
        busy = false;
    }
}
function renderDetailSkeleton(title) {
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
    document.getElementById("back-btn").addEventListener("click", () => {
        busy = false;
        closeDetail();
    });
}
async function openDetail(taskId) {
    if (busy)
        return;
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
        const sc = result.structuredContent;
        if (sc?.task) {
            selectedTask = sc.task;
            busy = false;
            renderDetail();
        }
    }
    catch (err) {
        console.error("openDetail failed:", err);
        closeDetail();
    }
    finally {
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
async function removeTask(taskId) {
    if (busy)
        return;
    busy = true;
    const confirmBtn = document.getElementById("confirm-delete-btn");
    if (confirmBtn) {
        confirmBtn.disabled = true;
        confirmBtn.innerHTML = `<span class="spinner"></span> Deleting...`;
    }
    const cancelBtn = document.getElementById("cancel-delete-btn");
    if (cancelBtn)
        cancelBtn.disabled = true;
    try {
        await app.callServerTool({
            name: "delete-task",
            arguments: { taskId },
        });
        tasks = tasks.filter((t) => t.taskId !== taskId);
        closeDetail();
    }
    catch (err) {
        console.error("removeTask failed:", err);
    }
    finally {
        busy = false;
    }
}
async function handleCreate(kind = "task") {
    const titleEl = document.getElementById("f-title");
    const descEl = document.getElementById("f-desc");
    const dueEl = document.getElementById("f-due");
    const startEl = document.getElementById("f-start");
    const endEl = document.getElementById("f-end");
    const title = titleEl.value.trim();
    if (!title) {
        titleEl.focus();
        return;
    }
    busy = true;
    const createBtn = document.getElementById("create-btn");
    if (createBtn) {
        createBtn.disabled = true;
        createBtn.innerHTML = `<span class="spinner"></span> Creating...`;
    }
    const args = {
        title,
        kind,
        description: descEl.value.trim() || undefined,
    };
    if (kind === "event") {
        args.startDate = startEl?.value || undefined;
        args.endDate = endEl?.value || undefined;
    }
    else {
        const dueVal = dueEl?.value || "";
        // Strip time if midnight (00:00) — treat as date-only
        args.dueDate = dueVal ? (dueVal.endsWith("T00:00") ? dueVal.substring(0, 10) : dueVal) : undefined;
    }
    try {
        const result = await app.callServerTool({
            name: "create-task",
            arguments: args,
        });
        const sc = result.structuredContent;
        if (sc?.task)
            tasks.unshift(sc.task);
        showForm = false;
        renderForm();
        renderTasks();
    }
    catch (err) {
        console.error("createTask failed:", err);
    }
    finally {
        busy = false;
        renderForm();
    }
}
async function toggleStatus(taskId, status) {
    if (busy)
        return;
    busy = true;
    // Show loading on the specific row
    const row = taskListArea.querySelector(`.task-item[data-id="${taskId}"]`);
    if (row)
        row.classList.add("loading");
    // Show loading on detail view toggle button if open
    const toggleBtn = document.getElementById("toggle-status-btn");
    if (toggleBtn) {
        toggleBtn.disabled = true;
        toggleBtn.innerHTML = `<span class="spinner"></span> ${status === "done" ? "Marking done..." : "Marking pending..."}`;
    }
    try {
        const result = await app.callServerTool({
            name: "update-task",
            arguments: { taskId, status },
        });
        const sc = result.structuredContent;
        if (sc?.task) {
            const idx = tasks.findIndex((t) => t.taskId === taskId);
            if (idx !== -1)
                tasks[idx] = sc.task;
            if (selectedTask?.taskId === taskId) {
                selectedTask = sc.task;
            }
        }
    }
    catch (err) {
        console.error("toggleStatus failed:", err);
    }
    finally {
        busy = false;
        renderTasks();
        if (selectedTask?.taskId === taskId)
            renderDetail();
    }
}
async function updateTask(updates) {
    if (busy)
        return;
    busy = true;
    const saveBtn = document.getElementById("save-btn");
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = `<span class="spinner"></span> Saving...`;
    }
    try {
        const result = await app.callServerTool({
            name: "update-task",
            arguments: updates,
        });
        const sc = result.structuredContent;
        if (sc?.task) {
            const idx = tasks.findIndex((t) => t.taskId === sc.task.taskId);
            if (idx !== -1)
                tasks[idx] = sc.task;
            if (selectedTask?.taskId === sc.task.taskId) {
                selectedTask = sc.task;
            }
        }
    }
    catch (err) {
        console.error("updateTask failed:", err);
    }
    finally {
        busy = false;
        renderTasks();
        if (selectedTask)
            renderDetail();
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
        filter = btn.dataset.filter;
        renderFilters();
        renderTasks();
    });
});
// --- MCP App Handlers ---
function handleHostContext(ctx) {
    if (ctx.theme)
        (0, ext_apps_1.applyDocumentTheme)(ctx.theme);
    if (ctx.styles?.variables)
        (0, ext_apps_1.applyHostStyleVariables)(ctx.styles.variables);
    if (ctx.styles?.css?.fonts)
        (0, ext_apps_1.applyHostFonts)(ctx.styles.css.fonts);
    if (ctx.safeAreaInsets) {
        const el = document.getElementById("app-container");
        el.style.paddingTop = `${ctx.safeAreaInsets.top}px`;
        el.style.paddingRight = `${ctx.safeAreaInsets.right}px`;
        el.style.paddingBottom = `${ctx.safeAreaInsets.bottom}px`;
        el.style.paddingLeft = `${ctx.safeAreaInsets.left}px`;
    }
}
app.ontoolinput = () => { };
app.ontoolresult = (result) => {
    const sc = result.structuredContent;
    if (sc?.tasks) {
        tasks = sc.tasks;
        renderTasks();
    }
    else if (sc?.task) {
        const idx = tasks.findIndex((t) => t.taskId === sc.task.taskId);
        if (idx !== -1)
            tasks[idx] = sc.task;
        else
            tasks.unshift(sc.task);
        // Navigate to detail view via openDetail to get download URLs
        busy = false;
        openDetail(sc.task.taskId);
    }
    else if (sc?.deletedTaskId) {
        tasks = tasks.filter((t) => t.taskId !== sc.deletedTaskId);
        if (selectedTask?.taskId === sc.deletedTaskId) {
            closeDetail();
        }
        else {
            renderTasks();
        }
    }
};
app.onhostcontextchanged = handleHostContext;
app.onteardown = async () => ({});
app.onerror = console.error;
app.connect().then(() => {
    const ctx = app.getHostContext();
    if (ctx)
        handleHostContext(ctx);
    loadTasks();
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidGFzay11aS5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbInRhc2stdWkudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7QUFBQSw2REFNd0M7QUF3QnhDLGdCQUFnQjtBQUNoQixJQUFJLEtBQUssR0FBVyxFQUFFLENBQUM7QUFDdkIsSUFBSSxNQUFNLEdBQStCLFNBQVMsQ0FBQztBQUNuRCxJQUFJLFFBQVEsR0FBRyxLQUFLLENBQUM7QUFDckIsSUFBSSxJQUFJLEdBQUcsS0FBSyxDQUFDO0FBQ2pCLElBQUksWUFBWSxHQUFnQixJQUFJLENBQUM7QUFFckMsY0FBYztBQUNkLE1BQU0sR0FBRyxHQUFHLElBQUksY0FBRyxDQUFDLEVBQUUsSUFBSSxFQUFFLGFBQWEsRUFBRSxPQUFPLEVBQUUsT0FBTyxFQUFFLENBQUMsQ0FBQztBQUUvRCxjQUFjO0FBQ2QsTUFBTSxJQUFJLEdBQUcsUUFBUSxDQUFDLGNBQWMsQ0FBQyxNQUFNLENBQUUsQ0FBQztBQUM5QyxJQUFJLENBQUMsU0FBUyxHQUFHOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7VUFvWFAsQ0FBQyxDQUFDLEVBQUMsQ0FBQyxFQUFDLENBQUMsQ0FBQyxDQUFDLEdBQUcsQ0FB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RyxDQUFDLFVBQVUsR0FBRyxLQUFLLElBQUksRUFBRSxDQUFDLENBQUMsRUFBRSxDQUFDLENBQUM7QUFDbEMsR0FBRyxDQUFDLE9BQU8sR0FBRyxPQUFPLENBQUMsS0FBSyxDQUFDO0FBRTVCLEdBQUcsQ0FBQyxPQUFPLEVBQUUsQ0FBQyxJQUFJLENBQUMsR0FBRyxFQUFFO0lBQ3RCLE1BQU0sR0FBRyxHQUFHLEdBQUcsQ0FBQyxjQUFjLEVBQUUsQ0FBQztJQUNqQyxJQUFJLEdBQUc7UUFBRSxpQkFBaUIsQ0FBQyxHQUFHLENBQUMsQ0FBQztJQUNoQyxTQUFTLEVBQUUsQ0FBQztBQUNkLENBQUMsQ0FBQyxDQUFDIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHtcbiAgQXBwLFxuICBhcHBseURvY3VtZW50VGhlbWUsXG4gIGFwcGx5SG9zdEZvbnRzLFxuICBhcHBseUhvc3RTdHlsZVZhcmlhYmxlcyxcbiAgdHlwZSBNY3BVaUhvc3RDb250ZXh0LFxufSBmcm9tIFwiQG1vZGVsY29udGV4dHByb3RvY29sL2V4dC1hcHBzXCI7XG5cbi8vIC0tLSBUeXBlcyAtLS1cbmludGVyZmFjZSBUYXNrRmlsZSB7XG4gIGtleTogc3RyaW5nO1xuICBuYW1lOiBzdHJpbmc7XG4gIHNpemU6IG51bWJlcjtcbiAgY29udGVudFR5cGU6IHN0cmluZztcbiAgZG93bmxvYWRVcmw/OiBzdHJpbmc7XG59XG5cbmludGVyZmFjZSBUYXNrIHtcbiAgdGFza0lkOiBzdHJpbmc7XG4gIHRpdGxlOiBzdHJpbmc7XG4gIGRlc2NyaXB0aW9uPzogc3RyaW5nO1xuICBzdGF0dXM6IFwicGVuZGluZ1wiIHwgXCJkb25lXCI7XG4gIGtpbmQ/OiBcInRhc2tcIiB8IFwiZXZlbnRcIjtcbiAgZHVlRGF0ZT86IHN0cmluZztcbiAgc3RhcnREYXRlPzogc3RyaW5nO1xuICBlbmREYXRlPzogc3RyaW5nO1xuICBjcmVhdGVkQXQ6IHN0cmluZztcbiAgZmlsZXM/OiBUYXNrRmlsZVtdO1xufVxuXG4vLyAtLS0gU3RhdGUgLS0tXG5sZXQgdGFza3M6IFRhc2tbXSA9IFtdO1xubGV0IGZpbHRlcjogXCJhbGxcIiB8IFwicGVuZGluZ1wiIHwgXCJkb25lXCIgPSBcInBlbmRpbmdcIjtcbmxldCBzaG93Rm9ybSA9IGZhbHNlO1xubGV0IGJ1c3kgPSBmYWxzZTtcbmxldCBzZWxlY3RlZFRhc2s6IFRhc2sgfCBudWxsID0gbnVsbDtcblxuLy8gLS0tIEFwcCAtLS1cbmNvbnN0IGFwcCA9IG5ldyBBcHAoeyBuYW1lOiBcIlRhc2tNYW5hZ2VyXCIsIHZlcnNpb246IFwiMS4wLjBcIiB9KTtcblxuLy8gLS0tIERPTSAtLS1cbmNvbnN0IHJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChcInJvb3RcIikhO1xucm9vdC5pbm5lckhUTUwgPSBgXG48c3R5bGU+XG4gICogeyBib3gtc2l6aW5nOiBib3JkZXItYm94OyBtYXJnaW46IDA7IHBhZGRpbmc6IDA7IH1cbiAgYm9keSB7XG4gICAgZm9udC1mYW1pbHk6IHZhcigtLWZvbnQtc2Fucywgc3lzdGVtLXVpLCBzYW5zLXNlcmlmKTtcbiAgICBiYWNrZ3JvdW5kOiB2YXIoLS1jb2xvci1iYWNrZ3JvdW5kLXByaW1hcnksICNmZmYpO1xuICAgIGNvbG9yOiB2YXIoLS1jb2xvci10ZXh0LXByaW1hcnksICMxYTFhMWEpO1xuICAgIHBhZGRpbmc6IDE2cHg7XG4gIH1cbiAgLmNvbnRhaW5lciB7XG4gICAgbWF4LXdpZHRoOiA0ODBweDtcbiAgICBtYXJnaW46IDAgYXV0bztcbiAgICBwYWRkaW5nOiAxNnB4O1xuICB9XG4gIC5oZWFkZXIge1xuICAgIGRpc3BsYXk6IGZsZXg7XG4gICAganVzdGlmeS1jb250ZW50OiBzcGFjZS1iZXR3ZWVuO1xuICAgIGFsaWduLWl0ZW1zOiBjZW50ZXI7XG4gICAgbWFyZ2luLWJvdHRvbTogMTZweDtcbiAgfVxuICAuaGVhZGVyIGgxIHtcbiAgICBmb250LXNpemU6IHZhcigtLWZvbnQtaGVhZGluZy0zLXNpemUsIDIwcHgpO1xuICAgIGZvbnQtd2VpZ2h0OiA2MDA7XG4gIH1cbiAgLmJ0biB7XG4gICAgcGFkZGluZzogOHB4IDE2cHg7XG4gICAgZm9udC1zaXplOiB2YXIoLS1mb250LXRleHQtc20tc2l6ZSwgMTRweCk7XG4gICAgZm9udC13ZWlnaHQ6IDUwMDtcbiAgICBib3JkZXI6IDFweCBzb2xpZCB2YXIoLS1jb2xvci1ib3JkZXItcHJpbWFyeSwgI2RkZCk7XG4gICAgYm9yZGVyLXJhZGl1czogdmFyKC0tYm9yZGVyLXJhZGl1cy1zbSwgNHB4KTtcbiAgICBjdXJzb3I6IHBvaW50ZXI7XG4gICAgdHJhbnNpdGlvbjogYmFja2dyb3VuZCAwLjE1cztcbiAgICBiYWNrZ3JvdW5kOiB2YXIoLS1jb2xvci1iYWNrZ3JvdW5kLXNlY29uZGFyeSwgI2Y1ZjVmNSk7XG4gICAgY29sb3I6IHZhcigtLWNvbG9yLXRleHQtcHJpbWFyeSwgIzFhMWExYSk7XG4gIH1cbiAgLmJ0bjpob3ZlciB7IGJhY2tncm91bmQ6IHZhcigtLWNvbG9yLWJhY2tncm91bmQtdGVydGlhcnksICNlNWU1ZTUpOyB9XG4gIC5idG46ZGlzYWJsZWQgeyBvcGFjaXR5OiAwLjU7IGN1cnNvcjogbm90LWFsbG93ZWQ7IH1cbiAgLmJ0bi1wcmltYXJ5IHtcbiAgICBiYWNrZ3JvdW5kOiB2YXIoLS1jb2xvci1hY2NlbnQtcHJpbWFyeSwgIzI1NjNlYik7XG4gICAgY29sb3I6ICNmZmY7XG4gICAgYm9yZGVyLWNvbG9yOiB2YXIoLS1jb2xvci1hY2NlbnQtcHJpbWFyeSwgIzI1NjNlYik7XG4gIH1cbiAgLmJ0bi1wcmltYXJ5OmhvdmVyIHsgb3BhY2l0eTogMC45OyB9XG4gIC5idG4tZGFuZ2VyIHtcbiAgICBjb2xvcjogdmFyKC0tY29sb3ItdGV4dC1kYW5nZXIsICNkYzI2MjYpO1xuICAgIGJvcmRlcjogbm9uZTtcbiAgICBiYWNrZ3JvdW5kOiBub25lO1xuICAgIHBhZGRpbmc6IDRweCA4cHg7XG4gICAgZm9udC1zaXplOiAxNnB4O1xuICB9XG4gIC5idG4tZGFuZ2VyOmhvdmVyIHsgb3BhY2l0eTogMC43OyB9XG4gIC5idG4taWNvbiB7XG4gICAgYmFja2dyb3VuZDogbm9uZTtcbiAgICBib3JkZXI6IG5vbmU7XG4gICAgY3Vyc29yOiBwb2ludGVyO1xuICAgIHBhZGRpbmc6IDRweDtcbiAgICBjb2xvcjogdmFyKC0tY29sb3ItdGV4dC1zZWNvbmRhcnksICM2NjYpO1xuICAgIGZvbnQtc2l6ZTogMThweDtcbiAgICBkaXNwbGF5OiBmbGV4O1xuICAgIGFsaWduLWl0ZW1zOiBjZW50ZXI7XG4gIH1cbiAgLmJ0bi1pY29uOmhvdmVyIHsgY29sb3I6IHZhcigtLWNvbG9yLXRleHQtcHJpbWFyeSwgIzFhMWExYSk7IH1cbiAgLmZpbHRlcnMge1xuICAgIGRpc3BsYXk6IGZsZXg7XG4gICAgZ2FwOiA0cHg7XG4gICAgbWFyZ2luLWJvdHRvbTogMTZweDtcbiAgICBib3JkZXItYm90dG9tOiAxcHggc29saWQgdmFyKC0tY29sb3ItYm9yZGVyLXByaW1hcnksICNkZGQpO1xuICAgIHBhZGRpbmctYm90dG9tOiA4cHg7XG4gIH1cbiAgLmZpbHRlci1idG4ge1xuICAgIHBhZGRpbmc6IDZweCAxNHB4O1xuICAgIGZvbnQtc2l6ZTogdmFyKC0tZm9udC10ZXh0LXNtLXNpemUsIDEzcHgpO1xuICAgIGJvcmRlcjogbm9uZTtcbiAgICBib3JkZXItcmFkaXVzOiB2YXIoLS1ib3JkZXItcmFkaXVzLXNtLCA0cHgpO1xuICAgIGN1cnNvcjogcG9pbnRlcjtcbiAgICBiYWNrZ3JvdW5kOiB0cmFuc3BhcmVudDtcbiAgICBjb2xvcjogdmFyKC0tY29sb3ItdGV4dC1zZWNvbmRhcnksICM2NjYpO1xuICAgIGZvbnQtd2VpZ2h0OiA1MDA7XG4gIH1cbiAgLmZpbHRlci1idG4uYWN0aXZlIHtcbiAgICBiYWNrZ3JvdW5kOiB2YXIoLS1jb2xvci1iYWNrZ3JvdW5kLXNlY29uZGFyeSwgI2YwZjBmMCk7XG4gICAgY29sb3I6IHZhcigtLWNvbG9yLXRleHQtcHJpbWFyeSwgIzFhMWExYSk7XG4gIH1cbiAgLmZpbHRlci1idG46aG92ZXIgeyBiYWNrZ3JvdW5kOiB2YXIoLS1jb2xvci1iYWNrZ3JvdW5kLXNlY29uZGFyeSwgI2YwZjBmMCk7IH1cbiAgLnRhc2stbGlzdCB7IGxpc3Qtc3R5bGU6IG5vbmU7IH1cbiAgLnRhc2staXRlbSB7XG4gICAgZGlzcGxheTogZmxleDtcbiAgICBhbGlnbi1pdGVtczogZmxleC1zdGFydDtcbiAgICBnYXA6IDEycHg7XG4gICAgcGFkZGluZzogMTJweCA4cHg7XG4gICAgYm9yZGVyLWJvdHRvbTogMXB4IHNvbGlkIHZhcigtLWNvbG9yLWJvcmRlci1wcmltYXJ5LCAjZWVlKTtcbiAgICBjdXJzb3I6IHBvaW50ZXI7XG4gICAgYm9yZGVyLXJhZGl1czogdmFyKC0tYm9yZGVyLXJhZGl1cy1zbSwgNHB4KTtcbiAgICB0cmFuc2l0aW9uOiBiYWNrZ3JvdW5kIDAuMXM7XG4gIH1cbiAgLnRhc2staXRlbTpob3ZlciB7IGJhY2tncm91bmQ6IHZhcigtLWNvbG9yLWJhY2tncm91bmQtc2Vjb25kYXJ5LCAjZjhmOGY4KTsgfVxuICAudGFzay1pdGVtOmxhc3QtY2hpbGQgeyBib3JkZXItYm90dG9tOiBub25lOyB9XG4gIC50YXNrLWNoZWNrIHtcbiAgICBtYXJnaW4tdG9wOiAzcHg7XG4gICAgd2lkdGg6IDE4cHg7XG4gICAgaGVpZ2h0OiAxOHB4O1xuICAgIGN1cnNvcjogcG9pbnRlcjtcbiAgICBhY2NlbnQtY29sb3I6IHZhcigtLWNvbG9yLWFjY2VudC1wcmltYXJ5LCAjMjU2M2ViKTtcbiAgICBmbGV4LXNocmluazogMDtcbiAgfVxuICAudGFzay1jb250ZW50IHsgZmxleDogMTsgbWluLXdpZHRoOiAwOyB9XG4gIC50YXNrLXRpdGxlIHtcbiAgICBmb250LXNpemU6IHZhcigtLWZvbnQtdGV4dC1iYXNlLXNpemUsIDE1cHgpO1xuICAgIGZvbnQtd2VpZ2h0OiA1MDA7XG4gICAgd29yZC1icmVhazogYnJlYWstd29yZDtcbiAgfVxuICAudGFzay10aXRsZS5kb25lIHtcbiAgICB0ZXh0LWRlY29yYXRpb246IGxpbmUtdGhyb3VnaDtcbiAgICBjb2xvcjogdmFyKC0tY29sb3ItdGV4dC1zZWNvbmRhcnksICM5OTkpO1xuICB9XG4gIC50YXNrLWRlc2Mge1xuICAgIGZvbnQtc2l6ZTogdmFyKC0tZm9udC10ZXh0LXNtLXNpemUsIDEzcHgpO1xuICAgIGNvbG9yOiB2YXIoLS1jb2xvci10ZXh0LXNlY29uZGFyeSwgIzY2Nik7XG4gICAgbWFyZ2luLXRvcDogMnB4O1xuICAgIHdvcmQtYnJlYWs6IGJyZWFrLXdvcmQ7XG4gIH1cbiAgLnRhc2stbWV0YSB7XG4gICAgZGlzcGxheTogZmxleDtcbiAgICBnYXA6IDhweDtcbiAgICBhbGlnbi1pdGVtczogY2VudGVyO1xuICAgIG1hcmdpbi10b3A6IDRweDtcbiAgICBmb250LXNpemU6IDEycHg7XG4gICAgY29sb3I6IHZhcigtLWNvbG9yLXRleHQtc2Vjb25kYXJ5LCAjOTk5KTtcbiAgfVxuICAudGFzay1kdWUgeyBmb250LXdlaWdodDogNTAwOyB9XG4gIC50YXNrLWR1ZS5vdmVyZHVlIHsgY29sb3I6IHZhcigtLWNvbG9yLXRleHQtZGFuZ2VyLCAjZGMyNjI2KTsgfVxuICAudGFzay1maWxlcy1jb3VudCB7XG4gICAgZm9udC1zaXplOiAxMnB4O1xuICAgIGNvbG9yOiB2YXIoLS1jb2xvci10ZXh0LXNlY29uZGFyeSwgIzk5OSk7XG4gIH1cbiAgLnRhc2stY2hldnJvbiB7XG4gICAgY29sb3I6IHZhcigtLWNvbG9yLXRleHQtc2Vjb25kYXJ5LCAjY2NjKTtcbiAgICBmb250LXNpemU6IDE4cHg7XG4gICAgYWxpZ24tc2VsZjogY2VudGVyO1xuICAgIGZsZXgtc2hyaW5rOiAwO1xuICB9XG4gIC5lbXB0eSB7XG4gICAgdGV4dC1hbGlnbjogY2VudGVyO1xuICAgIHBhZGRpbmc6IDQwcHggMTZweDtcbiAgICBjb2xvcjogdmFyKC0tY29sb3ItdGV4dC1zZWNvbmRhcnksICM5OTkpO1xuICAgIGZvbnQtc2l6ZTogdmFyKC0tZm9udC10ZXh0LXNtLXNpemUsIDE0cHgpO1xuICB9XG4gIC5mb3JtIHtcbiAgICBiYWNrZ3JvdW5kOiB2YXIoLS1jb2xvci1iYWNrZ3JvdW5kLXNlY29uZGFyeSwgI2Y4ZjhmOCk7XG4gICAgYm9yZGVyOiAxcHggc29saWQgdmFyKC0tY29sb3ItYm9yZGVyLXByaW1hcnksICNkZGQpO1xuICAgIGJvcmRlci1yYWRpdXM6IHZhcigtLWJvcmRlci1yYWRpdXMtbWQsIDhweCk7XG4gICAgcGFkZGluZzogMTZweDtcbiAgICBtYXJnaW4tYm90dG9tOiAxNnB4O1xuICB9XG4gIC5mb3JtLXJvdyB7IG1hcmdpbi1ib3R0b206IDEycHg7IH1cbiAgLmZvcm0tcm93Omxhc3QtY2hpbGQgeyBtYXJnaW4tYm90dG9tOiAwOyB9XG4gIC5mb3JtLXJvdyBsYWJlbCB7XG4gICAgZGlzcGxheTogYmxvY2s7XG4gICAgZm9udC1zaXplOiB2YXIoLS1mb250LXRleHQtc20tc2l6ZSwgMTNweCk7XG4gICAgZm9udC13ZWlnaHQ6IDUwMDtcbiAgICBtYXJnaW4tYm90dG9tOiA0cHg7XG4gICAgY29sb3I6IHZhcigtLWNvbG9yLXRleHQtc2Vjb25kYXJ5LCAjNjY2KTtcbiAgfVxuICAuZm9ybS1yb3cgaW5wdXQsIC5mb3JtLXJvdyB0ZXh0YXJlYSB7XG4gICAgd2lkdGg6IDEwMCU7XG4gICAgcGFkZGluZzogOHB4IDEycHg7XG4gICAgZm9udC1zaXplOiB2YXIoLS1mb250LXRleHQtYmFzZS1zaXplLCAxNHB4KTtcbiAgICBib3JkZXI6IDFweCBzb2xpZCB2YXIoLS1jb2xvci1ib3JkZXItcHJpbWFyeSwgI2RkZCk7XG4gICAgYm9yZGVyLXJhZGl1czogdmFyKC0tYm9yZGVyLXJhZGl1cy1zbSwgNHB4KTtcbiAgICBiYWNrZ3JvdW5kOiB2YXIoLS1jb2xvci1iYWNrZ3JvdW5kLXByaW1hcnksICNmZmYpO1xuICAgIGNvbG9yOiB2YXIoLS1jb2xvci10ZXh0LXByaW1hcnksICMxYTFhMWEpO1xuICAgIGZvbnQtZmFtaWx5OiBpbmhlcml0O1xuICB9XG4gIC5mb3JtLXJvdyB0ZXh0YXJlYSB7IHJlc2l6ZTogdmVydGljYWw7IG1pbi1oZWlnaHQ6IDYwcHg7IH1cbiAgLmZvcm0tYWN0aW9ucyB7XG4gICAgZGlzcGxheTogZmxleDtcbiAgICBqdXN0aWZ5LWNvbnRlbnQ6IGZsZXgtZW5kO1xuICAgIGdhcDogOHB4O1xuICAgIG1hcmdpbi10b3A6IDEycHg7XG4gIH1cbiAgLmxvYWRpbmcge1xuICAgIHRleHQtYWxpZ246IGNlbnRlcjtcbiAgICBwYWRkaW5nOiAyMHB4O1xuICAgIGNvbG9yOiB2YXIoLS1jb2xvci10ZXh0LXNlY29uZGFyeSwgIzk5OSk7XG4gIH1cblxuICAvKiBEZXRhaWwgdmlldyAqL1xuICAuZGV0YWlsLWhlYWRlciB7XG4gICAgZGlzcGxheTogZmxleDtcbiAgICBhbGlnbi1pdGVtczogY2VudGVyO1xuICAgIGdhcDogOHB4O1xuICAgIG1hcmdpbi1ib3R0b206IDE2cHg7XG4gIH1cbiAgLmRldGFpbC1oZWFkZXIgaDIge1xuICAgIGZvbnQtc2l6ZTogdmFyKC0tZm9udC1oZWFkaW5nLTMtc2l6ZSwgMjBweCk7XG4gICAgZm9udC13ZWlnaHQ6IDYwMDtcbiAgICBmbGV4OiAxO1xuICB9XG4gIC5kZXRhaWwtZmllbGQge1xuICAgIG1hcmdpbi1ib3R0b206IDEycHg7XG4gIH1cbiAgLmRldGFpbC1sYWJlbCB7XG4gICAgZm9udC1zaXplOiB2YXIoLS1mb250LXRleHQtc20tc2l6ZSwgMTNweCk7XG4gICAgZm9udC13ZWlnaHQ6IDUwMDtcbiAgICBjb2xvcjogdmFyKC0tY29sb3ItdGV4dC1zZWNvbmRhcnksICM2NjYpO1xuICAgIG1hcmdpbi1ib3R0b206IDJweDtcbiAgfVxuICAuZGV0YWlsLXZhbHVlIHtcbiAgICBmb250LXNpemU6IHZhcigtLWZvbnQtdGV4dC1iYXNlLXNpemUsIDE0cHgpO1xuICAgIHdvcmQtYnJlYWs6IGJyZWFrLXdvcmQ7XG4gIH1cbiAgLmRldGFpbC12YWx1ZS5lbXB0eSB7XG4gICAgY29sb3I6IHZhcigtLWNvbG9yLXRleHQtc2Vjb25kYXJ5LCAjOTk5KTtcbiAgICBmb250LXN0eWxlOiBpdGFsaWM7XG4gICAgdGV4dC1hbGlnbjogbGVmdDtcbiAgICBwYWRkaW5nOiAwO1xuICB9XG4gIC5zdGF0dXMtYmFkZ2Uge1xuICAgIGRpc3BsYXk6IGlubGluZS1ibG9jaztcbiAgICBwYWRkaW5nOiAycHggMTBweDtcbiAgICBib3JkZXItcmFkaXVzOiAxMnB4O1xuICAgIGZvbnQtc2l6ZTogMTNweDtcbiAgICBmb250LXdlaWdodDogNTAwO1xuICB9XG4gIC5zdGF0dXMtYmFkZ2UucGVuZGluZyB7XG4gICAgYmFja2dyb3VuZDogdmFyKC0tY29sb3ItYmFja2dyb3VuZC1zZWNvbmRhcnksICNmZWYzYzcpO1xuICAgIGNvbG9yOiAjOTI0MDBlO1xuICB9XG4gIC5zdGF0dXMtYmFkZ2UuZG9uZSB7XG4gICAgYmFja2dyb3VuZDogdmFyKC0tY29sb3ItYmFja2dyb3VuZC1zZWNvbmRhcnksICNkMWZhZTUpO1xuICAgIGNvbG9yOiAjMDY1ZjQ2O1xuICB9XG4gIC5maWxlLWxpc3QgeyBsaXN0LXN0eWxlOiBub25lOyBtYXJnaW4tdG9wOiA0cHg7IH1cbiAgLmZpbGUtaXRlbSB7XG4gICAgZGlzcGxheTogZmxleDtcbiAgICBhbGlnbi1pdGVtczogY2VudGVyO1xuICAgIGdhcDogOHB4O1xuICAgIHBhZGRpbmc6IDZweCAwO1xuICAgIGJvcmRlci1ib3R0b206IDFweCBzb2xpZCB2YXIoLS1jb2xvci1ib3JkZXItcHJpbWFyeSwgI2VlZSk7XG4gICAgZm9udC1zaXplOiB2YXIoLS1mb250LXRleHQtc20tc2l6ZSwgMTRweCk7XG4gIH1cbiAgLmZpbGUtaXRlbTpsYXN0LWNoaWxkIHsgYm9yZGVyLWJvdHRvbTogbm9uZTsgfVxuICAuZmlsZS1pbmZvIHsgZmxleDogMTsgbWluLXdpZHRoOiAwOyB9XG4gIC5maWxlLW5hbWUgeyBmb250LXdlaWdodDogNTAwOyB3b3JkLWJyZWFrOiBicmVhay13b3JkOyB9XG4gIC5maWxlLXNpemUge1xuICAgIGZvbnQtc2l6ZTogMTJweDtcbiAgICBjb2xvcjogdmFyKC0tY29sb3ItdGV4dC1zZWNvbmRhcnksICM5OTkpO1xuICB9XG4gIC5maWxlLWRvd25sb2FkIHtcbiAgICBjb2xvcjogdmFyKC0tY29sb3ItYWNjZW50LXByaW1hcnksICMyNTYzZWIpO1xuICAgIHRleHQtZGVjb3JhdGlvbjogbm9uZTtcbiAgICBmb250LXNpemU6IDEzcHg7XG4gICAgY3Vyc29yOiBwb2ludGVyO1xuICAgIGJhY2tncm91bmQ6IG5vbmU7XG4gICAgYm9yZGVyOiBub25lO1xuICAgIGZvbnQtZmFtaWx5OiBpbmhlcml0O1xuICAgIHBhZGRpbmc6IDRweCA4cHg7XG4gICAgYm9yZGVyLXJhZGl1czogdmFyKC0tYm9yZGVyLXJhZGl1cy1zbSwgNHB4KTtcbiAgfVxuICAuZmlsZS1kb3dubG9hZDpob3ZlciB7IHRleHQtZGVjb3JhdGlvbjogdW5kZXJsaW5lOyB9XG4gIC5raW5kLWJhZGdlIHtcbiAgICBkaXNwbGF5OiBpbmxpbmUtYmxvY2s7XG4gICAgcGFkZGluZzogMXB4IDZweDtcbiAgICBib3JkZXItcmFkaXVzOiA4cHg7XG4gICAgZm9udC1zaXplOiAxMXB4O1xuICAgIGZvbnQtd2VpZ2h0OiA2MDA7XG4gICAgdmVydGljYWwtYWxpZ246IG1pZGRsZTtcbiAgICB0ZXh0LXRyYW5zZm9ybTogdXBwZXJjYXNlO1xuICAgIGxldHRlci1zcGFjaW5nOiAwLjNweDtcbiAgfVxuICAua2luZC1iYWRnZS5ldmVudCB7XG4gICAgYmFja2dyb3VuZDogY29sb3ItbWl4KGluIHNyZ2IsIHZhcigtLWNvbG9yLWFjY2VudC1wcmltYXJ5LCAjMjU2M2ViKSAxNSUsIHRyYW5zcGFyZW50KTtcbiAgICBjb2xvcjogdmFyKC0tY29sb3ItYWNjZW50LXByaW1hcnksICMyNTYzZWIpO1xuICB9XG5cbiAgLyogQW5pbWF0aW9ucyAqL1xuICBAa2V5ZnJhbWVzIGZhZGVJbiB7XG4gICAgZnJvbSB7IG9wYWNpdHk6IDA7IHRyYW5zZm9ybTogdHJhbnNsYXRlWSg4cHgpOyB9XG4gICAgdG8geyBvcGFjaXR5OiAxOyB0cmFuc2Zvcm06IHRyYW5zbGF0ZVkoMCk7IH1cbiAgfVxuICBAa2V5ZnJhbWVzIHNsaWRlSW5SaWdodCB7XG4gICAgZnJvbSB7IG9wYWNpdHk6IDA7IHRyYW5zZm9ybTogdHJhbnNsYXRlWCgyMHB4KTsgfVxuICAgIHRvIHsgb3BhY2l0eTogMTsgdHJhbnNmb3JtOiB0cmFuc2xhdGVYKDApOyB9XG4gIH1cbiAgQGtleWZyYW1lcyBzbGlkZUluTGVmdCB7XG4gICAgZnJvbSB7IG9wYWNpdHk6IDA7IHRyYW5zZm9ybTogdHJhbnNsYXRlWCgtMjBweCk7IH1cbiAgICB0byB7IG9wYWNpdHk6IDE7IHRyYW5zZm9ybTogdHJhbnNsYXRlWCgwKTsgfVxuICB9XG4gICNsaXN0LXZpZXcuYW5pbWF0ZS1pbiB7IGFuaW1hdGlvbjogc2xpZGVJbkxlZnQgMC4ycyBlYXNlLW91dDsgfVxuICAjZGV0YWlsLXZpZXcuYW5pbWF0ZS1pbiB7IGFuaW1hdGlvbjogc2xpZGVJblJpZ2h0IDAuMnMgZWFzZS1vdXQ7IH1cbiAgLnRhc2staXRlbSB7IGFuaW1hdGlvbjogZmFkZUluIDAuMnMgZWFzZS1vdXQgYm90aDsgfVxuICAuZm9ybSB7IGFuaW1hdGlvbjogZmFkZUluIDAuMnMgZWFzZS1vdXQ7IH1cbiAgI3NhdmUtYXJlYSB7IGFuaW1hdGlvbjogZmFkZUluIDAuMTVzIGVhc2Utb3V0OyB9XG4gIC5kZXRhaWwtZmllbGQgeyBhbmltYXRpb246IGZhZGVJbiAwLjJzIGVhc2Utb3V0IGJvdGg7IH1cbiAgLmRldGFpbC1maWVsZDpudGgtY2hpbGQoMikgeyBhbmltYXRpb24tZGVsYXk6IDAuMDNzOyB9XG4gIC5kZXRhaWwtZmllbGQ6bnRoLWNoaWxkKDMpIHsgYW5pbWF0aW9uLWRlbGF5OiAwLjA2czsgfVxuICAuZGV0YWlsLWZpZWxkOm50aC1jaGlsZCg0KSB7IGFuaW1hdGlvbi1kZWxheTogMC4wOXM7IH1cbiAgLmRldGFpbC1maWVsZDpudGgtY2hpbGQoNSkgeyBhbmltYXRpb24tZGVsYXk6IDAuMTJzOyB9XG4gIC5kZXRhaWwtZmllbGQ6bnRoLWNoaWxkKDYpIHsgYW5pbWF0aW9uLWRlbGF5OiAwLjE1czsgfVxuICAuYnRuIHsgdHJhbnNpdGlvbjogYmFja2dyb3VuZCAwLjE1cywgb3BhY2l0eSAwLjE1cywgdHJhbnNmb3JtIDAuMXM7IH1cbiAgLmJ0bjphY3RpdmUgeyB0cmFuc2Zvcm06IHNjYWxlKDAuOTcpOyB9XG4gIC5idG4taWNvbiB7IHRyYW5zaXRpb246IGNvbG9yIDAuMTVzLCB0cmFuc2Zvcm0gMC4xczsgfVxuICAuYnRuLWljb246YWN0aXZlIHsgdHJhbnNmb3JtOiBzY2FsZSgwLjkpOyB9XG4gIC5maWx0ZXItYnRuIHsgdHJhbnNpdGlvbjogYmFja2dyb3VuZCAwLjE1cywgY29sb3IgMC4xNXM7IH1cbiAgLnN0YXR1cy1iYWRnZSB7IHRyYW5zaXRpb246IGJhY2tncm91bmQgMC4ycywgY29sb3IgMC4yczsgfVxuICAudGFzay1jaGVjayB7IHRyYW5zaXRpb246IHRyYW5zZm9ybSAwLjE1czsgfVxuICAudGFzay1jaGVjazphY3RpdmUgeyB0cmFuc2Zvcm06IHNjYWxlKDAuODUpOyB9XG4gIC5kZXRhaWwtdmFsdWUgaW5wdXQsIC5kZXRhaWwtdmFsdWUgdGV4dGFyZWEge1xuICAgIHRyYW5zaXRpb246IGJvcmRlci1jb2xvciAwLjE1cywgYm94LXNoYWRvdyAwLjE1cztcbiAgfVxuICAuZGV0YWlsLXZhbHVlIGlucHV0OmZvY3VzLCAuZGV0YWlsLXZhbHVlIHRleHRhcmVhOmZvY3VzIHtcbiAgICBvdXRsaW5lOiBub25lO1xuICAgIGJvcmRlci1jb2xvcjogdmFyKC0tY29sb3ItYWNjZW50LXByaW1hcnksICMyNTYzZWIpO1xuICAgIGJveC1zaGFkb3c6IDAgMCAwIDJweCBjb2xvci1taXgoaW4gc3JnYiwgdmFyKC0tY29sb3ItYWNjZW50LXByaW1hcnksICMyNTYzZWIpIDIwJSwgdHJhbnNwYXJlbnQpO1xuICB9XG5cbiAgLyogU3Bpbm5lciAmIGxvYWRpbmcgc3RhdGVzICovXG4gIEBrZXlmcmFtZXMgc3BpbiB7XG4gICAgdG8geyB0cmFuc2Zvcm06IHJvdGF0ZSgzNjBkZWcpOyB9XG4gIH1cbiAgLnNwaW5uZXIge1xuICAgIGRpc3BsYXk6IGlubGluZS1ibG9jaztcbiAgICB3aWR0aDogMTRweDtcbiAgICBoZWlnaHQ6IDE0cHg7XG4gICAgYm9yZGVyOiAycHggc29saWQgdmFyKC0tY29sb3ItYm9yZGVyLXByaW1hcnksICNkZGQpO1xuICAgIGJvcmRlci10b3AtY29sb3I6IHZhcigtLWNvbG9yLWFjY2VudC1wcmltYXJ5LCAjMjU2M2ViKTtcbiAgICBib3JkZXItcmFkaXVzOiA1MCU7XG4gICAgYW5pbWF0aW9uOiBzcGluIDAuNnMgbGluZWFyIGluZmluaXRlO1xuICAgIHZlcnRpY2FsLWFsaWduOiBtaWRkbGU7XG4gIH1cbiAgLmJ0biAuc3Bpbm5lciB7IGJvcmRlci10b3AtY29sb3I6IGN1cnJlbnRDb2xvcjsgbWFyZ2luLXJpZ2h0OiA2cHg7IH1cblxuICAvKiBTa2VsZXRvbiBzaGltbWVyICovXG4gIEBrZXlmcmFtZXMgc2hpbW1lciB7XG4gICAgMCUgeyBiYWNrZ3JvdW5kLXBvc2l0aW9uOiAtMjAwJSAwOyB9XG4gICAgMTAwJSB7IGJhY2tncm91bmQtcG9zaXRpb246IDIwMCUgMDsgfVxuICB9XG4gIC5za2VsZXRvbiB7XG4gICAgYmFja2dyb3VuZDogbGluZWFyLWdyYWRpZW50KFxuICAgICAgOTBkZWcsXG4gICAgICB2YXIoLS1jb2xvci1iYWNrZ3JvdW5kLXNlY29uZGFyeSwgI2U1ZTVlNSkgMjUlLFxuICAgICAgdmFyKC0tY29sb3ItYmFja2dyb3VuZC10ZXJ0aWFyeSwgI2YwZjBmMCkgNTAlLFxuICAgICAgdmFyKC0tY29sb3ItYmFja2dyb3VuZC1zZWNvbmRhcnksICNlNWU1ZTUpIDc1JVxuICAgICk7XG4gICAgYmFja2dyb3VuZC1zaXplOiAyMDAlIDEwMCU7XG4gICAgYW5pbWF0aW9uOiBzaGltbWVyIDEuNXMgZWFzZS1pbi1vdXQgaW5maW5pdGU7XG4gICAgYm9yZGVyLXJhZGl1czogdmFyKC0tYm9yZGVyLXJhZGl1cy1zbSwgNHB4KTtcbiAgfVxuICAuc2tlbGV0b24tbGluZSB7XG4gICAgaGVpZ2h0OiAxNHB4O1xuICAgIG1hcmdpbi1ib3R0b206IDhweDtcbiAgfVxuICAuc2tlbGV0b24tbGluZS1zbSB7IGhlaWdodDogMTJweDsgd2lkdGg6IDQwJTsgfVxuICAuc2tlbGV0b24tbGluZS1tZCB7IGhlaWdodDogMTRweDsgd2lkdGg6IDcwJTsgfVxuICAuc2tlbGV0b24tbGluZS1sZyB7IGhlaWdodDogMThweDsgd2lkdGg6IDU1JTsgfVxuICAuc2tlbGV0b24tYmxvY2sgeyBoZWlnaHQ6IDM4cHg7IH1cbiAgLnNrZWxldG9uLWFyZWEgeyBoZWlnaHQ6IDY4cHg7IH1cbjwvc3R5bGU+XG48ZGl2IGNsYXNzPVwiY29udGFpbmVyXCIgaWQ9XCJhcHAtY29udGFpbmVyXCI+XG4gIDxkaXYgaWQ9XCJsaXN0LXZpZXdcIj5cbiAgICA8ZGl2IGNsYXNzPVwiaGVhZGVyXCI+XG4gICAgICA8aDE+TXkgVGFza3M8L2gxPlxuICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGlkPVwibmV3LXRhc2stYnRuXCI+KyBOZXcgVGFzazwvYnV0dG9uPlxuICAgIDwvZGl2PlxuICAgIDxkaXYgaWQ9XCJmb3JtLWFyZWFcIj48L2Rpdj5cbiAgICA8ZGl2IGNsYXNzPVwiZmlsdGVyc1wiIGlkPVwiZmlsdGVyc1wiPlxuICAgICAgPGJ1dHRvbiBjbGFzcz1cImZpbHRlci1idG5cIiBkYXRhLWZpbHRlcj1cImFsbFwiPkFsbDwvYnV0dG9uPlxuICAgICAgPGJ1dHRvbiBjbGFzcz1cImZpbHRlci1idG4gYWN0aXZlXCIgZGF0YS1maWx0ZXI9XCJwZW5kaW5nXCI+UGVuZGluZzwvYnV0dG9uPlxuICAgICAgPGJ1dHRvbiBjbGFzcz1cImZpbHRlci1idG5cIiBkYXRhLWZpbHRlcj1cImRvbmVcIj5Eb25lPC9idXR0b24+XG4gICAgPC9kaXY+XG4gICAgPGRpdiBpZD1cInRhc2stbGlzdC1hcmVhXCI+XG4gICAgICA8ZGl2IHN0eWxlPVwicGFkZGluZzo4cHggMFwiPlxuICAgICAgICAke1sxLDIsM10ubWFwKCgpID0+IGBcbiAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDthbGlnbi1pdGVtczpjZW50ZXI7Z2FwOjEycHg7cGFkZGluZzoxMnB4IDhweDtib3JkZXItYm90dG9tOjFweCBzb2xpZCB2YXIoLS1jb2xvci1ib3JkZXItcHJpbWFyeSwjZWVlKVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJza2VsZXRvblwiIHN0eWxlPVwid2lkdGg6MThweDtoZWlnaHQ6MThweDtib3JkZXItcmFkaXVzOjRweDtmbGV4LXNocmluazowXCI+PC9kaXY+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImZsZXg6MVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNrZWxldG9uIHNrZWxldG9uLWxpbmUtbWRcIiBzdHlsZT1cIm1hcmdpbi1ib3R0b206NnB4XCI+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic2tlbGV0b24gc2tlbGV0b24tbGluZS1zbVwiPjwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5gKS5qb2luKFwiXCIpfVxuICAgICAgPC9kaXY+XG4gICAgPC9kaXY+XG4gIDwvZGl2PlxuICA8ZGl2IGlkPVwiZGV0YWlsLXZpZXdcIiBzdHlsZT1cImRpc3BsYXk6bm9uZVwiPjwvZGl2PlxuPC9kaXY+XG5gO1xuXG5jb25zdCBsaXN0VmlldyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwibGlzdC12aWV3XCIpITtcbmNvbnN0IGRldGFpbFZpZXcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChcImRldGFpbC12aWV3XCIpITtcbmNvbnN0IGZvcm1BcmVhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoXCJmb3JtLWFyZWFcIikhO1xuY29uc3QgdGFza0xpc3RBcmVhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoXCJ0YXNrLWxpc3QtYXJlYVwiKSE7XG5jb25zdCBuZXdUYXNrQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoXCJuZXctdGFzay1idG5cIikhO1xuXG4vLyAtLS0gSGVscGVycyAtLS1cbmNvbnN0IE1JTl9TS0VMRVRPTl9NUyA9IDQwMDtcbmZ1bmN0aW9uIHdpdGhNaW5EZWxheTxUPihwcm9taXNlOiBQcm9taXNlPFQ+KTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0YXJ0ID0gRGF0ZS5ub3coKTtcbiAgcmV0dXJuIHByb21pc2UudGhlbihhc3luYyAodikgPT4ge1xuICAgIGNvbnN0IHJlbWFpbmluZyA9IE1JTl9TS0VMRVRPTl9NUyAtIChEYXRlLm5vdygpIC0gc3RhcnQpO1xuICAgIGlmIChyZW1haW5pbmcgPiAwKSBhd2FpdCBuZXcgUHJvbWlzZSgocikgPT4gc2V0VGltZW91dChyLCByZW1haW5pbmcpKTtcbiAgICByZXR1cm4gdjtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIGVzYyhzOiBzdHJpbmcpOiBzdHJpbmcge1xuICBjb25zdCBkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudChcImRpdlwiKTtcbiAgZC50ZXh0Q29udGVudCA9IHM7XG4gIHJldHVybiBkLmlubmVySFRNTDtcbn1cblxuZnVuY3Rpb24gZm9ybWF0RGF0ZShpc286IHN0cmluZyk6IHN0cmluZyB7XG4gIGNvbnN0IGQgPSBuZXcgRGF0ZShpc28gKyBcIlQwMDowMDowMFwiKTtcbiAgcmV0dXJuIGQudG9Mb2NhbGVEYXRlU3RyaW5nKHVuZGVmaW5lZCwgeyBtb250aDogXCJzaG9ydFwiLCBkYXk6IFwibnVtZXJpY1wiIH0pO1xufVxuXG5mdW5jdGlvbiBmb3JtYXREYXRlVGltZShpc286IHN0cmluZyk6IHN0cmluZyB7XG4gIGNvbnN0IGQgPSBuZXcgRGF0ZShpc28pO1xuICBpZiAoaXNOYU4oZC5nZXRUaW1lKCkpKSByZXR1cm4gaXNvO1xuICByZXR1cm4gZC50b0xvY2FsZVN0cmluZyh1bmRlZmluZWQsIHsgbW9udGg6IFwic2hvcnRcIiwgZGF5OiBcIm51bWVyaWNcIiwgaG91cjogXCJudW1lcmljXCIsIG1pbnV0ZTogXCIyLWRpZ2l0XCIgfSk7XG59XG5cbmZ1bmN0aW9uIHRvRGF0ZXRpbWVMb2NhbFZhbHVlKGlzbzogc3RyaW5nIHwgdW5kZWZpbmVkKTogc3RyaW5nIHtcbiAgaWYgKCFpc28pIHJldHVybiBcIlwiO1xuICAvLyBJZiBhbHJlYWR5IGluIGRhdGV0aW1lLWxvY2FsIGZvcm1hdCAoWVlZWS1NTS1ERFRISDptbSksIHJldHVybiBhcy1pc1xuICBpZiAoL15cXGR7NH0tXFxkezJ9LVxcZHsyfVRcXGR7Mn06XFxkezJ9Ly50ZXN0KGlzbykpIHJldHVybiBpc28uc2xpY2UoMCwgMTYpO1xuICAvLyBJZiBqdXN0IGEgZGF0ZSwgYXBwZW5kIDAwOjAwXG4gIGlmICgvXlxcZHs0fS1cXGR7Mn0tXFxkezJ9JC8udGVzdChpc28pKSByZXR1cm4gaXNvICsgXCJUMDA6MDBcIjtcbiAgcmV0dXJuIGlzbztcbn1cblxuZnVuY3Rpb24gaXNPdmVyZHVlKGR1ZURhdGU6IHN0cmluZyk6IGJvb2xlYW4ge1xuICBpZiAoZHVlRGF0ZS5pbmNsdWRlcyhcIlRcIikpIHJldHVybiBuZXcgRGF0ZShkdWVEYXRlKSA8IG5ldyBEYXRlKCk7XG4gIHJldHVybiBuZXcgRGF0ZShkdWVEYXRlICsgXCJUMjM6NTk6NTlcIikgPCBuZXcgRGF0ZSgpO1xufVxuXG5mdW5jdGlvbiBmb3JtYXRGaWxlU2l6ZShieXRlczogbnVtYmVyKTogc3RyaW5nIHtcbiAgaWYgKGJ5dGVzIDwgMTAyNCkgcmV0dXJuIGAke2J5dGVzfSBCYDtcbiAgaWYgKGJ5dGVzIDwgMTAyNCAqIDEwMjQpIHJldHVybiBgJHsoYnl0ZXMgLyAxMDI0KS50b0ZpeGVkKDEpfSBLQmA7XG4gIHJldHVybiBgJHsoYnl0ZXMgLyAoMTAyNCAqIDEwMjQpKS50b0ZpeGVkKDEpfSBNQmA7XG59XG5cbmZ1bmN0aW9uIGZpbHRlcmVkVGFza3MoKTogVGFza1tdIHtcbiAgaWYgKGZpbHRlciA9PT0gXCJhbGxcIikgcmV0dXJuIHRhc2tzO1xuICByZXR1cm4gdGFza3MuZmlsdGVyKCh0KSA9PiB0LnN0YXR1cyA9PT0gZmlsdGVyKTtcbn1cblxuLy8gLS0tIFJlbmRlcjogTGlzdCBWaWV3IC0tLVxuZnVuY3Rpb24gcmVuZGVyVGFza3MoKSB7XG4gIGNvbnN0IGxpc3QgPSBmaWx0ZXJlZFRhc2tzKCk7XG4gIGlmIChsaXN0Lmxlbmd0aCA9PT0gMCkge1xuICAgIHRhc2tMaXN0QXJlYS5pbm5lckhUTUwgPSBgPGRpdiBjbGFzcz1cImVtcHR5XCI+JHt0YXNrcy5sZW5ndGggPT09IDAgPyBcIk5vIHRhc2tzIHlldC4gQ3JlYXRlIG9uZSFcIiA6IFwiTm8gdGFza3MgbWF0Y2ggdGhpcyBmaWx0ZXIuXCJ9PC9kaXY+YDtcbiAgICByZXR1cm47XG4gIH1cblxuICB0YXNrTGlzdEFyZWEuaW5uZXJIVE1MID0gYDx1bCBjbGFzcz1cInRhc2stbGlzdFwiPiR7bGlzdFxuICAgIC5tYXAoXG4gICAgICAodCwgaSkgPT4gYFxuICAgIDxsaSBjbGFzcz1cInRhc2staXRlbVwiIGRhdGEtaWQ9XCIke3QudGFza0lkfVwiIHN0eWxlPVwiYW5pbWF0aW9uLWRlbGF5OiR7aSAqIDAuMDN9c1wiPlxuICAgICAgPGlucHV0IHR5cGU9XCJjaGVja2JveFwiIGNsYXNzPVwidGFzay1jaGVja1wiICR7dC5zdGF0dXMgPT09IFwiZG9uZVwiID8gXCJjaGVja2VkXCIgOiBcIlwifSAke2J1c3kgPyBcImRpc2FibGVkXCIgOiBcIlwifSAvPlxuICAgICAgPGRpdiBjbGFzcz1cInRhc2stY29udGVudFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGFzay10aXRsZSAke3Quc3RhdHVzID09PSBcImRvbmVcIiA/IFwiZG9uZVwiIDogXCJcIn1cIj4keyh0LmtpbmQgPz8gXCJ0YXNrXCIpID09PSBcImV2ZW50XCIgPyBgPHNwYW4gY2xhc3M9XCJraW5kLWJhZGdlIGV2ZW50XCI+RXZlbnQ8L3NwYW4+IGAgOiBcIlwifSR7ZXNjKHQudGl0bGUpfTwvZGl2PlxuICAgICAgICAke3QuZGVzY3JpcHRpb24gPyBgPGRpdiBjbGFzcz1cInRhc2stZGVzY1wiPiR7ZXNjKHQuZGVzY3JpcHRpb24pfTwvZGl2PmAgOiBcIlwifVxuICAgICAgICA8ZGl2IGNsYXNzPVwidGFzay1tZXRhXCI+XG4gICAgICAgICAgJHsodC5raW5kID8/IFwidGFza1wiKSA9PT0gXCJldmVudFwiXG4gICAgICAgICAgICA/ICh0LnN0YXJ0RGF0ZSA/IGA8c3BhbiBjbGFzcz1cInRhc2stZHVlXCI+JHtmb3JtYXREYXRlVGltZSh0LnN0YXJ0RGF0ZSl9JHt0LmVuZERhdGUgPyBgIOKAlCAke2Zvcm1hdERhdGVUaW1lKHQuZW5kRGF0ZSl9YCA6IFwiXCJ9PC9zcGFuPmAgOiBcIlwiKVxuICAgICAgICAgICAgOiAodC5kdWVEYXRlID8gYDxzcGFuIGNsYXNzPVwidGFzay1kdWUgJHtpc092ZXJkdWUodC5kdWVEYXRlKSAmJiB0LnN0YXR1cyAhPT0gXCJkb25lXCIgPyBcIm92ZXJkdWVcIiA6IFwiXCJ9XCI+RHVlICR7dC5kdWVEYXRlLmluY2x1ZGVzKFwiVFwiKSA/IGZvcm1hdERhdGVUaW1lKHQuZHVlRGF0ZSkgOiBmb3JtYXREYXRlKHQuZHVlRGF0ZSl9PC9zcGFuPmAgOiBcIlwiKX1cbiAgICAgICAgICAke3QuZmlsZXMgJiYgdC5maWxlcy5sZW5ndGggPiAwID8gYDxzcGFuIGNsYXNzPVwidGFzay1maWxlcy1jb3VudFwiPiR7dC5maWxlcy5sZW5ndGh9IGZpbGUke3QuZmlsZXMubGVuZ3RoICE9PSAxID8gXCJzXCIgOiBcIlwifTwvc3Bhbj5gIDogXCJcIn1cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxzcGFuIGNsYXNzPVwidGFzay1jaGV2cm9uXCI+JiN4MjAzQTs8L3NwYW4+XG4gICAgPC9saT5gXG4gICAgKVxuICAgIC5qb2luKFwiXCIpfTwvdWw+YDtcblxuICAvLyBDaGVja2JveDogdG9nZ2xlIHN0YXR1c1xuICB0YXNrTGlzdEFyZWEucXVlcnlTZWxlY3RvckFsbChcIi50YXNrLWNoZWNrXCIpLmZvckVhY2goKGNiKSA9PiB7XG4gICAgY2IuYWRkRXZlbnRMaXN0ZW5lcihcImNoYW5nZVwiLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIGNvbnN0IGl0ZW0gPSAoZS50YXJnZXQgYXMgSFRNTEVsZW1lbnQpLmNsb3Nlc3QoXCIudGFzay1pdGVtXCIpITtcbiAgICAgIGNvbnN0IHRhc2tJZCA9IGl0ZW0uZ2V0QXR0cmlidXRlKFwiZGF0YS1pZFwiKSE7XG4gICAgICBjb25zdCBjaGVja2VkID0gKGUudGFyZ2V0IGFzIEhUTUxJbnB1dEVsZW1lbnQpLmNoZWNrZWQ7XG4gICAgICB0b2dnbGVTdGF0dXModGFza0lkLCBjaGVja2VkID8gXCJkb25lXCIgOiBcInBlbmRpbmdcIik7XG4gICAgfSk7XG4gICAgY2IuYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsIChlKSA9PiBlLnN0b3BQcm9wYWdhdGlvbigpKTtcbiAgfSk7XG5cbiAgLy8gUm93IGNsaWNrOiBvcGVuIGRldGFpbFxuICB0YXNrTGlzdEFyZWEucXVlcnlTZWxlY3RvckFsbChcIi50YXNrLWl0ZW1cIikuZm9yRWFjaCgoaXRlbSkgPT4ge1xuICAgIGl0ZW0uYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsICgpID0+IHtcbiAgICAgIGNvbnN0IHRhc2tJZCA9IChpdGVtIGFzIEhUTUxFbGVtZW50KS5nZXRBdHRyaWJ1dGUoXCJkYXRhLWlkXCIpITtcbiAgICAgIG9wZW5EZXRhaWwodGFza0lkKTtcbiAgICB9KTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlbmRlckZpbHRlcnMoKSB7XG4gIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoXCIuZmlsdGVyLWJ0blwiKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICBidG4uY2xhc3NMaXN0LnRvZ2dsZShcImFjdGl2ZVwiLCAoYnRuIGFzIEhUTUxFbGVtZW50KS5kYXRhc2V0LmZpbHRlciA9PT0gZmlsdGVyKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlbmRlckZvcm0oKSB7XG4gIGlmICghc2hvd0Zvcm0pIHtcbiAgICBmb3JtQXJlYS5pbm5lckhUTUwgPSBcIlwiO1xuICAgIHJldHVybjtcbiAgfVxuXG4gIGZvcm1BcmVhLmlubmVySFRNTCA9IGBcbiAgICA8ZGl2IGNsYXNzPVwiZm9ybVwiPlxuICAgICAgPGRpdiBjbGFzcz1cImZvcm0tcm93XCI+XG4gICAgICAgIDxsYWJlbD5UeXBlPC9sYWJlbD5cbiAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtnYXA6NHB4XCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImZpbHRlci1idG4gYWN0aXZlXCIgaWQ9XCJmLWtpbmQtdGFza1wiIHR5cGU9XCJidXR0b25cIj5UYXNrPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImZpbHRlci1idG5cIiBpZD1cImYta2luZC1ldmVudFwiIHR5cGU9XCJidXR0b25cIj5FdmVudDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImZvcm0tcm93XCI+XG4gICAgICAgIDxsYWJlbCBmb3I9XCJmLXRpdGxlXCI+VGl0bGU8L2xhYmVsPlxuICAgICAgICA8aW5wdXQgdHlwZT1cInRleHRcIiBpZD1cImYtdGl0bGVcIiBwbGFjZWhvbGRlcj1cIldoYXQgbmVlZHMgdG8gYmUgZG9uZT9cIiAvPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiZm9ybS1yb3dcIj5cbiAgICAgICAgPGxhYmVsIGZvcj1cImYtZGVzY1wiPkRlc2NyaXB0aW9uPC9sYWJlbD5cbiAgICAgICAgPHRleHRhcmVhIGlkPVwiZi1kZXNjXCIgcGxhY2Vob2xkZXI9XCJPcHRpb25hbCBkZXRhaWxzLi4uXCI+PC90ZXh0YXJlYT5cbiAgICAgIDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImZvcm0tcm93XCIgaWQ9XCJmLWR1ZS1yb3dcIj5cbiAgICAgICAgPGxhYmVsIGZvcj1cImYtZHVlXCI+RHVlIERhdGU8L2xhYmVsPlxuICAgICAgICA8aW5wdXQgdHlwZT1cImRhdGV0aW1lLWxvY2FsXCIgaWQ9XCJmLWR1ZVwiIC8+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJmb3JtLXJvd1wiIGlkPVwiZi1zdGFydC1yb3dcIiBzdHlsZT1cImRpc3BsYXk6bm9uZVwiPlxuICAgICAgICA8bGFiZWwgZm9yPVwiZi1zdGFydFwiPlN0YXJ0PC9sYWJlbD5cbiAgICAgICAgPGlucHV0IHR5cGU9XCJkYXRldGltZS1sb2NhbFwiIGlkPVwiZi1zdGFydFwiIC8+XG4gICAgICA8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJmb3JtLXJvd1wiIGlkPVwiZi1lbmQtcm93XCIgc3R5bGU9XCJkaXNwbGF5Om5vbmVcIj5cbiAgICAgICAgPGxhYmVsIGZvcj1cImYtZW5kXCI+RW5kPC9sYWJlbD5cbiAgICAgICAgPGlucHV0IHR5cGU9XCJkYXRldGltZS1sb2NhbFwiIGlkPVwiZi1lbmRcIiAvPlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiZm9ybS1hY3Rpb25zXCI+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJidG5cIiBpZD1cImNhbmNlbC1idG5cIj5DYW5jZWw8L2J1dHRvbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGlkPVwiY3JlYXRlLWJ0blwiICR7YnVzeSA/IFwiZGlzYWJsZWRcIiA6IFwiXCJ9PkNyZWF0ZTwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgPC9kaXY+XG4gIGA7XG5cbiAgbGV0IGZvcm1LaW5kOiBcInRhc2tcIiB8IFwiZXZlbnRcIiA9IFwidGFza1wiO1xuICBjb25zdCBraW5kVGFza0J0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwiZi1raW5kLXRhc2tcIikhO1xuICBjb25zdCBraW5kRXZlbnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChcImYta2luZC1ldmVudFwiKSE7XG4gIGNvbnN0IGR1ZVJvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwiZi1kdWUtcm93XCIpITtcbiAgY29uc3Qgc3RhcnRSb3cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChcImYtc3RhcnQtcm93XCIpITtcbiAgY29uc3QgZW5kUm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoXCJmLWVuZC1yb3dcIikhO1xuXG4gIGZ1bmN0aW9uIHNldEZvcm1LaW5kKGs6IFwidGFza1wiIHwgXCJldmVudFwiKSB7XG4gICAgZm9ybUtpbmQgPSBrO1xuICAgIGtpbmRUYXNrQnRuLmNsYXNzTGlzdC50b2dnbGUoXCJhY3RpdmVcIiwgayA9PT0gXCJ0YXNrXCIpO1xuICAgIGtpbmRFdmVudEJ0bi5jbGFzc0xpc3QudG9nZ2xlKFwiYWN0aXZlXCIsIGsgPT09IFwiZXZlbnRcIik7XG4gICAgZHVlUm93LnN0eWxlLmRpc3BsYXkgPSBrID09PSBcInRhc2tcIiA/IFwiXCIgOiBcIm5vbmVcIjtcbiAgICBzdGFydFJvdy5zdHlsZS5kaXNwbGF5ID0gayA9PT0gXCJldmVudFwiID8gXCJcIiA6IFwibm9uZVwiO1xuICAgIGVuZFJvdy5zdHlsZS5kaXNwbGF5ID0gayA9PT0gXCJldmVudFwiID8gXCJcIiA6IFwibm9uZVwiO1xuICB9XG4gIGtpbmRUYXNrQnRuLmFkZEV2ZW50TGlzdGVuZXIoXCJjbGlja1wiLCAoKSA9PiBzZXRGb3JtS2luZChcInRhc2tcIikpO1xuICBraW5kRXZlbnRCdG4uYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsICgpID0+IHNldEZvcm1LaW5kKFwiZXZlbnRcIikpO1xuXG4gIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwiY2FuY2VsLWJ0blwiKSEuYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsICgpID0+IHtcbiAgICBzaG93Rm9ybSA9IGZhbHNlO1xuICAgIHJlbmRlckZvcm0oKTtcbiAgfSk7XG5cbiAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoXCJjcmVhdGUtYnRuXCIpIS5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgKCkgPT4gaGFuZGxlQ3JlYXRlKGZvcm1LaW5kKSk7XG5cbiAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoXCJmLXRpdGxlXCIpIS5hZGRFdmVudExpc3RlbmVyKFwia2V5ZG93blwiLCAoZSkgPT4ge1xuICAgIGlmIChlLmtleSA9PT0gXCJFbnRlclwiKSBoYW5kbGVDcmVhdGUoZm9ybUtpbmQpO1xuICB9KTtcbn1cblxuLy8gLS0tIFJlbmRlcjogRGV0YWlsIFZpZXcgLS0tXG5mdW5jdGlvbiByZW5kZXJEZXRhaWwoKSB7XG4gIGNvbnN0IHRhc2sgPSBzZWxlY3RlZFRhc2s7XG4gIGlmICghdGFzaykgcmV0dXJuO1xuXG4gIGNvbnN0IGZpbGVzID0gdGFzay5maWxlcyA/PyBbXTtcblxuICBkZXRhaWxWaWV3LmlubmVySFRNTCA9IGBcbiAgICA8ZGl2IGNsYXNzPVwiZGV0YWlsLWhlYWRlclwiPlxuICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1pY29uXCIgaWQ9XCJiYWNrLWJ0blwiIHRpdGxlPVwiQmFjayB0byBsaXN0XCI+JiN4MjE5MDs8L2J1dHRvbj5cbiAgICAgIDxoMj4ke2VzYyh0YXNrLnRpdGxlKX08L2gyPlxuICAgIDwvZGl2PlxuXG4gICAgPGRpdiBjbGFzcz1cImRldGFpbC1maWVsZFwiPlxuICAgICAgPGRpdiBjbGFzcz1cImRldGFpbC1sYWJlbFwiPlR5cGU8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtdmFsdWVcIiBzdHlsZT1cImRpc3BsYXk6ZmxleDthbGlnbi1pdGVtczpjZW50ZXI7Z2FwOjhweFwiPlxuICAgICAgICA8c3Bhbj4keyh0YXNrLmtpbmQgPz8gXCJ0YXNrXCIpID09PSBcImV2ZW50XCIgPyBcIkV2ZW50XCIgOiBcIlRhc2tcIn08L3NwYW4+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJidG5cIiBpZD1cImNvbnZlcnQta2luZC1idG5cIiBzdHlsZT1cImJvcmRlcjoxcHggc29saWQgdmFyKC0tY29sb3ItYm9yZGVyLXByaW1hcnksI2RkZCk7cGFkZGluZzo0cHggMTJweDtmb250LXNpemU6MTNweFwiICR7YnVzeSA/IFwiZGlzYWJsZWRcIiA6IFwiXCJ9PkNvbnZlcnQgdG8gJHsodGFzay5raW5kID8/IFwidGFza1wiKSA9PT0gXCJldmVudFwiID8gXCJUYXNrXCIgOiBcIkV2ZW50XCJ9PC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICA8L2Rpdj5cblxuICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtZmllbGRcIj5cbiAgICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtbGFiZWxcIj5TdGF0dXM8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtdmFsdWVcIiBzdHlsZT1cImRpc3BsYXk6ZmxleDthbGlnbi1pdGVtczpjZW50ZXI7Z2FwOjhweFwiPlxuICAgICAgICA8c3BhbiBjbGFzcz1cInN0YXR1cy1iYWRnZSAke3Rhc2suc3RhdHVzfVwiPiR7dGFzay5zdGF0dXMgPT09IFwiZG9uZVwiID8gXCJDb21wbGV0ZWRcIiA6IFwiUGVuZGluZ1wifTwvc3Bhbj5cbiAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0blwiIGlkPVwidG9nZ2xlLXN0YXR1cy1idG5cIiBzdHlsZT1cImJvcmRlcjoxcHggc29saWQgdmFyKC0tY29sb3ItYm9yZGVyLXByaW1hcnksI2RkZCk7cGFkZGluZzo0cHggMTJweDtmb250LXNpemU6MTNweFwiICR7YnVzeSA/IFwiZGlzYWJsZWRcIiA6IFwiXCJ9PiR7dGFzay5zdGF0dXMgPT09IFwiZG9uZVwiID8gXCJNYXJrIGFzIFBlbmRpbmdcIiA6IFwiTWFyayBhcyBEb25lXCJ9PC9idXR0b24+XG4gICAgICA8L2Rpdj5cbiAgICA8L2Rpdj5cblxuICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtZmllbGRcIj5cbiAgICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtbGFiZWxcIj5UaXRsZTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImRldGFpbC12YWx1ZVwiPlxuICAgICAgICA8aW5wdXQgdHlwZT1cInRleHRcIiBpZD1cImVkaXQtdGl0bGVcIiB2YWx1ZT1cIiR7ZXNjKHRhc2sudGl0bGUpfVwiIHN0eWxlPVwid2lkdGg6MTAwJTtwYWRkaW5nOjhweCAxMnB4O2JvcmRlcjoxcHggc29saWQgdmFyKC0tY29sb3ItYm9yZGVyLXByaW1hcnksI2RkZCk7Ym9yZGVyLXJhZGl1czo2cHg7Zm9udC1zaXplOmluaGVyaXQ7Zm9udC1mYW1pbHk6aW5oZXJpdDtiYWNrZ3JvdW5kOnZhcigtLWNvbG9yLWJhY2tncm91bmQtcHJpbWFyeSwjZmZmKTtjb2xvcjp2YXIoLS1jb2xvci10ZXh0LXByaW1hcnksIzFhMWExYSlcIiAvPlxuICAgICAgPC9kaXY+XG4gICAgPC9kaXY+XG5cbiAgICAkeyh0YXNrLmtpbmQgPz8gXCJ0YXNrXCIpID09PSBcImV2ZW50XCIgPyBgXG4gICAgPGRpdiBjbGFzcz1cImRldGFpbC1maWVsZFwiPlxuICAgICAgPGRpdiBjbGFzcz1cImRldGFpbC1sYWJlbFwiPlN0YXJ0PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwiZGV0YWlsLXZhbHVlXCI+XG4gICAgICAgIDxpbnB1dCB0eXBlPVwiZGF0ZXRpbWUtbG9jYWxcIiBpZD1cImVkaXQtc3RhcnRcIiB2YWx1ZT1cIiR7dG9EYXRldGltZUxvY2FsVmFsdWUodGFzay5zdGFydERhdGUpfVwiIHN0eWxlPVwicGFkZGluZzo4cHggMTJweDtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWNvbG9yLWJvcmRlci1wcmltYXJ5LCNkZGQpO2JvcmRlci1yYWRpdXM6NnB4O2ZvbnQtc2l6ZTppbmhlcml0O2ZvbnQtZmFtaWx5OmluaGVyaXQ7YmFja2dyb3VuZDp2YXIoLS1jb2xvci1iYWNrZ3JvdW5kLXByaW1hcnksI2ZmZik7Y29sb3I6dmFyKC0tY29sb3ItdGV4dC1wcmltYXJ5LCMxYTFhMWEpXCIgLz5cbiAgICAgIDwvZGl2PlxuICAgIDwvZGl2PlxuICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtZmllbGRcIj5cbiAgICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtbGFiZWxcIj5FbmQ8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtdmFsdWVcIj5cbiAgICAgICAgPGlucHV0IHR5cGU9XCJkYXRldGltZS1sb2NhbFwiIGlkPVwiZWRpdC1lbmRcIiB2YWx1ZT1cIiR7dG9EYXRldGltZUxvY2FsVmFsdWUodGFzay5lbmREYXRlKX1cIiBzdHlsZT1cInBhZGRpbmc6OHB4IDEycHg7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1jb2xvci1ib3JkZXItcHJpbWFyeSwjZGRkKTtib3JkZXItcmFkaXVzOjZweDtmb250LXNpemU6aW5oZXJpdDtmb250LWZhbWlseTppbmhlcml0O2JhY2tncm91bmQ6dmFyKC0tY29sb3ItYmFja2dyb3VuZC1wcmltYXJ5LCNmZmYpO2NvbG9yOnZhcigtLWNvbG9yLXRleHQtcHJpbWFyeSwjMWExYTFhKVwiIC8+XG4gICAgICA8L2Rpdj5cbiAgICA8L2Rpdj5gIDogYFxuICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtZmllbGRcIj5cbiAgICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtbGFiZWxcIj5EdWUgRGF0ZTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImRldGFpbC12YWx1ZVwiPlxuICAgICAgICA8aW5wdXQgdHlwZT1cImRhdGV0aW1lLWxvY2FsXCIgaWQ9XCJlZGl0LWR1ZVwiIHZhbHVlPVwiJHt0b0RhdGV0aW1lTG9jYWxWYWx1ZSh0YXNrLmR1ZURhdGUpfVwiIHN0eWxlPVwicGFkZGluZzo4cHggMTJweDtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWNvbG9yLWJvcmRlci1wcmltYXJ5LCNkZGQpO2JvcmRlci1yYWRpdXM6NnB4O2ZvbnQtc2l6ZTppbmhlcml0O2ZvbnQtZmFtaWx5OmluaGVyaXQ7YmFja2dyb3VuZDp2YXIoLS1jb2xvci1iYWNrZ3JvdW5kLXByaW1hcnksI2ZmZik7Y29sb3I6dmFyKC0tY29sb3ItdGV4dC1wcmltYXJ5LCMxYTFhMWEpXCIgLz5cbiAgICAgIDwvZGl2PlxuICAgIDwvZGl2PmB9XG5cbiAgICA8ZGl2IGNsYXNzPVwiZGV0YWlsLWZpZWxkXCI+XG4gICAgICA8ZGl2IGNsYXNzPVwiZGV0YWlsLWxhYmVsXCI+RGVzY3JpcHRpb248L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtdmFsdWVcIj5cbiAgICAgICAgPHRleHRhcmVhIGlkPVwiZWRpdC1kZXNjXCIgc3R5bGU9XCJ3aWR0aDoxMDAlO3BhZGRpbmc6OHB4IDEycHg7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1jb2xvci1ib3JkZXItcHJpbWFyeSwjZGRkKTtib3JkZXItcmFkaXVzOjZweDtmb250LXNpemU6aW5oZXJpdDtmb250LWZhbWlseTppbmhlcml0O2JhY2tncm91bmQ6dmFyKC0tY29sb3ItYmFja2dyb3VuZC1wcmltYXJ5LCNmZmYpO2NvbG9yOnZhcigtLWNvbG9yLXRleHQtcHJpbWFyeSwjMWExYTFhKTtyZXNpemU6dmVydGljYWw7bWluLWhlaWdodDo2MHB4XCIgcGxhY2Vob2xkZXI9XCJObyBkZXNjcmlwdGlvblwiPiR7dGFzay5kZXNjcmlwdGlvbiA/IGVzYyh0YXNrLmRlc2NyaXB0aW9uKSA6IFwiXCJ9PC90ZXh0YXJlYT5cbiAgICAgIDwvZGl2PlxuICAgIDwvZGl2PlxuXG4gICAgPGRpdiBpZD1cInNhdmUtYXJlYVwiIHN0eWxlPVwiZGlzcGxheTpub25lO21hcmdpbi1ib3R0b206MTJweFwiPlxuICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0blwiIGlkPVwic2F2ZS1idG5cIiBzdHlsZT1cImJvcmRlcjoxcHggc29saWQgdmFyKC0tY29sb3ItYm9yZGVyLXByaW1hcnksI2RkZCk7cGFkZGluZzo2cHggMTZweDtmb250LXNpemU6MTRweDtiYWNrZ3JvdW5kOnZhcigtLWNvbG9yLWJhY2tncm91bmQtcHJpbWFyeSwjZmZmKVwiPlNhdmUgQ2hhbmdlczwvYnV0dG9uPlxuICAgIDwvZGl2PlxuXG4gICAgPGRpdiBjbGFzcz1cImRldGFpbC1maWVsZFwiPlxuICAgICAgPGRpdiBjbGFzcz1cImRldGFpbC1sYWJlbFwiPkZpbGVzPC9kaXY+XG4gICAgICAke2ZpbGVzLmxlbmd0aCA+IDBcbiAgICAgICAgPyBgPHVsIGNsYXNzPVwiZmlsZS1saXN0XCI+JHtmaWxlcy5tYXAoKGYpID0+IGBcbiAgICAgICAgICA8bGkgY2xhc3M9XCJmaWxlLWl0ZW1cIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJmaWxlLWluZm9cIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImZpbGUtbmFtZVwiPiR7ZXNjKGYubmFtZSl9PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJmaWxlLXNpemVcIj4ke2Zvcm1hdEZpbGVTaXplKGYuc2l6ZSl9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICR7Zi5kb3dubG9hZFVybFxuICAgICAgICAgICAgICA/IGA8YnV0dG9uIGNsYXNzPVwiZmlsZS1kb3dubG9hZFwiIGRhdGEtdXJsPVwiJHtlc2MoZi5kb3dubG9hZFVybCl9XCI+RG93bmxvYWQ8L2J1dHRvbj5gXG4gICAgICAgICAgICAgIDogXCJcIn1cbiAgICAgICAgICA8L2xpPmApLmpvaW4oXCJcIil9PC91bD5gXG4gICAgICAgIDogYDxkaXYgY2xhc3M9XCJkZXRhaWwtdmFsdWUgZW1wdHlcIj5ObyBmaWxlcyBhdHRhY2hlZDwvZGl2PmB9XG4gICAgPC9kaXY+XG5cbiAgICA8ZGl2IGNsYXNzPVwiZGV0YWlsLWZpZWxkXCI+XG4gICAgICA8ZGl2IGNsYXNzPVwiZGV0YWlsLWxhYmVsXCI+Q3JlYXRlZDwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImRldGFpbC12YWx1ZVwiPiR7dGFzay5jcmVhdGVkQXQuc3BsaXQoXCJUXCIpWzBdfTwvZGl2PlxuICAgIDwvZGl2PlxuXG4gICAgPGRpdiBpZD1cImRlbGV0ZS1hcmVhXCIgc3R5bGU9XCJtYXJnaW4tdG9wOjIwcHg7cGFkZGluZy10b3A6MTZweDtib3JkZXItdG9wOjFweCBzb2xpZCB2YXIoLS1jb2xvci1ib3JkZXItcHJpbWFyeSwjZGRkKVwiPlxuICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tZGFuZ2VyXCIgaWQ9XCJkZWxldGUtYnRuXCIgc3R5bGU9XCJib3JkZXI6MXB4IHNvbGlkIHZhcigtLWNvbG9yLXRleHQtZGFuZ2VyLCNkYzI2MjYpO3BhZGRpbmc6OHB4IDE2cHg7Zm9udC1zaXplOjE0cHhcIiAke2J1c3kgPyBcImRpc2FibGVkXCIgOiBcIlwifT5EZWxldGUgVGFzazwvYnV0dG9uPlxuICAgIDwvZGl2PlxuICBgO1xuXG4gIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwiYmFjay1idG5cIikhLmFkZEV2ZW50TGlzdGVuZXIoXCJjbGlja1wiLCBjbG9zZURldGFpbCk7XG4gIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwiY29udmVydC1raW5kLWJ0blwiKSEuYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsICgpID0+IHtcbiAgICBjb25zdCBuZXdLaW5kID0gKHRhc2sua2luZCA/PyBcInRhc2tcIikgPT09IFwiZXZlbnRcIiA/IFwidGFza1wiIDogXCJldmVudFwiO1xuICAgIHVwZGF0ZVRhc2soeyB0YXNrSWQ6IHRhc2sudGFza0lkLCBraW5kOiBuZXdLaW5kIH0pO1xuICB9KTtcbiAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoXCJ0b2dnbGUtc3RhdHVzLWJ0blwiKSEuYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsICgpID0+IHtcbiAgICB0b2dnbGVTdGF0dXModGFzay50YXNrSWQsIHRhc2suc3RhdHVzID09PSBcImRvbmVcIiA/IFwicGVuZGluZ1wiIDogXCJkb25lXCIpO1xuICB9KTtcblxuICAvLyBJbmxpbmUgZWRpdGluZzogc2hvdyBzYXZlIGJ1dHRvbiB3aGVuIGZpZWxkcyBjaGFuZ2VcbiAgY29uc3QgZWRpdFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoXCJlZGl0LXRpdGxlXCIpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gIGNvbnN0IGVkaXREZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoXCJlZGl0LWRlc2NcIikgYXMgSFRNTFRleHRBcmVhRWxlbWVudDtcbiAgY29uc3QgZWRpdER1ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwiZWRpdC1kdWVcIikgYXMgSFRNTElucHV0RWxlbWVudCB8IG51bGw7XG4gIGNvbnN0IGVkaXRTdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwiZWRpdC1zdGFydFwiKSBhcyBIVE1MSW5wdXRFbGVtZW50IHwgbnVsbDtcbiAgY29uc3QgZWRpdEVuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwiZWRpdC1lbmRcIikgYXMgSFRNTElucHV0RWxlbWVudCB8IG51bGw7XG4gIGNvbnN0IHNhdmVBcmVhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoXCJzYXZlLWFyZWFcIikhO1xuICBjb25zdCBpc0V2ZW50ID0gKHRhc2sua2luZCA/PyBcInRhc2tcIikgPT09IFwiZXZlbnRcIjtcbiAgY29uc3Qgc2hvd1NhdmUgPSAoKSA9PiB7XG4gICAgbGV0IGNoYW5nZWQgPSBlZGl0VGl0bGUudmFsdWUudHJpbSgpICE9PSB0YXNrLnRpdGxlXG4gICAgICB8fCBlZGl0RGVzYy52YWx1ZSAhPT0gKHRhc2suZGVzY3JpcHRpb24gPz8gXCJcIik7XG4gICAgaWYgKGlzRXZlbnQpIHtcbiAgICAgIGNoYW5nZWQgPSBjaGFuZ2VkXG4gICAgICAgIHx8IChlZGl0U3RhcnQ/LnZhbHVlID8/IFwiXCIpICE9PSAodGFzay5zdGFydERhdGUgPz8gXCJcIilcbiAgICAgICAgfHwgKGVkaXRFbmQ/LnZhbHVlID8/IFwiXCIpICE9PSAodGFzay5lbmREYXRlID8/IFwiXCIpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjaGFuZ2VkID0gY2hhbmdlZCB8fCAoZWRpdER1ZT8udmFsdWUgPz8gXCJcIikgIT09IHRvRGF0ZXRpbWVMb2NhbFZhbHVlKHRhc2suZHVlRGF0ZSk7XG4gICAgfVxuICAgIHNhdmVBcmVhLnN0eWxlLmRpc3BsYXkgPSBjaGFuZ2VkID8gXCJibG9ja1wiIDogXCJub25lXCI7XG4gIH07XG4gIGVkaXRUaXRsZS5hZGRFdmVudExpc3RlbmVyKFwiaW5wdXRcIiwgc2hvd1NhdmUpO1xuICBlZGl0RGVzYy5hZGRFdmVudExpc3RlbmVyKFwiaW5wdXRcIiwgc2hvd1NhdmUpO1xuICBlZGl0RHVlPy5hZGRFdmVudExpc3RlbmVyKFwiY2hhbmdlXCIsIHNob3dTYXZlKTtcbiAgZWRpdFN0YXJ0Py5hZGRFdmVudExpc3RlbmVyKFwiY2hhbmdlXCIsIHNob3dTYXZlKTtcbiAgZWRpdEVuZD8uYWRkRXZlbnRMaXN0ZW5lcihcImNoYW5nZVwiLCBzaG93U2F2ZSk7XG4gIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwic2F2ZS1idG5cIikhLmFkZEV2ZW50TGlzdGVuZXIoXCJjbGlja1wiLCAoKSA9PiB7XG4gICAgY29uc3QgdGl0bGUgPSBlZGl0VGl0bGUudmFsdWUudHJpbSgpO1xuICAgIGlmICghdGl0bGUpIHJldHVybjtcbiAgICBjb25zdCB1cGRhdGVzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0geyB0YXNrSWQ6IHRhc2sudGFza0lkLCB0aXRsZSB9O1xuICAgIGNvbnN0IGRlc2MgPSBlZGl0RGVzYy52YWx1ZTtcbiAgICBpZiAoZGVzYyAhPT0gKHRhc2suZGVzY3JpcHRpb24gPz8gXCJcIikpIHVwZGF0ZXMuZGVzY3JpcHRpb24gPSBkZXNjO1xuICAgIGlmIChpc0V2ZW50KSB7XG4gICAgICBjb25zdCBzdGFydCA9IGVkaXRTdGFydD8udmFsdWUgPz8gXCJcIjtcbiAgICAgIGlmIChzdGFydCAhPT0gKHRhc2suc3RhcnREYXRlID8/IFwiXCIpKSB1cGRhdGVzLnN0YXJ0RGF0ZSA9IHN0YXJ0O1xuICAgICAgY29uc3QgZW5kID0gZWRpdEVuZD8udmFsdWUgPz8gXCJcIjtcbiAgICAgIGlmIChlbmQgIT09ICh0YXNrLmVuZERhdGUgPz8gXCJcIikpIHVwZGF0ZXMuZW5kRGF0ZSA9IGVuZDtcbiAgICB9IGVsc2Uge1xuICAgICAgbGV0IGR1ZSA9IGVkaXREdWU/LnZhbHVlID8/IFwiXCI7XG4gICAgICAvLyBTdHJpcCB0aW1lIGlmIG1pZG5pZ2h0ICgwMDowMCkg4oCUIHRyZWF0IGFzIGRhdGUtb25seVxuICAgICAgaWYgKGR1ZS5lbmRzV2l0aChcIlQwMDowMFwiKSkgZHVlID0gZHVlLnN1YnN0cmluZygwLCAxMCk7XG4gICAgICBpZiAoZHVlICE9PSAodGFzay5kdWVEYXRlID8/IFwiXCIpKSB1cGRhdGVzLmR1ZURhdGUgPSBkdWU7XG4gICAgfVxuICAgIHVwZGF0ZVRhc2sodXBkYXRlcyk7XG4gIH0pO1xuXG4gIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwiZGVsZXRlLWJ0blwiKSEuYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsICgpID0+IHtcbiAgICBjb25zdCBhcmVhID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoXCJkZWxldGUtYXJlYVwiKSE7XG4gICAgYXJlYS5pbm5lckhUTUwgPSBgXG4gICAgICA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxNHB4O21hcmdpbi1yaWdodDoxMnB4XCI+RGVsZXRlIHRoaXMgdGFzaz88L3NwYW4+XG4gICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1kYW5nZXJcIiBpZD1cImNvbmZpcm0tZGVsZXRlLWJ0blwiIHN0eWxlPVwiYm9yZGVyOjFweCBzb2xpZCB2YXIoLS1jb2xvci10ZXh0LWRhbmdlciwjZGMyNjI2KTtwYWRkaW5nOjhweCAxNnB4O2ZvbnQtc2l6ZToxNHB4XCI+Q29uZmlybTwvYnV0dG9uPlxuICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0blwiIGlkPVwiY2FuY2VsLWRlbGV0ZS1idG5cIiBzdHlsZT1cImJvcmRlcjoxcHggc29saWQgdmFyKC0tY29sb3ItYm9yZGVyLXByaW1hcnksI2RkZCk7cGFkZGluZzo4cHggMTZweDtmb250LXNpemU6MTRweDttYXJnaW4tbGVmdDo4cHhcIj5DYW5jZWw8L2J1dHRvbj5cbiAgICBgO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwiY29uZmlybS1kZWxldGUtYnRuXCIpIS5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgKCkgPT4gcmVtb3ZlVGFzayh0YXNrLnRhc2tJZCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwiY2FuY2VsLWRlbGV0ZS1idG5cIikhLmFkZEV2ZW50TGlzdGVuZXIoXCJjbGlja1wiLCAoKSA9PiByZW5kZXJEZXRhaWwoKSk7XG4gIH0pO1xuXG4gIGRldGFpbFZpZXcucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oXCIuZmlsZS1kb3dubG9hZFwiKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsICgpID0+IHtcbiAgICAgIGNvbnN0IHVybCA9IGJ0bi5kYXRhc2V0LnVybDtcbiAgICAgIGlmICh1cmwpIGFwcC5vcGVuTGluayh7IHVybCB9KTtcbiAgICB9KTtcbiAgfSk7XG59XG5cbi8vIC0tLSBBY3Rpb25zIC0tLVxuYXN5bmMgZnVuY3Rpb24gbG9hZFRhc2tzKCkge1xuICBidXN5ID0gdHJ1ZTtcbiAgdHJ5IHtcbiAgICBjb25zdCByZXN1bHQgPSBhd2FpdCB3aXRoTWluRGVsYXkoYXBwLmNhbGxTZXJ2ZXJUb29sKHtcbiAgICAgIG5hbWU6IFwibGlzdC10YXNrc1wiLFxuICAgICAgYXJndW1lbnRzOiB7IHN0YXR1czogXCJhbGxcIiB9LFxuICAgIH0pKTtcbiAgICBjb25zdCBzYyA9IHJlc3VsdC5zdHJ1Y3R1cmVkQ29udGVudCBhcyB7IHRhc2tzPzogVGFza1tdIH0gfCB1bmRlZmluZWQ7XG4gICAgaWYgKHNjPy50YXNrcykgdGFza3MgPSBzYy50YXNrcztcbiAgICByZW5kZXJUYXNrcygpO1xuICB9IGNhdGNoIChlcnIpIHtcbiAgICBjb25zb2xlLmVycm9yKFwibG9hZFRhc2tzIGZhaWxlZDpcIiwgZXJyKTtcbiAgICB0YXNrTGlzdEFyZWEuaW5uZXJIVE1MID0gYDxkaXYgY2xhc3M9XCJlbXB0eVwiPkZhaWxlZCB0byBsb2FkIHRhc2tzLjwvZGl2PmA7XG4gIH0gZmluYWxseSB7XG4gICAgYnVzeSA9IGZhbHNlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHJlbmRlckRldGFpbFNrZWxldG9uKHRpdGxlPzogc3RyaW5nKSB7XG4gIGRldGFpbFZpZXcuaW5uZXJIVE1MID0gYFxuICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtaGVhZGVyXCI+XG4gICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLWljb25cIiBpZD1cImJhY2stYnRuXCIgdGl0bGU9XCJCYWNrIHRvIGxpc3RcIj4mI3gyMTkwOzwvYnV0dG9uPlxuICAgICAgPGgyPiR7dGl0bGUgPyBlc2ModGl0bGUpIDogYDxkaXYgY2xhc3M9XCJza2VsZXRvbiBza2VsZXRvbi1saW5lLWxnXCIgc3R5bGU9XCJkaXNwbGF5OmlubGluZS1ibG9jazt3aWR0aDoyMDBweDtoZWlnaHQ6MjJweDt2ZXJ0aWNhbC1hbGlnbjptaWRkbGVcIj48L2Rpdj5gfTwvaDI+XG4gICAgPC9kaXY+XG4gICAgPGRpdiBjbGFzcz1cImRldGFpbC1maWVsZFwiPlxuICAgICAgPGRpdiBjbGFzcz1cImRldGFpbC1sYWJlbFwiPlN0YXR1czwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImRldGFpbC12YWx1ZVwiPjxkaXYgY2xhc3M9XCJza2VsZXRvbiBza2VsZXRvbi1saW5lXCIgc3R5bGU9XCJ3aWR0aDoxMjBweFwiPjwvZGl2PjwvZGl2PlxuICAgIDwvZGl2PlxuICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtZmllbGRcIj5cbiAgICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtbGFiZWxcIj5UaXRsZTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImRldGFpbC12YWx1ZVwiPjxkaXYgY2xhc3M9XCJza2VsZXRvbiBza2VsZXRvbi1ibG9ja1wiPjwvZGl2PjwvZGl2PlxuICAgIDwvZGl2PlxuICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtZmllbGRcIj5cbiAgICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtbGFiZWxcIj5EdWUgRGF0ZTwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImRldGFpbC12YWx1ZVwiPjxkaXYgY2xhc3M9XCJza2VsZXRvbiBza2VsZXRvbi1ibG9ja1wiIHN0eWxlPVwid2lkdGg6MTgwcHhcIj48L2Rpdj48L2Rpdj5cbiAgICA8L2Rpdj5cbiAgICA8ZGl2IGNsYXNzPVwiZGV0YWlsLWZpZWxkXCI+XG4gICAgICA8ZGl2IGNsYXNzPVwiZGV0YWlsLWxhYmVsXCI+RGVzY3JpcHRpb248L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtdmFsdWVcIj48ZGl2IGNsYXNzPVwic2tlbGV0b24gc2tlbGV0b24tYXJlYVwiPjwvZGl2PjwvZGl2PlxuICAgIDwvZGl2PlxuICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtZmllbGRcIj5cbiAgICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtbGFiZWxcIj5GaWxlczwvZGl2PlxuICAgICAgPGRpdiBjbGFzcz1cImRldGFpbC12YWx1ZVwiPjxkaXYgY2xhc3M9XCJza2VsZXRvbiBza2VsZXRvbi1saW5lLW1kXCI+PC9kaXY+PC9kaXY+XG4gICAgPC9kaXY+XG4gICAgPGRpdiBjbGFzcz1cImRldGFpbC1maWVsZFwiPlxuICAgICAgPGRpdiBjbGFzcz1cImRldGFpbC1sYWJlbFwiPkNyZWF0ZWQ8L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJkZXRhaWwtdmFsdWVcIj48ZGl2IGNsYXNzPVwic2tlbGV0b24gc2tlbGV0b24tbGluZS1zbVwiPjwvZGl2PjwvZGl2PlxuICAgIDwvZGl2PlxuICBgO1xuICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChcImJhY2stYnRuXCIpIS5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgKCkgPT4ge1xuICAgIGJ1c3kgPSBmYWxzZTtcbiAgICBjbG9zZURldGFpbCgpO1xuICB9KTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gb3BlbkRldGFpbCh0YXNrSWQ6IHN0cmluZykge1xuICBpZiAoYnVzeSkgcmV0dXJuO1xuICBidXN5ID0gdHJ1ZTtcblxuICAvLyBJbW1lZGlhdGVseSB0cmFuc2l0aW9uIHRvIGRldGFpbCB3aXRoIHNrZWxldG9uXG4gIGNvbnN0IHRhc2sgPSB0YXNrcy5maW5kKCh0KSA9PiB0LnRhc2tJZCA9PT0gdGFza0lkKTtcbiAgbGlzdFZpZXcuc3R5bGUuZGlzcGxheSA9IFwibm9uZVwiO1xuICBkZXRhaWxWaWV3LnN0eWxlLmRpc3BsYXkgPSBcImJsb2NrXCI7XG4gIGRldGFpbFZpZXcuY2xhc3NMaXN0LnJlbW92ZShcImFuaW1hdGUtaW5cIik7XG4gIHZvaWQgZGV0YWlsVmlldy5vZmZzZXRXaWR0aDtcbiAgZGV0YWlsVmlldy5jbGFzc0xpc3QuYWRkKFwiYW5pbWF0ZS1pblwiKTtcbiAgcmVuZGVyRGV0YWlsU2tlbGV0b24odGFzaz8udGl0bGUpO1xuXG4gIHRyeSB7XG4gICAgY29uc3QgcmVzdWx0ID0gYXdhaXQgd2l0aE1pbkRlbGF5KGFwcC5jYWxsU2VydmVyVG9vbCh7XG4gICAgICBuYW1lOiBcImdldC10YXNrXCIsXG4gICAgICBhcmd1bWVudHM6IHsgdGFza0lkIH0sXG4gICAgfSkpO1xuICAgIGNvbnN0IHNjID0gcmVzdWx0LnN0cnVjdHVyZWRDb250ZW50IGFzIHsgdGFzaz86IFRhc2sgfSB8IHVuZGVmaW5lZDtcbiAgICBpZiAoc2M/LnRhc2spIHtcbiAgICAgIHNlbGVjdGVkVGFzayA9IHNjLnRhc2s7XG4gICAgICBidXN5ID0gZmFsc2U7XG4gICAgICByZW5kZXJEZXRhaWwoKTtcbiAgICB9XG4gIH0gY2F0Y2ggKGVycikge1xuICAgIGNvbnNvbGUuZXJyb3IoXCJvcGVuRGV0YWlsIGZhaWxlZDpcIiwgZXJyKTtcbiAgICBjbG9zZURldGFpbCgpO1xuICB9IGZpbmFsbHkge1xuICAgIGJ1c3kgPSBmYWxzZTtcbiAgfVxufVxuXG5mdW5jdGlvbiBjbG9zZURldGFpbCgpIHtcbiAgc2VsZWN0ZWRUYXNrID0gbnVsbDtcbiAgZGV0YWlsVmlldy5zdHlsZS5kaXNwbGF5ID0gXCJub25lXCI7XG4gIGxpc3RWaWV3LnN0eWxlLmRpc3BsYXkgPSBcImJsb2NrXCI7XG4gIGxpc3RWaWV3LmNsYXNzTGlzdC5yZW1vdmUoXCJhbmltYXRlLWluXCIpO1xuICB2b2lkIGxpc3RWaWV3Lm9mZnNldFdpZHRoO1xuICBsaXN0Vmlldy5jbGFzc0xpc3QuYWRkKFwiYW5pbWF0ZS1pblwiKTtcbiAgcmVuZGVyVGFza3MoKTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVtb3ZlVGFzayh0YXNrSWQ6IHN0cmluZykge1xuICBpZiAoYnVzeSkgcmV0dXJuO1xuICBidXN5ID0gdHJ1ZTtcblxuICBjb25zdCBjb25maXJtQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoXCJjb25maXJtLWRlbGV0ZS1idG5cIikgYXMgSFRNTEJ1dHRvbkVsZW1lbnQgfCBudWxsO1xuICBpZiAoY29uZmlybUJ0bikge1xuICAgIGNvbmZpcm1CdG4uZGlzYWJsZWQgPSB0cnVlO1xuICAgIGNvbmZpcm1CdG4uaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwic3Bpbm5lclwiPjwvc3Bhbj4gRGVsZXRpbmcuLi5gO1xuICB9XG4gIGNvbnN0IGNhbmNlbEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwiY2FuY2VsLWRlbGV0ZS1idG5cIikgYXMgSFRNTEJ1dHRvbkVsZW1lbnQgfCBudWxsO1xuICBpZiAoY2FuY2VsQnRuKSBjYW5jZWxCdG4uZGlzYWJsZWQgPSB0cnVlO1xuXG4gIHRyeSB7XG4gICAgYXdhaXQgYXBwLmNhbGxTZXJ2ZXJUb29sKHtcbiAgICAgIG5hbWU6IFwiZGVsZXRlLXRhc2tcIixcbiAgICAgIGFyZ3VtZW50czogeyB0YXNrSWQgfSxcbiAgICB9KTtcbiAgICB0YXNrcyA9IHRhc2tzLmZpbHRlcigodCkgPT4gdC50YXNrSWQgIT09IHRhc2tJZCk7XG4gICAgY2xvc2VEZXRhaWwoKTtcbiAgfSBjYXRjaCAoZXJyKSB7XG4gICAgY29uc29sZS5lcnJvcihcInJlbW92ZVRhc2sgZmFpbGVkOlwiLCBlcnIpO1xuICB9IGZpbmFsbHkge1xuICAgIGJ1c3kgPSBmYWxzZTtcbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBoYW5kbGVDcmVhdGUoa2luZDogXCJ0YXNrXCIgfCBcImV2ZW50XCIgPSBcInRhc2tcIikge1xuICBjb25zdCB0aXRsZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoXCJmLXRpdGxlXCIpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gIGNvbnN0IGRlc2NFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwiZi1kZXNjXCIpIGFzIEhUTUxUZXh0QXJlYUVsZW1lbnQ7XG4gIGNvbnN0IGR1ZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoXCJmLWR1ZVwiKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBjb25zdCBzdGFydEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoXCJmLXN0YXJ0XCIpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gIGNvbnN0IGVuZEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoXCJmLWVuZFwiKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuXG4gIGNvbnN0IHRpdGxlID0gdGl0bGVFbC52YWx1ZS50cmltKCk7XG4gIGlmICghdGl0bGUpIHtcbiAgICB0aXRsZUVsLmZvY3VzKCk7XG4gICAgcmV0dXJuO1xuICB9XG5cbiAgYnVzeSA9IHRydWU7XG4gIGNvbnN0IGNyZWF0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwiY3JlYXRlLWJ0blwiKSBhcyBIVE1MQnV0dG9uRWxlbWVudCB8IG51bGw7XG4gIGlmIChjcmVhdGVCdG4pIHtcbiAgICBjcmVhdGVCdG4uZGlzYWJsZWQgPSB0cnVlO1xuICAgIGNyZWF0ZUJ0bi5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJzcGlubmVyXCI+PC9zcGFuPiBDcmVhdGluZy4uLmA7XG4gIH1cblxuICBjb25zdCBhcmdzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCB1bmRlZmluZWQ+ID0ge1xuICAgIHRpdGxlLFxuICAgIGtpbmQsXG4gICAgZGVzY3JpcHRpb246IGRlc2NFbC52YWx1ZS50cmltKCkgfHwgdW5kZWZpbmVkLFxuICB9O1xuICBpZiAoa2luZCA9PT0gXCJldmVudFwiKSB7XG4gICAgYXJncy5zdGFydERhdGUgPSBzdGFydEVsPy52YWx1ZSB8fCB1bmRlZmluZWQ7XG4gICAgYXJncy5lbmREYXRlID0gZW5kRWw/LnZhbHVlIHx8IHVuZGVmaW5lZDtcbiAgfSBlbHNlIHtcbiAgICBjb25zdCBkdWVWYWwgPSBkdWVFbD8udmFsdWUgfHwgXCJcIjtcbiAgICAvLyBTdHJpcCB0aW1lIGlmIG1pZG5pZ2h0ICgwMDowMCkg4oCUIHRyZWF0IGFzIGRhdGUtb25seVxuICAgIGFyZ3MuZHVlRGF0ZSA9IGR1ZVZhbCA/IChkdWVWYWwuZW5kc1dpdGgoXCJUMDA6MDBcIikgPyBkdWVWYWwuc3Vic3RyaW5nKDAsIDEwKSA6IGR1ZVZhbCkgOiB1bmRlZmluZWQ7XG4gIH1cblxuICB0cnkge1xuICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IGFwcC5jYWxsU2VydmVyVG9vbCh7XG4gICAgICBuYW1lOiBcImNyZWF0ZS10YXNrXCIsXG4gICAgICBhcmd1bWVudHM6IGFyZ3MsXG4gICAgfSk7XG5cbiAgICBjb25zdCBzYyA9IHJlc3VsdC5zdHJ1Y3R1cmVkQ29udGVudCBhcyB7IHRhc2s/OiBUYXNrIH0gfCB1bmRlZmluZWQ7XG4gICAgaWYgKHNjPy50YXNrKSB0YXNrcy51bnNoaWZ0KHNjLnRhc2spO1xuXG4gICAgc2hvd0Zvcm0gPSBmYWxzZTtcbiAgICByZW5kZXJGb3JtKCk7XG4gICAgcmVuZGVyVGFza3MoKTtcbiAgfSBjYXRjaCAoZXJyKSB7XG4gICAgY29uc29sZS5lcnJvcihcImNyZWF0ZVRhc2sgZmFpbGVkOlwiLCBlcnIpO1xuICB9IGZpbmFsbHkge1xuICAgIGJ1c3kgPSBmYWxzZTtcbiAgICByZW5kZXJGb3JtKCk7XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gdG9nZ2xlU3RhdHVzKHRhc2tJZDogc3RyaW5nLCBzdGF0dXM6IFwicGVuZGluZ1wiIHwgXCJkb25lXCIpIHtcbiAgaWYgKGJ1c3kpIHJldHVybjtcbiAgYnVzeSA9IHRydWU7XG5cbiAgLy8gU2hvdyBsb2FkaW5nIG9uIHRoZSBzcGVjaWZpYyByb3dcbiAgY29uc3Qgcm93ID0gdGFza0xpc3RBcmVhLnF1ZXJ5U2VsZWN0b3IoYC50YXNrLWl0ZW1bZGF0YS1pZD1cIiR7dGFza0lkfVwiXWApIGFzIEhUTUxFbGVtZW50IHwgbnVsbDtcbiAgaWYgKHJvdykgcm93LmNsYXNzTGlzdC5hZGQoXCJsb2FkaW5nXCIpO1xuXG4gIC8vIFNob3cgbG9hZGluZyBvbiBkZXRhaWwgdmlldyB0b2dnbGUgYnV0dG9uIGlmIG9wZW5cbiAgY29uc3QgdG9nZ2xlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoXCJ0b2dnbGUtc3RhdHVzLWJ0blwiKSBhcyBIVE1MQnV0dG9uRWxlbWVudCB8IG51bGw7XG4gIGlmICh0b2dnbGVCdG4pIHtcbiAgICB0b2dnbGVCdG4uZGlzYWJsZWQgPSB0cnVlO1xuICAgIHRvZ2dsZUJ0bi5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJzcGlubmVyXCI+PC9zcGFuPiAke3N0YXR1cyA9PT0gXCJkb25lXCIgPyBcIk1hcmtpbmcgZG9uZS4uLlwiIDogXCJNYXJraW5nIHBlbmRpbmcuLi5cIn1gO1xuICB9XG5cbiAgdHJ5IHtcbiAgICBjb25zdCByZXN1bHQgPSBhd2FpdCBhcHAuY2FsbFNlcnZlclRvb2woe1xuICAgICAgbmFtZTogXCJ1cGRhdGUtdGFza1wiLFxuICAgICAgYXJndW1lbnRzOiB7IHRhc2tJZCwgc3RhdHVzIH0sXG4gICAgfSk7XG4gICAgY29uc3Qgc2MgPSByZXN1bHQuc3RydWN0dXJlZENvbnRlbnQgYXMgeyB0YXNrPzogVGFzayB9IHwgdW5kZWZpbmVkO1xuICAgIGlmIChzYz8udGFzaykge1xuICAgICAgY29uc3QgaWR4ID0gdGFza3MuZmluZEluZGV4KCh0KSA9PiB0LnRhc2tJZCA9PT0gdGFza0lkKTtcbiAgICAgIGlmIChpZHggIT09IC0xKSB0YXNrc1tpZHhdID0gc2MudGFzaztcbiAgICAgIGlmIChzZWxlY3RlZFRhc2s/LnRhc2tJZCA9PT0gdGFza0lkKSB7XG4gICAgICAgIHNlbGVjdGVkVGFzayA9IHNjLnRhc2s7XG4gICAgICB9XG4gICAgfVxuICB9IGNhdGNoIChlcnIpIHtcbiAgICBjb25zb2xlLmVycm9yKFwidG9nZ2xlU3RhdHVzIGZhaWxlZDpcIiwgZXJyKTtcbiAgfSBmaW5hbGx5IHtcbiAgICBidXN5ID0gZmFsc2U7XG4gICAgcmVuZGVyVGFza3MoKTtcbiAgICBpZiAoc2VsZWN0ZWRUYXNrPy50YXNrSWQgPT09IHRhc2tJZCkgcmVuZGVyRGV0YWlsKCk7XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gdXBkYXRlVGFzayh1cGRhdGVzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+KSB7XG4gIGlmIChidXN5KSByZXR1cm47XG4gIGJ1c3kgPSB0cnVlO1xuXG4gIGNvbnN0IHNhdmVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChcInNhdmUtYnRuXCIpIGFzIEhUTUxCdXR0b25FbGVtZW50IHwgbnVsbDtcbiAgaWYgKHNhdmVCdG4pIHtcbiAgICBzYXZlQnRuLmRpc2FibGVkID0gdHJ1ZTtcbiAgICBzYXZlQnRuLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cInNwaW5uZXJcIj48L3NwYW4+IFNhdmluZy4uLmA7XG4gIH1cblxuICB0cnkge1xuICAgIGNvbnN0IHJlc3VsdCA9IGF3YWl0IGFwcC5jYWxsU2VydmVyVG9vbCh7XG4gICAgICBuYW1lOiBcInVwZGF0ZS10YXNrXCIsXG4gICAgICBhcmd1bWVudHM6IHVwZGF0ZXMsXG4gICAgfSk7XG4gICAgY29uc3Qgc2MgPSByZXN1bHQuc3RydWN0dXJlZENvbnRlbnQgYXMgeyB0YXNrPzogVGFzayB9IHwgdW5kZWZpbmVkO1xuICAgIGlmIChzYz8udGFzaykge1xuICAgICAgY29uc3QgaWR4ID0gdGFza3MuZmluZEluZGV4KCh0KSA9PiB0LnRhc2tJZCA9PT0gc2MudGFzayEudGFza0lkKTtcbiAgICAgIGlmIChpZHggIT09IC0xKSB0YXNrc1tpZHhdID0gc2MudGFzaztcbiAgICAgIGlmIChzZWxlY3RlZFRhc2s/LnRhc2tJZCA9PT0gc2MudGFzay50YXNrSWQpIHtcbiAgICAgICAgc2VsZWN0ZWRUYXNrID0gc2MudGFzaztcbiAgICAgIH1cbiAgICB9XG4gIH0gY2F0Y2ggKGVycikge1xuICAgIGNvbnNvbGUuZXJyb3IoXCJ1cGRhdGVUYXNrIGZhaWxlZDpcIiwgZXJyKTtcbiAgfSBmaW5hbGx5IHtcbiAgICBidXN5ID0gZmFsc2U7XG4gICAgcmVuZGVyVGFza3MoKTtcbiAgICBpZiAoc2VsZWN0ZWRUYXNrKSByZW5kZXJEZXRhaWwoKTtcbiAgfVxufVxuXG4vLyAtLS0gRXZlbnQgTGlzdGVuZXJzIC0tLVxubmV3VGFza0J0bi5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgKCkgPT4ge1xuICBzaG93Rm9ybSA9ICFzaG93Rm9ybTtcbiAgcmVuZGVyRm9ybSgpO1xuICBpZiAoc2hvd0Zvcm0pIHtcbiAgICBzZXRUaW1lb3V0KCgpID0+IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKFwiZi10aXRsZVwiKT8uZm9jdXMoKSwgNTApO1xuICB9XG59KTtcblxuZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbChcIi5maWx0ZXItYnRuXCIpLmZvckVhY2goKGJ0bikgPT4ge1xuICBidG4uYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsICgpID0+IHtcbiAgICBmaWx0ZXIgPSAoYnRuIGFzIEhUTUxFbGVtZW50KS5kYXRhc2V0LmZpbHRlciBhcyB0eXBlb2YgZmlsdGVyO1xuICAgIHJlbmRlckZpbHRlcnMoKTtcbiAgICByZW5kZXJUYXNrcygpO1xuICB9KTtcbn0pO1xuXG4vLyAtLS0gTUNQIEFwcCBIYW5kbGVycyAtLS1cbmZ1bmN0aW9uIGhhbmRsZUhvc3RDb250ZXh0KGN0eDogTWNwVWlIb3N0Q29udGV4dCkge1xuICBpZiAoY3R4LnRoZW1lKSBhcHBseURvY3VtZW50VGhlbWUoY3R4LnRoZW1lKTtcbiAgaWYgKGN0eC5zdHlsZXM/LnZhcmlhYmxlcykgYXBwbHlIb3N0U3R5bGVWYXJpYWJsZXMoY3R4LnN0eWxlcy52YXJpYWJsZXMpO1xuICBpZiAoY3R4LnN0eWxlcz8uY3NzPy5mb250cykgYXBwbHlIb3N0Rm9udHMoY3R4LnN0eWxlcy5jc3MuZm9udHMpO1xuICBpZiAoY3R4LnNhZmVBcmVhSW5zZXRzKSB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChcImFwcC1jb250YWluZXJcIikgYXMgSFRNTEVsZW1lbnQ7XG4gICAgZWwuc3R5bGUucGFkZGluZ1RvcCA9IGAke2N0eC5zYWZlQXJlYUluc2V0cy50b3B9cHhgO1xuICAgIGVsLnN0eWxlLnBhZGRpbmdSaWdodCA9IGAke2N0eC5zYWZlQXJlYUluc2V0cy5yaWdodH1weGA7XG4gICAgZWwuc3R5bGUucGFkZGluZ0JvdHRvbSA9IGAke2N0eC5zYWZlQXJlYUluc2V0cy5ib3R0b219cHhgO1xuICAgIGVsLnN0eWxlLnBhZGRpbmdMZWZ0ID0gYCR7Y3R4LnNhZmVBcmVhSW5zZXRzLmxlZnR9cHhgO1xuICB9XG59XG5cbmFwcC5vbnRvb2xpbnB1dCA9ICgpID0+IHt9O1xuXG5hcHAub250b29scmVzdWx0ID0gKHJlc3VsdCkgPT4ge1xuICBjb25zdCBzYyA9IHJlc3VsdC5zdHJ1Y3R1cmVkQ29udGVudCBhcyB7XG4gICAgdGFza3M/OiBUYXNrW107XG4gICAgdGFzaz86IFRhc2s7XG4gICAgZGVsZXRlZFRhc2tJZD86IHN0cmluZztcbiAgfSB8IHVuZGVmaW5lZDtcblxuICBpZiAoc2M/LnRhc2tzKSB7XG4gICAgdGFza3MgPSBzYy50YXNrcztcbiAgICByZW5kZXJUYXNrcygpO1xuICB9IGVsc2UgaWYgKHNjPy50YXNrKSB7XG4gICAgY29uc3QgaWR4ID0gdGFza3MuZmluZEluZGV4KCh0KSA9PiB0LnRhc2tJZCA9PT0gc2MudGFzayEudGFza0lkKTtcbiAgICBpZiAoaWR4ICE9PSAtMSkgdGFza3NbaWR4XSA9IHNjLnRhc2s7XG4gICAgZWxzZSB0YXNrcy51bnNoaWZ0KHNjLnRhc2spO1xuICAgIC8vIE5hdmlnYXRlIHRvIGRldGFpbCB2aWV3IHZpYSBvcGVuRGV0YWlsIHRvIGdldCBkb3dubG9hZCBVUkxzXG4gICAgYnVzeSA9IGZhbHNlO1xuICAgIG9wZW5EZXRhaWwoc2MudGFzay50YXNrSWQpO1xuICB9IGVsc2UgaWYgKHNjPy5kZWxldGVkVGFza0lkKSB7XG4gICAgdGFza3MgPSB0YXNrcy5maWx0ZXIoKHQpID0+IHQudGFza0lkICE9PSBzYy5kZWxldGVkVGFza0lkKTtcbiAgICBpZiAoc2VsZWN0ZWRUYXNrPy50YXNrSWQgPT09IHNjLmRlbGV0ZWRUYXNrSWQpIHtcbiAgICAgIGNsb3NlRGV0YWlsKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHJlbmRlclRhc2tzKCk7XG4gICAgfVxuICB9XG59O1xuXG5hcHAub25ob3N0Y29udGV4dGNoYW5nZWQgPSBoYW5kbGVIb3N0Q29udGV4dDtcbmFwcC5vbnRlYXJkb3duID0gYXN5bmMgKCkgPT4gKHt9KTtcbmFwcC5vbmVycm9yID0gY29uc29sZS5lcnJvcjtcblxuYXBwLmNvbm5lY3QoKS50aGVuKCgpID0+IHtcbiAgY29uc3QgY3R4ID0gYXBwLmdldEhvc3RDb250ZXh0KCk7XG4gIGlmIChjdHgpIGhhbmRsZUhvc3RDb250ZXh0KGN0eCk7XG4gIGxvYWRUYXNrcygpO1xufSk7XG4iXX0=