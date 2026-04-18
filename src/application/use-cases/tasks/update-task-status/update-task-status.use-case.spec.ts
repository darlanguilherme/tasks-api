import type { TaskModel } from "../../../../domain/entities/task.model";
import {
  TaskPriority,
  TaskStatus,
} from "../../../../domain/entities/task.model";
import type { TaskRepository } from "../../../../domain/repositories/task.repository";
import { isLeft, isRight } from "../../../../shared/either";
import { TaskNotFoundError } from "../../../exceptions/task-not-found.error";
import { UpdateTaskStatusUseCase } from "./update-task-status.use-case";

describe("UpdateTaskStatusUseCase", () => {
  const assigneeId = "3fa85f64-5717-4562-b3fc-2c963f66afa6";
  const organizationId = "6ba7b810-9dad-41d1-80b4-00c04fd430c8";

  class FakeTaskRepository implements TaskRepository {
    public saved: TaskModel[] = [];

    constructor(private readonly tasks: Map<string, TaskModel>) {}

    async save(task: TaskModel): Promise<void> {
      this.saved.push(task);
      this.tasks.set(task.id, task);
    }

    async findById(id: string): Promise<TaskModel | null> {
      return this.tasks.get(id) ?? null;
    }

    async findAllByOrganizationId(): Promise<TaskModel[]> {
      return [];
    }
  }

  function baseTask(overrides: Partial<TaskModel> = {}): TaskModel {
    const now = new Date("2026-01-01T00:00:00.000Z");
    return {
      id: "11111111-1111-4111-8111-111111111111",
      title: "Tarefa",
      description: undefined,
      status: TaskStatus.PENDING,
      priority: TaskPriority.MEDIUM,
      assigneeId,
      organizationId,
      dueDate: new Date("2026-12-31T00:00:00.000Z"),
      completedAt: undefined,
      createdAt: now,
      updatedAt: now,
      ...overrides,
    };
  }

  it("returns not found when task does not exist", async () => {
    const repo = new FakeTaskRepository(new Map());
    const useCase = new UpdateTaskStatusUseCase(repo);

    const result = await useCase.execute({
      taskId: "22222222-2222-4222-8222-222222222222",
      organizationId,
      status: TaskStatus.IN_PROGRESS,
      now: new Date("2026-01-01T00:05:00.000Z"),
    });

    expect(isLeft(result)).toBe(true);
    if (!isLeft(result)) {
      return;
    }

    expect(result.value).toBeInstanceOf(TaskNotFoundError);
  });

  it("persists successful transition", async () => {
    const task = baseTask();
    const repo = new FakeTaskRepository(new Map([[task.id, task]]));
    const useCase = new UpdateTaskStatusUseCase(repo);

    const result = await useCase.execute({
      taskId: task.id,
      organizationId,
      status: TaskStatus.IN_PROGRESS,
      now: new Date("2026-01-01T00:05:00.000Z"),
    });

    expect(isRight(result)).toBe(true);
    if (!isRight(result)) {
      return;
    }

    expect(result.value.status).toBe(TaskStatus.IN_PROGRESS);
    expect(repo.saved).toHaveLength(1);
    expect(repo.saved[0]?.status).toBe(TaskStatus.IN_PROGRESS);
  });

  it("returns invalid transition error without persisting", async () => {
    const task = baseTask();
    const repo = new FakeTaskRepository(new Map([[task.id, task]]));
    const useCase = new UpdateTaskStatusUseCase(repo);

    const result = await useCase.execute({
      taskId: task.id,
      organizationId,
      status: TaskStatus.COMPLETED,
      now: new Date("2026-01-01T00:05:00.000Z"),
    });

    expect(isLeft(result)).toBe(true);
    expect(repo.saved).toHaveLength(0);
  });

  it("returns not found when task belongs to another organization", async () => {
    const task = baseTask({
      organizationId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    });
    const repo = new FakeTaskRepository(new Map([[task.id, task]]));
    const useCase = new UpdateTaskStatusUseCase(repo);

    const result = await useCase.execute({
      taskId: task.id,
      organizationId,
      status: TaskStatus.IN_PROGRESS,
      now: new Date("2026-01-01T00:05:00.000Z"),
    });

    expect(isLeft(result)).toBe(true);
    if (!isLeft(result)) {
      return;
    }
    expect(result.value).toBeInstanceOf(TaskNotFoundError);
    expect(repo.saved).toHaveLength(0);
  });
});
