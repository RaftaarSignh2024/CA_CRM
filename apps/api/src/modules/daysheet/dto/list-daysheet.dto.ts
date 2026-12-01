import { IsDateString, IsEnum, IsOptional } from 'class-validator';
import { DaySheetEntryType } from '@prisma/client';

export class ListDaySheetDto {
  @IsOptional()
  @IsDateString()
  date?: string;

  @IsOptional()
  @IsEnum(DaySheetEntryType)
  type?: DaySheetEntryType;
}

