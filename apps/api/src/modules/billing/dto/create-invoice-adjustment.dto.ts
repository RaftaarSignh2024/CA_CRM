import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { AdjustmentType } from '@prisma/client';

export class CreateInvoiceAdjustmentDto {
  @IsEnum(AdjustmentType)
  type!: AdjustmentType;

  @IsString()
  @IsNotEmpty()
  amount!: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  companyId?: string;

  @IsOptional()
  @IsString()
  clientId?: string;
}

