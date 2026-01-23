import { IsArray, IsString } from 'class-validator';

export class ConfirmIfpiDto {
  @IsArray()
  @IsString({ each: true })
  nameVariants: string[];
}
