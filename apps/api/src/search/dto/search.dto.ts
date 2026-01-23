import { IsOptional, IsString, MinLength } from 'class-validator';

export class SearchCreatorsDto {
  @IsString()
  @MinLength(2)
  q: string;
}

export class SearchRecordingsDto {
  @IsString()
  @IsOptional()
  artist?: string;

  @IsString()
  @IsOptional()
  song?: string;

  @IsString()
  @IsOptional()
  album?: string;
}
