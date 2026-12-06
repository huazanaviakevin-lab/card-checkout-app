import { err, ok, Result } from '../../shared/result';
import { normalizeText } from '../../shared/utils/text';
import { CustomerError, invalidCustomer } from './customer.errors';

export interface CustomerProps {
  id: string;
  fullName: string;
  email: string;
  phone: string;
}
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^3\d{9}$/;
const normalizePhone = (phone: string): string =>
  phone.replace(/[\s\-()]/g, '').replace(/^\+?57(?=3\d{9}$)/, '');

export class Customer {
  private constructor(private readonly props: CustomerProps) {}

  static create(props: CustomerProps): Result<Customer, CustomerError> {
    const fullName = normalizeText(props.fullName);
    const email = props.email.trim().toLowerCase();
    const phone = normalizePhone(props.phone);

    if (fullName.length < 3) {
      return err(invalidCustomer('full name must have at least 3 characters'));
    }
    if (!EMAIL_PATTERN.test(email)) {
      return err(invalidCustomer('email is not valid'));
    }
    if (!PHONE_PATTERN.test(phone)) {
      return err(
        invalidCustomer('phone must be a Colombian mobile number (3XXXXXXXXX)'),
      );
    }
    return ok(new Customer({ id: props.id, fullName, email, phone }));
  }

  get id(): string {
    return this.props.id;
  }

  get fullName(): string {
    return this.props.fullName;
  }

  get email(): string {
    return this.props.email;
  }

  get phone(): string {
    return this.props.phone;
  }

  toPrimitives(): CustomerProps {
    return { ...this.props };
  }
}
