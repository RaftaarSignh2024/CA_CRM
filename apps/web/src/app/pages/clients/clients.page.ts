import { DatePipe, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { InputTextModule } from 'primeng/inputtext'
import { TableLazyLoadEvent, TableModule } from 'primeng/table'
import { TagModule } from 'primeng/tag'

type ClientRow = {
  id: string
  legalName: string
  tradeName?: string | null
  pan?: string | null
  gstin?: string | null
  status: string
  updatedAt: string
}

@Component({
  selector: 'app-clients-page',
  standalone: true,
  imports: [NgIf, DatePipe, FormsModule, ButtonModule, InputTextModule, TableModule, TagModule],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">CRM</div>
          <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Clients</div>
        </div>

        <div class="flex items-center gap-2">
          <span class="pi pi-search text-slate-500 dark:text-slate-400"></span>
          <input pInputText type="text" [(ngModel)]="q" placeholder="Search name / PAN / GSTIN" class="w-[320px]" />
          <button pButton type="button" icon="pi pi-refresh" class="p-button-text" (click)="reload()"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-3 py-2">
      <p-table
        [value]="items()"
        [lazy]="true"
        [paginator]="true"
        [rows]="pageSize()"
        [totalRecords]="total()"
        [loading]="loading()"
        [rowsPerPageOptions]="[25, 50, 100]"
        (onLazyLoad)="onLazyLoad($event)"
        dataKey="id"
        styleClass="p-datatable-sm"
      >
        <ng-template pTemplate="header">
          <tr>
            <th style="width: 34%">Client</th>
            <th style="width: 16%">PAN</th>
            <th style="width: 18%">GSTIN</th>
            <th style="width: 12%">Status</th>
            <th style="width: 20%">Updated</th>
          </tr>
        </ng-template>

        <ng-template pTemplate="body" let-row>
          <tr>
            <td>
              <div class="min-w-0">
                <div class="text-sm text-slate-900 dark:text-slate-100 truncate">{{ row.legalName }}</div>
                <div class="text-xs text-slate-500 dark:text-slate-400 truncate" *ngIf="row.tradeName">
                  {{ row.tradeName }}
                </div>
              </div>
            </td>
            <td class="app-mono text-xs text-slate-600 dark:text-slate-300">{{ row.pan || '—' }}</td>
            <td class="app-mono text-xs text-slate-600 dark:text-slate-300">{{ row.gstin || '—' }}</td>
            <td><p-tag [value]="row.status" severity="info"></p-tag></td>
            <td class="app-mono text-xs text-slate-500 dark:text-slate-400">{{ row.updatedAt | date: 'dd-MMM HH:mm' }}</td>
          </tr>
        </ng-template>

        <ng-template pTemplate="emptymessage">
          <tr>
            <td colspan="5">
              <div class="py-10 text-center text-sm text-slate-500 dark:text-slate-400">No clients found.</div>
            </td>
          </tr>
        </ng-template>
      </p-table>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientsPageComponent {
  private readonly http = inject(HttpClient)
  private readonly destroyRef = inject(DestroyRef)

  q = ''
  readonly page = signal(1)
  readonly pageSize = signal(25)
  readonly total = signal(0)
  readonly items = signal<ClientRow[]>([])
  readonly loading = signal(false)

  constructor() {
    this.reload()
  }

  onLazyLoad(event: TableLazyLoadEvent) {
    const first = event.first ?? 0
    const rows = event.rows ?? this.pageSize()
    this.pageSize.set(rows)
    this.page.set(Math.floor(first / rows) + 1)
    this.reload()
  }

  reload() {
    this.loading.set(true)
    this.http
      .get<{ total: number; items: ClientRow[] }>('/api/v1/clients', {
        params: {
          q: this.q || '',
          page: String(this.page()),
          pageSize: String(this.pageSize()),
        },
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.total.set(res.total)
          this.items.set(res.items)
          this.loading.set(false)
        },
        error: () => this.loading.set(false),
      })
  }
}
