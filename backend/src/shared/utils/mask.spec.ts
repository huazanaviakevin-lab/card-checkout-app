import { maskEmail, maskPhone } from './mask';

describe('mask', () => {
  describe('maskEmail', () => {
    it.each([
      ['ana.gomez@example.com', 'an*******@example.com'],
      ['jo@example.com', 'jo*@example.com'],
      ['a@example.com', 'a*@example.com'],
    ])('masks %s as %s', (email, masked) => {
      expect(maskEmail(email)).toBe(masked);
    });
  });

  describe('maskPhone', () => {
    it('keeps only the last 4 digits', () => {
      expect(maskPhone('3001234567')).toBe('******4567');
    });

    it('does not fail with a short value', () => {
      expect(maskPhone('123')).toBe('123');
    });
  });
});
