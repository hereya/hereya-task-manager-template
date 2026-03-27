export interface TaskFile {
  key: string;
  name: string;
  size: number;
  contentType: string;
}

export interface Task {
  userId: string;
  taskId: string;
  title: string;
  description?: string;
  status: "pending" | "done";
  kind: "task" | "event";
  dueDate?: string;
  startDate?: string;
  endDate?: string;
  createdAt: string;
  updatedAt: string;
  files: TaskFile[];
}
