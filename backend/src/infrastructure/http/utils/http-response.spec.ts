import { BadRequestException, NotFoundException } from '@nestjs/common';
import { err, ok } from '../../../shared/result';
import { toHttpResponse, UUID_V4_PIPE } from './http-response';

describe('toHttpResponse', () => {
  const toException = (error: string) => new NotFoundException(error);

  it('returns the mapped value when the result is Ok', () => {
    const body = toHttpResponse(
      ok({ id: '1', name: 'Mouse' }),
      (product) => ({ name: product.name }),
      toException,
    );

    expect(body).toEqual({ name: 'Mouse' });
  });

  it('throws the mapped HTTP exception when the result is Err', () => {
    const toResponse = jest.fn();

    expect(() =>
      toHttpResponse(err('Product 1 not found'), toResponse, toException),
    ).toThrow(new NotFoundException('Product 1 not found'));
    expect(toResponse).not.toHaveBeenCalled();
  });
});

describe('UUID_V4_PIPE', () => {
  const metadata = { type: 'param' as const, data: 'id' };

  it('accepts a UUID v4', async () => {
    const id = '6f1c2b0e-3a4d-4c5e-9f60-7a8b9c0d1e2f';
    await expect(UUID_V4_PIPE.transform(id, metadata)).resolves.toBe(id);
  });

  it('rejects a value that is not a UUID v4', async () => {
    await expect(
      UUID_V4_PIPE.transform('not-a-uuid', metadata),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
