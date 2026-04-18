import { randomUUID } from "node:crypto";

import { type Either, left, right } from "../../shared/either";
import { DomainValidationError } from "../exceptions/domain-validation.error";
import { InvalidStatusTransitionError } from "../exceptions/invalid-status-transition.error";
import {
  OrganizationId,
  TaskId,
  TaskModel,
  TaskPriority,
  TaskStatus,
  UserId,
} from "./task.model";

// Keep domain validation aligned with API contracts (UUID v4).
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

function assertNonEmptyUuid(value: string, fieldName: string): void {
  if (!value.trim()) {
    throw new DomainValidationError(`${fieldName} is required`);
  }
  if (!isUuid(value)) {
    throw new DomainValidationError(`${fieldName} must be a valid UUID`);
  }
}

function assertTitle(title: string): string {
  const trimmed = title.trim();
  if (!trimmed) {
    throw new DomainValidationError("Title is required");
  }
  if (trimmed.length > 200) {
    throw new DomainValidationError("Title must have at most 200 characters");
  }
  return trimmed;
}

function assertFutureDueDate(dueDate: Date, now: Date): void {
  if (!(dueDate instanceof Date) || Number.isNaN(dueDate.getTime())) {
    throw new DomainValidationError("Invalid due date");
  }
  if (dueDate.getTime() <= now.getTime()) {
    throw new DomainValidationError("Due date must be in the future");
  }
}

function parsePriority(priority: TaskPriority | undefined): TaskPriority {
  if (priority === undefined) {
    return TaskPriority.MEDIUM;
  }

  if (!Object.values(TaskPriority).includes(priority)) {
    throw new DomainValidationError("Invalid priority");
  }

  return priority;
}

function normalizeDescription(
  description: string | undefined,
): string | undefined {
  if (description === undefined) {
    return undefined;
  }
  const trimmed = description.trim();
  return trimmed.length ? trimmed : undefined;
}

function assertAllowedTransition(from: TaskStatus, to: TaskStatus): void {
  if (from === to) {
    return;
  }

  const allowedTransitions: Partial<Record<TaskStatus, TaskStatus[]>> = {
    [TaskStatus.PENDING]: [TaskStatus.IN_PROGRESS, TaskStatus.CANCELLED],
    [TaskStatus.IN_PROGRESS]: [TaskStatus.COMPLETED, TaskStatus.CANCELLED],
  };

  const allowed = allowedTransitions[from];
  if (allowed?.includes(to)) {
    return;
  }

  throw new InvalidStatusTransitionError(
    `Cannot transition from ${from} to ${to}`,
  );
}

export type CreateTaskInput = {
  title: string;
  description?: string;
  assigneeId: UserId;
  organizationId: OrganizationId;
  priority?: TaskPriority;
  dueDate: Date;
  now: Date;
};

export class TaskEntity {
  private constructor(
    private readonly _id: TaskId,
    private readonly _title: string,
    private readonly _description: string | undefined,
    private readonly _status: TaskStatus,
    private readonly _priority: TaskPriority,
    private readonly _assigneeId: UserId,
    private readonly _organizationId: OrganizationId,
    private readonly _dueDate: Date,
    private readonly _completedAt: Date | undefined,
    private readonly _createdAt: Date,
    private readonly _updatedAt: Date,
  ) {}

  static fromModel(model: TaskModel): TaskEntity {
    return new TaskEntity(
      model.id,
      model.title,
      model.description,
      model.status,
      model.priority,
      model.assigneeId,
      model.organizationId,
      model.dueDate,
      model.completedAt,
      model.createdAt,
      model.updatedAt,
    );
  }

  static create(
    input: CreateTaskInput,
  ): Either<DomainValidationError, TaskEntity> {
    try {
      const title = assertTitle(input.title);
      assertNonEmptyUuid(input.assigneeId, "assigneeId");
      assertNonEmptyUuid(input.organizationId, "organizationId");
      assertFutureDueDate(input.dueDate, input.now);

      const priority = parsePriority(input.priority);
      const description = normalizeDescription(input.description);

      const now = input.now;
      return right(
        new TaskEntity(
          randomUUID(),
          title,
          description,
          TaskStatus.PENDING,
          priority,
          input.assigneeId,
          input.organizationId,
          input.dueDate,
          undefined,
          now,
          now,
        ),
      );
    } catch (error) {
      if (error instanceof DomainValidationError) {
        return left(error);
      }
      throw error;
    }
  }

  changeStatus(
    status: TaskStatus,
    now: Date,
  ): Either<InvalidStatusTransitionError, TaskEntity> {
    try {
      assertAllowedTransition(this._status, status);

      if (status === this._status) {
        return right(this);
      }

      const completedAt = status === TaskStatus.COMPLETED ? now : undefined;

      return right(
        new TaskEntity(
          this._id,
          this._title,
          this._description,
          status,
          this._priority,
          this._assigneeId,
          this._organizationId,
          this._dueDate,
          completedAt,
          this._createdAt,
          now,
        ),
      );
    } catch (error) {
      if (error instanceof InvalidStatusTransitionError) {
        return left(error);
      }
      throw error;
    }
  }

  toModel(): TaskModel {
    return {
      id: this._id,
      title: this._title,
      description: this._description,
      status: this._status,
      priority: this._priority,
      assigneeId: this._assigneeId,
      organizationId: this._organizationId,
      dueDate: this._dueDate,
      completedAt: this._completedAt,
      createdAt: this._createdAt,
      updatedAt: this._updatedAt,
    };
  }
}
