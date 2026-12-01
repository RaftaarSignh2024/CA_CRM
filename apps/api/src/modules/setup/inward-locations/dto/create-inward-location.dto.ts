import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateInwardLocationDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

