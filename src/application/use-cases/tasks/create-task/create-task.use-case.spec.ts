import type { TaskModel } from "../../../../domain/entities/task.model";
import {
  TaskPriority,
  TaskStatus,
} from "../../../../domain/entities/task.model";
import { DomainValidationError } from "../../../../domain/exceptions/domain-validation.error";
import type { TaskRepository } from "../../../../domain/repositories/task.repository";
import { isLeft, isRight } from "../../../../shared/either";
import { CreateTaskUseCase } from "./create-task.use-case";

describe("CreateTaskUseCase", () => {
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

    async findAllByOrganizationId(
      _organizationId: string,
    ): Promise<TaskModel[]> {
      return [];
    }
  }

  function futureDate(now: Date, minutes = 60): Date {
    return new Date(now.getTime() + minutes * 60_000);
  }

  it("persists task on success with normalized fields and defaults", async () => {
    const now = new Date("2026-01-01T00:00:00.000Z");
    const dueDate = futureDate(now);
    const repo = new FakeTaskRepository(new Map());
    const useCase = new CreateTaskUseCase(repo);

    const result = await useCase.execute({
      title: "  Minha tarefa ",
      description: "   ",
      assigneeId,
      organizationId,
      dueDate,
      now,
    });

    expect(isRight(result)).toBe(true);
    if (!isRight(result)) {
      return;
    }

    expect(repo.saved).toHaveLength(1);
    const model = result.value;
    expect(model.title).toBe("Minha tarefa");
    expect(model.description).toBeUndefined();
    expect(model.status).toBe(TaskStatus.PENDING);
    expect(model.priority).toBe(TaskPriority.MEDIUM);
    expect(model.completedAt).toBeUndefined();
    expect(model.assigneeId).toBe(assigneeId);
    expect(model.organizationId).toBe(organizationId);
    expect(model.dueDate).toEqual(dueDate);
    expect(model.createdAt).toEqual(now);
    expect(model.updatedAt).toEqual(now);
    expect(repo.saved[0]).toEqual(model);
  });

  it("persists explicit priority when provided", async () => {
    const now = new Date("2026-01-01T00:00:00.000Z");
    const dueDate = futureDate(now);
    const repo = new FakeTaskRepository(new Map());
    const useCase = new CreateTaskUseCase(repo);

    const result = await useCase.execute({
      title: "Tarefa",
      assigneeId,
      organizationId,
      priority: TaskPriority.HIGH,
      dueDate,
      now,
    });

    expect(isRight(result)).toBe(true);
    if (!isRight(result)) {
      return;
    }

    expect(result.value.priority).toBe(TaskPriority.HIGH);
    expect(repo.saved).toHaveLength(1);
  });

  it("returns validation error when title is empty without persisting", async () => {
    const now = new Date("2026-01-01T00:00:00.000Z");
    const dueDate = futureDate(now);
    const repo = new FakeTaskRepository(new Map());
    const useCase = new CreateTaskUseCase(repo);

    const result = await useCase.execute({
      title: "   ",
      assigneeId,
      organizationId,
      dueDate,
      now,
    });

    expect(isLeft(result)).toBe(true);
    expect(repo.saved).toHaveLength(0);
    if (!isLeft(result)) {
      return;
    }
    expect(result.value).toBeInstanceOf(DomainValidationError);
    expect(result.value.message).toBe("Title is required");
  });

  it("returns validation error when due date is not in the future without persisting", async () => {
    const now = new Date("2026-01-01T00:00:00.000Z");
    const dueDate = new Date(now.getTime() - 60_000);
    const repo = new FakeTaskRepository(new Map());
    const useCase = new CreateTaskUseCase(repo);

    const result = await useCase.execute({
      title: "Ok",
      assigneeId,
      organizationId,
      dueDate,
      now,
    });

    expect(isLeft(result)).toBe(true);
    expect(repo.saved).toHaveLength(0);
    if (!isLeft(result)) {
      return;
    }
    expect(result.value.message).toBe("Due date must be in the future");
  });
});
