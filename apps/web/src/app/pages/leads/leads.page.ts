import { CommonModule } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DialogModule } from 'primeng/dialog'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { TableLazyLoadEvent, TableModule } from 'primeng/table'
import { MenuModule } from 'primeng/menu'
import { TagModule } from 'primeng/tag'
import { AuthStore } from '../../core/auth/auth.store'

type LeadRow = {
  id: string
  name: string
  companyName?: string | null
  email?: string | null
  phone?: string | null
  source?: string | null
  stage: string
  value?: string | null
  nextFollowUpAt?: string | null
  createdAt: string
  createdBy?: { id: string; name: string } | null
  owner?: { id: string; name: string } | null
  service?: { id: string; name: string } | null
  activityCounts?: { task: number; meeting: number; call: number }
}

type LeadLog = {
  id: string
  action: string
  actor?: { name: string } | null
  createdAt: string
  metadata?: any
}

@Component({
  selector: 'app-leads-page',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, DialogModule, DropdownModule, InputTextModule, TableModule, MenuModule, TagModule],
  styles: [`
    .app-leads-tabs {
      background: rgba(241, 245, 249, 0.6);
      padding: 0.35rem;
      border-radius: 0.85rem;
      display: flex;
      gap: 0.25rem;
    }
    .app-leads-tab {
      padding: 0.45rem 1rem;
      border-radius: 0.65rem;
      font-size: 0.78rem;
      font-weight: 600;
      color: #64748b;
      transition: all 0.2s ease;
    }
    .app-leads-tab.is-active {
      background: white;
      color: #0f172a;
      box-shadow: 0 4px 12px -2px rgba(0,0,0,0.08);
    }
    .dark .app-leads-tab.is-active {
      background: #1e293b;
      color: #f1f5f9;
    }

    .lead-name-cell {
      display: flex;
      flex-direction: column;
    }
    .lead-main-name {
      font-weight: 700;
      color: #0f172a;
      font-size: 0.875rem;
    }
    .dark .lead-main-name { color: #f1f5f9; }
    .lead-sub-info {
      font-size: 0.72rem;
      color: #94a3b8;
      margin-top: 0.1rem;
    }

    .activity-btn-group {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.1rem;
    }
    .activity-count-badge {
      font-size: 10px;
      font-weight: 700;
      background: #f1f5f9;
      color: #64748b;
      padding: 1px 4px;
      border-radius: 4px;
      min-width: 14px;
      text-align: center;
    }
    .dark .activity-count-badge { background: #1e293b; color: #94a3b8; }

    .status-badge {
      font-weight: 600 !important;
      text-transform: uppercase !important;
      letter-spacing: 0.04em !important;
      font-size: 10px !important;
      padding: 0.25rem 0.6rem !important;
    }

    ::ng-deep .p-datatable.p-datatable-sm .p-datatable-thead > tr > th {
      background: #f8fafc;
      color: #64748b;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 0.75rem 1rem;
    }
    .dark ::ng-deep .p-datatable.p-datatable-sm .p-datatable-thead > tr > th {
      background: #111827;
      color: #94a3b8;
    }

    /* Premium Form Styling */
    .label-premium {
      display: block;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #64748b;
      margin-bottom: 0.5rem;
    }
    .dark .label-premium { color: #94a3b8; }

    .input-premium {
      width: 100%;
      border-radius: 0.75rem !important;
      border-color: #e2e8f0 !important;
      transition: all 0.2s;
      font-size: 0.875rem !important;
    }
    input.input-premium,
    .p-dropdown.input-premium {
      height: 2.5rem !important;
    }
    input.input-premium {
      padding: 0 1rem !important;
    }
    .p-dropdown.input-premium .p-dropdown-label {
      padding: 0 1rem !important;
      display: flex;
      align-items: center;
      height: 2.5rem;
    }
    .input-premium:focus {
      border-color: #3b82f6 !important;
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1) !important;
    }
    .dark .input-premium {
      background: #0f172a !important;
      border-color: #334155 !important;
      color: #f1f5f9 !important;
    }
  `],
  template: `
    <div class="app-card px-6 py-5 border-0 shadow-sm bg-white/80 dark:bg-slate-900/40 backdrop-blur-md">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div class="flex items-center gap-2 text-emerald-500 font-bold text-[10px] uppercase tracking-widest mb-1">
            <span class="h-1 w-6 bg-emerald-500 rounded-full"></span>
            Sales Pipeline
          </div>
          <h1 class="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Leads Overview</h1>
          <p class="mt-1 text-sm text-slate-500 max-w-lg leading-relaxed">
            Manage your marketing leads and track conversions through the sales funnel.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-4">
          <div class="app-leads-tabs">
            <button type="button" class="app-leads-tab" [class.is-active]="assigned === 'UNASSIGNED'" (click)="setAssigned('UNASSIGNED')">Unassigned</button>
            <button type="button" class="app-leads-tab" [class.is-active]="assigned === 'ASSIGNED'" (click)="setAssigned('ASSIGNED')">Assigned</button>
            <button type="button" class="app-leads-tab" [class.is-active]="assigned === 'ALL'" (click)="setAssigned('ALL')">All Leads</button>
          </div>
          <button pButton type="button" class="p-button-success shadow-lg shadow-emerald-500/20 px-5 rounded-xl font-bold" icon="pi pi-plus" label="Create New Lead" (click)="openCreate()"></button>
        </div>
      </div>
    </div>

    <div class="mt-6 app-card px-6 py-5 border-0 shadow-sm bg-white/60 dark:bg-slate-900/20 backdrop-blur-sm">
      <div class="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
        <div class="md:col-span-3">
          <label class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Lead Status</label>
          <p-dropdown styleClass="w-full rounded-xl border-slate-200/60 dark:border-slate-700/60 h-10 flex items-center" [options]="statusOptions" [(ngModel)]="stage" optionLabel="label" optionValue="value" placeholder="Any Status" appendTo="body"></p-dropdown>
        </div>

        <div class="md:col-span-3">
          <label class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Account Owner</label>
          <p-dropdown styleClass="w-full rounded-xl border-slate-200/60 dark:border-slate-700/60 h-10 flex items-center" [options]="owners()" [(ngModel)]="ownerId" optionLabel="name" optionValue="id" placeholder="Any Owner" [filter]="true" filterBy="name" appendTo="body"></p-dropdown>
        </div>

        <div class="md:col-span-4">
          <label class="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Creation Timeline</label>
          <div class="grid grid-cols-2 gap-3">
            <div class="relative">
              <i class="pi pi-calendar absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
              <input pInputText class="w-full pl-9 h-10 rounded-xl text-sm" type="date" [(ngModel)]="from" />
            </div>
            <div class="relative">
              <i class="pi pi-calendar absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
              <input pInputText class="w-full pl-9 h-10 rounded-xl text-sm" type="date" [(ngModel)]="to" />
            </div>
          </div>
        </div>

        <div class="md:col-span-2 flex gap-2">
          <button pButton type="button" class="p-button-primary shadow-lg shadow-blue-500/20 w-full rounded-xl h-10 font-bold" icon="pi pi-search" label="Search" (click)="onSearch()"></button>
          <button pButton type="button" class="p-button-outlined p-button-secondary rounded-xl h-10 w-12" icon="pi pi-file-export" (click)="exportCsv()" title="Export CSV"></button>
        </div>
      </div>
    </div>

    <div class="mt-6 app-card overflow-hidden border-0 shadow-xl bg-white dark:bg-slate-900 rounded-2xl">
      <div class="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 gap-4">
        <div class="flex items-center gap-3 w-full sm:w-auto">
          <p-dropdown
            [options]="bulkActions"
            [(ngModel)]="bulkAction"
            optionLabel="label"
            optionValue="value"
            placeholder="-Bulk Action-"
            appendTo="body"
            styleClass="w-full sm:w-[220px] rounded-xl border-slate-100 dark:border-slate-800"
          ></p-dropdown>
          <button pButton type="button" class="p-button-sm p-button-text font-bold" label="Apply" (click)="applyBulk()" [disabled]="!selected().length || !bulkAction"></button>
        </div>
        <div class="flex items-center gap-4">
          <div class="text-slate-400 text-sm">Show 
            <select class="bg-transparent border border-slate-200 rounded px-1 mx-1" [ngModel]="pageSize()" (ngModelChange)="pageSize.set($event); reload()">
              <option [value]="25">25</option>
              <option [value]="50">50</option>
              <option [value]="100">100</option>
            </select> entries
          </div>
          <div class="relative w-full sm:w-[320px]">
            <span class="absolute left-0 top-1/2 -translate-y-1/2 text-slate-400 text-xs px-2">Search:</span>
            <input pInputText type="text" [(ngModel)]="q" class="w-full pl-16 rounded-lg border-slate-200 dark:border-slate-700 h-9 text-sm" (keydown.enter)="onSearch()" />
          </div>
        </div>
      </div>

      <p-table
        [value]="items()"
        [lazy]="true"
        [paginator]="true"
        [rows]="pageSize()"
        [totalRecords]="total()"
        [loading]="loading()"
        (onLazyLoad)="onLazyLoad($event)"
        dataKey="id"
        styleClass="p-datatable-sm no-border-table"
        [(selection)]="selectedRows"
        [responsiveLayout]="'scroll'"
      >
        <ng-template pTemplate="header">
          <tr class="bg-slate-50 dark:bg-slate-800/50">
            <th style="width: 3rem"><p-tableHeaderCheckbox></p-tableHeaderCheckbox></th>
            <th style="width: 50px">#</th>
            <th pSortableColumn="name">Name <p-sortIcon field="name"></p-sortIcon></th>
            <th>Work Category</th>
            <th pSortableColumn="email">Email <p-sortIcon field="email"></p-sortIcon></th>
            <th>Contact No.</th>
            <th>Lead Owner</th>
            <th>Company Name</th>
            <th>Status</th>
            <th class="text-center">Task</th>
            <th class="text-center">Meeting</th>
            <th class="text-center">Call</th>
            <th class="text-center" style="width: 100px">Action</th>
          </tr>
        </ng-template>
        <ng-template pTemplate="body" let-row let-i="rowIndex">
          <tr class="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
            <td><p-tableCheckbox [value]="row"></p-tableCheckbox></td>
            <td class="text-xs text-slate-500">{{ (page() - 1) * pageSize() + i + 1 }}</td>
            <td>
              <div class="flex flex-col">
                <span class="text-blue-600 font-bold text-sm cursor-pointer hover:underline" (click)="openEdit(row)">{{ row.name }}</span>
                <span class="text-[10px] text-slate-400">{{ row.createdAt | date:'dd-MM-yyyy hh:mm a' }}</span>
                <span class="text-[10px] text-slate-400">Created by : {{ row.owner?.name || 'System' }}</span>
              </div>
            </td>
            <td>
              <span class="text-sm text-slate-700 dark:text-slate-200">{{ row.service?.name || '—' }}</span>
            </td>
            <td class="text-sm text-slate-600 dark:text-slate-400">{{ row.email || '—' }}</td>
            <td class="text-sm text-slate-600 dark:text-slate-400">{{ row.phone || '—' }}</td>
            <td>
              <div class="text-sm text-slate-600 dark:text-slate-400">{{ row.owner?.name || '—' }}</div>
            </td>
            <td>
              <div class="text-sm text-slate-600 dark:text-slate-400 truncate max-w-[150px]" [title]="row.companyName">
                {{ row.companyName || '—' }}
              </div>
            </td>
            <td>
              <span class="text-xs font-bold uppercase">{{ statusLabel(row.stage) }}</span>
            </td>
            <td class="text-center">
              <div class="activity-cell" (click)="addActivity(row.id, 'TASK')">
                <span class="text-slate-400" *ngIf="!row.activityCounts?.task">—</span>
                <span class="bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full text-[10px] font-bold" *ngIf="row.activityCounts?.task">
                  {{ row.activityCounts?.task }}
                </span>
              </div>
            </td>
            <td class="text-center">
              <div class="activity-cell" (click)="addActivity(row.id, 'MEETING')">
                <span class="text-slate-400" *ngIf="!row.activityCounts?.meeting">—</span>
                <span class="bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded-full text-[10px] font-bold" *ngIf="row.activityCounts?.meeting">
                  {{ row.activityCounts?.meeting }}
                </span>
              </div>
            </td>
            <td class="text-center">
              <div class="activity-cell" (click)="addActivity(row.id, 'CALL')">
                <span class="text-slate-400" *ngIf="!row.activityCounts?.call">—</span>
                <span class="bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full text-[10px] font-bold" *ngIf="row.activityCounts?.call">
                  {{ row.activityCounts?.call }}
                </span>
              </div>
            </td>
            <td class="text-center">
              <button pButton label="Action" icon="pi pi-chevron-down" iconPos="right" class="p-button-secondary p-button-sm p-button-text bg-slate-100/50 dark:bg-slate-800/50 rounded px-3" (click)="menu.toggle($event); selectedLead = row"></button>
            </td>
          </tr>
        </ng-template>
        <ng-template pTemplate="summary">
          <div class="flex items-center justify-between px-6 py-4 text-sm text-slate-500">
            Showing {{ (page() - 1) * pageSize() + 1 }} to {{ math.min(page() * pageSize(), total()) }} of {{ total() }} entries
          </div>
        </ng-template>
      </p-table>
    </div>

    <p-menu #menu [model]="actionItems" [popup]="true" appendTo="body"></p-menu>

    <p-dialog
      [(visible)]="showCreate"
      [modal]="true"
      [draggable]="false"
      [resizable]="false"
      [style]="{ width: '700px' }"
      styleClass="app-premium-dialog"
    >
      <ng-template pTemplate="header">
        <div class="flex items-center gap-2">
          <span class="pi pi-user-plus text-slate-500 dark:text-slate-400"></span>
          <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Create Lead</div>
        </div>
      </ng-template>

      <div class="grid grid-cols-12 gap-6 p-2">
        <div class="col-span-12">
          <label class="label-premium">Financial Year</label>
          <div class="flex items-center gap-2 px-4 h-10 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200">
            <span class="pi pi-calendar text-blue-500"></span>
            Current session {{ sessionYear }}
          </div>
        </div>

        <div class="col-span-12 md:col-span-6">
          <label class="label-premium">Lead Name <span class="text-rose-500">*</span></label>
          <input pInputText class="input-premium" [(ngModel)]="formName" placeholder="Enter Lead Name" />
        </div>

        <div class="col-span-12 md:col-span-6">
          <label class="label-premium">Lead Email <span class="text-rose-500">*</span></label>
          <input pInputText class="input-premium" [(ngModel)]="formEmail" placeholder="Enter Lead Email" />
        </div>

        <div class="col-span-12 md:col-span-6">
          <label class="label-premium">Lead Mobile <span class="text-rose-500">*</span></label>
          <input pInputText class="input-premium" [(ngModel)]="formPhone" placeholder="Enter Lead Mobile" maxlength="10" (keypress)="validatePhone($event)" />
        </div>

        <div class="col-span-12 md:col-span-6">
          <label class="label-premium">Lead Source</label>
          <input pInputText class="input-premium" [(ngModel)]="formSource" placeholder="Enter Lead Source" />
        </div>

        <div class="col-span-12">
          <label class="label-premium">Business / Company Name</label>
          <input pInputText class="input-premium" [(ngModel)]="formCompany" placeholder="Enter Name of Business of lead" />
        </div>

        <div class="col-span-12">
          <label class="label-premium">Lead Requirement Description</label>
          <textarea
            class="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/30 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 min-h-[100px] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 outline-none transition-all"
            [(ngModel)]="formNotes"
            placeholder="Enter Lead Requirement Description"
          ></textarea>
        </div>

        <div class="col-span-12 md:col-span-6">
          <label class="label-premium">Lead Campaign</label>
          <input pInputText class="input-premium" [(ngModel)]="formCampaign" placeholder="Enter Lead Campaign" />
        </div>

        <div class="col-span-12 md:col-span-6">
          <label class="label-premium">Work Category</label>
          <p-dropdown
            styleClass="w-full input-premium"
            [options]="services()"
            [(ngModel)]="formServiceId"
            optionLabel="name"
            optionValue="id"
            placeholder="Choose Work Category"
            [filter]="true"
            filterBy="name"
            appendTo="body"
          ></p-dropdown>
        </div>

        <div class="col-span-12">
          <label class="label-premium">Assign To</label>
          <p-dropdown
            styleClass="w-full input-premium"
            [options]="owners()"
            [(ngModel)]="formOwnerId"
            optionLabel="name"
            optionValue="id"
            placeholder="Assign To"
            [filter]="true"
            filterBy="name"
            appendTo="body"
            [baseZIndex]="10001"
          ></p-dropdown>
        </div>
      </div>

      <div class="h-32"></div>

      <div *ngIf="createError()" class="mt-3 text-sm text-red-700 dark:text-red-300">{{ createError() }}</div>

      <ng-template pTemplate="footer">
        <button pButton type="button" class="p-button-text p-button-secondary" label="Cancel" (click)="closeCreate()" [disabled]="creating()"></button>
        <button pButton type="button" class="p-button-success px-6" label="Save" (click)="create()" [disabled]="creating()" [loading]="creating()"></button>
      </ng-template>
    </p-dialog>

    <p-dialog 
      [(visible)]="showSuccess" 
      [modal]="true" 
      [draggable]="false" 
      [resizable]="false" 
      [closable]="false"
      [showHeader]="false"
      [style]="{ width: '400px', borderRadius: '12px', overflow: 'hidden' }"
      styleClass="success-popup"
    >
      <div class="pt-1 bg-emerald-500 w-full absolute top-0 left-0"></div>
      <div class="flex flex-col items-center justify-center p-8 text-center">
        <div class="w-20 h-20 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-200 dark:shadow-none mb-6">
          <i class="pi pi-check text-4xl text-white"></i>
        </div>
        
        <h2 class="text-3xl font-black text-slate-800 dark:text-white mb-2 tracking-tight">Super!</h2>
        <p class="text-slate-500 dark:text-slate-400 font-medium mb-8">Lead Created Successfully.</p>
        
        <button pButton label="OK" class="p-button-secondary p-button-outlined px-12 py-2 rounded-lg font-bold" (click)="showSuccess = false"></button>
      </div>
    </p-dialog>

    <p-dialog 
      [(visible)]="showStatusDialog" 
      [modal]="true" 
      [draggable]="false" 
      [resizable]="false"
      [style]="{ width: '500px', borderRadius: '12px', border: '1px solid #10b981' }"
      styleClass="premium-dialog"
    >
      <ng-template pTemplate="header">
        <div class="flex items-center gap-2">
          <i class="pi pi-copy text-emerald-500 text-xl"></i>
          <span class="text-xl font-bold">Change Status</span>
        </div>
      </ng-template>

      <div class="flex flex-col gap-6 pt-4">
        <div>
          <p-dropdown
            [options]="statusOptions"
            [(ngModel)]="formStatus"
            placeholder="Choose Status"
            appendTo="body"
            styleClass="w-full rounded-lg border-slate-200"
          ></p-dropdown>
        </div>
        <div>
          <input pInputText class="w-full rounded-lg border-slate-200" [(ngModel)]="formRemark" placeholder="Enter your remark" />
        </div>
      </div>

      <ng-template pTemplate="footer">
        <div class="flex justify-end gap-2 pt-4 border-t border-slate-100">
          <button pButton label="Save" class="p-button-success px-8 rounded-lg" (click)="updateStatus()"></button>
          <button pButton label="cancel" class="p-button-secondary p-button-text bg-slate-100 rounded-lg" (click)="showStatusDialog = false"></button>
        </div>
      </ng-template>
    </p-dialog>

    <p-dialog 
      [(visible)]="showErrorPopup" 
      [modal]="true" 
      [draggable]="false" 
      [resizable]="false"
      [showHeader]="false"
      [style]="{ width: '400px', borderRadius: '12px' }"
    >
      <div class="pt-1 bg-rose-500 w-full absolute top-0 left-0"></div>
      <div class="p-8">
        <h2 class="text-2xl font-bold text-slate-800 mb-4">Hello</h2>
        <p class="text-slate-600 mb-8">{{ errorMessage }}</p>
        <div class="flex justify-end">
          <button pButton label="OK" class="p-button-secondary bg-slate-100 text-slate-700 border-none px-6 rounded" (click)="showErrorPopup = false"></button>
        </div>
      </div>
    </p-dialog>

    <p-dialog 
      [(visible)]="showDeleteConfirm" 
      [modal]="true" 
      [draggable]="false" 
      [resizable]="false"
      [showHeader]="false"
      [style]="{ width: '450px', borderRadius: '12px' }"
    >
      <div class="pt-1 bg-amber-400 w-full absolute top-0 left-0"></div>
      <div class="p-8">
        <div class="flex items-center gap-3 mb-4">
          <div class="w-10 h-10 bg-amber-400 rounded-full flex items-center justify-center">
            <i class="pi pi-question-circle text-white text-xl"></i>
          </div>
          <h2 class="text-2xl font-bold text-slate-800">Delete Lead info</h2>
        </div>
        <p class="text-slate-600 mb-8 leading-relaxed">Are you sure you want to delete the lead related all data?</p>
        <div class="flex justify-center gap-3">
          <button pButton label="YES" class="p-button-warning bg-amber-400 border-none px-10 font-bold" (click)="confirmDelete()"></button>
          <button pButton label="CANCEL" class="p-button-secondary bg-slate-100 text-slate-600 border-none px-10 font-bold" (click)="showDeleteConfirm = false"></button>
        </div>
      </div>
    </p-dialog>

    <p-dialog 
      [(visible)]="showLogsDialog" 
      [modal]="true" 
      [draggable]="false" 
      [resizable]="false"
      [style]="{ width: '800px', borderRadius: '12px' }"
      styleClass="logs-dialog"
    >
      <ng-template pTemplate="header">
        <div class="flex items-center gap-2">
          <i class="pi pi-copy text-slate-600 text-xl"></i>
          <span class="text-xl font-bold">{{ logItems().length }} Log(s)</span>
        </div>
      </ng-template>

      <div class="mt-4">
        <p-table [value]="logItems()" styleClass="p-datatable-sm logs-table">
          <ng-template pTemplate="header">
            <tr class="bg-slate-50">
              <th style="width: 50px">#</th>
              <th>Description</th>
              <th>Note(s) If any</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-log let-i="rowIndex">
            <tr>
              <td>{{ i + 1 }}</td>
              <td>
                <div class="flex flex-col">
                  <span class="text-slate-800 font-medium">Lead Created by {{ log.actor?.name || 'System' }}</span>
                  <span class="text-[10px] italic text-slate-400">{{ log.actor?.name || 'System' }}, {{ log.createdAt | date:'dd-MM-yyyy hh:mm a' }}</span>
                </div>
              </td>
              <td>—</td>
            </tr>
          </ng-template>
        </p-table>
      </div>

      <ng-template pTemplate="footer">
        <div class="flex justify-end pt-4">
          <button pButton label="OK" class="p-button-secondary bg-slate-100 text-slate-700 border-none px-8" (click)="showLogsDialog = false"></button>
        </div>
      </ng-template>
    </p-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeadsPageComponent {
  private readonly http = inject(HttpClient)
  private readonly auth = inject(AuthStore)
  private readonly destroyRef = inject(DestroyRef)

  q = ''
  stage: string | null = null
  ownerId: string | null = null
  assigned: 'UNASSIGNED' | 'ASSIGNED' | 'ALL' = 'ALL'
  from = ''
  to = ''

  readonly owners = signal<Array<{ id: string; name: string }>>([])

  readonly statusOptions = [
    { label: 'New Lead', value: 'NEW_LEAD' },
    { label: 'Followup', value: 'FOLLOWUP' },
    { label: 'Converted', value: 'CONVERTED' },
    { label: 'Fake Lead', value: 'FAKE_LEAD' },
    { label: 'Not Reachable', value: 'NOT_REACHABLE' },
    { label: 'Pricing Issues', value: 'PRICING_ISSUES' },
  ]

  readonly bulkActions = [
    { label: 'Assign to me', value: 'ASSIGN_ME' },
    { label: 'Unassign', value: 'UNASSIGN' },
    { label: 'Mark Followup', value: 'STAGE_FOLLOWUP' },
    { label: 'Mark Converted', value: 'STAGE_CONVERTED' },
    { label: 'Mark Fake Lead', value: 'STAGE_FAKE_LEAD' },
    { label: 'Mark Not Reachable', value: 'STAGE_NOT_REACHABLE' },
    { label: 'Mark Pricing Issues', value: 'STAGE_PRICING_ISSUES' },
    { label: 'Mark New Lead', value: 'STAGE_NEW_LEAD' },
  ]
  bulkAction: string | null = null

  readonly page = signal(1)
  readonly pageSize = signal(25)
  readonly total = signal(0)
  readonly items = signal<LeadRow[]>([])
  readonly loading = signal(false)
  readonly showCreate = signal(false)
  readonly creating = signal(false)
  readonly createError = signal<string | null>(null)

  formName = ''
  formCompany = ''
  formPhone = ''
  formEmail = ''
  formSource = ''
  formNotes = ''
  formCampaign = ''
  formOwnerId: string | null = null

  showSuccess = false
  showStatusDialog = false
  showEditDialog = false
  showDeleteConfirm = false
  showLogsDialog = false
  showErrorPopup = false

  errorMessage = ''
  selectedLead: LeadRow | null = null
  formStatus: string | null = null
  formServiceId: string | null = null

  sessionYear = localStorage.getItem('ca_crm.session_year.v1') || '2024-2025'
  formRemark = ''
  readonly logItems = signal<LeadLog[]>([])
  readonly math = Math
  readonly services = signal<Array<{ id: string; name: string }>>([])

  readonly actionItems = [
    { label: 'Change Status', icon: 'pi pi-copy', command: () => this.openStatus(this.selectedLead!) },
    { label: 'Edit', icon: 'pi pi-pencil', command: () => this.openEdit(this.selectedLead!) },
    { label: 'Delete', icon: 'pi pi-trash', styleClass: 'text-red-500', command: () => this.openDelete(this.selectedLead!) },
    { label: 'View Logs', icon: 'pi pi-list', command: () => this.openLogs(this.selectedLead!) },
  ]

  selectedRows: LeadRow[] = []
  selected() {
    return this.selectedRows ?? []
  }

  constructor() {
    this.http
      .get<{ items: Array<{ id: string; name: string }> }>('/api/v1/users', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.owners.set(res.items),
        error: () => this.owners.set([]),
      })

    this.http
      .get<{ items: any[] }>('/api/v1/catalog/services', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.services.set(res.items ?? []))

    this.reload()
  }

  onLazyLoad(event: TableLazyLoadEvent) {
    const first = event.first ?? 0
    const rows = event.rows ?? this.pageSize()
    this.pageSize.set(rows)
    this.page.set(Math.floor(first / rows) + 1)
    this.reload()
  }

  setAssigned(v: 'UNASSIGNED' | 'ASSIGNED' | 'ALL') {
    this.assigned = v
    this.page.set(1)
    this.reload()
  }

  onSearch() {
    this.page.set(1)
    this.reload()
  }

  reload() {
    this.loading.set(true)
    this.http
      .get<{ total: number; items: LeadRow[] }>('/api/v1/leads', {
        params: {
          q: this.q || '',
          stage: this.stage ?? '',
          ownerId: this.ownerId ?? '',
          assigned: this.assigned,
          from: this.from || '',
          to: this.to || '',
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

  openCreate() {
    this.createError.set(null)
    this.formName = ''
    this.formCompany = ''
    this.formPhone = ''
    this.formEmail = ''
    this.formSource = ''
    this.formNotes = ''
    this.formCampaign = ''
    this.formOwnerId = null
    this.formServiceId = null
    this.showCreate.set(true)
  }

  closeCreate() {
    this.selectedLead = null
    this.showCreate.set(false)
  }

  create() {
    this.createError.set(null)
    if (!this.formName.trim()) {
      this.createError.set('Lead name is required')
      return
    }
    if (!this.formEmail.trim()) {
      this.createError.set('Lead email is required')
      return
    }
    if (!this.formPhone.trim()) {
      this.createError.set('Lead mobile is required')
      return
    }
    this.creating.set(true)

    const payload = {
      name: this.formName.trim(),
      email: this.formEmail.trim(),
      phone: this.formPhone.trim(),
      companyName: this.formCompany.trim() || undefined,
      source: this.formSource.trim() || undefined,
      notes: this.formNotes.trim() || undefined,
      campaign: this.formCampaign.trim() || undefined,
      ownerId: this.formOwnerId || undefined,
      serviceId: this.formServiceId || undefined,
      sessionYear: this.sessionYear,
    }

    const obs = this.selectedLead
      ? this.http.patch(`/api/v1/leads/${this.selectedLead.id}`, payload)
      : this.http.post('/api/v1/leads', payload)

    obs.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.creating.set(false)
        this.closeCreate()
        this.showSuccess = true
        this.reload()
      },
      error: (e) => {
        const m = e?.error?.message
        const msg = Array.isArray(m) ? m.join(', ') : typeof m === 'string' ? m : 'Failed to save lead'
        this.createError.set(msg)
        this.creating.set(false)
      },
    })
  }

  statusLabel(v: string) {
    const found = this.statusOptions.find((s) => s.value === v)
    return found?.label ?? v
  }

  getStatusSeverity(stage: string): 'success' | 'info' | 'warning' | 'danger' | 'secondary' {
    const map: Record<string, 'success' | 'info' | 'warning' | 'danger' | 'secondary'> = {
      NEW_LEAD: 'info',
      FOLLOWUP: 'warning',
      CONVERTED: 'success',
      FAKE_LEAD: 'danger',
      NOT_REACHABLE: 'secondary',
      PRICING_ISSUES: 'danger',
    }
    return map[stage] || 'info'
  }

  openEdit(row: LeadRow) {
    this.selectedLead = row
    this.formName = row.name
    this.formCompany = row.companyName || ''
    this.formPhone = row.phone || ''
    this.formEmail = row.email || ''
    this.formSource = row.source || ''
    this.formNotes = (row as any).notes || ''
    this.formServiceId = row.service?.id || null
    this.formOwnerId = row.owner?.id || null
    this.showCreate.set(true)
  }

  openStatus(row: LeadRow) {
    this.selectedLead = row
    this.formStatus = row.stage
    this.formRemark = ''
    this.showStatusDialog = true
  }

  updateStatus() {
    if (!this.formStatus) {
      this.errorMessage = 'Please select status.'
      this.showErrorPopup = true
      return
    }
    const id = this.selectedLead?.id
    if (!id) return

    this.http.patch(`/api/v1/leads/${id}`, { stage: this.formStatus, notes: this.formRemark || undefined })
      .subscribe(() => {
        this.showStatusDialog = false
        this.showSuccess = true
        this.reload()
      })
  }

  openDelete(row: LeadRow) {
    this.selectedLead = row
    this.showDeleteConfirm = true
  }

  confirmDelete() {
    const id = this.selectedLead?.id
    if (!id) return
    this.http.post(`/api/v1/leads/${id}/delete`, {}).subscribe(() => {
      this.showDeleteConfirm = false
      this.showSuccess = true
      this.reload()
    })
  }

  openLogs(row: LeadRow) {
    this.selectedLead = row
    this.showLogsDialog = true
    this.http.get<LeadLog[]>(`/api/v1/leads/${row.id}/logs`).subscribe(res => {
      this.logItems.set(res)
    })
  }

  exportCsv() {
    const rows = this.items()
    const header = ['Name', 'Work Category', 'Email', 'Contact No', 'Lead Owner', 'Company', 'Status']
    const lines = rows.map((r) => [
      r.name ?? '',
      r.service?.name ?? '',
      r.email ?? '',
      r.phone ?? '',
      r.owner?.name ?? '',
      r.companyName ?? '',
      this.statusLabel(r.stage),
    ])
    const csv = [header, ...lines]
      .map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `leads_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  addActivity(id: string, type: 'TASK' | 'MEETING' | 'CALL') {
    this.http
      .post(`/api/v1/leads/${id}/activities`, { type })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.reload())
  }

  assignToMe(id: string) {
    const me = this.auth.user()?.userId
    if (!me) return
    this.http
      .patch(`/api/v1/leads/${id}`, { ownerId: me })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.reload())
  }

  applyBulk() {
    const action = this.bulkAction
    if (!action) return
    const ids = this.selected().map((r) => r.id)
    if (!ids.length) return

    const me = this.auth.user()?.userId ?? null
    const stageMap: Record<string, string> = {
      STAGE_NEW_LEAD: 'NEW_LEAD',
      STAGE_FOLLOWUP: 'FOLLOWUP',
      STAGE_CONVERTED: 'CONVERTED',
      STAGE_FAKE_LEAD: 'FAKE_LEAD',
      STAGE_NOT_REACHABLE: 'NOT_REACHABLE',
      STAGE_PRICING_ISSUES: 'PRICING_ISSUES',
    }

    const payload: Record<string, unknown> = { ids }
    if (action === 'ASSIGN_ME') payload['ownerId'] = me
    if (action === 'UNASSIGN') payload['ownerId'] = null
    if (action in stageMap) payload['stage'] = stageMap[action]

    this.http
      .post('/api/v1/leads/bulk', payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.bulkAction = null
        this.selectedRows = []
        this.reload()
      })
  }

  validatePhone(event: KeyboardEvent) {
    const charCode = event.which ? event.which : event.keyCode
    if (charCode > 31 && (charCode < 48 || charCode > 57)) {
      event.preventDefault()
    }
  }
}
