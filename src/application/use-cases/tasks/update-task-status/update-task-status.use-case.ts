import { Inject, Injectable } from "@nestjs/common";

import { TaskEntity } from "../../../../domain/entities/task.entity";
import type {
  OrganizationId,
  TaskId,
  TaskModel,
  TaskStatus,
} from "../../../../domain/entities/task.model";
import type { InvalidStatusTransitionError } from "../../../../domain/exceptions/invalid-status-transition.error";
import {
  type TaskRepository,
  TASKS_REPOSITORY,
} from "../../../../domain/repositories/task.repository";
import { type Either, isLeft, left, right } from "../../../../shared/either";
import { TaskNotFoundError } from "../../../exceptions/task-not-found.error";

export type UpdateTaskStatusCommand = {
  taskId: TaskId;
  organizationId: OrganizationId;
  status: TaskStatus;
  now: Date;
};

@Injectable()
export class UpdateTaskStatusUseCase {
  constructor(
    @Inject(TASKS_REPOSITORY)
    private readonly taskRepository: TaskRepository,
  ) {}

  async execute(
    command: UpdateTaskStatusCommand,
  ): Promise<
    Either<TaskNotFoundError | InvalidStatusTransitionError, TaskModel>
  > {
    const foundTask = await this.taskRepository.findById(command.taskId);
    if (!foundTask || foundTask.organizationId !== command.organizationId) {
      return left(new TaskNotFoundError(command.taskId));
    }

    const taskEntity = TaskEntity.fromModel(foundTask);
    const changeStatusResult = taskEntity.changeStatus(
      command.status,
      command.now,
    );

    if (isLeft(changeStatusResult)) {
      return changeStatusResult;
    }

    const updatedTask = changeStatusResult.value.toModel();
    await this.taskRepository.save(updatedTask);

    return right(updatedTask);
  }
}
