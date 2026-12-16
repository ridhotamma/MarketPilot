/** Typed fetch transport for the MarketPilot API. */

export class ApiError extends Error {
  readonly code?: string;
  readonly status?: number;

  constructor(message: string, options: { code?: string; status?: number } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = options.code;
    this.status = options.status;
  }
}

export async function parseApiError(response: Response): Promise<ApiError> {
  let message = `Request failed (HTTP ${response.status}).`;
  let code: string | undefined;
  try {
    const body = (await response.json()) as { error?: string; code?: string; details?: { message?: string }[] };
    if (body.error) message = body.error;
    if (body.code) code = body.code;
    if (Array.isArray(body.details) && body.details.length > 0) {
      const details = body.details
        .slice(0, 3)
        .map((item) => item.message)
        .filter(Boolean);
      if (details.length > 0) message = `${message} ${details.join('; ')}`;
    }
  } catch {
    // Non-JSON error body.
  }
  return new ApiError(message, { code, status: response.status });
}

export async function apiRequest<T>(input: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(input, init);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('Could not reach the MarketPilot server. Make sure the app is running, then reload.', { code: 'network' });
  }
  if (!response.ok) throw await parseApiError(response);
  return (await response.json()) as T;
}
