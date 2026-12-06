export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

export interface HttpClient {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
}

interface ErrorBody {
  message?: string | string[];
}

const readErrorMessage = async (response: Response): Promise<string> => {
  const body = (await response.json().catch(() => ({}))) as ErrorBody;
  const message = Array.isArray(body.message)
    ? body.message.join(', ')
    : body.message;
  return message ?? `Request failed with status ${response.status}`;
};

export const REQUEST_TIMEOUT_MS = 30_000;

export const createHttpClient = (
  baseUrl: string,
  fetchFn: typeof fetch = (...args) => fetch(...args),
  timeoutMs = REQUEST_TIMEOUT_MS,
): HttpClient => {
  async function request<T>(path: string, init: RequestInit): Promise<T> {
    let response: Response;
    try {
      response = await fetchFn(`${baseUrl}${path}`, {
        ...init,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      throw new HttpError(
        0,
        error instanceof DOMException && error.name === 'TimeoutError'
          ? 'El servidor tardó demasiado en responder'
          : 'No hay conexión con el servidor',
      );
    }
    if (!response.ok) {
      throw new HttpError(response.status, await readErrorMessage(response));
    }
    return (await response.json()) as T;
  }

  return {
    get<T>(path: string) {
      return request<T>(path, { headers: { Accept: 'application/json' } });
    },
    post<T>(path: string, body: unknown) {
      return request<T>(path, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
    },
  };
};
