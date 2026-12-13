import {
  IsUUID,
  IsISO8601,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateViewingDto {
  @IsUUID()
  propertyId: string;

  @IsISO8601({ strict: true })
  scheduledAt: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string;
}