import { createHttpClient, HttpError } from './http-client';

const jsonResponse = (status: number, body: unknown): Response =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  }) as Response;

describe('createHttpClient', () => {
  it('GETs JSON from the base URL', async () => {
    const fetchFn = jest.fn().mockResolvedValue(jsonResponse(200, [1, 2]));
    const http = createHttpClient('https://api.test/v1', fetchFn);

    const data = await http.get<number[]>('/products');

    expect(data).toEqual([1, 2]);
    expect(fetchFn).toHaveBeenCalledWith('https://api.test/v1/products', {
      headers: { Accept: 'application/json' },
      signal: expect.any(AbortSignal),
    });
  });

  it('POSTs a JSON body and reads the JSON answer', async () => {
    const fetchFn = jest
      .fn()
      .mockResolvedValue(jsonResponse(201, { id: 'c1' }));
    const http = createHttpClient('https://api.test/v1', fetchFn);

    const data = await http.post<{ id: string }>('/customers', { name: 'Ana' });

    expect(data).toEqual({ id: 'c1' });
    expect(fetchFn).toHaveBeenCalledWith('https://api.test/v1/customers', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: 'Ana' }),
      signal: expect.any(AbortSignal),
    });
  });

  it.each([
    ['a text message', { message: 'Product not found' }, 'Product not found'],
    [
      'a list of messages',
      { message: ['a is bad', 'b is bad'] },
      'a is bad, b is bad',
    ],
    ['no message', {}, 'Request failed with status 500'],
  ])('throws an HttpError with %s', async (_case, body, message) => {
    const http = createHttpClient(
      'https://api.test',
      jest.fn().mockResolvedValue(jsonResponse(500, body)),
    );

    await expect(http.get('/x')).rejects.toEqual(new HttpError(500, message));
  });

  it('uses a default message when the error body is not JSON', async () => {
    const response = {
      ok: false,
      status: 502,
      json: () => Promise.reject(new SyntaxError('bad json')),
    } as Response;
    const http = createHttpClient(
      'https://api.test',
      jest.fn().mockResolvedValue(response),
    );

    await expect(http.get('/x')).rejects.toMatchObject({
      status: 502,
      message: 'Request failed with status 502',
    });
  });

  it('gives up when the server takes too long to answer', async () => {
    const http = createHttpClient(
      'https://api.test',
      (_, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(init.signal?.reason),
          );
        }),
      10,
    );

    await expect(http.get('/x')).rejects.toMatchObject({
      status: 0,
      message: 'El servidor tardó demasiado en responder',
    });
  });

  it('throws a connection error when the server cannot be reached', async () => {
    const http = createHttpClient(
      'https://api.test',
      jest.fn().mockRejectedValue(new TypeError('Failed to fetch')),
    );

    await expect(http.get('/x')).rejects.toMatchObject({
      status: 0,
      message: 'No hay conexión con el servidor',
    });
  });

  it('uses the global fetch by default', async () => {
    const original = globalThis.fetch;
    globalThis.fetch = jest.fn().mockResolvedValue(jsonResponse(200, 'ok'));
    try {
      expect(await createHttpClient('https://api.test').get('/x')).toBe('ok');
    } finally {
      globalThis.fetch = original;
    }
  });
});
