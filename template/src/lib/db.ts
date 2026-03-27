import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  QueryCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
} from "@aws-sdk/lib-dynamodb";
import type { Task } from "./types.js";

let docClient: DynamoDBDocumentClient | null = null;

function getClient(): DynamoDBDocumentClient {
  if (!docClient) {
    const client = new DynamoDBClient({});
    docClient = DynamoDBDocumentClient.from(client, {
      marshallOptions: { removeUndefinedValues: true },
    });
  }
  return docClient;
}

function tableName(): string {
  return process.env.DYNAMODB_TABLE_NAME ?? process.env.tableName ?? "";
}

export async function getTask(
  userId: string,
  taskId: string
): Promise<Task | null> {
  const result = await getClient().send(
    new GetCommand({ TableName: tableName(), Key: { userId, taskId } })
  );
  return (result.Item as Task) ?? null;
}

export interface ListTasksOptions {
  status?: "pending" | "done";
  kind?: "task" | "event";
  dateFrom?: string; // YYYY-MM-DD
  dateTo?: string;   // YYYY-MM-DD
}

function isTaskInDateRange(task: Task, dateFrom?: string, dateTo?: string): boolean {
  if (!task.dueDate) return !dateFrom; // undated: include when no dateFrom (default), exclude for explicit ranges
  const dueDatePart = task.dueDate.substring(0, 10); // extract YYYY-MM-DD even if datetime
  if (dateFrom && dueDatePart < dateFrom) return false;
  if (dateTo && dueDatePart > dateTo) return false;
  return true;
}

function isEventInDateRange(task: Task, dateFrom?: string, dateTo?: string): boolean {
  if (!task.startDate) return !dateFrom; // undated: include when no dateFrom (default), exclude for explicit ranges
  const eventStartDate = task.startDate.substring(0, 10);
  const eventEndDate = task.endDate ? task.endDate.substring(0, 10) : eventStartDate;
  if (dateTo && eventStartDate > dateTo) return false;
  if (dateFrom && eventEndDate < dateFrom) return false;
  return true;
}

export async function listTasks(
  userId: string,
  options?: ListTasksOptions
): Promise<Task[]> {
  const { status, kind, dateFrom, dateTo } = options ?? {};
  const filters: string[] = [];
  const names: Record<string, string> = {};
  const values: Record<string, unknown> = { ":uid": userId };

  if (status) {
    filters.push("#s = :status");
    names["#s"] = "status";
    values[":status"] = status;
  }

  if (kind === "task") {
    filters.push("(#k = :kind OR attribute_not_exists(#k))");
    names["#k"] = "kind";
    values[":kind"] = kind;
  } else if (kind) {
    filters.push("#k = :kind");
    names["#k"] = "kind";
    values[":kind"] = kind;
  }

  const params: Record<string, unknown> = {
    TableName: tableName(),
    KeyConditionExpression: "userId = :uid",
    ExpressionAttributeValues: values,
  };

  if (filters.length > 0) {
    params.FilterExpression = filters.join(" AND ");
  }
  if (Object.keys(names).length > 0) {
    params.ExpressionAttributeNames = names;
  }

  const result = await getClient().send(new QueryCommand(params as any));
  let tasks = (result.Items ?? []) as Task[];

  if (dateFrom || dateTo) {
    tasks = tasks.filter((task) => {
      if ((task.kind ?? "task") === "event") {
        return isEventInDateRange(task, dateFrom, dateTo);
      }
      return isTaskInDateRange(task, dateFrom, dateTo);
    });
  }

  return tasks;
}

export async function createTask(task: Task): Promise<Task> {
  await getClient().send(
    new PutCommand({ TableName: tableName(), Item: task })
  );
  return task;
}

export async function updateTask(
  userId: string,
  taskId: string,
  updates: Partial<Pick<Task, "status" | "kind" | "title" | "description" | "dueDate" | "startDate" | "endDate" | "files">>
): Promise<Task> {
  const expressions: string[] = [];
  const names: Record<string, string> = {};
  const values: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(updates)) {
    if (value === undefined) continue;
    const attrName = `#${key}`;
    const attrValue = `:${key}`;
    names[attrName] = key;
    values[attrValue] = value;
    expressions.push(`${attrName} = ${attrValue}`);
  }

  names["#updatedAt"] = "updatedAt";
  values[":updatedAt"] = new Date().toISOString();
  expressions.push("#updatedAt = :updatedAt");

  const result = await getClient().send(
    new UpdateCommand({
      TableName: tableName(),
      Key: { userId, taskId },
      UpdateExpression: `SET ${expressions.join(", ")}`,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
      ReturnValues: "ALL_NEW",
    })
  );

  return result.Attributes as Task;
}

export async function deleteTask(
  userId: string,
  taskId: string
): Promise<void> {
  await getClient().send(
    new DeleteCommand({ TableName: tableName(), Key: { userId, taskId } })
  );
}
