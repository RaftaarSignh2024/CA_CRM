import { NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { InputTextarea } from 'primeng/inputtextarea'
import { RadioButton } from 'primeng/radiobutton'
import { CheckboxModule } from 'primeng/checkbox'
import { CalendarModule } from 'primeng/calendar'
import { DialogModule } from 'primeng/dialog'

type ClientPick = { id: string; legalName: string }
type ServicePick = { id: string; code: string; name: string }
type UserPick = { id: string; name: string; email: string; designation?: string | null }
type CompanyPick = { id: string; name: string }

function toMinutes(input: string) {
  const v = Number(input)
  if (!Number.isFinite(v) || v < 0) return null
  return Math.round(v * 60)
}

@Component({
  selector: 'app-task-create-page',
  standalone: true,
  imports: [NgIf, FormsModule, ButtonModule, DropdownModule, InputTextModule, InputTextarea, RadioButton, CheckboxModule, CalendarModule, DialogModule],
  styles: [`
    .create-task-container {
      max-width: 1200px;
      margin: 0 auto;
    }
    .form-section {
      background: #ffffff;
      border-radius: 1.25rem;
      padding: 2rem;
      border: 1px solid #e2e8f0;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
    }
    .dark .form-section {
      background: #1e293b;
      border-color: #334155;
    }
    .label-premium {
      display: block;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #64748b;
      margin-bottom: 0.5rem;
    }
    .dark .label-premium {
      color: #94a3b8;
    }
    .input-premium {
      width: 100%;
      height: 2.5rem;
      border-radius: 0.75rem !important;
      border: 1px solid #e2e8f0 !important;
      font-size: 0.875rem !important;
      transition: all 0.2s ease;
    }
    .dark .input-premium {
      background: #0f172a !important;
      border-color: #334155 !important;
      color: #f1f5f9 !important;
    }
    .section-title {
      display: flex;
      items-center: center;
      gap: 0.75rem;
      font-size: 1.125rem;
      font-weight: 700;
      color: #1e293b;
      margin-bottom: 1.5rem;
    }
    .dark .section-title {
      color: #f1f5f9;
    }
    .helper-text {
      font-size: 0.75rem;
      color: #94a3b8;
      margin-top: 0.35rem;
    }
    .required-star {
      color: #ef4444;
      margin-left: 0.15rem;
    }
    .sticky-footer {
      position: sticky;
      bottom: 0;
      background: rgba(255, 255, 255, 0.8);
      backdrop-filter: blur(12px);
      border-top: 1px solid #e2e8f0;
      padding: 1.25rem 2rem;
      z-index: 10;
      margin: 0 -1.5rem -1.5rem -1.5rem;
      border-radius: 0 0 1.25rem 1.25rem;
    }
    .dark .sticky-footer {
      background: rgba(30, 41, 59, 0.8);
      border-color: #334155;
    }
  `],
  template: `
    <div class="create-task-container p-6">
      <!-- Breadcrumb / Header -->
      <div class="flex items-center justify-between mb-8">
        <div>
          <div class="text-sm text-slate-500 font-medium mb-1">Tasks / Create Task</div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
            Create New Task
            <span class="px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-xs font-bold border border-blue-100 dark:border-blue-800">
              FY {{ sessionYear }}
            </span>
          </h1>
        </div>
        <button pButton icon="pi pi-graduation-cap" label="Learn" class="p-button-outlined p-button-danger p-button-sm rounded-lg" (click)="noop()"></button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <!-- Left Side: Core Info -->
        <div class="lg:col-span-7 space-y-8">
          <div class="form-section">
            <h2 class="section-title">
              <i class="pi pi-info-circle text-blue-500"></i>
              Task Information
            </h2>
            
            <div class="space-y-6">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label class="label-premium">Customer <span class="required-star">*</span></label>
                  <p-dropdown
                    styleClass="w-full input-premium"
                    [options]="clients()"
                    [(ngModel)]="clientId"
                    optionLabel="legalName"
                    optionValue="id"
                    placeholder="Search Client"
                    [filter]="true"
                    filterBy="legalName"
                    appendTo="body"
                  ></p-dropdown>
                </div>
                <div>
                  <label class="label-premium">Work Category</label>
                  <p-dropdown
                    styleClass="w-full input-premium"
                    [options]="services()"
                    [(ngModel)]="serviceId"
                    optionLabel="name"
                    optionValue="id"
                    placeholder="Select Category"
                    [filter]="true"
                    filterBy="name"
                    appendTo="body"
                  ></p-dropdown>
                </div>
              </div>

              <div>
                <label class="label-premium">Task Title <span class="required-star">*</span></label>
                <input pInputText class="w-full input-premium" [(ngModel)]="title" placeholder="e.g. GST Monthly Return - May 2024" />
              </div>

              <div class="p-6 rounded-2xl bg-slate-50/50 dark:bg-slate-900/30 border border-slate-100 dark:border-slate-800 shadow-sm">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                  <div class="flex flex-col gap-1.5">
                    <label class="label-premium flex items-center gap-1.5 mb-0">
                      <i class="pi pi-briefcase text-[10px] text-blue-500"></i>
                      Work Period
                    </label>
                    <p-dropdown
                      styleClass="w-full input-premium"
                      [options]="periodOptions()"
                      [(ngModel)]="periodPick"
                      optionLabel="label"
                      optionValue="value"
                      placeholder="Select Period"
                      appendTo="body"
                    ></p-dropdown>
                  </div>
                  <div class="flex flex-col gap-1.5">
                    <label class="label-premium flex items-center gap-1.5 mb-0">
                      <i class="pi pi-calendar text-[10px] text-emerald-500"></i>
                      Start Date <span class="required-star">*</span>
                    </label>
                    <p-calendar 
                      [(ngModel)]="startDate" 
                      styleClass="w-full" 
                      inputStyleClass="input-premium" 
                      placeholder="dd/mm/yyyy"
                      [showIcon]="false"
                      appendTo="body"
                      dateFormat="dd/mm/yy"
                    ></p-calendar>
                  </div>
                  <div class="flex flex-col gap-1.5">
                    <label class="label-premium flex items-center gap-1.5 mb-0">
                      <i class="pi pi-calendar-plus text-[10px] text-rose-500"></i>
                      End Date <span class="required-star">*</span>
                    </label>
                    <p-calendar 
                      [(ngModel)]="dueDate" 
                      styleClass="w-full" 
                      inputStyleClass="input-premium" 
                      placeholder="dd/mm/yyyy"
                      [showIcon]="false"
                      appendTo="body"
                      dateFormat="dd/mm/yy"
                    ></p-calendar>
                  </div>
                  <div class="flex flex-col gap-1.5">
                    <label class="label-premium flex items-center gap-1.5 mb-0">
                      <i class="pi pi-wallet text-[10px] text-amber-500"></i>
                      Billing Date
                    </label>
                    <p-calendar 
                      [(ngModel)]="billingDate" 
                      styleClass="w-full" 
                      inputStyleClass="input-premium" 
                      placeholder="dd/mm/yyyy"
                      [showIcon]="false"
                      appendTo="body"
                      dateFormat="dd/mm/yy"
                    ></p-calendar>
                  </div>
                </div>
              </div>

              <div>
                <label class="label-premium">Description / Scope of Work</label>
                <textarea pInputTextarea [rows]="4" class="w-full input-premium h-auto py-3" [(ngModel)]="description" placeholder="Describe the task details..."></textarea>
              </div>
            </div>
          </div>

          <div class="form-section">
            <h2 class="section-title">
              <i class="pi pi-wallet text-amber-500"></i>
              Billing Details
            </h2>
            
            <div class="space-y-6">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label class="label-premium">Billing Under</label>
                  <p-dropdown
                    styleClass="w-full input-premium"
                    [options]="companies()"
                    [(ngModel)]="billingCompanyId"
                    optionLabel="name"
                    optionValue="id"
                    placeholder="Select Company"
                    appendTo="body"
                  ></p-dropdown>
                </div>
                <div>
                  <label class="label-premium">Fees / Budget</label>
                  <div class="relative">
                    <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                    <input pInputText class="w-full input-premium pl-8" [(ngModel)]="fees" placeholder="0.00" />
                  </div>
                </div>
              </div>

              <div class="flex items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/30 border border-slate-100 dark:border-slate-800">
                <p-checkbox [(ngModel)]="excludeFromBilling" [binary]="true" inputId="exBill"></p-checkbox>
                <label for="exBill" class="text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">Exclude this task from billing</label>
              </div>
            </div>
          </div>
        </div>

        <!-- Right Side: Meta & Assignment -->
        <div class="lg:col-span-5">
          <div class="form-section sticky top-6">
            <h2 class="section-title">
              <i class="pi pi-users text-emerald-500"></i>
              Assignment & Notifications
            </h2>
            
            <div class="space-y-6 flex-1">
              <div class="flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/30 border border-slate-100 dark:border-slate-800">
                <label class="label-premium mb-0">Assign To <span class="required-star">*</span></label>
                <div class="flex items-center gap-6">
                  <div class="flex items-center gap-2">
                    <p-radioButton name="assignMode" value="INDIVIDUAL" [(ngModel)]="assignMode" inputId="ind"></p-radioButton>
                    <label for="ind" class="text-sm font-medium cursor-pointer">Individual</label>
                  </div>
                  <div class="flex items-center gap-2 opacity-50">
                    <p-radioButton name="assignMode" value="TEAM" [(ngModel)]="assignMode" inputId="team" disabled></p-radioButton>
                    <label for="team" class="text-sm font-medium cursor-pointer">Team</label>
                  </div>
                </div>
              </div>

              <div class="p-6 rounded-2xl bg-slate-50/50 dark:bg-slate-900/30 border border-slate-100 dark:border-slate-800 shadow-sm">
                <div class="space-y-6">
                  <div class="flex flex-col gap-1.5">
                    <label class="label-premium mb-0">Resource / User</label>
                    <p-dropdown
                      styleClass="w-full input-premium"
                      [options]="users()"
                      [(ngModel)]="assigneeId"
                      optionLabel="name"
                      optionValue="id"
                      placeholder="Choose Assignee"
                      [filter]="true"
                      filterBy="name"
                      appendTo="body"
                    >
                      <ng-template let-user pTemplate="item">
                        <div class="flex flex-col">
                          <span class="font-bold text-sm">{{ user.name }}</span>
                          <span class="text-[10px] text-slate-400">{{ user.designation || 'Member' }}</span>
                        </div>
                      </ng-template>
                    </p-dropdown>
                  </div>
                  <div class="flex flex-col gap-1.5">
                    <label class="label-premium mb-0">Reviewer</label>
                    <p-dropdown
                      styleClass="w-full input-premium"
                      [options]="users()"
                      [(ngModel)]="reviewerId"
                      optionLabel="name"
                      optionValue="id"
                      placeholder="Choose Reviewer"
                      [filter]="true"
                      filterBy="name"
                      appendTo="body"
                    ></p-dropdown>
                  </div>
                  <div class="grid grid-cols-2 gap-6">
                    <div class="flex flex-col gap-1.5">
                      <label class="label-premium mb-0">Working Hrs</label>
                      <input pInputText class="w-full input-premium" [(ngModel)]="workingHrs" placeholder="hh.mm" />
                      <div class="text-[10px] italic text-slate-400">Format: hh.mm (e.g. 1.30)</div>
                    </div>
                    <div class="flex flex-col gap-1.5">
                      <label class="label-premium mb-0">Priority Level</label>
                      <p-dropdown
                        styleClass="w-full input-premium"
                        [options]="priorityOptions"
                        [(ngModel)]="priority"
                        optionLabel="label"
                        optionValue="value"
                        placeholder="Select Priority"
                        appendTo="body"
                      ></p-dropdown>
                    </div>
                  </div>
                </div>
              </div>

              <div class="pt-6 border-t border-slate-100 dark:border-slate-800">
                <h3 class="text-sm font-bold text-slate-800 dark:text-white mb-4">Notify (Email)</h3>
                <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
                  <div class="flex items-center gap-2">
                    <p-checkbox [(ngModel)]="notifyResource" [binary]="true" inputId="notRes"></p-checkbox>
                    <label for="notRes" class="text-xs font-medium text-slate-600 dark:text-slate-400 cursor-pointer">Resource / Team Lead</label>
                  </div>
                  <div class="flex items-center gap-2">
                    <p-checkbox [(ngModel)]="notifyManager" [binary]="true" inputId="notMan"></p-checkbox>
                    <label for="notMan" class="text-xs font-medium text-slate-600 dark:text-slate-400 cursor-pointer">Manager</label>
                  </div>
                  <div class="flex items-center gap-2">
                    <p-checkbox [(ngModel)]="notifyPartner" [binary]="true" inputId="notPar"></p-checkbox>
                    <label for="notPar" class="text-xs font-medium text-slate-600 dark:text-slate-400 cursor-pointer">Partner</label>
                  </div>
                  <div class="flex items-center gap-2">
                    <p-checkbox [(ngModel)]="notifyCustomer" [binary]="true" inputId="notCust"></p-checkbox>
                    <label for="notCust" class="text-xs font-medium text-slate-600 dark:text-slate-400 cursor-pointer">Customer</label>
                  </div>
                </div>
              </div>
            </div>

            <!-- Footer Actions inside Right Column Card for balanced look -->
            <div class="sticky-footer mt-8">
              <div *ngIf="error()" class="mb-4 text-xs font-bold text-rose-500 flex items-center gap-2">
                <i class="pi pi-exclamation-circle"></i>
                {{ error() }}
              </div>
              <div class="flex gap-3">
                <button
                  pButton
                  type="button"
                  class="flex-1 p-button-primary rounded-xl py-3 font-bold shadow-lg shadow-blue-500/20"
                  label="Create Task"
                  icon="pi pi-check"
                  [loading]="saving()"
                  (click)="submit(false)"
                ></button>
                <button
                  pButton
                  type="button"
                  class="p-button-outlined p-button-secondary rounded-xl px-6"
                  label="Cancel"
                  (click)="noop()"
                ></button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Success Confirmation Dialog -->
    <p-dialog 
      [(visible)]="showSuccess" 
      [modal]="true" 
      [closable]="false" 
      [draggable]="false" 
      [resizable]="false" 
      [style]="{ width: '400px', borderRadius: '1.5rem' }"
      styleClass="success-dialog"
    >
      <div class="flex flex-col items-center text-center p-4">
        <div class="w-20 h-20 rounded-full bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mb-6">
          <i class="pi pi-check-circle text-4xl text-emerald-500"></i>
        </div>
        <h3 class="text-xl font-bold text-slate-900 dark:text-white mb-2">Task Created!</h3>
        <p class="text-slate-500 dark:text-slate-400 mb-8">The task has been successfully created and added to the board.</p>
        
        <button 
          pButton 
          label="Great, Thanks!" 
          class="w-full p-button-primary rounded-xl py-3 font-bold shadow-lg shadow-blue-500/20"
          (click)="onSuccessConfirm()"
        ></button>
      </div>
    </p-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskCreatePageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  showSuccess = false
  pendingNavigation: (() => void) | null = null
  makeDefault = false

  readonly clients = signal<ClientPick[]>([])
  readonly services = signal<ServicePick[]>([])
  readonly users = signal<UserPick[]>([])
  readonly companies = signal<CompanyPick[]>([])
  readonly periodOptions = signal<Array<{ label: string; value: string | null }>>([{ label: 'Select Tax Period', value: null }])

  clientId: string | null = null
  serviceId: string | null = null
  title = ''
  description = ''
  periodPick: string | null = null
  assignMode: 'INDIVIDUAL' | 'TEAM' = 'INDIVIDUAL'
  assigneeId: string | null = null
  reviewerId: string | null = null
  workingHrs = ''
  startDate = ''
  dueDate = ''
  billingDate = ''
  priority: string | null = null

  // Billing Fields
  billingCompanyId: string | null = null
  fees = ''
  excludeFromBilling = false

  // Notifications
  notifyResource = true
  notifyManager = false
  notifyPartner = true
  notifyCustomer = true

  readonly priorityOptions = [
    { label: 'Urgent 🔥', value: 'URGENT' },
    { label: 'High 🔴', value: 'HIGH' },
    { label: 'Medium 🟡', value: 'MEDIUM' },
    { label: 'Low 🟢', value: 'LOW' },
  ]

  readonly saving = signal(false)
  readonly error = signal<string | null>(null)

  sessionYear = this.loadSession()
  sessionLabel = `Current session ${this.sessionYear}`

  constructor() {
    this.http
      .get<{ items: ClientPick[] }>('/api/v1/clients')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.clients.set(res.items ?? []))

    this.http
      .get<{ items: ServicePick[] }>('/api/v1/catalog/services')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.services.set(res.items ?? []))

    this.http
      .get<{ items: UserPick[] }>('/api/v1/users/pick', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.users.set(res.items ?? []))

    this.http
      .get<{ items: CompanyPick[] }>('/api/v1/billing/companies')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.companies.set(res.items ?? []))

    this.http
      .get<{ items: Array<{ id: string; name: string }> }>('/api/v1/setup/tax-periods')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        const items = (res.items ?? []).map((i) => ({ label: i.name, value: i.name }))
        this.periodOptions.set([{ label: 'Select Tax Period', value: null }, ...items])
      })
  }

  loadSession() {
    return localStorage.getItem('session_year') || new Date().getFullYear().toString()
  }

  noop() {}

  submit(goSchedule: boolean) {
    this.error.set(null)
    if (!this.clientId || !this.title.trim()) {
      this.fail('Customer and Task Title are required')
      return
    }

    const periodLabel = this.periodPick || undefined
    const estimatedMin = this.workingHrs.trim() ? toMinutes(this.workingHrs.trim()) : null
    if (estimatedMin === null && this.workingHrs.trim()) {
      this.fail('Invalid Working Hrs. Format should be hh.mm')
      return
    }

    this.saving.set(true)
    this.http
      .post<any>('/api/v1/tasks', {
        clientId: this.clientId,
        serviceId: this.serviceId || undefined,
        title: this.title.trim(),
        description: this.description.trim() || undefined,
        periodLabel,
        dueDate: this.dueDate ? new Date(this.dueDate).toISOString() : undefined,
        priority: this.priority || undefined,
        assigneeId: this.assigneeId || undefined,
        reviewerId: this.reviewerId || undefined,
        estimatedMin: estimatedMin ?? undefined,
        startDate: this.startDate ? new Date(this.startDate).toISOString() : undefined,
        billingDate: this.billingDate ? new Date(this.billingDate).toISOString() : undefined,
        sessionYear: this.sessionYear,
        billingCompanyId: this.billingCompanyId || undefined,
        fees: this.fees.trim() ? Number(this.fees) : undefined,
        excludeFromBilling: this.excludeFromBilling,
        notifications: {
          resource: this.notifyResource,
          manager: this.notifyManager,
          partner: this.notifyPartner,
          customer: this.notifyCustomer,
        }
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.saving.set(false)
          this.showSuccess = true
          this.pendingNavigation = () => this.router.navigateByUrl('/app/tasks')
        },
        error: (e) => {
          const m = e?.error?.message
          const msg = Array.isArray(m) ? m.join(', ') : typeof m === 'string' ? m : 'Failed to create task'
          this.fail(msg)
          this.saving.set(false)
        },
      })
  }

  onSuccessConfirm() {
    this.showSuccess = false
    if (this.pendingNavigation) {
      this.pendingNavigation()
    }
  }

  private fail(message: string) {
    this.error.set(message)
    const scroller = document.querySelector('main .app-scrollbar-hide') as HTMLElement | null
    if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' })
    else window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}
