import { HttpClient, HttpErrorResponse } from '@angular/common/http'
import { Injectable, computed, signal } from '@angular/core'
import { Router } from '@angular/router'
import { buildApiUrl } from '../http/api-url'

type AuthUser = {
  userId: string
  tenantId: string
  email: string
  name: string
  phone?: string | null
  designation?: string | null
  photoPath?: string | null
  defaultLandingPath?: string | null
  permissions: string[]
}

type AuthSession = {
  accessToken: string
  refreshToken: string
  user: AuthUser
}

const STORAGE_KEY = 'ca_crm.session.v1'

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly _session = signal<AuthSession | null>(null)

  readonly session = this._session.asReadonly()
  readonly isAuthenticated = computed(() => !!this._session())
  readonly accessToken = computed(() => this._session()?.accessToken ?? null)
  readonly user = computed(() => this._session()?.user ?? null)

  constructor(
    private readonly http: HttpClient,
    private readonly router: Router,
  ) {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      try {
        this._session.set(JSON.parse(raw) as AuthSession)
      } catch {
        localStorage.removeItem(STORAGE_KEY)
      }
    }
  }

  async login(input: { email: string; password: string }) {
    const res = await this.http
      .post<{ accessToken: string; refreshToken: string; user: AuthUser }>(
        buildApiUrl('/api/v1/auth/login'),
        input,
      )
      .toPromise()
      .catch((e) => {
        throw this.normalizeError(e)
      })

    if (!res) throw new Error('Login failed')

    const session: AuthSession = res

    this._session.set(session)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  }

  async refresh() {
    const current = this._session()
    if (!current) return

    const res = await this.http
      .post<{ accessToken: string; refreshToken: string; user: AuthUser }>(
        buildApiUrl('/api/v1/auth/refresh'),
        {
          refreshToken: current.refreshToken,
        },
      )
      .toPromise()
      .catch((e) => {
        throw this.normalizeError(e)
      })

    if (!res) return

    const next: AuthSession = { ...current, ...res }
    this._session.set(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  async logout() {
    const current = this._session()
    this._session.set(null)
    localStorage.removeItem(STORAGE_KEY)

    if (current) {
      await this.http
        .post(buildApiUrl('/api/v1/auth/logout'), { refreshToken: current.refreshToken })
        .toPromise()
        .catch(() => undefined)
    }

    await this.router.navigateByUrl('/login')
  }

  updateUser(partial: Partial<AuthUser>) {
    const current = this._session()
    if (!current) return
    const next = { ...current, user: { ...current.user, ...partial } }
    this._session.set(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  private normalizeError(e: unknown) {
    if (e instanceof HttpErrorResponse) {
      const msg =
        typeof e.error === 'string'
          ? e.error
          : typeof e.error === 'object' && e.error !== null && 'message' in e.error
            ? String((e.error as { message?: unknown }).message ?? 'Login failed')
            : e.message
      return new Error(msg)
    }
    return e instanceof Error ? e : new Error('Login failed')
  }
}
