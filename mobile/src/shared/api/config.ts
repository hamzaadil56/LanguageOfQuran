import { Platform } from 'react-native';

declare const process:
  | { env?: Record<string, string | undefined> }
  | undefined;

const DEFAULT_COURSE_SLUG = 'arabic-foundations';

function resolveBaseUrl(): string {
  const override = (globalThis as { __LOQ_API_URL__?: string }).__LOQ_API_URL__;
  if (typeof override === 'string' && override.length > 0) {
    return override.replace(/\/$/, '');
  }
  const host = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
  return `http://${host}:4000`;
}

export const API_BASE_URL = resolveBaseUrl();
export const DEFAULT_ENGINE_COURSE_SLUG = DEFAULT_COURSE_SLUG;

/**
 * The legacy static mission engine is kept as an offline/demo fallback.
 * Automated Jest tests run without a backend unless they explicitly opt in
 * through `globalThis.__LOQ_ENABLE_BACKEND__ = true`.
 */
export function isBackendEnabled(): boolean {
  const flag = (globalThis as { __LOQ_ENABLE_BACKEND__?: boolean })
    .__LOQ_ENABLE_BACKEND__;
  if (typeof flag === 'boolean') {
    return flag;
  }
  const inJest =
    typeof process !== 'undefined' && Boolean(process?.env?.JEST_WORKER_ID);
  return !inJest;
}
