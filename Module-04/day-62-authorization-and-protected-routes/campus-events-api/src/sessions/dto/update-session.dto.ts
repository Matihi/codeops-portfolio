import { IsDateString, IsOptional, IsString, Length } from 'class-validator';

export class UpdateSessionDto {
  @IsOptional()
  @IsString()
  @Length(1, 100)
  title?: string;

  @IsOptional()
  @IsDateString()
  startsAt?: string;

  @IsOptional()
  @IsDateString()
  endsAt?: string;

  @IsOptional()
  @Length(1, 50)
  room?: string;
}
