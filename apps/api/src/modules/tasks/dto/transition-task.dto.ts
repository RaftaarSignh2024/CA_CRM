import { IsEnum } from 'class-validator';
import { TaskStatus } from '@prisma/client';

export class TransitionTaskDto {
  @IsEnum(TaskStatus)
  status!: TaskStatus;
}
