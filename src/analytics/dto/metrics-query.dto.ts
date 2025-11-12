import { IsString, IsOptional } from 'class-validator';

export class MetricsQueryDto {
  @IsString()
  @IsOptional()
  dateRange?: string;

  @IsString()
  @IsOptional()
  start_date?: string;

  @IsString()
  @IsOptional()
  end_date?: string;
}