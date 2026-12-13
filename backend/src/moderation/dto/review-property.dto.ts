import {
  IsIn,
  IsString,
  IsOptional,
  MaxLength,
} from 'class-validator';

export class ReviewPropertyDto {
  @IsIn(['approved', 'rejected'])
  status: 'approved' | 'rejected';

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}