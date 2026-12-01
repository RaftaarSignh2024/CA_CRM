import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class UpdateInwardLocationDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

