import { IsInt, IsOptional, IsPositive, IsString, Min } from 'class-validator';

export class CreateTableDto {
  @IsInt()
  number!: number;

  @IsInt()
  @IsPositive()
  capacity!: number;

  @IsString()
  @IsOptional()
  location?: string;
}

