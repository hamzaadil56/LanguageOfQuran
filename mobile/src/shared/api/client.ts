import { API_BASE_URL } from './config';

export class EngineApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'EngineApiError';
    this.status = status;
    this.code = code;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, token } = options;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    throw new EngineApiError(
      error instanceof Error ? error.message : 'Network request failed',
      0,
      'NETWORK_ERROR',
    );
  }

  const raw = await response.text();
  let parsed: unknown = null;
  if (raw.length > 0) {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const envelope = parsed as
      | { error?: { code?: string; message?: string } }
      | null;
    throw new EngineApiError(
      envelope?.error?.message ?? `Request failed with status ${response.status}`,
      response.status,
      envelope?.error?.code ?? 'REQUEST_FAILED',
    );
  }

  return parsed as T;
}

export function describeEngineError(error: unknown): string {
  if (error instanceof EngineApiError) {
    if (error.code === 'NETWORK_ERROR') {
      return 'سرور سے رابطہ نہیں ہو سکا۔ انٹرنیٹ یا API ایڈریس چیک کریں۔';
    }
    if (error.status === 401) {
      return 'سیشن کی اجازت ختم ہو گئی۔ دوبارہ کوشش کریں۔';
    }
    return error.message;
  }
  return error instanceof Error ? error.message : 'کچھ غلط ہو گیا۔';
}
