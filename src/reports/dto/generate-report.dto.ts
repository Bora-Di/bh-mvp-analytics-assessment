import { IsString, IsNumber, IsOptional } from 'class-validator';

export class GenerateReportDto {
  @IsString()
  reportType: string;

  @IsNumber()
  userId: number;

  @IsString()
  @IsOptional()
  dateRange?: string;

  @IsString()
  @IsOptional()
  format?: string = 'json';
}