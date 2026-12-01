import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http'
import { inject } from '@angular/core'
import { catchError, from, switchMap, throwError, finalize } from 'rxjs'
import { AuthStore } from '../auth/auth.store'

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthStore)
  const token = auth.accessToken()
  const tenantId = auth.user()?.tenantId

  const shouldAttach = req.url.startsWith('/api/')
  const isAuthRequest = req.url.includes('/api/v1/auth/')
  
  const cloned =
    shouldAttach && token && !isAuthRequest
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
            ...(tenantId ? { 'x-tenant-id': tenantId } : {}),
          },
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
