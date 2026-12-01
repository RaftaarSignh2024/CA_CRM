import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class MatrixEntryDto {
  @IsString()
  @IsNotEmpty()
  clientId!: string;

  @IsString()
  @IsNotEmpty()
  serviceId!: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  ownerId?: string;

  @IsOptional()
  @IsString()
  dueRule?: string;
}

export class BulkUpsertMatrixDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MatrixEntryDto)
  entries!: MatrixEntryDto[];
}
