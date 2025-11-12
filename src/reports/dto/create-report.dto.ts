import { IsString, IsNumber, IsBoolean, IsOptional } from 'class-validator';

export class CreateReportDto {
  @IsString()
  name: string;

  @IsString()
  querySql: string;

  @IsNumber()
  createdBy: number;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean = false;
}