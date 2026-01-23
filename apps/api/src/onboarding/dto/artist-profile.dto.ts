import { IsString, IsOptional, MinLength } from 'class-validator';

export class CreateArtistProfileDto {
  @IsString()
  @MinLength(1)
  firstNameHebrew: string;

  @IsString()
  @MinLength(1)
  lastNameHebrew: string;

  @IsString()
  @IsOptional()
  stageNameHebrew?: string;

  @IsString()
  @IsOptional()
  firstNameEnglish?: string;

  @IsString()
  @IsOptional()
  lastNameEnglish?: string;

  @IsString()
  @IsOptional()
  stageNameEnglish?: string;
}
