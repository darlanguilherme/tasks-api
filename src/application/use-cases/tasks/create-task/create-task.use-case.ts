import { Inject, Injectable } from "@nestjs/common";

import { TaskEntity } from "../../../../domain/entities/task.entity";
import type {
  OrganizationId,
  TaskModel,
  TaskPriority,
  UserId,
} from "../../../../domain/entities/task.model";
import type { DomainValidationError } from "../../../../domain/exceptions/domain-validation.error";
import {
  type TaskRepository,
  TASKS_REPOSITORY,
} from "../../../../domain/repositories/task.repository";
import { type Either, isLeft, right } from "../../../../shared/either";

export type CreateTaskCommand = {
  title: string;
  description?: string;
  assigneeId: UserId;
  organizationId: OrganizationId;
  priority?: TaskPriority;
  dueDate: Date;
  now: Date;
};

@Injectable()
export class CreateTaskUseCase {
  constructor(
    @Inject(TASKS_REPOSITORY)
    private readonly taskRepository: TaskRepository,
  ) {}

  async execute(
    command: CreateTaskCommand,
  ): Promise<Either<DomainValidationError, TaskModel>> {
    const createResult = TaskEntity.create({
      title: command.title,
      description: command.description,
      assigneeId: command.assigneeId,
      organizationId: command.organizationId,
      priority: command.priority,
      dueDate: command.dueDate,
      now: command.now,
    });

    if (isLeft(createResult)) {
      return createResult;
    }

    const taskEntity = createResult.value;
    const newTask = taskEntity.toModel();
    await this.taskRepository.save(newTask);
    return right(newTask);
  }
}
