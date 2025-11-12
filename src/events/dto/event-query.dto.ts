import { IsString, IsNumber, IsOptional } from 'class-validator';

export class EventQueryDto {
  @IsString()
  @IsOptional()
  type?: string;

  @IsNumber()
  @IsOptional()
  userId?: number;

  @IsNumber()
  @IsOptional()
  limit?: number = 10;
}