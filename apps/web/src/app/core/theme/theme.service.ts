import { Injectable, signal } from '@angular/core'

const STORAGE_KEY = 'ca_crm.theme.v1'

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly _mode = signal<'light' | 'dark'>('light')
  readonly mode = this._mode.asReadonly()

  constructor() {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'dark' || saved === 'light') this._mode.set(saved)
    this.apply()
  }

  toggle() {
    this._mode.set(this._mode() === 'dark' ? 'light' : 'dark')
    localStorage.setItem(STORAGE_KEY, this._mode())
    this.apply()
  }

  private apply() {
    const root = document.documentElement
    if (this._mode() === 'dark') root.classList.add('dark')
    else root.classList.remove('dark')
  }
}

