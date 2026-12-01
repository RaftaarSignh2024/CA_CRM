import { IsEnum } from 'class-validator';
import { ExpenseStatus } from '@prisma/client';

export class TransitionExpenseDto {
  @IsEnum(ExpenseStatus)
  status!: ExpenseStatus;
}

