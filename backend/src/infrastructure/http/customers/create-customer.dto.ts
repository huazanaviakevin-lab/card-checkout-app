import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
export class CreateCustomerDto {
  @ApiProperty({ example: 'Ana María Gómez' })
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  fullName: string;

  @ApiProperty({ example: 'ana.gomez@example.com' })
  @IsString()
  @MaxLength(254)
  email: string;

  @ApiProperty({ example: '300 123 4567' })
  @IsString()
  @MaxLength(20)
  phone: string;
}
