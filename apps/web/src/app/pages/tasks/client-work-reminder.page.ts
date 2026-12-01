import { NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'

type ClientPick = { id: string; legalName: string }
type WorkCategoryPick = { id: string; name: string }

@Component({
  selector: 'app-client-work-reminder-page',
  standalone: true,
  imports: [NgIf, FormsModule, ButtonModule, DropdownModule, InputTextModule],
  styles: [`
    .page-hdr {
      display: flex; align-items: flex-start; justify-content: space-between;
      margin-bottom: 1.5rem;
    }
    .page-title {
      font-size: 1.4rem; font-weight: 700; color: #1e293b;
      display: flex; align-items: center; gap: 0.5rem;
    }
    .breadcrumb { font-size: 0.75rem; color: #0ea5e9; margin-bottom: 0.25rem; }
    .breadcrumb span { color: #64748b; }
    .hdr-right { display: flex; flex-direction: column; align-items: flex-end; gap: 0.5rem; }
    .default-chk { display: flex; align-items: center; gap: 0.4rem; font-size: 0.75rem; color: #64748b; cursor: pointer; }
    .hdr-actions { display: flex; gap: 0.5rem; }

    .btn-secondary {
      padding: 0 1rem; height: 2.1rem; border-radius: 0.35rem;
      background: white; border: 1px solid #cbd5e1; color: #374151;
      font-size: 0.8rem; font-weight: 600; cursor: pointer;
      display: flex; align-items: center; gap: 0.4rem;
      transition: all 0.15s;
    }
    .btn-secondary:hover { background: #f1f5f9; }
    .btn-learn {
      padding: 0 1rem; height: 2.1rem; border-radius: 0.35rem;
      background: #ef4444; border: 0; color: white;
      font-size: 0.8rem; font-weight: 600; cursor: pointer;
      display: flex; align-items: center; gap: 0.4rem;
      transition: all 0.15s;
    }
    .btn-learn:hover { background: #dc2626; }

    /* Reminder Form Card */
    .form-card {
      max-width: 600px;
      margin: 0 auto;
      background: #f8f9fa;
      border: 1px solid #dee2e6;
      border-radius: 0.4rem;
      overflow: hidden;
    }
    .form-card-title {
      text-align: center;
      padding: 0.75rem;
      font-size: 0.95rem;
      font-weight: 600;
      color: #374151;
      background: #f1f3f5;
      border-bottom: 1px solid #dee2e6;
    }
    .form-card-body { padding: 0; }

    .form-row {
      display: grid;
      grid-template-columns: 150px 1fr;
      align-items: center;
      border-bottom: 1px solid #dee2e6;
    }
    .form-row:last-of-type { border-bottom: 0; }
    .form-row-label {
      padding: 0.7rem 1rem;
      text-align: right;
      font-size: 0.82rem;
      font-weight: 600;
      color: #374151;
      border-right: 1px solid #dee2e6;
      background: #f8f9fa;
    }
    .req { color: #ef4444; margin-left: 1px; }
    .form-row-input {
      padding: 0.5rem 0.75rem;
      background: white;
    }
    .form-row-input ::ng-deep .p-dropdown { width: 100%; }
    .form-row-input ::ng-deep input.p-inputtext { width: 100%; }
    textarea.reminder-note {
      width: 100%;
      min-height: 90px;
      border: 1px solid #ced4da;
      border-radius: 0.25rem;
      padding: 0.5rem 0.75rem;
      font-size: 0.82rem;
      color: #374151;
      resize: vertical;
      outline: none;
      font-family: inherit;
    }
    textarea.reminder-note:focus { border-color: #0ea5e9; }

    .form-footer {
      padding: 0.75rem;
      text-align: center;
      background: #f8f9fa;
      border-top: 1px solid #dee2e6;
    }
    .btn-save {
      padding: 0.35rem 1.5rem;
      border-radius: 0.25rem;
      background: white;
      border: 1px solid #0ea5e9;
      color: #0ea5e9;
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s;
    }
    .btn-save:hover { background: #eff9ff; }
    .btn-save:disabled { opacity: 0.5; cursor: not-allowed; }

    .err-msg { color: #dc2626; font-size: 0.8rem; margin-top: 0.75rem; text-align: center; }
  `],
  template: `
    <!-- Header -->
    <div class="page-hdr">
      <div>
        <div class="breadcrumb">Task <span>» Add Client Work Reminder</span></div>
        <div class="page-title">
          <span class="pi pi-server" style="font-size:1.1rem;color:#1e293b"></span>
          Add Client Work Reminder
        </div>
      </div>
      <div class="hdr-right">
        <label class="default-chk">
          <input type="checkbox" [(ngModel)]="makeDefault" /> Make this page default
        </label>
        <div class="hdr-actions">
          <button class="btn-secondary" type="button" (click)="router.navigateByUrl('/app/tasks')">
            <span class="pi pi-bell"></span> Client Work Reminder
          </button>
          <button class="btn-secondary" type="button">
            <span class="pi pi-id-card"></span> Use DSC
          </button>
          <button class="btn-learn" type="button">
            <span class="pi pi-book"></span> Learn
          </button>
        </div>
      </div>
    </div>

    <!-- Reminder Form -->
    <div class="form-card">
      <div class="form-card-title">Reminder form</div>
      <div class="form-card-body">

        <!-- Client Name -->
        <div class="form-row">
          <div class="form-row-label">Client Name<span class="req">*</span></div>
          <div class="form-row-input">
            <p-dropdown
              [options]="clientOptions()"
              [(ngModel)]="clientId"
              optionLabel="label"
              optionValue="value"
              placeholder="Choose client"
              [filter]="true"
              [showClear]="true"
              appendTo="body"
            ></p-dropdown>
          </div>
        </div>

        <!-- Workcategory -->
        <div class="form-row">
          <div class="form-row-label">Workcategory<span class="req">*</span></div>
          <div class="form-row-input">
            <p-dropdown
              [options]="workCategoryOptions()"
              [(ngModel)]="workCategoryId"
              optionLabel="label"
              optionValue="value"
              placeholder="Choose workcategory"
              [filter]="true"
              [showClear]="true"
              appendTo="body"
            ></p-dropdown>
          </div>
        </div>

        <!-- Reminder Note -->
        <div class="form-row" style="align-items:start">
          <div class="form-row-label" style="padding-top:0.75rem">Reminder Note<span class="req">*</span></div>
          <div class="form-row-input">
            <textarea class="reminder-note" [(ngModel)]="reminderNote" placeholder="Reminder Note"></textarea>
          </div>
        </div>

        <!-- Status -->
        <div class="form-row">
          <div class="form-row-label">Status<span class="req">*</span></div>
          <div class="form-row-input">
            <p-dropdown
              [options]="statusOptions"
              [(ngModel)]="status"
              optionLabel="label"
              optionValue="value"
              [showClear]="true"
              appendTo="body"
            ></p-dropdown>
          </div>
        </div>

      </div>

      <div class="form-footer">
        <button class="btn-save" type="button" (click)="save()" [disabled]="saving()">
          {{ saving() ? 'Saving...' : 'Save' }}
        </button>
        <div *ngIf="error()" class="err-msg">{{ error() }}</div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientWorkReminderPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  makeDefault = false
  clientId: string | null = null
  workCategoryId: string | null = null
  reminderNote = ''
  status = 'OPEN'

  readonly clients = signal<ClientPick[]>([])
  readonly workCategories = signal<WorkCategoryPick[]>([])
  readonly saving = signal(false)
  readonly error = signal<string | null>(null)

  readonly statusOptions = [
    { label: 'OPEN', value: 'OPEN' },
    { label: 'CLOSED', value: 'CLOSED' },
    { label: 'IN PROGRESS', value: 'IN_PROGRESS' },
  ]

  clientOptions() {
    return this.clients().map((c) => ({ label: c.legalName, value: c.id }))
  }

  workCategoryOptions() {
    return this.workCategories().map((w) => ({ label: w.name, value: w.id }))
  }

  constructor() {
    this.http
      .get<{ items: ClientPick[] }>('/api/v1/clients', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.clients.set(res.items ?? []))

    this.http
      .get<{ items: WorkCategoryPick[] }>('/api/v1/setup/work-categories', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.workCategories.set(res.items ?? []))
  }

  save() {
    this.error.set(null)
    if (!this.clientId || !this.workCategoryId || !this.reminderNote.trim()) {
      this.error.set('Please fill all required fields marked with *')
      return
    }

    this.saving.set(true)
    this.http
      .post('/api/v1/tasks/client-work-reminders', {
        clientId: this.clientId,
        workCategoryId: this.workCategoryId,
        reminderNote: this.reminderNote.trim(),
        status: this.status,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.router.navigateByUrl('/app/tasks'),
        error: (err) => {
          this.error.set(err?.error?.message ?? 'Failed to save reminder')
          this.saving.set(false)
        },
      })
  }
}
