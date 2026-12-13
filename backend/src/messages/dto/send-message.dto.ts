import {
  IsString,
  IsUUID,
  IsNotEmpty,
  MaxLength,
} from 'class-validator';

import { Transform } from 'class-transformer';

export class SendMessageDto {
  @IsUUID()
  receiverId: string;

  @IsUUID()
  propertyId: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  content: string;
}