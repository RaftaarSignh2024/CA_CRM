import { NgIf, NgFor, NgClass, DatePipe } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, computed } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { CheckboxModule } from 'primeng/checkbox'
import { TableModule } from 'primeng/table'

type ReminderLog = {
  id: string
  sentToName: string
  sentToEmail: string
  sentOn: string
  cc: string
  subject: string
  sentBy: string
}

@Component({
  selector: 'app-bill-reminders-page',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, FormsModule, ButtonModule, DropdownModule, InputTextModule, CheckboxModule, TableModule, DatePipe],
  template: `
    <div class="app-card px-4 py-3 mb-4">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">Dashboard » Send Bill Due Reminder</div>
          <div class="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <span class="pi pi-calendar-plus text-blue-600"></span> Send Bill Due Reminder
          </div>
        </div>
        <div class="flex items-center gap-2">
           <button pButton type="button" 
             [label]="viewMode() === 'new' ? 'VIEW LOG(S)' : 'SEND NEW REMINDER'" 
             class="p-button-sm p-button-outlined p-button-info font-bold"
             (click)="toggleView()"></button>
           <button pButton type="button" class="p-button-sm p-button-danger font-bold" icon="pi pi-graduation-cap" label="Learn"></button>
        </div>
      </div>
    </div>

    <!-- Help Box -->
    <div class="bg-white border-l-4 border-slate-700 p-6 mb-6 shadow-sm rounded-r-lg">
      <div class="text-sm text-slate-600 leading-relaxed max-w-4xl">
        This section will help you to send email reminder(s) for outstanding dues to client and their SPOC. You can select the invoices for which you want to notify client for payment.
        <div class="text-[11px] text-slate-400 mt-2 italic">For eg. Invoices whose due dates are in next 7 or 15 or 30 days or already overdue.</div>
      </div>
    </div>

    <!-- NEW REMINDER VIEW -->
    <div class="grid grid-cols-12 gap-6" *ngIf="viewMode() === 'new'">
      <!-- Left Column: Form -->
      <div class="col-span-5">
        <div class="app-card overflow-hidden">
          <div class="grid grid-cols-1 border-t border-l border-r border-slate-200">
            <!-- Billing Company -->
            <div class="grid grid-cols-12 items-center border-b border-slate-200">
              <div class="col-span-4 bg-slate-50 p-3 text-sm font-bold text-slate-600 border-r border-slate-200">Billing Company<span class="text-red-500 ml-1">*</span></div>
              <div class="col-span-8 p-3">
                <p-dropdown [options]="companies" [(ngModel)]="selectedCompany" placeholder="Select Company" styleClass="w-full" [showClear]="true"></p-dropdown>
              </div>
            </div>

            <!-- Bill(s) due in -->
            <div class="grid grid-cols-12 items-center border-b border-slate-200">
              <div class="col-span-4 bg-slate-50 p-3 text-sm font-bold text-slate-600 border-r border-slate-200">Bill(s) due in</div>
              <div class="col-span-8 p-3">
                <p-dropdown [options]="dueOptions" [(ngModel)]="dueIn" placeholder="All Due Bills" styleClass="w-full"></p-dropdown>
              </div>
            </div>

            <!-- Subject -->
            <div class="grid grid-cols-12 items-center border-b border-slate-200">
              <div class="col-span-4 bg-slate-50 p-3 text-sm font-bold text-slate-600 border-r border-slate-200">Subject<span class="text-red-500 ml-1">*</span></div>
              <div class="col-span-8 p-3">
                <input pInputText class="w-full" [(ngModel)]="subject" placeholder="Enter subject" />
              </div>
            </div>

            <!-- Add More Cc -->
            <div class="grid grid-cols-12 items-start border-b border-slate-200">
              <div class="col-span-4 bg-slate-50 p-3 text-sm font-bold text-slate-600 border-r border-slate-200 h-full">Add More Cc</div>
              <div class="col-span-8 p-3">
                <input pInputText class="w-full" [(ngModel)]="cc" placeholder="johndoe@gmail.com,richardroe@gmail.com" />
                <div class="text-[10px] text-slate-400 mt-1 uppercase font-bold tracking-wider">For multiple recipients use comma (,).</div>
              </div>
            </div>

            <!-- Send Invoice as attachment -->
            <div class="grid grid-cols-12 items-center border-b border-slate-200">
              <div class="col-span-4 bg-slate-50 p-3 text-sm font-bold text-slate-600 border-r border-slate-200"></div>
              <div class="col-span-8 p-3 flex items-center gap-2">
                <p-checkbox [(ngModel)]="sendAttachment" [binary]="true" inputId="att"></p-checkbox>
                <label for="att" class="text-sm font-bold text-slate-700 cursor-pointer">Send Invoice as attachment</label>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Right Column: Preview -->
      <div class="col-span-7">
        <div class="flex items-center gap-4 mb-4">
          <div class="text-lg font-bold text-slate-500 tracking-tight">Email Preview</div>
          <div class="h-px flex-1 bg-slate-200"></div>
        </div>

        <div class="bg-white border border-slate-200 rounded shadow-sm min-h-[500px] flex flex-col">
          <!-- ERPCA Logo -->
          <div class="p-8 flex justify-center border-b border-slate-100">
            <div class="flex flex-col items-center">
              <div class="text-5xl font-black tracking-tighter text-slate-800 flex items-baseline">
                ERPCA
                <span class="w-2 h-2 bg-emerald-500 rounded-full ml-1"></span>
              </div>
              <div class="text-[10px] font-bold text-slate-400 italic tracking-[2px] mt-[-5px]">PRACTICE WITH EASE</div>
            </div>
          </div>

          <!-- Body Editor Simulation -->
          <div class="p-6">
            <div class="border border-slate-200 rounded overflow-hidden">
              <div class="bg-slate-50 border-b border-slate-200 p-2 flex gap-3 text-slate-500 text-xs">
                <span class="pi pi-bold cursor-pointer hover:text-slate-800"></span>
                <span class="pi pi-italic cursor-pointer hover:text-slate-800"></span>
                <span class="pi pi-align-left cursor-pointer hover:text-slate-800"></span>
                <span class="pi pi-list cursor-pointer hover:text-slate-800"></span>
                <span class="pi pi-link cursor-pointer hover:text-slate-800"></span>
              </div>
              <div class="p-4 min-h-[120px] text-sm text-slate-500 italic">
                Email body content will appear here...
              </div>
            </div>

            <!-- Table Simulation -->
            <div class="mt-6 border border-slate-200 rounded overflow-hidden">
              <table class="w-full text-xs text-left border-collapse">
                <thead>
                  <tr class="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider">
                    <th class="p-3 border-r border-slate-200">Invoice No.</th>
                    <th class="p-3 border-r border-slate-200">Invoice Date</th>
                    <th class="p-3 border-r border-slate-200 text-right">Invoice Amount</th>
                    <th class="p-3 text-right">Outstanding Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr class="border-t border-slate-200 text-slate-300 italic">
                    <td colspan="4" class="p-8 text-center">Invoices will be listed here based on selection</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Footer Editor Simulation -->
            <div class="mt-6 border border-slate-200 rounded overflow-hidden">
              <div class="bg-slate-50 border-b border-slate-200 p-2 flex gap-3 text-slate-500 text-xs">
                <span class="pi pi-bold cursor-pointer hover:text-slate-800"></span>
                <span class="pi pi-italic cursor-pointer hover:text-slate-800"></span>
                <span class="pi pi-align-left cursor-pointer hover:text-slate-800"></span>
                <span class="pi pi-link cursor-pointer hover:text-slate-800"></span>
              </div>
              <div class="p-4 min-h-[80px] text-sm text-slate-500 italic">
                Email footer signature content...
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- LOGS VIEW -->
    <div class="app-card overflow-hidden shadow-sm border border-slate-200" *ngIf="viewMode() === 'logs'">
       <div class="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/30">
          <div class="flex items-center gap-2">
             <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">Show</span>
             <p-dropdown [options]="[{label:'50', value:50}]" [(ngModel)]="rows" styleClass="w-20"></p-dropdown>
             <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">entries</span>
          </div>
          <div class="flex items-center gap-2">
             <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">Search:</span>
             <input pInputText class="w-64 p-inputtext-sm" placeholder="Search logs..." />
          </div>
       </div>

       <p-table [value]="logs()" styleClass="p-datatable-sm" [rowHover]="true">
          <ng-template pTemplate="header">
            <tr class="text-[9px] uppercase tracking-wider bg-slate-50">
               <th style="width: 50px"># <span class="pi pi-sort-alt ml-1"></span></th>
               <th>Sent to <span class="pi pi-sort-alt ml-1"></span></th>
               <th>Cc <span class="pi pi-sort-alt ml-1"></span></th>
               <th>Subject <span class="pi pi-sort-alt ml-1"></span></th>
               <th>Sent by <span class="pi pi-sort-alt ml-1"></span></th>
               <th style="width: 80px" class="text-center">Preview <span class="pi pi-sort-alt ml-1"></span></th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-i="rowIndex">
            <tr class="text-[11px] text-slate-600 border-b border-slate-100 hover:bg-slate-50 transition-colors">
               <td class="text-slate-400">{{ i + 1 }}</td>
               <td>
                  <div class="font-bold text-slate-800 uppercase">{{ row.sentToName }} ({{ row.sentToEmail }})</div>
                  <div class="text-[9px] text-slate-400 font-bold">Sent on: {{ row.sentOn | date:'dd MMM yyyy hh:mm a' }}</div>
               </td>
               <td class="text-slate-500">{{ row.cc || '—' }}</td>
               <td class="text-slate-500 font-bold">{{ row.subject }}</td>
               <td class="text-slate-800 uppercase font-bold">{{ row.sentBy }}</td>
               <td class="text-center">
                  <button pButton icon="pi pi-eye" class="p-button-text p-button-info p-button-sm"></button>
               </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
               <td colspan="6" class="p-16 text-center text-slate-300 italic font-normal text-xs uppercase tracking-[3px]">
                 No records found..!!
               </td>
            </tr>
          </ng-template>
       </p-table>

       <div class="p-4 border-t border-slate-100 flex justify-between items-center bg-slate-50/10">
          <div class="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
             Showing 1 to {{ logs().length }} of {{ logs().length }} entries
          </div>
          <div class="flex items-center border border-slate-200 rounded">
             <button class="px-3 py-1 text-[11px] font-bold text-slate-400 border-r border-slate-200 hover:bg-slate-50">← Previous</button>
             <button class="px-3 py-1 text-[11px] font-bold bg-slate-800 text-white">1</button>
             <button class="px-3 py-1 text-[11px] font-bold text-slate-400 border-l border-slate-200 hover:bg-slate-50">Next →</button>
          </div>
       </div>
    </div>

    <!-- FAB -->
    <button 
      class="fixed bottom-6 right-6 w-12 h-12 bg-emerald-500 text-white rounded-full shadow-lg hover:bg-emerald-600 flex items-center justify-center transition-transform hover:scale-110 z-50">
      <span class="pi pi-plus text-xl"></span>
    </button>
  `,
  styles: [`
    :host ::ng-deep .p-dropdown {
      border-radius: 4px;
      border-color: #cbd5e1;
    }
    :host ::ng-deep .p-inputtext {
      border-color: #cbd5e1;
    }
    :host ::ng-deep .p-button.p-button-info.p-button-outlined {
       border-color: #0ea5e9;
       color: #0ea5e9;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BillRemindersPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)
  
  readonly viewMode = signal<'new' | 'logs'>('new')
  rows = 50
  
  selectedCompany = ''
  dueIn = 'all'
  subject = ''
  cc = ''
  sendAttachment = true

  companies: any[] = []
  readonly logs = signal<ReminderLog[]>([])
  loading = signal(false)

  dueOptions = [
    { label: 'All Due Bills', value: 'all' },
    { label: 'Overdue Only', value: 'overdue' },
    { label: 'Due in 7 days', value: '7d' },
    { label: 'Due in 15 days', value: '15d' }
  ]

  constructor() {
    this.reload()
  }

  toggleView() {
    this.viewMode.set(this.viewMode() === 'new' ? 'logs' : 'new')
    if (this.viewMode() === 'logs') {
       this.loadLogs()
    }
  }

  loadLogs() {
    this.loading.set(true)
    this.http.get<any[]>('/api/v1/billing/reminder-logs')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.logs.set(res.map(x => ({
            id: x.id,
            sentToName: x.metadata?.toName || 'Unknown',
            sentToEmail: x.metadata?.toEmail || 'N/A',
            sentOn: x.createdAt,
            cc: x.metadata?.cc,
            subject: x.metadata?.subject || 'Pending Invoice',
            sentBy: x.actor?.name || 'System'
          })))
          this.loading.set(false)
        },
        error: () => this.loading.set(false)
      })
  }

  reload() {
    this.loading.set(true)
    this.http.get<any[]>('/api/v1/billing/companies')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.companies = res.map(x => ({ label: x.name, value: x.id }))
          this.loading.set(false)
        },
        error: () => this.loading.set(false)
      })
  }
}
