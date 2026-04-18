import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from "@nestjs/swagger";

import { TaskNotFoundError } from "../../application/exceptions/task-not-found.error";
import { CreateTaskUseCase } from "../../application/use-cases/tasks/create-task/create-task.use-case";
import { ListTasksUseCase } from "../../application/use-cases/tasks/list-tasks/list-tasks.use-case";
import { UpdateTaskStatusUseCase } from "../../application/use-cases/tasks/update-task-status/update-task-status.use-case";
import { InvalidStatusTransitionError } from "../../domain/exceptions/invalid-status-transition.error";
import { isLeft } from "../../shared/either";
import { CreateTaskDto } from "../dtos/tasks/create-task.dto";
import { UpdateTaskStatusDto } from "../dtos/tasks/update-task-status.dto";
import { throwHttp } from "../exceptions/http-error";
import { TaskPresenter } from "../presenters/task.presenter";

@ApiTags("tasks")
@ApiHeader({
  name: "x-organization-id",
  required: true,
  description: "UUID da organização",
  example: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
})
@Controller("tasks")
export class TasksController {
  constructor(
    private readonly createTask: CreateTaskUseCase,
    private readonly listTasks: ListTasksUseCase,
    private readonly updateTaskStatus: UpdateTaskStatusUseCase,
  ) {}

  @Get()
  @ApiOkResponse({ description: "Lista de tarefas" })
  async list(
    @Headers("x-organization-id") organizationIdHeader: string | undefined,
  ) {
    const organizationId = this.readOrganizationId(organizationIdHeader);
    const tasks = await this.listTasks.execute(organizationId);
    return TaskPresenter.toHTTPList(tasks);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiCreatedResponse({
    description: "Tarefa criada",
  })
  @ApiBadRequestResponse({
    description: "Erro de validação (domínio)",
  })
  async create(
    @Headers("x-organization-id") organizationIdHeader: string | undefined,
    @Body() body: CreateTaskDto,
  ) {
    const organizationId = this.readOrganizationId(organizationIdHeader);
    const result = await this.createTask.execute({
      title: body.title,
      description: body.description,
      assigneeId: body.assigneeId,
      organizationId,
      priority: body.priority,
      dueDate: body.dueDate,
      now: new Date(),
    });

    if (isLeft(result)) {
      throwHttp(HttpStatus.BAD_REQUEST, result.value.message);
    }

    return TaskPresenter.toHTTP(result.value);
  }

  @Patch(":id/status")
  @ApiOkResponse({ description: "Status atualizado" })
  @ApiBadRequestResponse({ description: "Transição inválida" })
  @ApiNotFoundResponse({ description: "Tarefa não encontrada" })
  async updateStatus(
    @Headers("x-organization-id") organizationIdHeader: string | undefined,
    @Param("id") id: string,
    @Body() body: UpdateTaskStatusDto,
  ) {
    const organizationId = this.readOrganizationId(organizationIdHeader);
    const result = await this.updateTaskStatus.execute({
      taskId: id,
      organizationId,
      status: body.status,
      now: new Date(),
    });

    return this.handleUpdateStatusResult(result);
  }

  private readOrganizationId(headerValue: string | undefined): string {
    if (!headerValue?.trim()) {
      throwHttp(HttpStatus.BAD_REQUEST, "x-organization-id is required");
    }

    const value = headerValue.trim();
    const uuidV4 =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidV4.test(value)) {
      throwHttp(
        HttpStatus.BAD_REQUEST,
        "x-organization-id must be a valid UUID v4",
      );
    }

    return value;
  }

  private handleUpdateStatusResult(
    result: Awaited<ReturnType<UpdateTaskStatusUseCase["execute"]>>,
  ) {
    if (isLeft(result)) {
      const error = result.value;

      if (error instanceof TaskNotFoundError) {
        throwHttp(HttpStatus.NOT_FOUND, error.message);
      }

      if (error instanceof InvalidStatusTransitionError) {
        throwHttp(HttpStatus.BAD_REQUEST, error.message);
      }

      throw error;
    }

    return TaskPresenter.toStatusHTTP(result.value);
  }
}
