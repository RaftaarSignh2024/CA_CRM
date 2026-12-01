import { DatePipe, NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'

type InwardRow = {
  id: string
  inwardNo: string
  inwardTitle: string
  inwardType: string
  inwardFor: string
  description: string
  through: string
  createdAt: string
  client: { id: string; legalName: string } | null
}

@Component({
  selector: 'app-inward-register-page',
  standalone: true,
  imports: [NgIf, NgFor, DatePipe, FormsModule, ButtonModule, DropdownModule, InputTextModule],
  styles: [`
    .page-hdr { display:flex; align-items:center; justify-content:space-between; margin-bottom:0.9rem; }
    .page-title { font-size:1.3rem; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:0.4rem; }
    .hdr-actions { display:flex; align-items:center; gap:0.6rem; }
    .btn-new { padding:0 1rem; height:2.2rem; border-radius:0.5rem; background:#0ea5e9; border:0; color:white; font-size:0.8rem; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:0.4rem; }
    
    .filter-bar { display:flex; align-items:center; gap:0.65rem; flex-wrap:wrap; margin-bottom:0.85rem; }
    .date-inp { border:1px solid #d1d5db; border-radius:0.4rem; padding:0.3rem 0.55rem; font-size:0.8rem; color:#374151; width:120px; }
    .btn-search { padding:0 0.9rem; height:2.1rem; border-radius:0.4rem; background:#0ea5e9; border:0; color:white; font-size:0.8rem; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:0.35rem; }

    .tbl-bar { display:flex; align-items:center; justify-content:space-between; margin-bottom:0.5rem; font-size:0.8rem; color:#374151; }
    .search-inp { border:1px solid #e2e8f0; border-radius:0.45rem; padding:0.3rem 0.6rem; font-size:0.8rem; width:180px; }
    .reg-table { width:100%; border-collapse:collapse; font-size:0.78rem; }
    .reg-table th { background:#f8fafc; border:1px solid #e2e8f0; padding:0.5rem 0.55rem; text-align:left; font-weight:700; color:#374151; }
    .reg-table td { border:1px solid #e2e8f0; padding:0.42rem 0.55rem; color:#475569; }
    .reg-table tr:hover td { background:#f8fafc; }
    .empty-msg { text-align:center; padding:2.5rem; color:#94a3b8; font-size:0.85rem; }

    .pag-bar { display:flex; align-items:center; justify-content:space-between; margin-top:0.6rem; font-size:0.78rem; color:#64748b; }
    .pag-btns { display:flex; gap:0.4rem; }
    .pag-btn { padding:0.3rem 0.75rem; border:1px solid #e2e8f0; border-radius:0.4rem; background:white; font-size:0.78rem; cursor:pointer; color:#374151; }
    .pag-btn:disabled { opacity:0.4; cursor:not-allowed; }
  `],
  template: `
    <div class="page-hdr">
      <div>
        <div style="font-size:0.73rem;color:#64748b;margin-bottom:0.2rem">Inwards</div>
        <div class="page-title"><span class="pi pi-inbox" style="color:#0ea5e9"></span> Inward Register</div>
      </div>
      <div class="hdr-actions">
        <button class="btn-new" type="button" (click)="router.navigateByUrl('/app/new-inward')">
          <span class="pi pi-plus"></span> New Inward
        </button>
      </div>
    </div>

    <div class="filter-bar">
      <input class="date-inp" type="date" [(ngModel)]="periodFrom" />
      <input class="date-inp" type="date" [(ngModel)]="periodTo" />
      <button class="btn-search" type="button" (click)="load()">
        <span class="pi pi-search"></span> Search
      </button>
    </div>

    <div class="tbl-bar">
      <div>Show
        <select [(ngModel)]="pageSize" style="border:1px solid #e2e8f0;border-radius:0.4rem;padding:0.2rem 0.4rem">
          <option [value]="50">50</option>
          <option [value]="100">100</option>
        </select> entries
      </div>
      <div>Search: <input class="search-inp" [(ngModel)]="searchQ" /></div>
    </div>

    <div style="overflow-x:auto">
      <table class="reg-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Inward No.</th>
            <th>Date</th>
            <th>Customer</th>
            <th>Title</th>
            <th>Type</th>
            <th>Through</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let row of visibleRows(); let i = index">
            <td>{{ (page-1)*pageSize + i + 1 }}</td>
            <td style="font-weight:600;color:#0ea5e9">{{ row.inwardNo || ('INW-' + row.id.slice(0,6).toUpperCase()) }}</td>
            <td>{{ row.createdAt | date:'dd-MMM-yyyy' }}</td>
            <td>{{ row.client?.legalName || '—' }}</td>
            <td>{{ row.inwardTitle }}</td>
            <td>{{ row.inwardType }}</td>
            <td>{{ row.through }}</td>
          </tr>
          <tr *ngIf="visibleRows().length===0">
            <td colspan="7" class="empty-msg">No Inwards Found</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="pag-bar">
      <div>Showing {{ showFrom() }} to {{ showTo() }} of {{ filteredRows().length }} entries</div>
      <div class="pag-btns">
        <button class="pag-btn" [disabled]="page===1" (click)="page=page-1">Previous</button>
        <button class="pag-btn" [disabled]="showTo()>=filteredRows().length" (click)="page=page+1">Next</button>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InwardRegisterPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)

  searchQ = ''
  page = 1
  pageSize = 50
  periodFrom = ''
  periodTo = ''

  readonly items = signal<InwardRow[]>([])
  readonly loading = signal(false)

  readonly filteredRows = computed(() => {
    const q = this.searchQ.toLowerCase()
    if (!q) return this.items()
    return this.items().filter(r => 
      r.inwardTitle.toLowerCase().includes(q) || 
      r.inwardNo?.toLowerCase().includes(q) || 
      r.client?.legalName?.toLowerCase().includes(q)
    )
  })

  readonly visibleRows = computed(() => {
    const s = (this.page - 1) * this.pageSize
    return this.filteredRows().slice(s, s + this.pageSize)
  })

  showFrom() { return this.filteredRows().length === 0 ? 0 : (this.page - 1) * this.pageSize + 1 }
  showTo() { return Math.min(this.page * this.pageSize, this.filteredRows().length) }

  constructor() {
    this.load()
  }

  load() {
    this.loading.set(true)
    this.http.get<{ items: InwardRow[] }>('/api/v1/inwards', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: r => { this.items.set(r.items ?? []); this.loading.set(false) },
        error: () => this.loading.set(false)
      })
  }
}
