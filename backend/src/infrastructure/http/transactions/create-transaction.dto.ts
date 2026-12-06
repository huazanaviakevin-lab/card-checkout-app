import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MAX_QUANTITY_PER_TRANSACTION } from '../../../domain/transaction/transaction';

/**
 * The card arrives already tokenized by the frontend: this API never
 * receives the card number, CVC or expiry date.
 */
export class CreateTransactionDto {
  @ApiProperty({ example: '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f' })
  @IsUUID('4')
  productId: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  @Max(MAX_QUANTITY_PER_TRANSACTION)
  quantity: number;

  @ApiProperty({ example: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d' })
  @IsUUID('4')
  customerId: string;

  @ApiProperty({ example: '7c6b5a4f-3e2d-4c1b-9a0f-8e7d6c5b4a3f' })
  @IsUUID('4')
  deliveryId: string;

  @ApiProperty({
    example: 'tok_test_4242_example',
    description: 'Card token created by the frontend at the payment provider',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  cardToken: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  @Max(36)
  installments: number;

  @ApiProperty({
    description: 'Acceptance token of the provider terms (single use)',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  acceptanceToken: string;

  @ApiProperty({
    description: 'Acceptance token of the personal data policy (single use)',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  acceptPersonalAuth: string;
}
