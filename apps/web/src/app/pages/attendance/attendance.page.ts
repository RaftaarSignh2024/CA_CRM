import { DatePipe, NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, computed, inject, signal, DestroyRef } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'

type AttendanceRow = {
  id?: string
  userId?: string
  userName?: string
  date: string
  status?: string
  inTime?: string | null
  outTime?: string | null
  checkInAt?: string | null
  checkOutAt?: string | null
  workedHrs?: string | null
  minutes?: number | null
}

@Component({
  selector: 'app-attendance-page',
  standalone: true,
  imports: [NgIf, NgFor, DatePipe, FormsModule],
  styles: [`
    .page-hdr { display:flex; align-items:center; justify-content:space-between; margin-bottom:0.85rem; }
    .page-title { font-size:1.25rem; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:0.5rem; }
    .btn-learn { padding:0 1rem; height:2.2rem; border-radius:0.5rem; background:#ef4444; border:0; color:white; font-size:0.8rem; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:0.4rem; }
    /* Date row */
    .date-row { display:flex; align-items:center; justify-content:space-between; margin-bottom:0.75rem; }
    .date-lbl { font-size:0.82rem; font-weight:700; color:#374151; display:flex; align-items:center; gap:0.4rem; }
    .date-lbl input[type=date] { border:1px solid #e2e8f0; border-radius:0.4rem; padding:0.2rem 0.45rem; font-size:0.8rem; color:#374151; }
    .date-actions { display:flex; align-items:center; gap:1rem; }
    .link-btn { background:none; border:none; cursor:pointer; font-size:0.8rem; color:#0ea5e9; font-weight:600; display:flex; align-items:center; gap:0.3rem; text-decoration:none; }
    .link-btn:hover { color:#0284c7; }
    /* Info box */
    .info-box { border-left:4px solid #38bdf8; background:#f0f9ff; border-radius:0 0.45rem 0.45rem 0; padding:0.6rem 0.9rem; margin-bottom:1rem; font-size:0.8rem; color:#0369a1; line-height:1.55; }
    .info-box strong { color:#0284c7; }
    /* Filter row */
    .filter-row { display:flex; justify-content:flex-end; margin-bottom:0.6rem; }
    .scope-sel { border:1px solid #e2e8f0; border-radius:0.45rem; padding:0.3rem 0.65rem; font-size:0.8rem; color:#374151; background:white; }
    /* Table */
    .att-table { width:100%; border-collapse:collapse; font-size:0.8rem; }
    .att-table th { background:#f1f5f9; border:1px solid #e2e8f0; padding:0.55rem 1rem; color:#475569; font-weight:700; text-align:center; }
    .att-table th.name-col { text-align:left; width:220px; }
    .att-table td { border:1px solid #e2e8f0; padding:0.45rem 1rem; color:#374151; vertical-align:middle; }
    .att-table td.name-col { font-weight:600; color:#0f172a; }
    .att-table td.time-col { text-align:center; }
    .att-table td.hrs-col { text-align:center; font-weight:700; color:#059669; }
    .att-table tr:hover td { background:#f8fafc; }
    .time-inp { border:1px solid #e2e8f0; border-radius:0.35rem; padding:0.25rem 0.4rem; font-size:0.78rem; width:90px; text-align:center; color:#374151; }
    .empty-msg { text-align:center; padding:2.5rem; color:#94a3b8; font-size:0.85rem; }
    /* FAB */
    .fab { position:fixed; right:2rem; bottom:2rem; width:2.75rem; height:2.75rem; border-radius:50%; background:#16a34a; border:0; color:white; font-size:1.2rem; cursor:pointer; box-shadow:0 4px 14px rgba(22,163,74,0.35); display:grid; place-items:center; z-index:50; }
    /* Status badge */
    .badge { display:inline-block; padding:0.15rem 0.5rem; border-radius:9999px; font-size:0.68rem; font-weight:700; }
    .badge.present { background:#d1fae5; color:#065f46; }
    .badge.absent  { background:#fee2e2; color:#991b1b; }
    .badge.half    { background:#fef3c7; color:#92400e; }
  `],
  template: `
    <!-- Header -->
    <div class="page-hdr">
      <div>
        <div style="font-size:0.73rem;color:#64748b;margin-bottom:0.18rem">
          <span style="color:#0ea5e9;cursor:pointer">Dashboard</span> » Attendance
        </div>
        <div class="page-title">
          <span class="pi pi-calendar" style="color:#0ea5e9;font-size:1.1rem"></span> Attendance
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:0.75rem">
        <label style="display:flex;align-items:center;gap:0.4rem;font-size:0.78rem;color:#475569;cursor:pointer">
          <input type="checkbox" [(ngModel)]="makeDefault" /> Make this page default
        </label>
        <button class="btn-learn" type="button">
          <span class="pi pi-graduation-cap"></span> Learn
        </button>
      </div>
    </div>

    <!-- Date row -->
    <div class="date-row">
      <div class="date-lbl">
        DATE :
        <input type="date" [(ngModel)]="selectedDate" (change)="load()" />
      </div>
      <div class="date-actions">
        <button class="link-btn" type="button" (click)="fullReport()">
          <span class="pi pi-file-pdf"></span> Full report
        </button>
        <button class="link-btn" type="button" (click)="load()">
          <span class="pi pi-refresh"></span> Refresh
        </button>
      </div>
    </div>

    <!-- Info box -->
    <div class="info-box">
      Time format for ERPCA attendance is 24 HRS clock. For ex. if out-time is 06:00:00 pm (evening), then you should enter out time as <strong>18:00:00</strong>. Same applies to in-time as well.
    </div>

    <!-- Scope filter -->
    <div class="filter-row">
      <select class="scope-sel" [(ngModel)]="scope" (change)="load()">
        <option value="team">Only My Team Member</option>
        <option value="all">All Members</option>
        <option value="me">Only Me</option>
      </select>
    </div>

    <!-- Table -->
    <div style="overflow-x:auto">
      <table class="att-table">
        <thead>
          <tr>
            <th class="name-col"></th>
            <th style="color:#0ea5e9">In-time</th>
            <th style="color:#0ea5e9">Out-time</th>
            <th style="color:#0ea5e9">Worked Hrs.</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let row of rows()">
            <td class="name-col">
              <div style="display:flex;align-items:center;gap:0.5rem">
                <div style="width:1.9rem;height:1.9rem;border-radius:50%;background:#e2e8f0;display:grid;place-items:center;font-size:0.75rem;font-weight:700;color:#475569;flex-shrink:0">
                  {{ (row.userName || '?').charAt(0).toUpperCase() }}
                </div>
                <span>{{ row.userName || '—' }}</span>
              </div>
            </td>
            <td class="time-col">
              <input class="time-inp" type="time" [ngModel]="row.inTime || row.checkInAt || ''" (ngModelChange)="updateTime(row, 'in', $event)" />
            </td>
            <td class="time-col">
              <input class="time-inp" type="time" [ngModel]="row.outTime || row.checkOutAt || ''" (ngModelChange)="updateTime(row, 'out', $event)" />
            </td>
            <td class="hrs-col">
              {{ calcHrs(row) }}
            </td>
          </tr>
          <tr *ngIf="rows().length === 0">
            <td colspan="4" class="empty-msg">
              <span class="pi pi-users" style="font-size:1.5rem;display:block;margin-bottom:0.4rem"></span>
              No attendance records for this date.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Summary bar (if data present) -->
    <div *ngIf="rows().length > 0" style="display:flex;gap:1.5rem;margin-top:0.75rem;padding:0.6rem 0.85rem;background:#f8fafc;border:1px solid #e2e8f0;border-radius:0.5rem;font-size:0.78rem;color:#475569">
      <span><b style="color:#059669">{{ presentCount() }}</b> Present</span>
      <span><b style="color:#dc2626">{{ absentCount() }}</b> Absent</span>
      <span><b style="color:#0ea5e9">{{ rows().length }}</b> Total</span>
    </div>

    <!-- FAB -->
    <button class="fab" type="button" (click)="openAdd()" title="Add Attendance">
      <span class="pi pi-plus"></span>
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttendancePageComponent {
  private readonly http = inject(HttpClient)
  private readonly destroyRef = inject(DestroyRef)

  makeDefault = false
  scope = 'team'
  selectedDate = new Date().toISOString().slice(0, 10)

  readonly rows    = signal<(AttendanceRow & { _inEdit?: string; _outEdit?: string })[]>([])
  readonly loading = signal(false)

  readonly presentCount = computed(() => this.rows().filter(r => r.inTime || r.checkInAt).length)
  readonly absentCount  = computed(() => this.rows().filter(r => !r.inTime && !r.checkInAt).length)

  constructor() { this.load() }

  load() {
    this.loading.set(true)
    this.http.get<{ items?: AttendanceRow[] } | AttendanceRow[]>(
      '/api/v1/attendance/team',
      { params: { date: this.selectedDate, scope: this.scope } }
    ).pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe({
      next: (res: any) => {
        const items = Array.isArray(res) ? res : (res?.items ?? [])
        this.rows.set(items)
        this.loading.set(false)
      },
      error: () => {
        // If team endpoint doesn't exist yet, load own record
        this.http.get<AttendanceRow>('/api/v1/attendance/my').pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({ next: r => { this.rows.set(r ? [r] : []); this.loading.set(false) }, error: () => this.loading.set(false) })
      }
    })
  }

  updateTime(row: AttendanceRow, type: 'in' | 'out', val: string) {
    if (!row.id) return
    const body = type === 'in' ? { inTime: val } : { outTime: val }
    this.http.patch(`/api/v1/attendance/${row.id}`, body).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => this.load() })
  }

  calcHrs(row: AttendanceRow): string {
    if (row.workedHrs) return row.workedHrs
    const inT  = row.inTime  || row.checkInAt
    const outT = row.outTime || row.checkOutAt
    if (!inT || !outT) return '—'
    try {
      const [ih, im] = inT.replace(/[T ]/,' ').split(' ').pop()!.split(':').map(Number)
      const [oh, om] = outT.replace(/[T ]/,' ').split(' ').pop()!.split(':').map(Number)
      const mins = (oh * 60 + om) - (ih * 60 + im)
      if (mins <= 0) return '—'
      return `${Math.floor(mins / 60)}h ${mins % 60}m`
    } catch { return '—' }
  }

  fullReport() { window.print() }
  openAdd()    { /* open add attendance dialog */ }

  // backward compat
  checkIn()  { this.http.post('/api/v1/attendance/check-in',  {}).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load()) }
  checkOut() { this.http.post('/api/v1/attendance/check-out', {}).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load()) }
  reload()   { this.load() }
  readonly row = computed(() => this.rows()[0] ?? null)
}
