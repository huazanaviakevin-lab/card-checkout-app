import {
  andThenAsync,
  Err,
  err,
  fromEffect,
  fromPromise,
  Ok,
  ok,
  Result,
} from './result';

const parseNumber = (raw: string): Result<number, string> => {
  const value = Number(raw);
  return Number.isNaN(value) ? err('not a number') : ok(value);
};

const mustBePositive = (value: number): Result<number, string> =>
  value > 0 ? ok(value) : err('must be positive');

describe('Result', () => {
  describe('Ok', () => {
    const result = ok<number, string>(2);

    it('is on the success track', () => {
      expect(result.isOk()).toBe(true);
      expect(result.isErr()).toBe(false);
      expect(result).toBeInstanceOf(Ok);
      expect(result.ok).toBe(true);
    });

    it('transforms the value with map', () => {
      const mapped = result.map((value) => value * 10);
      expect(mapped.isOk() && mapped.value).toBe(20);
    });

    it('ignores mapErr', () => {
      const mapped = result.mapErr((error) => error.toUpperCase());
      expect(mapped.isOk() && mapped.value).toBe(2);
    });

    it('runs the next step with andThen', () => {
      const chained = result.andThen(mustBePositive);
      expect(chained.isOk() && chained.value).toBe(2);
    });

    it('calls the ok handler in match', () => {
      expect(
        result.match({ ok: (v) => `ok:${v}`, err: (e) => `err:${e}` }),
      ).toBe('ok:2');
    });

    it('returns its own value in unwrapOr', () => {
      expect(result.unwrapOr(99)).toBe(2);
    });
  });

  describe('Err', () => {
    const result = err<number, string>('boom');

    it('is on the failure track', () => {
      expect(result.isOk()).toBe(false);
      expect(result.isErr()).toBe(true);
      expect(result).toBeInstanceOf(Err);
      expect(result.ok).toBe(false);
    });

    it('skips map', () => {
      const fn = jest.fn();
      const mapped = result.map(fn);
      expect(fn).not.toHaveBeenCalled();
      expect(mapped.isErr() && mapped.error).toBe('boom');
    });

    it('transforms the error with mapErr', () => {
      const mapped = result.mapErr((error) => error.toUpperCase());
      expect(mapped.isErr() && mapped.error).toBe('BOOM');
    });

    it('skips the next step in andThen', () => {
      const next = jest.fn();
      const chained = result.andThen(next);
      expect(next).not.toHaveBeenCalled();
      expect(chained.isErr() && chained.error).toBe('boom');
    });

    it('calls the err handler in match', () => {
      expect(
        result.match({ ok: (v) => `ok:${v}`, err: (e) => `err:${e}` }),
      ).toBe('err:boom');
    });

    it('returns the fallback in unwrapOr', () => {
      expect(result.unwrapOr(99)).toBe(99);
    });
  });

  describe('railway chaining', () => {
    it('stays on the success track when every step passes', () => {
      const result = parseNumber('5').andThen(mustBePositive);
      expect(result.isOk() && result.value).toBe(5);
    });

    it('switches to the failure track at the first failing step', () => {
      const last = jest.fn(mustBePositive);
      const result = parseNumber('abc').andThen(last);
      expect(last).not.toHaveBeenCalled();
      expect(result.isErr() && result.error).toBe('not a number');
    });

    it('reports the error of the step that failed', () => {
      const result = parseNumber('-3').andThen(mustBePositive);
      expect(result.isErr() && result.error).toBe('must be positive');
    });
  });

  describe('andThenAsync', () => {
    it('runs the async step when the input is Ok', async () => {
      const result = await andThenAsync(ok(2), async (value) => ok(value + 1));
      expect(result.isOk() && result.value).toBe(3);
    });

    it('accepts a promise of a Result as input', async () => {
      const result = await andThenAsync(Promise.resolve(ok(2)), (value) =>
        ok(value * 2),
      );
      expect(result.isOk() && result.value).toBe(4);
    });

    it('skips the step when the input is Err', async () => {
      const step = jest.fn();
      const result = await andThenAsync(err<number, string>('fail'), step);
      expect(step).not.toHaveBeenCalled();
      expect(result.isErr() && result.error).toBe('fail');
    });
  });

  describe('fromPromise', () => {
    it('puts a resolved value on the success track', async () => {
      const result = await fromPromise(Promise.resolve('data'), () => 'x');
      expect(result.isOk() && result.value).toBe('data');
    });

    it('puts a rejection on the failure track', async () => {
      const result = await fromPromise(
        Promise.reject(new Error('db down')),
        (cause) => `wrapped: ${(cause as Error).message}`,
      );
      expect(result.isErr() && result.error).toBe('wrapped: db down');
    });
  });
});

describe('fromEffect', () => {
  it('continues with the given value when the effect succeeds', async () => {
    const result = await fromEffect(Promise.resolve(), 'saved', String);

    expect(result.isOk() && result.value).toBe('saved');
  });

  it('turns a failing effect into an error', async () => {
    const result = await fromEffect(
      Promise.reject(new Error('db down')),
      'saved',
      (cause) => `failed: ${(cause as Error).message}`,
    );

    expect(result.isErr() && result.error).toBe('failed: db down');
  });
});
