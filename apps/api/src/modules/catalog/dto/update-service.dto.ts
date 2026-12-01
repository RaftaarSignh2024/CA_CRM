import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateServiceDto {
  @IsOptional()
  @IsString()
  @MaxLength(50)
  code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  department?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  periodicity?: string;

  @IsOptional()
  fees?: number;

  @IsOptional()
  instancesPerYear?: number;

  @IsOptional()
  isActive?: boolean;
}

