import { IsBoolean, IsEmail, IsEnum, IsOptional, IsString } from 'class-validator';
import { Gender, UserStatus } from '@prisma/client';

export class UpdateUserDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsEmail()
  orgEmail?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  designation?: string;

  @IsOptional()
  @IsEnum(Gender)
  gender?: Gender;

  @IsOptional()
  @IsString()
  employeeCode?: string;

  @IsOptional()
  @IsString()
  ctcPerHour?: string;

  @IsOptional()
  @IsString()
  billablePerHour?: string;

  @IsOptional()
  @IsString()
  referredBy?: string;

  @IsOptional()
  @IsString()
  joinedAt?: string | null;

  @IsOptional()
  @IsString()
  leftAt?: string | null;

  @IsOptional()
  @IsString()
  photoPath?: string | null;

  @IsOptional()
  @IsString()
  addressProofPath?: string | null;

  @IsOptional()
  @IsString()
  reportingToId?: string | null;

  @IsOptional()
  @IsString()
  workingUnderId?: string | null;

  @IsOptional()
  @IsBoolean()
  canLogin?: boolean;

  @IsOptional()
  @IsBoolean()
  leadHandler?: boolean;

  @IsOptional()
  @IsBoolean()
  onlyAssignedCustomers?: boolean;

  @IsOptional()
  @IsBoolean()
  billingRegisterAssignedOnly?: boolean;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  pincode?: string;

  @IsOptional()
  @IsString()
  facebook?: string;

  @IsOptional()
  @IsString()
  twitter?: string;

  @IsOptional()
  @IsString()
  linkedin?: string;

  @IsOptional()
  @IsString()
  youtube?: string;
}
