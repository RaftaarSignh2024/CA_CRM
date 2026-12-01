import { IsEnum, IsOptional, IsString } from 'class-validator';
import { LeadActivityType } from '@prisma/client';

export class AddLeadActivityDto {
  @IsEnum(LeadActivityType)
  type!: LeadActivityType;

  @IsOptional()
  @IsString()
  note?: string;
}

