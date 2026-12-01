import { DatePipe, NgFor } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { InputTextModule } from 'primeng/inputtext'
import { TabViewModule } from 'primeng/tabview'
import { TableModule } from 'primeng/table'
import { TagModule } from 'primeng/tag'

type DaySheetEntry = {
  id: string
  date: string
  type: string
  minutes?: number | null
  billable: boolean
  note?: string | null
  client?: { id: string; legalName: string } | null
  task?: { id: string; title: string; status: string } | null
}

const tabs = [
  { label: 'My daysheet', type: 'MY_DAY' },
  { label: 'Ad-hoc daysheet', type: 'ADHOC' },
  { label: 'My break', type: 'BREAK' },
  { label: 'Non billable task', type: 'NON_BILLABLE' },
  { label: 'Billable task', type: 'BILLABLE' },
] as const

type DaySheetType = (typeof tabs)[number]['type']

@Component({
  selector: 'app-daysheet-page',
  standalone: true,
  imports: [NgFor, DatePipe, FormsModule, ButtonModule, InputTextModule, TabViewModule, TableModule, TagModule],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">Productivity</div>
          <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Daysheet</div>
        </div>

        <div class="flex items-center gap-2">
          <input pInputText type="date" [(ngModel)]="date" class="w-[160px]" />
          <button pButton type="button" class="p-button-sm p-button-text" icon="pi pi-refresh" (click)="reload()"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 grid grid-cols-12 gap-4">
      <div class="col-span-4 app-card px-4 py-3">
        <div class="app-title">Quick entry</div>
        <div class="mt-3 space-y-2">
          <div>
            <div class="text-xs text-slate-500 dark:text-slate-400">Minutes</div>
            <input pInputText class="w-full mt-1" type="number" min="1" [(ngModel)]="minutes" />
          </div>
          <div>
            <div class="text-xs text-slate-500 dark:text-slate-400">Note</div>
            <input pInputText class="w-full mt-1" [(ngModel)]="note" />
          </div>
          <button pButton type="button" class="w-full p-button-sm" label="Add to active tab" (click)="create()"></button>
        </div>
      </div>

      <div class="col-span-8 app-card px-3 py-2">
        <p-tabView [(activeIndex)]="activeIndex" (onChange)="onTabChange($event.index)">
          <p-tabPanel *ngFor="let t of tabDefs; let idx = index" [header]="t.label">
            <p-table [value]="items()" [loading]="loading()" styleClass="p-datatable-sm" dataKey="id">
              <ng-template pTemplate="header">
                <tr>
                  <th style="width: 18%">Date</th>
                  <th style="width: 18%">Minutes</th>
                  <th style="width: 14%">Billable</th>
                  <th style="width: 50%">Note</th>
                </tr>
              </ng-template>
              <ng-template pTemplate="body" let-row>
                <tr>
                  <td class="app-mono text-xs text-slate-500 dark:text-slate-400">{{ row.date | date: 'dd-MMM' }}</td>
                  <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.minutes ?? '—' }}</td>
                  <td>
                    <p-tag [value]="row.billable ? 'Yes' : 'No'" [severity]="row.billable ? 'success' : 'info'"></p-tag>
                  </td>
                  <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.note || '—' }}</td>
                </tr>
              </ng-template>
            </p-table>
          </p-tabPanel>
        </p-tabView>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DaySheetPageComponent {
  private readonly http = inject(HttpClient)

  readonly tabDefs = tabs
  activeIndex = 0
  activeType: DaySheetType = tabs[0].type

  date = new Date().toISOString().slice(0, 10)
  minutes: number | null = null
  note = ''

  readonly loading = signal(false)
  readonly items = signal<DaySheetEntry[]>([])

  constructor() {
    this.reload()
  }

  onTabChange(index: number) {
    this.activeIndex = index
    this.activeType = (this.tabDefs[index]?.type ?? 'MY_DAY') as DaySheetType
    this.reload()
  }

  reload() {
    this.loading.set(true)
    this.http
      .get<DaySheetEntry[]>('/api/v1/daysheet/my', { params: { date: this.date, type: this.activeType } })
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (res) => {
          this.items.set(res)
          this.loading.set(false)
        },
        error: () => this.loading.set(false),
      })
  }

  create() {
    if (!this.minutes || this.minutes < 1) return
    this.http
      .post('/api/v1/daysheet', {
        date: this.date,
        type: this.activeType,
        minutes: this.minutes,
        note: this.note || undefined,
        billable: this.activeType === 'BILLABLE',
      })
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.minutes = null
        this.note = ''
        this.reload()
      })
  }
}
