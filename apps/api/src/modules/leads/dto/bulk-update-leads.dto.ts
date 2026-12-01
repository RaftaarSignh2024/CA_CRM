import { IsArray, IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';
import { LeadStage } from '@prisma/client';

export class BulkUpdateLeadsDto {
  @IsArray()
  @IsString({ each: true })
  ids!: string[];

  @IsOptional()
  @IsEnum(LeadStage)
  stage?: LeadStage;

  @IsOptional()
  @IsString()
  ownerId?: string | null;

  @IsOptional()
  @IsDateString()
  nextFollowUpAt?: string | null;
}
