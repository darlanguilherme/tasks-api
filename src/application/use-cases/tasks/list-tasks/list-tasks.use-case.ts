import { Inject, Injectable } from "@nestjs/common";

import type {
  OrganizationId,
  TaskModel,
} from "../../../../domain/entities/task.model";
import {
  type TaskRepository,
  TASKS_REPOSITORY,
} from "../../../../domain/repositories/task.repository";

@Injectable()
export class ListTasksUseCase {
  constructor(
    @Inject(TASKS_REPOSITORY)
    private readonly taskRepository: TaskRepository,
  ) {}

  async execute(organizationId: string): Promise<TaskModel[]> {
    return await this.taskRepository.findAllByOrganizationId(organizationId);
  }
}
