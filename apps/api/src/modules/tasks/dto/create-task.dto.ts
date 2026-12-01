import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsBoolean,
  IsString,
  Min,
} from 'class-validator';
import { TaskPriority, TaskStatus } from '@prisma/client';

export class CreateTaskDto {
  @IsString()
  clientId!: string;

  @IsOptional()
  @IsString()
  serviceId?: string;

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  periodLabel?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @IsOptional()
  @IsString()
  assigneeId?: string;

  @IsOptional()
  @IsString()
  reviewerId?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  estimatedMin?: number;

  @IsOptional()
  @IsString()
  sessionYear?: string;

  @IsOptional()
  @IsString()
  billingCompanyId?: string;

  @IsOptional()
  @IsNumber()
  fees?: number;

  @IsOptional()
  @IsBoolean()
  excludeFromBilling?: boolean;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  billingDate?: string;

  @IsOptional()
  notifications?: {
    resource?: boolean;
    manager?: boolean;
    partner?: boolean;
    customer?: boolean;
  };
}
