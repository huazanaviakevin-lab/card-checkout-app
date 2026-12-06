import { err, ok, Result } from '../../shared/result';
import { normalizeText } from '../../shared/utils/text';
import { DeliveryError, invalidDelivery } from './delivery.errors';

export const DELIVERY_STATUSES = ['PENDING', 'ASSIGNED'] as const;

export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export interface DeliveryProps {
  id: string;
  customerId: string;
  address: string;
  city: string;
  department: string;
  status: DeliveryStatus;
}

export type CreateDeliveryProps = Omit<DeliveryProps, 'status'> & {
  status?: DeliveryStatus;
};

const checkLength = (
  field: string,
  value: string,
  min: number,
  max: number,
): string | null =>
  value.length < min || value.length > max
    ? `${field} must have between ${min} and ${max} characters`
    : null;

/** Where the purchased product is delivered. */
export class Delivery {
  private constructor(private readonly props: DeliveryProps) {}

  static create(props: CreateDeliveryProps): Result<Delivery, DeliveryError> {
    const address = normalizeText(props.address);
    const city = normalizeText(props.city);
    const department = normalizeText(props.department);

    const lengthError =
      checkLength('address', address, 5, 200) ??
      checkLength('city', city, 2, 80) ??
      checkLength('department', department, 2, 80);
    if (lengthError) {
      return err(invalidDelivery(lengthError));
    }
    const status = props.status ?? 'PENDING';
    if (!DELIVERY_STATUSES.includes(status)) {
      return err(invalidDelivery(`unknown status ${status}`));
    }

    return ok(
      new Delivery({
        id: props.id,
        customerId: props.customerId,
        address,
        city,
        department,
        status,
      }),
    );
  }

  get id(): string {
    return this.props.id;
  }

  get customerId(): string {
    return this.props.customerId;
  }

  get address(): string {
    return this.props.address;
  }

  get city(): string {
    return this.props.city;
  }

  get department(): string {
    return this.props.department;
  }

  get status(): DeliveryStatus {
    return this.props.status;
  }

  /** Marks the delivery as assigned once its purchase is approved. */
  assign(): Delivery {
    return new Delivery({ ...this.props, status: 'ASSIGNED' });
  }

  toPrimitives(): DeliveryProps {
    return { ...this.props };
  }
}
