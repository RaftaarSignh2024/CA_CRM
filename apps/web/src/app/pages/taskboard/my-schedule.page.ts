import { NgClass, NgFor } from '@angular/common'
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { ButtonModule } from 'primeng/button'
import { CheckboxModule } from 'primeng/checkbox'
import { DropdownModule } from 'primeng/dropdown'
import { TableModule } from 'primeng/table'
import { TaskboardLearnDialogComponent } from './taskboard-learn-dialog.component'

type Row = {
  id: string
  customer: string
  task: string
  instructions: string
  scheduledBy: string
  minutesSpent: number
  remark: string
}

@Component({
  selector: 'app-my-schedule-page',
  standalone: true,
  imports: [NgFor, NgClass, FormsModule, ButtonModule, CheckboxModule, DropdownModule, TableModule, TaskboardLearnDialogComponent],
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
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-plus" label="Add Schedule" (click)="router.navigateByUrl('/app/taskboard/create-schedule')"></button>
          <button pButton type="button" class="p-button-sm p-button-danger" icon="pi pi-graduation-cap" label="Learn" (click)="learnVisible = true"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-4 py-3">
      <div class="grid grid-cols-12 gap-3 items-end">
        <div class="col-span-12 md:col-span-2">
          <p-dropdown class="w-full" [options]="monthOptions" [(ngModel)]="month" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
        </div>

        <div class="col-span-12 md:col-span-2">
          <p-dropdown class="w-full" [options]="yearOptions()" [(ngModel)]="year" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
        </div>

        <div class="col-span-12 md:col-span-2">
          <button pButton type="button" class="p-button-sm p-button-secondary" label="Search" (click)="buildDays()"></button>
        </div>

        <div class="col-span-12 md:col-span-6 flex items-center justify-end">
          <button pButton type="button" class="p-button-sm p-button-success" label="Add to Timer" (click)="noop()"></button>
        </div>
      </div>

      <div class="mt-4 rounded-xl overflow-hidden border border-slate-200/70 dark:border-slate-700/60">
        <div class="grid" [style.gridTemplateColumns]="'repeat(' + days().length + ', minmax(0, 1fr))'">
          <button
            type="button"
            class="px-2 py-2 text-center text-sm font-semibold border-r border-slate-200/70 dark:border-slate-700/60 last:border-r-0"
            [ngClass]="selectedDay() === d.day ? 'bg-emerald-600 text-white' : 'bg-slate-50 dark:bg-slate-900/40 text-slate-700 dark:text-slate-200'"
            *ngFor="let d of days()"
            (click)="selectDay(d.day)"
          >
            <div>{{ d.day }}</div>
            <div class="text-[11px] font-medium opacity-90">{{ d.dow }}</div>
          </button>
        </div>
      </div>

      <div class="mt-4">
        <p-table [value]="items()" styleClass="p-datatable-sm" dataKey="id" [(selection)]="selectedRows">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 3rem"></th>
              <th style="width: 16%">Customer</th>
              <th style="width: 10%">Task</th>
              <th style="width: 18%">Instructions</th>
              <th style="width: 14%">Scheduled by</th>
              <th style="width: 14%">Hrs. Spent (in Mins)</th>
              <th style="width: 12%">Remark</th>
              <th style="width: 10%">Action</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row>
            <tr>
              <td>
                <p-checkbox [binary]="true" [ngModel]="selectedIds.has(row.id)" (onChange)="toggleRow(row.id, $event.checked)"></p-checkbox>
              </td>
              <td class="text-sm text-slate-900 dark:text-slate-100 truncate">{{ row.customer }}</td>
              <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.task }}</td>
              <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.instructions }}</td>
              <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.scheduledBy }}</td>
              <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.minutesSpent }}</td>
              <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.remark }}</td>
              <td class="text-right">
                <div class="app-row-actions">
                  <button pButton type="button" class="app-action-icon app-action-icon--edit" icon="pi pi-pencil" title="Edit" (click)="noop()"></button>
                  <button pButton type="button" class="app-action-icon app-action-icon--delete" icon="pi pi-trash" title="Delete" (click)="noop()"></button>
                </div>
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="8">
                <div class="py-6 text-sm text-slate-500 dark:text-slate-400">No Data Found!!</div>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>

    <app-taskboard-learn-dialog [(visible)]="learnVisible"></app-taskboard-learn-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MySchedulePageComponent {
  readonly router = inject(Router)

  makeDefault = false
  learnVisible = false

  month = new Date().getMonth() + 1
  year = new Date().getFullYear()

  readonly days = signal<Array<{ day: number; dow: string }>>([])
  readonly selectedDay = signal<number | null>(null)
  readonly items = signal<Row[]>([])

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

  readonly selectedIds = new Set<string>()
  selectedRows: any[] = []

  constructor() {
    this.buildDays()
  }

  yearOptions() {
    const y = new Date().getFullYear()
    const out = []
    for (let i = y - 3; i <= y + 1; i += 1) out.push({ label: String(i), value: i })
    return out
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
    this.selectDay(out[0]?.day ?? null)
  }

  selectDay(day: number | null) {
    this.selectedDay.set(day)
    this.items.set([])
    this.selectedIds.clear()
  }

  toggleRow(id: string, checked: boolean) {
    if (checked) this.selectedIds.add(id)
    else this.selectedIds.delete(id)
  }

  noop() {}
}
