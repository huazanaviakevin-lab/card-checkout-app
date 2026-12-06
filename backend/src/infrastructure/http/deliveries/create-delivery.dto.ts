import { IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateDeliveryDto {
  @IsUUID('4')
  customerId: string;

  @IsString()
  @MaxLength(200)
  address: string;

  @IsString()
  @MaxLength(80)
  city: string;

  @IsString()
  @MaxLength(80)
  department: string;
}
