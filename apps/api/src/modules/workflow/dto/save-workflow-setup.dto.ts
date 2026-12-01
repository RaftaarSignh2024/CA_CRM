import { Type } from 'class-transformer';
import { IsArray, IsInt, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';

export class WorkflowSetupRowDto {
  @IsString()
  @IsNotEmpty()
  serviceId!: string;

  @IsOptional()
  @IsInt()
  monthlyDueDate?: number;

  @IsOptional()
  @IsString()
  periodicDueDates?: string;

  @IsOptional()
  @IsInt()
  createBeforeDays?: number;

  @IsOptional()
  @IsString()
  assignToId?: string;

  @IsOptional()
  @IsInt()
  estimatedMin?: number;

  @IsOptional()
  @IsString()
  estimatedFees?: string;

  @IsOptional()
  @IsString()
  estimatedCost?: string;
}

export class SaveWorkflowSetupDto {
  @IsString()
  @IsNotEmpty()
  departmentId!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkflowSetupRowDto)
  items!: WorkflowSetupRowDto[];
}

