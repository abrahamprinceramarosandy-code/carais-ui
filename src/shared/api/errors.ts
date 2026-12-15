export class ApiError extends Error {
  /** Code HTTP ; 0 = réseau injoignable (hors connexion, serveur arrêté, CORS). */
  readonly status: number;
  /** Erreurs champ par champ (422) : { champ: [messages] }. */
  readonly fieldErrors: Readonly<Record<string, readonly string[]>>;
  /** Clients semblables (409 à la création d'un client). */
  readonly duplicates: readonly unknown[];

  constructor(
    status: number,
    message: string,
    fieldErrors: Record<string, string[]> = {},
    duplicates: unknown[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.duplicates = duplicates;
  }

  get isNetworkError(): boolean {
    return this.status === 0;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readMessage(body: Record<string, unknown>): string {
  const { message } = body;
  if (typeof message === 'string') return message;
  if (Array.isArray(message)) return message.filter((m) => typeof m === 'string').join(' ');
  return '';
}

function readFieldErrors(body: Record<string, unknown>): Record<string, string[]> {
  const { errors } = body;
  if (!isRecord(errors)) return {};
  const result: Record<string, string[]> = {};
  for (const [field, messages] of Object.entries(errors)) {
    if (Array.isArray(messages)) {
      const texts = messages.filter((m): m is string => typeof m === 'string');
      if (texts.length > 0) result[field] = texts;
    } else if (typeof messages === 'string') {
      result[field] = [messages];
    }
  }
  return result;
}

/** Ne lève jamais d'exception, quel que soit le corps reçu. */
export function toApiError(status: number, body: unknown): ApiError {
  if (!isRecord(body)) return new ApiError(status, typeof body === 'string' ? body : '');
  const duplicates = Array.isArray(body.duplicates) ? body.duplicates : [];
  return new ApiError(status, readMessage(body), readFieldErrors(body), duplicates);
}

interface ApiResult<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

async function settle<T>(request: Promise<ApiResult<T>>): Promise<ApiResult<T>> {
  try {
    return await request;
  } catch (cause) {
    // Annulation volontaire (TanStack Query) : la laisser remonter telle quelle
    if (cause instanceof DOMException && cause.name === 'AbortError') throw cause;
    throw new ApiError(0, '');
  }
}

/** Pour une réponse avec corps JSON : renvoie les données ou lève une ApiError. */
export async function unwrap<T>(request: Promise<ApiResult<T>>): Promise<T> {
  const { data, error, response } = await settle(request);
  if (!response.ok) throw toApiError(response.status, error);
  if (data === undefined) throw new ApiError(response.status, '');
  return data;
}

/** Pour une réponse sans corps (204). */
export async function unwrapEmpty(request: Promise<ApiResult<unknown>>): Promise<void> {
  const { error, response } = await settle(request);
  if (!response.ok) throw toApiError(response.status, error);
}
