import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateClientDto {
  @IsOptional()
  @IsString()
  @MaxLength(250)
  legalName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  tradeName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  customerCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  branch?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  pan?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  gstin?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  gstStateCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  cin?: string;

  @IsOptional()
  @IsString()
  groupId?: string;

  @IsOptional()
  @IsString()
  departmentId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  constitution?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  zipCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  contactNo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  destinationAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  llpin?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  din?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  secondaryEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  additionalContactNo?: string;

  @IsOptional()
  @IsString()
  accountManagerId?: string;

  @IsOptional()
  @IsBoolean()
  profileEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  portalEnabled?: boolean;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  priority?: string;

  @IsOptional()
  @IsString()
  industry?: string;
}
