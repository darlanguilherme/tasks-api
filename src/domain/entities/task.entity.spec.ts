import { isLeft, isRight } from "../../shared/either";
import { type CreateTaskInput, TaskEntity } from "./task.entity";
import type { TaskModel } from "./task.model";
import { TaskPriority, TaskStatus } from "./task.model";

describe("TaskEntity", () => {
  const assigneeId = "3fa85f64-5717-4562-b3fc-2c963f66afa6";
  const organizationId = "6ba7b810-9dad-41d1-80b4-00c04fd430c8";

  function futureDate(now: Date, minutes = 60): Date {
    return new Date(now.getTime() + minutes * 60_000);
  }

  function baseModel(overrides: Partial<TaskModel> = {}): TaskModel {
    const now = new Date("2026-01-01T00:00:00.000Z");
    return {
      id: "11111111-1111-4111-8111-111111111111",
      title: "Tarefa",
      description: undefined,
      status: TaskStatus.PENDING,
      priority: TaskPriority.MEDIUM,
      assigneeId,
      organizationId,
      dueDate: futureDate(now),
      completedAt: undefined,
      createdAt: now,
      updatedAt: now,
      ...overrides,
    };
  }

  function createInput(overrides: Partial<CreateTaskInput> = {}) {
    const now = new Date("2026-01-01T00:00:00.000Z");
    return {
      title: "Ok",
      assigneeId,
      organizationId,
      dueDate: futureDate(now),
      now,
      ...overrides,
    };
  }

  it("creates a valid task: title normalized, PENDING, MEDIUM, org and assignee, future dueDate", () => {
    const now = new Date("2026-01-01T00:00:00.000Z");
    const dueDate = futureDate(now);

    const created = TaskEntity.create({
      title: "  Minha tarefa ",
      description: "   ",
      assigneeId,
      organizationId,
      dueDate,
      now,
    });

    expect(isRight(created)).toBe(true);
    if (!isRight(created)) {
      return;
    }

    const model = created.value.toModel();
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
  });

  it("creates a task with explicit priority", () => {
    const input = createInput({
      title: "Urgente",
      priority: TaskPriority.HIGH,
    });
    const created = TaskEntity.create(input);

    expect(isRight(created)).toBe(true);
    if (!isRight(created)) {
      return;
    }
    expect(created.value.toModel().priority).toBe(TaskPriority.HIGH);
  });

  it("returns validation error when title is empty", () => {
    const created = TaskEntity.create(createInput({ title: "   " }));

    expect(isLeft(created)).toBe(true);
    if (!isLeft(created)) {
      return;
    }
    expect(created.value.message).toBe("Title is required");
  });

  it("returns validation error when title exceeds 200 characters", () => {
    const created = TaskEntity.create(createInput({ title: "x".repeat(201) }));

    expect(isLeft(created)).toBe(true);
    if (!isLeft(created)) {
      return;
    }
    expect(created.value.message).toBe(
      "Title must have at most 200 characters",
    );
  });

  it("returns validation error when due date is not in the future", () => {
    const now = new Date("2026-01-01T00:00:00.000Z");
    const created = TaskEntity.create(
      createInput({ dueDate: new Date(now.getTime() - 60_000), now }),
    );

    expect(isLeft(created)).toBe(true);
    if (!isLeft(created)) {
      return;
    }
    expect(created.value.message).toBe("Due date must be in the future");
  });

  it("returns validation error when due date is invalid", () => {
    const created = TaskEntity.create(
      createInput({ dueDate: new Date(Number.NaN) }),
    );

    expect(isLeft(created)).toBe(true);
    if (!isLeft(created)) {
      return;
    }
    expect(created.value.message).toBe("Invalid due date");
  });

  it("returns validation error when assigneeId is not a valid UUID v4", () => {
    const created = TaskEntity.create(
      createInput({ assigneeId: "not-a-uuid" }),
    );

    expect(isLeft(created)).toBe(true);
    if (!isLeft(created)) {
      return;
    }
    expect(created.value.message).toBe("assigneeId must be a valid UUID");
  });

  it("returns validation error when organizationId is not a valid UUID v4", () => {
    const created = TaskEntity.create(
      createInput({ organizationId: "ffffffff-ffff-ffff-bfff-ffffffffffff" }),
    );

    expect(isLeft(created)).toBe(true);
    if (!isLeft(created)) {
      return;
    }
    expect(created.value.message).toBe("organizationId must be a valid UUID");
  });

  it("returns validation error when priority is invalid", () => {
    const created = TaskEntity.create(
      createInput({
        priority: "URGENTO" as TaskPriority,
      }),
    );

    expect(isLeft(created)).toBe(true);
    if (!isLeft(created)) {
      return;
    }
    expect(created.value.message).toBe("Invalid priority");
  });

  it("allows PENDING to CANCELLED without completedAt", () => {
    const created = TaskEntity.create(createInput());
    expect(isRight(created)).toBe(true);
    if (!isRight(created)) {
      return;
    }

    const at = new Date("2026-01-01T00:05:00.000Z");
    const cancelled = created.value.changeStatus(TaskStatus.CANCELLED, at);

    expect(isRight(cancelled)).toBe(true);
    if (!isRight(cancelled)) {
      return;
    }
    const model = cancelled.value.toModel();
    expect(model.status).toBe(TaskStatus.CANCELLED);
    expect(model.completedAt).toBeUndefined();
    expect(model.updatedAt).toEqual(at);
  });

  it("allows IN_PROGRESS to CANCELLED without completedAt", () => {
    const created = TaskEntity.create(createInput());
    expect(isRight(created)).toBe(true);
    if (!isRight(created)) {
      return;
    }

    const inProgress = created.value.changeStatus(
      TaskStatus.IN_PROGRESS,
      new Date("2026-01-01T00:05:00.000Z"),
    );
    expect(isRight(inProgress)).toBe(true);
    if (!isRight(inProgress)) {
      return;
    }

    const at = new Date("2026-01-01T00:06:00.000Z");
    const cancelled = inProgress.value.changeStatus(TaskStatus.CANCELLED, at);

    expect(isRight(cancelled)).toBe(true);
    if (!isRight(cancelled)) {
      return;
    }
    expect(cancelled.value.toModel().status).toBe(TaskStatus.CANCELLED);
    expect(cancelled.value.toModel().completedAt).toBeUndefined();
  });

  it("rejects invalid transition from PENDING to COMPLETED", () => {
    const created = TaskEntity.create(createInput());
    expect(isRight(created)).toBe(true);
    if (!isRight(created)) {
      return;
    }

    const updated = created.value.changeStatus(
      TaskStatus.COMPLETED,
      new Date("2026-01-01T00:05:00.000Z"),
    );

    expect(isLeft(updated)).toBe(true);
    if (!isLeft(updated)) {
      return;
    }
    expect(updated.value.message).toBe(
      "Cannot transition from PENDING to COMPLETED",
    );
  });

  it("rejects transition from COMPLETED (final status)", () => {
    const entity = TaskEntity.fromModel(
      baseModel({
        status: TaskStatus.COMPLETED,
        completedAt: new Date("2026-01-01T00:10:00.000Z"),
      }),
    );

    const result = entity.changeStatus(
      TaskStatus.IN_PROGRESS,
      new Date("2026-01-01T00:15:00.000Z"),
    );

    expect(isLeft(result)).toBe(true);
    if (!isLeft(result)) {
      return;
    }
    expect(result.value.message).toBe(
      "Cannot transition from COMPLETED to IN_PROGRESS",
    );
  });

  it("rejects transition from CANCELLED (final status)", () => {
    const entity = TaskEntity.fromModel(
      baseModel({ status: TaskStatus.CANCELLED }),
    );

    const result = entity.changeStatus(
      TaskStatus.IN_PROGRESS,
      new Date("2026-01-01T00:15:00.000Z"),
    );

    expect(isLeft(result)).toBe(true);
    if (!isLeft(result)) {
      return;
    }
    expect(result.value.message).toBe(
      "Cannot transition from CANCELLED to IN_PROGRESS",
    );
  });

  it("sets completedAt when status becomes COMPLETED after IN_PROGRESS", () => {
    const created = TaskEntity.create(createInput());
    expect(isRight(created)).toBe(true);
    if (!isRight(created)) {
      return;
    }

    const inProgress = created.value.changeStatus(
      TaskStatus.IN_PROGRESS,
      new Date("2026-01-01T00:05:00.000Z"),
    );
    expect(isRight(inProgress)).toBe(true);
    if (!isRight(inProgress)) {
      return;
    }

    const completedAt = new Date("2026-01-01T00:10:00.000Z");
    const completed = inProgress.value.changeStatus(
      TaskStatus.COMPLETED,
      completedAt,
    );
    expect(isRight(completed)).toBe(true);
    if (!isRight(completed)) {
      return;
    }

    const model = completed.value.toModel();
    expect(model.status).toBe(TaskStatus.COMPLETED);
    expect(model.completedAt?.toISOString()).toBe(completedAt.toISOString());
    expect(model.updatedAt).toEqual(completedAt);
  });
});
