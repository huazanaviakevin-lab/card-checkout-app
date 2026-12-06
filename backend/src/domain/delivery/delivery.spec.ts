import { Delivery, DeliveryProps } from './delivery';

const validProps: DeliveryProps = {
  id: '7c6b5a4f-3e2d-4c1b-9a0f-8e7d6c5b4a3f',
  customerId: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
  address: 'Calle 26 # 68-35, Apto 501',
  city: 'Bogotá',
  department: 'Cundinamarca',
  status: 'PENDING',
};

const create = (overrides: Partial<DeliveryProps> = {}) =>
  Delivery.create({ ...validProps, ...overrides });

describe('Delivery', () => {
  describe('create', () => {
    it('creates a delivery with valid data', () => {
      const result = create();

      expect(result.isOk() && result.value.toPrimitives()).toEqual(validProps);
    });

    it('exposes its data through getters', () => {
      const delivery = create().unwrapOr(undefined as never);

      expect(delivery.id).toBe(validProps.id);
      expect(delivery.customerId).toBe(validProps.customerId);
      expect(delivery.address).toBe('Calle 26 # 68-35, Apto 501');
      expect(delivery.city).toBe('Bogotá');
      expect(delivery.department).toBe('Cundinamarca');
      expect(delivery.status).toBe('PENDING');
    });

    it('starts as PENDING when no status is given', () => {
      const { status: _omitted, ...withoutStatus } = validProps;

      const result = Delivery.create(withoutStatus);

      expect(result.isOk() && result.value.status).toBe('PENDING');
    });

    it('rejects an unknown status', () => {
      const result = create({ status: 'LOST' as never });

      expect(result.isErr() && result.error).toEqual({
        type: 'INVALID_DELIVERY',
        reason: 'unknown status LOST',
      });
    });

    it('cleans repeated spaces in the text fields', () => {
      const result = create({
        address: '  Calle 26   # 68-35 ',
        city: ' Bogotá ',
        department: 'Valle  del   Cauca',
      });

      expect(result.isOk() && result.value.toPrimitives()).toMatchObject({
        address: 'Calle 26 # 68-35',
        city: 'Bogotá',
        department: 'Valle del Cauca',
      });
    });

    it.each([
      [
        'a short address',
        { address: 'Cl 1' },
        'address must have between 5 and 200 characters',
      ],
      [
        'a long address',
        { address: 'a'.repeat(201) },
        'address must have between 5 and 200 characters',
      ],
      [
        'a short city',
        { city: 'B' },
        'city must have between 2 and 80 characters',
      ],
      [
        'an empty department',
        { department: '   ' },
        'department must have between 2 and 80 characters',
      ],
    ])('rejects %s', (_case, override, reason) => {
      const result = create(override);

      expect(result.isErr() && result.error).toEqual({
        type: 'INVALID_DELIVERY',
        reason,
      });
    });
  });

  describe('assign', () => {
    it('returns an ASSIGNED copy without changing the original', () => {
      const delivery = create().unwrapOr(undefined as never);

      const assigned = delivery.assign();

      expect(assigned.status).toBe('ASSIGNED');
      expect(assigned.id).toBe(delivery.id);
      expect(delivery.status).toBe('PENDING');
    });
  });
});
