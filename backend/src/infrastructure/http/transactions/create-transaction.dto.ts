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
  @IsUUID('4')
  productId: string;

  @IsInt()
  @Min(1)
  @Max(MAX_QUANTITY_PER_TRANSACTION)
  quantity: number;

  @IsUUID('4')
  customerId: string;

  @IsUUID('4')
  deliveryId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  cardToken: string;

  @IsInt()
  @Min(1)
  @Max(36)
  installments: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  acceptanceToken: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  acceptPersonalAuth: string;
}
