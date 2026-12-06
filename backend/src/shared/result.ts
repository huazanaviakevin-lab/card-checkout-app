export type Result<T, E> = Ok<T, E> | Err<T, E>;

interface ResultMethods<T, E> {
  isOk(): this is Ok<T, E>;
  isErr(): this is Err<T, E>;
  map<U>(fn: (value: T) => U): Result<U, E>;
  mapErr<F>(fn: (error: E) => F): Result<T, F>;
  andThen<U, F = E>(fn: (value: T) => Result<U, F>): Result<U, E | F>;
  match<R>(handlers: { ok: (value: T) => R; err: (error: E) => R }): R;
  unwrapOr(fallback: T): T;
}

export class Ok<T, E = never> implements ResultMethods<T, E> {
  readonly ok = true as const;
  constructor(readonly value: T) {}

  isOk(): this is Ok<T, E> {
    return true;
  }
  isErr(): this is Err<T, E> {
    return false;
  }
  map<U>(fn: (value: T) => U): Result<U, E> {
    return new Ok(fn(this.value));
  }
  mapErr<F>(): Result<T, F> {
    return new Ok(this.value);
  }
  andThen<U, F = E>(fn: (value: T) => Result<U, F>): Result<U, E | F> {
    return fn(this.value);
  }
  match<R>(handlers: { ok: (value: T) => R; err: (error: E) => R }): R {
    return handlers.ok(this.value);
  }
  unwrapOr(): T {
    return this.value;
  }
}

export class Err<T, E> implements ResultMethods<T, E> {
  readonly ok = false as const;
  constructor(readonly error: E) {}

  isOk(): this is Ok<T, E> {
    return false;
  }
  isErr(): this is Err<T, E> {
    return true;
  }
  map<U>(): Result<U, E> {
    return new Err(this.error);
  }
  mapErr<F>(fn: (error: E) => F): Result<T, F> {
    return new Err(fn(this.error));
  }
  andThen<U, F = E>(): Result<U, E | F> {
    return new Err(this.error);
  }
  match<R>(handlers: { ok: (value: T) => R; err: (error: E) => R }): R {
    return handlers.err(this.error);
  }
  unwrapOr(fallback: T): T {
    return fallback;
  }
}

export const ok = <T, E = never>(value: T): Result<T, E> => new Ok(value);
export const err = <T = never, E = unknown>(error: E): Result<T, E> =>
  new Err(error);

export type AsyncResult<T, E> = Promise<Result<T, E>>;

export const andThenAsync = async <T, U, E, F = E>(
  result: Result<T, E> | AsyncResult<T, E>,
  fn: (value: T) => AsyncResult<U, F> | Result<U, F>,
): AsyncResult<U, E | F> => {
  const resolved = await result;
  if (resolved.isErr()) {
    return err(resolved.error);
  }
  return fn(resolved.value);
};

export const fromPromise = async <T, E>(
  promise: Promise<T>,
  toError: (cause: unknown) => E,
): AsyncResult<T, E> => {
  try {
    return ok(await promise);
  } catch (cause) {
    return err(toError(cause));
  }
};


export const fromEffect = async <T, E>(
  effect: Promise<unknown>,
  value: T,
  toError: (cause: unknown) => E,
): AsyncResult<T, E> => (await fromPromise(effect, toError)).map(() => value);
