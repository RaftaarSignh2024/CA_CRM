import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateMyPreferencesDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  defaultLandingPath?: string | null;
}

