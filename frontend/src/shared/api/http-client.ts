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

export const createHttpClient = (
  baseUrl: string,
  fetchFn: typeof fetch = (...args) => fetch(...args),
): HttpClient => ({
  async get<T>(path: string): Promise<T> {
    let response: Response;
    try {
      response = await fetchFn(`${baseUrl}${path}`, {
        headers: { Accept: 'application/json' },
      });
    } catch {
      throw new HttpError(0, 'No hay conexión con el servidor');
    }
    if (!response.ok) {
      throw new HttpError(response.status, await readErrorMessage(response));
    }
    return (await response.json()) as T;
  },
});
