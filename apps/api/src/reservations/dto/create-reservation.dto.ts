import { IsDateString, IsInt, IsOptional, IsPositive, IsString, MinLength } from 'class-validator';

export class CreateReservationDto {
  @IsString()
  tableId!: string;

  @IsString()
  @MinLength(2)
  customerName!: string;

  @IsString()
  customerEmail!: string;

  @IsString()
  @IsOptional()
  customerPhone?: string;

  @IsDateString()
  startAt!: string;

  @IsDateString()
  endAt!: string;

  @IsInt()
  @IsPositive()
  partySize!: number;

  @IsString()
  @IsOptional()
  notes?: string;
}

