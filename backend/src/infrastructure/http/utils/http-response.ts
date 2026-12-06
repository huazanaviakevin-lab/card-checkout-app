import { HttpException, ParseUUIDPipe } from '@nestjs/common';
import { Result } from '../../../shared/result';

export const toHttpResponse = <T, E, R>(
  result: Result<T, E>,
  toResponse: (value: T) => R,
  toException: (error: E) => HttpException,
): R =>
  result.match({
    ok: toResponse,
    err: (error) => {
      throw toException(error);
    },
  });


export const UUID_V4_PIPE = new ParseUUIDPipe({ version: '4' });
