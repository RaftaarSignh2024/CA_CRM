import { IsEnum } from 'class-validator';
import { LeaveStatus } from '@prisma/client';

export class LeaveDecisionDto {
  @IsEnum(LeaveStatus)
  status!: LeaveStatus;
}

