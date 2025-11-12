import { IsEmail, IsEnum, IsOptional } from 'class-validator';
import { PlanType } from '../entities/user.entity';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsEnum(PlanType)
  @IsOptional()
  planType?: PlanType = PlanType.BASIC;
}