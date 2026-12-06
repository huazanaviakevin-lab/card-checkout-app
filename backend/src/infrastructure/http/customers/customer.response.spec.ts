import { buildCustomer } from '../../../application/use-cases/customer.test-helpers';
import {
  toCustomerResponse,
  toMaskedCustomerResponse,
} from './customer.response';

describe('customer response', () => {
  const customer = buildCustomer();

  it('returns the full data for the creator', () => {
    expect(toCustomerResponse(customer)).toEqual({
      id: customer.id,
      fullName: 'Ana María Gómez',
      email: 'ana.gomez@example.com',
      phone: '3001234567',
    });
  });

  it('masks the contact data on lookups', () => {
    expect(toMaskedCustomerResponse(customer)).toEqual({
      id: customer.id,
      fullName: 'Ana María Gómez',
      email: 'an*******@example.com',
      phone: '******4567',
    });
  });
});
