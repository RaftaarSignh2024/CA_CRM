import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateClientGroupDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  rating?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  head?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  headEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  headContactNo?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
