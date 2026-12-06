import {
  detectCardBrand,
  formatCardNumber,
  formatExpiry,
  isExpiryValid,
  lastFourDigits,
  onlyDigits,
  passesLuhn,
  toCardData,
} from './card';

describe('card helpers', () => {
  it('keeps only digits', () => {
    expect(onlyDigits('4242-4242 abc')).toBe('42424242');
  });

  it.each([
    ['4242 4242 4242 4242', 'VISA'],
    ['5555 5555 5555 4444', 'MASTERCARD'],
    ['2221 0000 0000 0009', 'MASTERCARD'],
    ['2720 9900 0000 0000', 'MASTERCARD'],
    ['2721 0000 0000 0000', null],
    ['3782 8224 6310 005', null],
    ['', null],
  ])('detects the brand of %s as %s', (number, brand) => {
    expect(detectCardBrand(number)).toBe(brand);
  });

  it.each([
    ['4242424242424242', true],
    ['5555555555554444', true],
    ['4242424242424241', false],
    ['', false],
  ])('checks the Luhn digit of %s', (number, valid) => {
    expect(passesLuhn(number)).toBe(valid);
  });

  it('groups the card number in blocks of four and limits it to 16 digits', () => {
    expect(formatCardNumber('42424242424242429999')).toBe(
      '4242 4242 4242 4242',
    );
    expect(formatCardNumber('42424')).toBe('4242 4');
  });

  it('formats the expiry as MM/AA', () => {
    expect(formatExpiry('1')).toBe('1');
    expect(formatExpiry('12')).toBe('12');
    expect(formatExpiry('1228')).toBe('12/28');
    expect(formatExpiry('12/289')).toBe('12/28');
  });

  describe('isExpiryValid', () => {
    const now = new Date(2026, 11, 6);

    it.each([
      ['12/26', true],
      ['01/30', true],
      ['11/26', false],
      ['13/27', false],
      ['00/27', false],
      ['1227', false],
    ])('%s is valid: %s', (expiry, valid) => {
      expect(isExpiryValid(expiry, now)).toBe(valid);
    });
  });

  it('returns the last four digits', () => {
    expect(lastFourDigits('4242 4242 4242 1234')).toBe('1234');
  });
});

describe('toCardData', () => {
  it('keeps the digits and splits the expiry', () => {
    expect(
      toCardData({
        cardNumber: '4242 4242 4242 4242',
        cvc: '123',
        expiry: '07/29',
        cardHolder: ' ANA GOMEZ ',
      }),
    ).toEqual({
      number: '4242424242424242',
      cvc: '123',
      expMonth: '07',
      expYear: '29',
      holder: 'ANA GOMEZ',
    });
  });

  it('leaves the month and year empty when the expiry is missing', () => {
    expect(
      toCardData({ cardNumber: '', cvc: '', expiry: '', cardHolder: '' }),
    ).toMatchObject({ expMonth: '', expYear: '' });
  });
});
