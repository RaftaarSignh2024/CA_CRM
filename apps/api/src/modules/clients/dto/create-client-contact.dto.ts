import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateClientContactDto {
  @IsString()
  @MaxLength(250)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  pan?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  role?: string;
}

