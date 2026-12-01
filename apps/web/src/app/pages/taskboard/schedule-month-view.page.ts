import { NgClass, NgFor } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { TaskboardLearnDialogComponent } from './taskboard-learn-dialog.component'

type UserPick = { id: string; name: string }

@Component({
  selector: 'app-schedule-month-view-page',
  standalone: true,
  imports: [NgFor, NgClass, FormsModule, ButtonModule, DropdownModule, TaskboardLearnDialogComponent],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-start justify-between gap-4">
        <div class="min-w-0">
          <div class="text-xs text-slate-500 dark:text-slate-400">Task</div>
          <div class="mt-1 flex items-center gap-2">
            <span class="pi pi-bars text-slate-500 dark:text-slate-400"></span>
            <div class="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Schedule</div>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <label class="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input type="checkbox" [(ngModel)]="makeDefault" />
            <span>Make this page default</span>
          </label>
          <button pButton type="button" class="p-button-sm p-button-secondary" label="Resource View" (click)="router.navigateByUrl('/app/taskboard/team-schedule')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-plus" label="Add Schedule" (click)="router.navigateByUrl('/app/taskboard/create-schedule')"></button>
          <button pButton type="button" class="p-button-sm p-button-danger" icon="pi pi-graduation-cap" label="Learn" (click)="learnVisible = true"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-4 py-3">
      <div class="grid grid-cols-12 gap-3 items-end">
        <div class="col-span-12 md:col-span-2">
          <p-dropdown
            class="w-full"
            [options]="monthOptions"
            [(ngModel)]="month"
            optionLabel="label"
            optionValue="value"
            appendTo="body"
          ></p-dropdown>
        </div>

        <div class="col-span-12 md:col-span-2">
          <p-dropdown class="w-full" [options]="yearOptions()" [(ngModel)]="year" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
        </div>

        <div class="col-span-12 md:col-span-5">
          <p-dropdown
            class="w-full"
            [options]="resourceOptions()"
            [(ngModel)]="resourceId"
            optionLabel="label"
            optionValue="value"
            appendTo="body"
          ></p-dropdown>
        </div>

        <div class="col-span-12 md:col-span-3 flex items-center justify-end gap-2">
          <button pButton type="button" class="p-button-sm p-button-secondary" label="Search" (click)="buildDays()"></button>
        </div>
      </div>

      <div class="mt-4 rounded-xl overflow-hidden border border-slate-200/70 dark:border-slate-700/60">
        <div class="grid" [style.gridTemplateColumns]="'repeat(' + days().length + ', minmax(0, 1fr))'">
          <button
            type="button"
            class="px-2 py-2 text-center text-sm font-semibold border-r border-slate-200/70 dark:border-slate-700/60 last:border-r-0"
            [ngClass]="selectedDay() === d.day ? 'bg-emerald-600 text-white' : 'bg-slate-50 dark:bg-slate-900/40 text-slate-700 dark:text-slate-200'"
            *ngFor="let d of days()"
            (click)="selectedDay.set(d.day)"
          >
            <div>{{ d.day }}</div>
            <div class="text-[11px] font-medium opacity-90">{{ d.dow }}</div>
          </button>
        </div>
      </div>
    </div>

    <app-taskboard-learn-dialog [(visible)]="learnVisible"></app-taskboard-learn-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScheduleMonthViewPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  makeDefault = false
  learnVisible = false

  month = new Date().getMonth() + 1
  year = new Date().getFullYear()
  resourceId: string | null = null

  readonly users = signal<UserPick[]>([])
  readonly days = signal<Array<{ day: number; dow: string }>>([])
  readonly selectedDay = signal<number | null>(null)

  readonly monthOptions = [
    { label: 'Jan', value: 1 },
    { label: 'Feb', value: 2 },
    { label: 'Mar', value: 3 },
    { label: 'Apr', value: 4 },
    { label: 'May', value: 5 },
    { label: 'Jun', value: 6 },
    { label: 'Jul', value: 7 },
    { label: 'Aug', value: 8 },
    { label: 'Sep', value: 9 },
    { label: 'Oct', value: 10 },
    { label: 'Nov', value: 11 },
    { label: 'Dec', value: 12 },
  ]

  constructor() {
    this.http
      .get<{ items: UserPick[] }>('/api/v1/users/pick', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.users.set(res.items ?? []))

    this.buildDays()
  }

  yearOptions() {
    const y = new Date().getFullYear()
    const out = []
    for (let i = y - 3; i <= y + 1; i += 1) out.push({ label: String(i), value: i })
    return out
  }

  resourceOptions() {
    return [{ label: 'All', value: null as any }, ...this.users().map((u) => ({ label: u.name, value: u.id }))]
  }

  buildDays() {
    const last = new Date(this.year, this.month, 0).getDate()
    const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const out = []
    for (let d = 1; d <= last; d += 1) {
      const day = new Date(this.year, this.month - 1, d).getDay()
      out.push({ day: d, dow: dow[day] })
    }
    this.days.set(out)
    this.selectedDay.set(out[0]?.day ?? null)
  }
}
