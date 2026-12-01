import { IsOptional, IsString, IsNotEmpty, IsDateString } from 'class-validator';

export class CreateOutwardDto {
  @IsOptional() @IsString() clientId?: string;
  @IsOptional() @IsString() companyId?: string;
  @IsOptional() @IsString() outwardRef?: string;
  @IsNotEmpty() @IsString() outwardTitle: string;
  @IsNotEmpty() @IsString() aboutOutward: string;
  @IsOptional() @IsString() outwardThrough?: string;
  @IsNotEmpty() @IsDateString() outwardDate: string;
}
