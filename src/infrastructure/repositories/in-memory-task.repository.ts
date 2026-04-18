import type { TaskId, TaskModel } from "../../domain/entities/task.model";
import type { TaskRepository } from "../../domain/repositories/task.repository";

function cloneTaskModel(task: TaskModel): TaskModel {
  return {
    ...task,
    dueDate: new Date(task.dueDate),
    completedAt: task.completedAt ? new Date(task.completedAt) : undefined,
    createdAt: new Date(task.createdAt),
    updatedAt: new Date(task.updatedAt),
  };
}

export class InMemoryTaskRepository implements TaskRepository {
  private readonly tasks = new Map<TaskId, TaskModel>();

  async save(task: TaskModel): Promise<void> {
    this.tasks.set(task.id, cloneTaskModel(task));
  }

  async findById(id: TaskId): Promise<TaskModel | null> {
    const task = this.tasks.get(id);
    return task ? cloneTaskModel(task) : null;
  }

  async findAllByOrganizationId(organizationId: string): Promise<TaskModel[]> {
    return Array.from(this.tasks.values())
      .filter((task) => task.organizationId === organizationId)
      .map(cloneTaskModel);
  }
}
