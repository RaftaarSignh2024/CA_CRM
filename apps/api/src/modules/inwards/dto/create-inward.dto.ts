import { IsOptional, IsString, IsNotEmpty } from 'class-validator';

export class CreateInwardDto {
  @IsOptional() @IsString() companyId?: string;
  @IsOptional() @IsString() clientId?: string;
  @IsNotEmpty() @IsString() inwardFor: string;
  @IsNotEmpty() @IsString() inwardType: string;
  @IsOptional() @IsString() referenceTo?: string;
  @IsNotEmpty() @IsString() inwardTitle: string;
  @IsNotEmpty() @IsString() description: string;
  @IsOptional() @IsString() location?: string;
  @IsNotEmpty() @IsString() through: string;
}
