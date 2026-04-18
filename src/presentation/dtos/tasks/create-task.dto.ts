import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from "class-validator";

import { TaskPriority } from "../../../domain/entities/task.model";

export class CreateTaskDto {
  @ApiProperty({ example: "Implementar módulo de relatórios", maxLength: 200 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional({ example: "Criar relatórios mensais de vendas" })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: "3fa85f64-5717-4562-b3fc-2c963f66afa6" })
  @IsUUID("4")
  assigneeId!: string;

  @ApiPropertyOptional({ enum: TaskPriority, example: TaskPriority.HIGH })
  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @ApiProperty({ example: "2026-08-08T23:59:59.000Z" })
  @Type(() => Date)
  @IsDate()
  dueDate!: Date;
}
