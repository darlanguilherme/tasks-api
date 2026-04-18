import type { TaskModel } from "../../domain/entities/task.model";

export type TaskHttpViewModel = Omit<TaskModel, "completedAt"> & {
  completedAt: Date | null;
};

export type TaskStatusHttpViewModel = {
  id: string;
  status: string;
  updatedAt: Date;
};

export class TaskPresenter {
  static toHTTP(task: TaskModel): TaskHttpViewModel {
    return {
      ...task,
      completedAt: task.completedAt ?? null,
    };
  }

  static toHTTPList(tasks: TaskModel[]): TaskHttpViewModel[] {
    return tasks.map(TaskPresenter.toHTTP);
  }

  static toStatusHTTP(task: TaskModel): TaskStatusHttpViewModel {
    return {
      id: task.id,
      status: task.status,
      updatedAt: task.updatedAt,
    };
  }
}
