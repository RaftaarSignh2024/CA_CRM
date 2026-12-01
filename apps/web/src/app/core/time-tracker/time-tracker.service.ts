import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core'

@Injectable({ providedIn: 'root' })
export class TimeTrackerService {
  private readonly destroyRef = inject(DestroyRef)

  private readonly running = signal(false)
  private readonly tick = signal(Date.now())
  private startedAtMs: number | null = null
  private elapsedMs = 0
  private timerId: ReturnType<typeof setInterval> | null = null

  readonly isRunning = this.running.asReadonly()

  readonly elapsedSeconds = computed(() => {
    const now = this.tick()
    void now
    const ms =
      this.running() && this.startedAtMs
        ? this.elapsedMs + (Date.now() - this.startedAtMs)
        : this.elapsedMs
    return Math.floor(ms / 1000)
  })

  readonly timerLabel = computed(() => {
    const totalSeconds = this.elapsedSeconds()
    const min = String(Math.floor(totalSeconds / 60)).padStart(2, '0')
    const sec = String(totalSeconds % 60).padStart(2, '0')
    return `${min}:${sec}`
  })

  getStartAtIso() {
    if (!this.startedAtMs) return null
    return new Date(this.startedAtMs).toISOString()
  }

  start() {
    if (this.running()) return
    this.running.set(true)
    this.startedAtMs = Date.now()
    this.timerId = setInterval(() => this.tick.set(Date.now()), 1000)
    this.destroyRef.onDestroy(() => {
      if (this.timerId) clearInterval(this.timerId)
    })
  }

  stop() {
    if (!this.running()) return
    if (this.startedAtMs) this.elapsedMs += Date.now() - this.startedAtMs
    this.startedAtMs = null
    this.running.set(false)
    if (this.timerId) clearInterval(this.timerId)
    this.timerId = null
  }

  toggle() {
    if (this.running()) this.stop()
    else this.start()
  }

  reset() {
    if (this.timerId) clearInterval(this.timerId)
    this.timerId = null
    this.startedAtMs = null
    this.elapsedMs = 0
    this.running.set(false)
    this.tick.set(Date.now())
  }
}

