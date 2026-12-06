import { Customer, CustomerProps } from './customer';

const validProps: CustomerProps = {
  id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
  fullName: 'Ana María Gómez',
  email: 'ana.gomez@example.com',
  phone: '3001234567',
};

const create = (overrides: Partial<CustomerProps> = {}) =>
  Customer.create({ ...validProps, ...overrides });

describe('Customer', () => {
  describe('create', () => {
    it('creates a customer with valid data', () => {
      const result = create();

      expect(result.isOk() && result.value.toPrimitives()).toEqual(validProps);
    });

    it('exposes its data through getters', () => {
      const customer = create().unwrapOr(undefined as never);

      expect(customer.id).toBe(validProps.id);
      expect(customer.fullName).toBe('Ana María Gómez');
      expect(customer.email).toBe('ana.gomez@example.com');
      expect(customer.phone).toBe('3001234567');
    });

    it('trims the name and collapses repeated spaces', () => {
      const result = create({ fullName: '  Ana   María  Gómez ' });
      expect(result.isOk() && result.value.fullName).toBe('Ana María Gómez');
    });

    it('stores the email trimmed and in lowercase', () => {
      const result = create({ email: '  Ana.Gomez@Example.COM ' });
      expect(result.isOk() && result.value.email).toBe('ana.gomez@example.com');
    });

    it.each([
      ['+57 300 123 4567'],
      ['57 3001234567'],
      ['300-123-4567'],
      ['(300) 123 4567'],
    ])('normalizes the phone "%s"', (phone) => {
      const result = create({ phone });
      expect(result.isOk() && result.value.phone).toBe('3001234567');
    });

    it.each([
      [
        'a name that is too short',
        { fullName: ' A ' },
        'full name must have at least 3 characters',
      ],
      [
        'an email without @',
        { email: 'ana.example.com' },
        'email is not valid',
      ],
      [
        'an email without domain',
        { email: 'ana@example' },
        'email is not valid',
      ],
      [
        'an email with spaces',
        { email: 'ana gomez@example.com' },
        'email is not valid',
      ],
      [
        'a landline phone',
        { phone: '6011234567' },
        'phone must be a Colombian mobile number (3XXXXXXXXX)',
      ],
      [
        'a phone that is too short',
        { phone: '300123' },
        'phone must be a Colombian mobile number (3XXXXXXXXX)',
      ],
      [
        'a phone with letters',
        { phone: '300abc4567' },
        'phone must be a Colombian mobile number (3XXXXXXXXX)',
      ],
    ])('rejects %s', (_case, override, reason) => {
      const result = create(override);

      expect(result.isErr() && result.error).toEqual({
        type: 'INVALID_CUSTOMER',
        reason,
      });
    });
  });
});
