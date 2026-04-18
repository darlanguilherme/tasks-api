import { Module } from "@nestjs/common";

import { CreateTaskUseCase } from "../../application/use-cases/tasks/create-task/create-task.use-case";
import { ListTasksUseCase } from "../../application/use-cases/tasks/list-tasks/list-tasks.use-case";
import { UpdateTaskStatusUseCase } from "../../application/use-cases/tasks/update-task-status/update-task-status.use-case";
import { TASKS_REPOSITORY } from "../../domain/repositories/task.repository";
import { InMemoryTaskRepository } from "../../infrastructure/repositories/in-memory-task.repository";
import { TasksController } from "../controllers/tasks.controller";

@Module({
  controllers: [TasksController],
  providers: [
    {
      provide: TASKS_REPOSITORY,
      useClass: InMemoryTaskRepository,
    },
    CreateTaskUseCase,
    ListTasksUseCase,
    UpdateTaskStatusUseCase,
  ],
})
export class TasksModule {}
