import { TaskPriority } from "../value-objects/task-priority.vo";
import { TaskStatus } from "../value-objects/task-status.vo";

export type TaskId = string;
export type UserId = string;
export type OrganizationId = string;

export type TaskModel = {
  id: TaskId;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: UserId;
  organizationId: OrganizationId;
  dueDate: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};

export { TaskPriority, TaskStatus };
