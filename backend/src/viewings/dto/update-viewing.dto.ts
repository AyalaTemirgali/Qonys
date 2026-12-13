import { IsIn } from 'class-validator';

export class UpdateViewingDto {
  @IsIn([
    'confirmed',
    'rejected',
    'cancelled',
    'completed',
  ])
  status:
    | 'confirmed'
    | 'rejected'
    | 'cancelled'
    | 'completed';
}