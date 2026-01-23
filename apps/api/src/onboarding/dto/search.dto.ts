import { IsString, IsOptional } from 'class-validator';

export class SearchAcumDto {
  @IsString()
  name: string;
}

export class SearchIfpiDto {
  @IsString()
  @IsOptional()
  artist?: string;

  @IsString()
  @IsOptional()
  song?: string;
}
