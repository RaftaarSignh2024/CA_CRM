import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http'
import { inject } from '@angular/core'
import { catchError, from, switchMap, throwError } from 'rxjs'
import { AuthStore } from '../auth/auth.store'
import { buildApiUrl, isBackendApiUrl } from './api-url'

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthStore)
  const token = auth.accessToken()
  const tenantId = auth.user()?.tenantId

  const isApiRequest = isBackendApiUrl(req.url)
  const isAuthRequest = req.url.includes('/api/v1/auth/')
  const targetUrl = isApiRequest ? buildApiUrl(req.url) : req.url

  const cloned = isApiRequest
    ? req.clone({
        url: targetUrl,
        ...(token && !isAuthRequest
          ? {
              setHeaders: {
                Authorization: `Bearer ${token}`,
                ...(tenantId ? { 'x-tenant-id': tenantId } : {}),
              },
            }
          : {}),
      })
    : req

  return next(cloned).pipe(
    catchError((err) => {
      if (!(err instanceof HttpErrorResponse)) return throwError(() => err)
      if (err.status !== 401) return throwError(() => err)
      
      // Don't retry auth requests (login/refresh/logout)
      if (isAuthRequest) return throwError(() => err)
      
      if (req.headers.has('x-auth-retry')) {
        auth.logout()
        return throwError(() => err)
      }
      
      if (!auth.session()?.refreshToken) {
        auth.logout()
        return throwError(() => err)
      }

      return from(auth.refresh()).pipe(
        switchMap(() => {
          const nextToken = auth.accessToken()
          const nextTenantId = auth.user()?.tenantId
          if (!nextToken) {
            auth.logout()
            return throwError(() => err)
          }
          
          return next(
            req.clone({
              url: targetUrl,
              setHeaders: {
                Authorization: `Bearer ${nextToken}`,
                ...(nextTenantId ? { 'x-tenant-id': nextTenantId } : {}),
                'x-auth-retry': '1',
              },
            }),
          )
        }),
        catchError((refreshErr) => {
          auth.logout()
          return throwError(() => refreshErr)
        })
      )
    }),
  )
}
