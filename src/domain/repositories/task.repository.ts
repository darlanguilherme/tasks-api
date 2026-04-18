import type { TaskId, TaskModel } from "../entities/task.model";

export const TASKS_REPOSITORY = Symbol("TASKS_REPOSITORY");

export interface TaskRepository {
  save(task: TaskModel): Promise<void>;
  findById(id: TaskId): Promise<TaskModel | null>;
  findAllByOrganizationId(organizationId: string): Promise<TaskModel[]>;
}
