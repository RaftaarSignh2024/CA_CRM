import { environment } from '../../../environments/environment'

/**
 * Resolves a relative backend path (e.g. '/api/v1/auth/login') against
 * `environment.apiURL` without duplicating the base URL or slashes.
 */
export function buildApiUrl(path: string): string {
  const base = environment.apiURL.replace(/\/+$/, '')
  if (!base || /^https?:\/\//i.test(path)) return path
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

export function isBackendApiUrl(url: string): boolean {
  const base = environment.apiURL.replace(/\/+$/, '')
  return url.startsWith('/api/') || (!!base && url.startsWith(`${base}/api/`))
}
