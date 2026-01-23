import { IsString } from 'class-validator';

export class LinkAcumDto {
  @IsString()
  acumId: string;
}
