import { IsString, MaxLength, MinLength } from 'class-validator';
export class CreateCustomerDto {
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  fullName: string;

  @IsString()
  @MaxLength(254)
  email: string;

  @IsString()
  @MaxLength(20)
  phone: string;
}
