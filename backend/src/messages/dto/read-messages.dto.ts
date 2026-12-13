import { IsUUID } from 'class-validator';

export class ReadMessagesDto {
  @IsUUID()
  partnerId: string;

  @IsUUID()
  propertyId: string;
}