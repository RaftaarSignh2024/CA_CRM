import { NgIf, NgFor, NgClass, DatePipe } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, computed } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { InputTextarea } from 'primeng/inputtextarea'
import { RadioButtonModule } from 'primeng/radiobutton'
import { MultiSelectModule } from 'primeng/multiselect'
import { TableModule } from 'primeng/table'

type ReminderLog = {
  id: string
  sentTo: string
  mobile: string
  type: string
  message: string
  sentAt: string
  status: string
}

@Component({
  selector: 'app-send-reminders-page',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, FormsModule, ButtonModule, DropdownModule, InputTextModule, InputTextarea, RadioButtonModule, MultiSelectModule, TableModule, DatePipe],
  template: `
    <div class="app-card px-4 py-3 mb-4">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">Dashboard » Utilities</div>
          <div class="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <span class="pi pi-bell text-blue-600"></span> Send reminder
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

    <!-- Stats Section -->
    <div class="grid grid-cols-4 gap-4 mb-4">
      <div class="bg-white border border-slate-200 rounded overflow-hidden flex shadow-sm h-14">
        <div class="w-12 bg-sky-500 flex items-center justify-center text-white"><span class="pi pi-wallet"></span></div>
        <div class="flex-1 px-4 flex items-center justify-between">
          <span class="text-sky-500 font-bold uppercase text-[10px] tracking-wider">SMS Credited</span>
          <span class="text-xl font-bold text-slate-300">—</span>
        </div>
      </div>
      <div class="bg-white border border-slate-200 rounded overflow-hidden flex shadow-sm h-14">
        <div class="w-12 bg-orange-500 flex items-center justify-center text-white"><span class="pi pi-send"></span></div>
        <div class="flex-1 px-4 flex items-center justify-between">
          <span class="text-orange-500 font-bold uppercase text-[10px] tracking-wider">SMS Used</span>
          <span class="text-xl font-bold text-slate-700">0</span>
        </div>
      </div>
      <div class="bg-white border border-slate-200 rounded overflow-hidden flex shadow-sm h-14">
        <div class="w-12 bg-emerald-500 flex items-center justify-center text-white"><span class="pi pi-check-circle"></span></div>
        <div class="flex-1 px-4 flex items-center justify-between">
          <span class="text-emerald-500 font-bold uppercase text-[10px] tracking-wider">SMS Balance</span>
          <span class="text-xl font-bold text-slate-300">—</span>
        </div>
      </div>
      <div class="bg-white border border-slate-200 rounded overflow-hidden flex shadow-sm h-14">
        <div class="w-12 bg-slate-700 flex items-center justify-center text-white"><span class="pi pi-indian-rupee"></span></div>
        <div class="flex-1 px-4 flex items-center justify-between">
          <span class="text-slate-600 font-bold uppercase text-[10px] tracking-wider">Price Chart</span>
          <span class="pi pi-info-circle text-slate-400"></span>
        </div>
      </div>
    </div>

    <!-- Alert -->
    <div class="bg-rose-50 border-l-4 border-rose-500 p-3 mb-4 flex items-start gap-3">
      <span class="pi pi-exclamation-circle text-rose-500 mt-0.5"></span>
      <div class="text-xs text-rose-700 leading-normal">
        <strong>Seems you are running short of SMS credit.</strong> Kindly connect with ERPCA Support desk for further assistance on +91 87678 97372 / support&#64;erpca.com
      </div>
    </div>

    <!-- NEW REMINDER VIEW -->
    <div class="app-card overflow-hidden" *ngIf="viewMode() === 'new'">
      <div class="p-6">
        <div class="grid grid-cols-1 gap-0 border-t border-l border-r border-slate-200">
          <!-- Form Row: Reminder Type -->
          <div class="grid grid-cols-12 items-center border-b border-slate-200">
            <div class="col-span-3 bg-slate-50 p-3 text-sm font-bold text-slate-600 border-r border-slate-200">Reminder Type<span class="text-red-500 ml-1">*</span></div>
            <div class="col-span-9 p-3">
              <p-dropdown [options]="typeOptions" [(ngModel)]="reminderType" placeholder="Choose type" styleClass="w-full max-w-md"></p-dropdown>
            </div>
          </div>

          <!-- Form Row: Task Due In -->
          <div class="grid grid-cols-12 items-center border-b border-slate-200">
            <div class="col-span-3 bg-slate-50 p-3 text-sm font-bold text-slate-600 border-r border-slate-200">Task(s) due in<span class="text-red-500 ml-1">*</span></div>
            <div class="col-span-9 p-3">
              <p-dropdown [options]="dueOptions" [(ngModel)]="dueIn" placeholder="Choose" styleClass="w-full max-w-md"></p-dropdown>
            </div>
          </div>

          <!-- Form Row: Category -->
          <div class="grid grid-cols-12 items-center border-b border-slate-200">
            <div class="col-span-3 bg-slate-50 p-3 text-sm font-bold text-slate-600 border-r border-slate-200">Reminder category<span class="text-red-500 ml-1">*</span></div>
            <div class="col-span-9 p-3 flex gap-4 items-center">
              <div class="flex items-center gap-2">
                <p-radioButton name="cat" value="workcategory" [(ngModel)]="category" inputId="cat1"></p-radioButton>
                <label for="cat1" class="text-sm font-semibold text-slate-700 cursor-pointer">Workcategory wise</label>
              </div>
              <div class="flex items-center gap-2">
                <p-radioButton name="cat" value="customer" [(ngModel)]="category" inputId="cat2"></p-radioButton>
                <label for="cat2" class="text-sm font-semibold text-slate-700 cursor-pointer">Customer wise</label>
              </div>
            </div>
          </div>

          <!-- Form Row: Choose Workcategory -->
          <div class="grid grid-cols-12 items-center border-b border-slate-200">
            <div class="col-span-3 bg-slate-50 p-3 text-sm font-bold text-slate-600 border-r border-slate-200">Choose workcategory<span class="text-red-500 ml-1">*</span></div>
            <div class="col-span-9 p-3">
              <p-multiSelect [options]="workCategories" [(ngModel)]="selectedWCs" placeholder="All" styleClass="w-full max-w-md" appendTo="body"></p-multiSelect>
            </div>
          </div>

          <!-- Form Row: Client List -->
          <div class="grid grid-cols-12 items-center border-b border-slate-200">
            <div class="col-span-3 bg-slate-50 p-3 text-sm font-bold text-slate-600 border-r border-slate-200">Client list<span class="text-red-500 ml-1">*</span></div>
            <div class="col-span-9 p-3">
              <div class="bg-white border border-slate-200 rounded h-12 flex items-center px-4 text-xs text-slate-400 italic font-bold uppercase tracking-wider">
                 Clients will appear based on category selection
              </div>
            </div>
          </div>

          <!-- Form Row: Title -->
          <div class="grid grid-cols-12 items-start border-b border-slate-200">
            <div class="col-span-3 bg-slate-50 p-3 text-sm font-bold text-slate-600 border-r border-slate-200 h-full">Reminder Title<span class="text-red-500 ml-1">*</span></div>
            <div class="col-span-9 p-3">
              <input pInputText class="w-full max-w-2xl" [(ngModel)]="title" placeholder="Enter campaign title" />
              <div class="text-[10px] text-slate-400 mt-1 uppercase font-bold tracking-wider">Title will keep you informed about purpose of reminder.</div>
            </div>
          </div>

          <!-- Form Row: Content -->
          <div class="grid grid-cols-12 items-start border-b border-slate-200">
            <div class="col-span-3 bg-slate-50 p-3 text-sm font-bold text-slate-600 border-r border-slate-200 h-full">SMS Content<span class="text-red-500 ml-1">*</span></div>
            <div class="col-span-9 p-3">
              <textarea pInputTextarea [rows]="6" class="w-full max-w-2xl" [(ngModel)]="content" placeholder="Type your SMS message here.."></textarea>
              
              <div class="mt-4">
                <div class="text-[10px] text-blue-600 font-black uppercase tracking-[2px] mb-3">Sms Content Placeholders :</div>
                <div class="grid grid-cols-2 gap-x-8 gap-y-3 max-w-xl">
                  <div class="text-[11px] text-slate-500 flex justify-between border-b border-slate-100 pb-1"><span class="font-bold text-slate-700">&#123;WC_NAME&#125; :</span> Workcategory name</div>
                  <div class="text-[11px] text-slate-500 flex justify-between border-b border-slate-100 pb-1"><span class="font-bold text-slate-700">&#123;CUST_NAME&#125; :</span> Customer Name</div>
                  <div class="text-[11px] text-slate-500 flex justify-between border-b border-slate-100 pb-1"><span class="font-bold text-slate-700">&#123;DUE_DATE&#125; :</span> Due date</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="mt-6 flex justify-start pl-[25%] px-3">
          <button pButton type="button" class="p-button-outlined p-button-success h-9 px-8 font-bold" label="SEND" (click)="send()"></button>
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
               <th style="width: 50px">#</th>
               <th>Sent to</th>
               <th>Mobile</th>
               <th>Type</th>
               <th>Message</th>
               <th>Sent At</th>
               <th class="text-center">Status</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-i="rowIndex">
            <tr class="text-[11px] text-slate-600 border-b border-slate-100 hover:bg-slate-50 transition-colors">
               <td class="text-slate-400">{{ i + 1 }}</td>
               <td class="font-bold text-slate-800 uppercase">{{ row.sentTo }}</td>
               <td class="text-slate-500 font-bold">{{ row.mobile }}</td>
               <td class="text-slate-500">{{ row.type }}</td>
               <td class="truncate max-w-[250px] text-slate-400 font-normal italic">{{ row.message }}</td>
               <td class="text-slate-400">{{ row.sentAt | date:'dd MMM yyyy hh:mm a' }}</td>
               <td class="text-center">
                  <span class="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[9px] font-black uppercase tracking-wider">DELIVERED</span>
               </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
               <td colspan="7" class="p-16 text-center text-slate-300 italic font-normal text-xs uppercase tracking-[3px]">
                 No records found..!!
               </td>
            </tr>
          </ng-template>
       </p-table>

       <div class="p-4 border-t border-slate-100 flex justify-between items-center bg-slate-50/10">
          <div class="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
             Showing 0 to 0 of 0 entries
          </div>
          <div class="flex items-center border border-slate-200 rounded">
             <button class="px-3 py-1 text-[11px] font-bold text-slate-400 border-r border-slate-200 hover:bg-slate-50">← Previous</button>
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
    :host ::ng-deep .p-dropdown, :host ::ng-deep .p-multiselect {
      border-radius: 4px;
      border-color: #cbd5e1;
    }
    :host ::ng-deep .p-inputtext {
      border-color: #cbd5e1;
    }
    :host ::ng-deep .p-button.p-button-outlined.p-button-info {
       border-color: #0ea5e9;
       color: #0ea5e9;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SendRemindersPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  readonly viewMode = signal<'new' | 'logs'>('new')
  rows = 50

  reminderType = ''
  dueIn = ''
  category = 'workcategory'
  selectedWCs: any[] = []
  title = ''
  content = ''
  loading = signal(false)

  readonly logs = signal<ReminderLog[]>([])

  typeOptions = [
    { label: 'Work Reminder', value: 'work' },
    { label: 'Payment Reminder', value: 'payment' }
  ]

  dueOptions = [
    { label: 'Today', value: 'today' },
    { label: 'Next 7 Days', value: '7days' },
    { label: 'Next 15 Days', value: '15days' }
  ]

  workCategories: any[] = []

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
            sentTo: x.metadata?.toName || 'Unknown',
            mobile: x.metadata?.mobile || 'N/A',
            type: x.metadata?.type || 'SMS',
            message: x.metadata?.content || 'Reminder message..',
            sentAt: x.createdAt,
            status: 'DELIVERED'
          })))
          this.loading.set(false)
        },
        error: () => this.loading.set(false)
      })
  }

  reload() {
    this.loading.set(true)
    this.http.get<any[]>('/api/v1/catalog/services')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.workCategories = res.map(x => ({ label: x.name, value: x.id }))
          this.loading.set(false)
        },
        error: () => this.loading.set(false)
      })
  }

  send() {
    alert('Reminder process initiated. Checking SMS credits...')
  }
}
