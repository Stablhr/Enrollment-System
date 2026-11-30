import axios, {AxiosError} from 'axios';
import type {AxiosRequestConfig, InternalAxiosRequestConfig} from 'axios';
import type {ApiErrorPayload, NormalizedApiError} from './types';

const baseURL = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '') || undefined;

// No default Content-Type: axios picks JSON for objects and multipart for FormData.
const client = axios.create({baseURL, timeout: 20000, withCredentials: true});
const refreshClient = axios.create({baseURL, timeout: 20000, withCredentials: true});

let csrfToken: string | null = null;
let refreshPromise: Promise<void> | null = null;

const UNSAFE = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const NO_REFRESH = new Set([
  '/auth/refresh',
  '/auth/login',
  '/auth/logout',
  '/auth/register',
  '/auth/verify',
  '/auth/resend-verification'
]);

async function ensureCsrfToken() {
  if (csrfToken) return csrfToken;
  const res = await client.get<{csrfToken: string}>('/auth/csrf');
  csrfToken = res.data.csrfToken;
  return csrfToken;
}

async function attachCsrf(config: InternalAxiosRequestConfig) {
  if (UNSAFE.has((config.method ?? 'get').toUpperCase())) {
    try {
      config.headers.set('x-csrf-token', await ensureCsrfToken());
    } catch {
      // the request itself will fail with a clear CSRF error
    }
  }
  return config;
}

client.interceptors.request.use(attachCsrf);
refreshClient.interceptors.request.use(attachCsrf);

export function normalizeError(error: unknown): NormalizedApiError {
  const fallback: NormalizedApiError = {status: null, code: 'NETWORK_ERROR', message: 'Network error'};
  if (!axios.isAxiosError(error)) return fallback;

  const axiosError = error as AxiosError<ApiErrorPayload>;
  const status = axiosError.response?.status ?? null;
  const payload = axiosError.response?.data;
  if (payload && typeof payload === 'object' && !(payload instanceof Blob)) {
    return {
      status,
      code: payload.code ?? fallback.code,
      message: payload.message ?? axiosError.message,
      details: payload.details
    };
  }
  return {...fallback, status, message: axiosError.message || fallback.message};
}

function refreshAccessToken() {
  refreshPromise ??= refreshClient
    .post('/auth/refresh', {})
    .then(() => undefined)
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}

client.interceptors.response.use(
  response => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) return Promise.reject(normalizeError(error));

    const config = error.config as (AxiosRequestConfig & {_retry?: boolean}) | undefined;
    if (error.response?.status === 403 && error.response.data?.code === 'CSRF_TOKEN_INVALID') {
      csrfToken = null;
    }

    if (error.response?.status === 401 && config && !config._retry && !NO_REFRESH.has(config.url ?? '')) {
      config._retry = true;
      try {
        await refreshAccessToken();
        return client(config);
      } catch (refreshError) {
        return Promise.reject(normalizeError(refreshError));
      }
    }

    return Promise.reject(normalizeError(error));
  }
);

export const httpClient = client;
