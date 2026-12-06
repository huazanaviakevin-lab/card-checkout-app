import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateDeliveryDto {
  @ApiProperty({ example: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d' })
  @IsUUID('4')
  customerId: string;

  @ApiProperty({ example: 'Calle 26 # 68-35, Apto 501' })
  @IsString()
  @MaxLength(200)
  address: string;

  @ApiProperty({ example: 'Bogotá' })
  @IsString()
  @MaxLength(80)
  city: string;

  @ApiProperty({ example: 'Cundinamarca' })
  @IsString()
  @MaxLength(80)
  department: string;
}
