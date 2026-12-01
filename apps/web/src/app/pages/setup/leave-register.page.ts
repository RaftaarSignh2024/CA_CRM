import { NgIf, NgFor, NgClass, DatePipe, DecimalPipe } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, computed } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { InputTextModule } from 'primeng/inputtext'
import { TableModule } from 'primeng/table'
import { TagModule } from 'primeng/tag'
import { DialogModule } from 'primeng/dialog'
import { RadioButtonModule } from 'primeng/radiobutton'
import { CalendarModule } from 'primeng/calendar'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextarea } from 'primeng/inputtextarea'

type LeaveRow = {
  id: string
  employeeName: string
  reportingManager?: string
  leaveType: string
  leaveCategory?: string
  startDate: string
  endDate: string
  days: number
  status: string
  reason: string
  createdAt: string
  decisionAt?: string
  approverName?: string
}

@Component({
  selector: 'app-leave-register-page',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, FormsModule, ButtonModule, InputTextModule, TableModule, TagModule, DatePipe, DecimalPipe, DialogModule, RadioButtonModule, CalendarModule, DropdownModule, InputTextarea],
  template: `
    <div class="app-card px-4 py-3 mb-4 flex justify-between items-center">
      <div class="text-xl font-bold tracking-tight text-slate-800 flex items-center gap-2">
        <span class="pi pi-calendar-edit text-blue-600"></span> Manage Leave(s)
      </div>
      <button pButton type="button" class="p-button-sm p-button-info" icon="pi pi-plus" label="Apply Leave(s)" (click)="showApplyDialog.set(true)"></button>
    </div>

    <!-- Top Stats -->
    <div class="grid grid-cols-4 gap-4 mb-6">
      <div class="bg-white border border-blue-100 rounded-md flex overflow-hidden shadow-sm h-14">
        <div class="w-12 bg-sky-500 flex items-center justify-center text-white"><span class="pi pi-list"></span></div>
        <div class="flex-1 px-4 flex items-center justify-between">
          <span class="text-sky-600 font-bold uppercase text-[11px] tracking-wider">Today Presents</span>
          <span class="text-xl font-bold text-sky-600">0</span>
        </div>
      </div>
      <div class="bg-white border border-emerald-100 rounded-md flex overflow-hidden shadow-sm h-14">
        <div class="w-12 bg-emerald-500 flex items-center justify-center text-white"><span class="pi pi-check-square"></span></div>
        <div class="flex-1 px-4 flex items-center justify-between">
          <span class="text-emerald-600 font-bold uppercase text-[11px] tracking-wider">Planned Leaves</span>
          <span class="text-xl font-bold text-emerald-600">0</span>
        </div>
      </div>
      <div class="bg-white border border-rose-100 rounded-md flex overflow-hidden shadow-sm h-14">
        <div class="w-12 bg-rose-500 flex items-center justify-center text-white"><span class="pi pi-ban"></span></div>
        <div class="flex-1 px-4 flex items-center justify-between">
          <span class="text-rose-600 font-bold uppercase text-[11px] tracking-wider">Unplanned Leaves</span>
          <span class="text-xl font-bold text-rose-600">0</span>
        </div>
      </div>
      <div class="bg-white border border-orange-100 rounded-md flex overflow-hidden shadow-sm h-14">
        <div class="w-12 bg-orange-500 flex items-center justify-center text-white"><span class="pi pi-exclamation-triangle"></span></div>
        <div class="flex-1 px-4 flex items-center justify-between">
          <span class="text-orange-600 font-bold uppercase text-[11px] tracking-wider">Pending Requests</span>
          <span class="text-xl font-bold text-orange-600">{{ pendingCount() }}</span>
        </div>
      </div>
    </div>

    <!-- Upcoming Holidays -->
    <div class="app-card mb-6 overflow-hidden shadow-sm border border-slate-100">
      <div class="p-3 bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-[2px]">
        Upcoming Holiday(s) F.Y. 2023 - 2024
      </div>
      <div class="p-8 text-center text-slate-300 italic text-sm">
        No holiday(s) defined for 2023 - 2024
      </div>
    </div>

    <!-- My Leave Records -->
    <div class="app-card mb-6 overflow-hidden shadow-sm border border-slate-100">
      <div class="p-3 bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-[2px]">
        My Leave Record(s) F.Y. 2023 - 2024
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-[10px] uppercase font-bold text-slate-500 border-collapse">
          <tr class="bg-slate-50 border-b border-slate-200">
            <th class="p-2 border-r border-slate-200 text-left font-bold">Sick Leave</th>
            <th class="p-2 border-r border-slate-200 text-left font-bold">Medical Leave</th>
            <th class="p-2 border-r border-slate-200 text-left font-bold">Maternity Leave</th>
            <th class="p-2 border-r border-slate-200 text-left font-bold">Paternity Leave</th>
            <th class="p-2 border-r border-slate-200 text-left font-bold">College Exam Leave</th>
            <th class="p-2 border-r border-slate-200 text-left font-bold">Institute Exam Leave</th>
            <th class="p-2 border-r border-slate-200 text-left font-bold">Other Leave</th>
            <th class="p-2 border-r border-slate-200 text-left font-bold">Total Leaves</th>
            <th class="p-2 border-r border-slate-200 text-left font-bold">Total Leave Taken</th>
            <th class="p-2 text-left font-bold">Leave Balance</th>
          </tr>
          <tr class="text-slate-400">
            <td class="p-3 border-r border-slate-100">0/0</td>
            <td class="p-3 border-r border-slate-100">0/0</td>
            <td class="p-3 border-r border-slate-100">0/0</td>
            <td class="p-3 border-r border-slate-100">0/0</td>
            <td class="p-3 border-r border-slate-100">0/0</td>
            <td class="p-3 border-r border-slate-100">0/0</td>
            <td class="p-3 border-r border-slate-100">0/0</td>
            <td class="p-3 border-r border-slate-100 text-slate-800">0</td>
            <td class="p-3 border-r border-slate-100 text-slate-800">0</td>
            <td class="p-3 text-slate-800">0</td>
          </tr>
        </table>
      </div>
    </div>

    <!-- Bottom Section: Tabs & Grid -->
    <div class="grid grid-cols-12 gap-6 min-h-[400px] mb-8">
      <div class="col-span-2 app-card flex flex-col p-2 gap-1 bg-slate-50 border-r border-slate-200 shadow-sm">
        <button 
          (click)="activeTab.set('register')"
          [class]="activeTab() === 'register' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'"
          class="w-full text-left p-3 rounded text-[10px] font-black uppercase tracking-wider transition-all">
          Leave Register
        </button>
        <button 
          (click)="activeTab.set('pending')"
          [class]="activeTab() === 'pending' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'"
          class="w-full text-left p-3 rounded text-[10px] font-black uppercase tracking-wider flex justify-between items-center transition-all">
          Pending Request 
          <span [class]="activeTab() === 'pending' ? 'bg-white text-slate-800' : 'bg-rose-500 text-white'" class="rounded-full px-1.5 py-0.5 text-[9px]">{{ pendingCount() }}</span>
        </button>
        <button 
          (click)="activeTab.set('my')"
          [class]="activeTab() === 'my' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'"
          class="w-full text-left p-3 rounded text-[10px] font-black uppercase tracking-wider transition-all">
          My Request(s)
        </button>
      </div>

      <div class="col-span-10 app-card flex flex-col overflow-hidden shadow-sm border border-slate-100 bg-white">
        <!-- Tab content for Leave Register -->
        <ng-container *ngIf="activeTab() === 'register'">
          <div class="p-3 border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-[2px]">
            Leave taken in Month(s) F.Y. 2023 - 2024
          </div>
          <div class="flex-1 overflow-x-auto p-4">
             <table class="w-full border-collapse border border-slate-200 text-[9px] font-black text-slate-500 uppercase">
               <tr class="bg-slate-50">
                  <th class="p-2 border border-slate-200 w-32 text-left">Name</th>
                  <th class="p-2 border border-slate-200 text-center" *ngFor="let m of monthLabels">{{ m }}</th>
               </tr>
               <tr *ngIf="items().length === 0">
                 <td colspan="13" class="p-16 text-center text-slate-300 italic font-normal text-xs uppercase tracking-[3px]">No Records Found!!</td>
               </tr>
               <tr *ngFor="let row of items()" class="hover:bg-slate-50 transition-colors border-b border-slate-100">
                 <td class="p-2 border border-slate-200 text-slate-800">{{ row.employeeName }}</td>
                 <td class="p-2 border border-slate-200 text-center font-bold text-blue-600" *ngFor="let m of [3,4,5,6,7,8,9,10,11,0,1,2]">
                    {{ getMonthLeaveCount(row, m) || '—' }}
                 </td>
               </tr>
             </table>
          </div>
        </ng-container>

        <!-- Tab content for Pending Requests -->
        <ng-container *ngIf="activeTab() === 'pending'">
          <div class="p-3 border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-[2px] flex justify-between items-center bg-slate-50/50">
             <div class="flex items-center gap-6">
                <div class="flex flex-col gap-1">
                   <span class="text-[9px] text-slate-400">Leave Date</span>
                   <div class="flex items-center gap-2">
                      <p-calendar [(ngModel)]="filterDates.from" dateFormat="dd-mm-yy" [showIcon]="false" styleClass="p-inputtext-sm w-32" appendTo="body"></p-calendar>
                      <p-calendar [(ngModel)]="filterDates.to" dateFormat="dd-mm-yy" [showIcon]="false" styleClass="p-inputtext-sm w-32" appendTo="body"></p-calendar>
                      <button pButton icon="pi pi-search" label="Search" class="p-button-sm p-button-secondary bg-slate-100 border-slate-200 text-slate-700 font-bold text-[10px] h-[31px] px-3"></button>
                   </div>
                </div>
             </div>
             <button pButton icon="pi pi-refresh" label="Refresh" class="p-button-sm p-button-text text-slate-500 font-bold text-[10px]" (click)="reload()"></button>
          </div>
          
          <div class="flex-1 overflow-x-auto">
             <p-table [value]="pendingItems()" styleClass="p-datatable-sm p-datatable-gridlines" [rowHover]="true" [responsiveLayout]="'scroll'">
                <ng-template pTemplate="header">
                  <tr class="text-[9px] uppercase tracking-wider bg-slate-50">
                    <th style="width: 3rem" class="text-center"><input type="checkbox" disabled></th>
                    <th pSortableColumn="employeeName">Name <p-sortIcon field="employeeName"></p-sortIcon></th>
                    <th>Reporting Manager</th>
                    <th>Leave Date</th>
                    <th class="text-center">No of Days</th>
                    <th>Leave Type</th>
                    <th>Leave Category</th>
                    <th>Status</th>
                    <th>Reason</th>
                    <th>Applied On</th>
                  </tr>
                </ng-template>
                <ng-template pTemplate="body" let-row>
                  <tr class="text-[10px] font-bold text-slate-600 border-b border-slate-100">
                    <td class="text-center"><input type="checkbox"></td>
                    <td class="text-blue-600 font-black">{{ row.employeeName }}</td>
                    <td class="text-slate-400">{{ row.reportingManager || '—' }}</td>
                    <td class="text-slate-500">{{ row.startDate | date:'dd-MM-yyyy' }}</td>
                    <td class="text-center text-slate-800">{{ row.days }}</td>
                    <td><span class="px-2 py-0.5 bg-slate-100 rounded text-slate-600 border border-slate-200 uppercase text-[9px]">{{ row.leaveType }}</span></td>
                    <td><span class="text-slate-500 uppercase">{{ row.leaveCategory || 'PAID' }}</span></td>
                    <td>
                       <span [class]="row.status === 'REQUESTED' ? 'text-orange-500' : 'text-emerald-500'" class="uppercase text-[9px]">
                          ● {{ row.status === 'REQUESTED' ? 'PENDING' : row.status }}
                       </span>
                    </td>
                    <td class="truncate max-w-[150px] text-slate-400 font-normal italic">{{ row.reason || 'No reason provided' }}</td>
                    <td class="text-slate-400">{{ row.createdAt | date:'dd-MM-yyyy HH:mm' }}</td>
                  </tr>
                </ng-template>
                <ng-template pTemplate="emptymessage">
                  <tr>
                    <td colspan="10" class="p-16 text-center text-slate-300 italic font-normal text-xs uppercase tracking-[3px]">
                      No records found..!!
                    </td>
                  </tr>
                </ng-template>
             </p-table>
          </div>
        </ng-container>

        <!-- Tab content for My Requests -->
        <ng-container *ngIf="activeTab() === 'my'">
          <div class="p-3 border-b border-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-[2px] flex justify-between items-center bg-slate-50/50">
             <div class="flex items-center gap-6">
                <div class="flex flex-col gap-1">
                   <span class="text-[9px] text-slate-400">Leave Date</span>
                   <div class="flex items-center gap-2">
                      <p-calendar [(ngModel)]="filterDates.from" dateFormat="dd-mm-yy" [showIcon]="false" styleClass="p-inputtext-sm w-32" appendTo="body"></p-calendar>
                      <p-calendar [(ngModel)]="filterDates.to" dateFormat="dd-mm-yy" [showIcon]="false" styleClass="p-inputtext-sm w-32" appendTo="body"></p-calendar>
                      <button pButton icon="pi pi-search" label="Search" class="p-button-sm p-button-secondary bg-slate-100 border-slate-200 text-slate-700 font-bold text-[10px] h-[31px] px-3"></button>
                   </div>
                </div>
             </div>
             <button pButton icon="pi pi-refresh" label="Refresh" class="p-button-sm p-button-text text-slate-500 font-bold text-[10px]" (click)="reload()"></button>
          </div>

          <!-- My Request Sub-tabs -->
          <div class="flex border-b border-slate-100 bg-white">
             <button 
               (click)="myTab.set('approved')"
               [class]="myTab() === 'approved' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-50'"
               class="px-4 py-2 text-[9px] font-bold uppercase tracking-wider transition-colors">
               Approved Leaves ({{ approvedCount() }})
             </button>
             <button 
               (click)="myTab.set('rejected')"
               [class]="myTab() === 'rejected' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-50'"
               class="px-4 py-2 text-[9px] font-bold uppercase tracking-wider transition-colors">
               Rejected Leaves ({{ rejectedCount() }})
             </button>
          </div>

          <div class="flex-1 overflow-x-auto">
             <p-table [value]="myItems()" styleClass="p-datatable-sm p-datatable-gridlines" [rowHover]="true" [responsiveLayout]="'scroll'">
                <ng-template pTemplate="header">
                  <tr class="text-[9px] uppercase tracking-wider bg-slate-50">
                    <th>Leave Date</th>
                    <th class="text-center">No of Days</th>
                    <th>Reason</th>
                    <th>Applied On</th>
                    <th>{{ myTab() === 'approved' ? 'Approved Date & Time' : 'Rejected Date & Time' }}</th>
                    <th>{{ myTab() === 'approved' ? 'Approved By' : 'Rejected By' }}</th>
                  </tr>
                </ng-template>
                <ng-template pTemplate="body" let-row>
                  <tr class="text-[10px] font-bold text-slate-600 border-b border-slate-100">
                    <td class="text-slate-500">{{ row.startDate | date:'dd-MM-yyyy' }}</td>
                    <td class="text-center text-slate-800">{{ row.days }}</td>
                    <td class="truncate max-w-[200px] text-slate-400 font-normal italic">{{ row.reason || 'No reason provided' }}</td>
                    <td class="text-slate-400">{{ row.createdAt | date:'dd-MM-yyyy HH:mm' }}</td>
                    <td class="text-slate-400">{{ row.decisionAt | date:'dd-MM-yyyy HH:mm' || '—' }}</td>
                    <td class="text-slate-700">{{ row.approverName || '—' }}</td>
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
          </div>
        </ng-container>
      </div>
    </div>

    <!-- Floating Action Button -->
    <button 
      (click)="showApplyDialog.set(true)"
      class="fixed bottom-6 right-6 w-12 h-12 bg-emerald-500 text-white rounded-full shadow-lg hover:bg-emerald-600 flex items-center justify-center transition-transform hover:scale-110 z-50">
      <span class="pi pi-plus text-xl"></span>
    </button>

    <!-- Apply Leave Dialog -->
    <p-dialog [(visible)]="showApplyDialog" [header]="'Apply Leave'" [modal]="true" [style]="{width: '450px'}" styleClass="p-fluid">
       <div class="flex flex-col gap-4 mt-2">
          <!-- Leave Category -->
          <div class="flex flex-col gap-1">
             <label class="text-[11px] font-bold text-slate-600">Leave Category</label>
             <p-dropdown [options]="categories" [(ngModel)]="applyForm.category" placeholder="Select Leave category" styleClass="text-sm"></p-dropdown>
          </div>

          <!-- Full/Half Day -->
          <div class="flex gap-4 items-center mt-1">
             <div class="flex items-center gap-2">
                <p-radioButton name="durationType" value="FULL" [(ngModel)]="applyForm.durationType" inputId="full"></p-radioButton>
                <label for="full" class="text-xs font-bold text-slate-700 cursor-pointer">Full day</label>
             </div>
             <div class="flex items-center gap-2">
                <p-radioButton name="durationType" value="HALF" [(ngModel)]="applyForm.durationType" inputId="half"></p-radioButton>
                <label for="half" class="text-xs font-bold text-slate-700 cursor-pointer">Half day</label>
             </div>
          </div>

          <!-- Dates -->
          <div class="grid grid-cols-2 gap-4">
             <div class="flex flex-col gap-1">
                <label class="text-[11px] font-bold text-slate-600">From</label>
                <p-calendar [(ngModel)]="applyForm.startDate" dateFormat="dd-mm-yy" placeholder="dd-mm-yyyy" styleClass="text-sm" appendTo="body"></p-calendar>
             </div>
             <div class="flex flex-col gap-1">
                <label class="text-[11px] font-bold text-slate-600">To</label>
                <p-calendar [(ngModel)]="applyForm.endDate" dateFormat="dd-mm-yy" placeholder="dd-mm-yyyy" styleClass="text-sm" appendTo="body" [minDate]="applyForm.startDate"></p-calendar>
             </div>
          </div>

          <!-- Leave Type -->
          <div class="flex flex-col gap-1">
             <label class="text-[11px] font-bold text-slate-600">Leave Type</label>
             <p-dropdown [options]="leaveTypes" [(ngModel)]="applyForm.type" placeholder="Select leave type" styleClass="text-sm"></p-dropdown>
          </div>

          <!-- Remarks -->
          <div class="flex flex-col gap-1">
             <label class="text-[11px] font-bold text-slate-600">Leave Remark</label>
             <textarea pInputTextarea [rows]="4" [(ngModel)]="applyForm.remark" placeholder="Enter leave remark.." class="text-sm"></textarea>
          </div>

          <!-- Submit -->
          <div class="mt-2">
             <button pButton type="button" label="Submit" class="p-button-outlined p-button-success w-24 h-9 font-bold text-xs" (click)="submitLeave()"></button>
          </div>
       </div>
    </p-dialog>
  `,
  styles: [`
    :host ::ng-deep .p-button.p-button-info {
      background: #0ea5e9;
      border: none;
      font-weight: 700;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    table th {
       letter-spacing: 1px;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeaveRegisterPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  readonly items = signal<LeaveRow[]>([])
  readonly loading = signal(false)
  readonly activeTab = signal<'register' | 'pending' | 'my'>('register')
  
  readonly showApplyDialog = signal(false)
  
  readonly filterDates = {
    from: new Date(2023, 3, 1),
    to: new Date(2024, 2, 31)
  }

  applyForm = {
    category: '',
    durationType: 'FULL',
    startDate: null as Date | null,
    endDate: null as Date | null,
    type: '',
    remark: ''
  }

  categories = [
    { label: 'Paid', value: 'PAID' },
    { label: 'Unpaid', value: 'UNPAID' }
  ]

  leaveTypes = [
    { label: 'Casual Leave', value: 'CL' },
    { label: 'Sick Leave', value: 'SL' },
    { label: 'Privilege Leave', value: 'PL' },
    { label: 'Loss of Pay', value: 'LOP' }
  ]

  monthLabels = ['Apr 2023', 'May 2023', 'Jun 2023', 'Jul 2023', 'Aug 2023', 'Sep 2023', 'Oct 2023', 'Nov 2023', 'Dec 2023', 'Jan 2024', 'Feb 2024', 'Mar 2024']

  readonly pendingCount = computed(() => this.items().filter(x => x.status === 'REQUESTED' || x.status === 'PENDING').length)
  readonly pendingItems = computed(() => this.items().filter(x => x.status === 'REQUESTED' || x.status === 'PENDING'))
  
  readonly myTab = signal<'approved' | 'rejected'>('approved')
  readonly myItems = computed(() => {
    const status = this.myTab() === 'approved' ? 'APPROVED' : 'REJECTED'
    return this.items().filter(x => x.status === status) // In real app, would filter by current user ID too
  })

  readonly approvedCount = computed(() => this.items().filter(x => x.status === 'APPROVED').length)
  readonly rejectedCount = computed(() => this.items().filter(x => x.status === 'REJECTED').length)

  constructor() {
    this.reload()
  }

  submitLeave() {
    if (!this.applyForm.startDate || !this.applyForm.endDate || !this.applyForm.type) {
      alert('Please fill all required fields')
      return
    }

    if (this.applyForm.endDate < this.applyForm.startDate) {
      alert('Error: "To" date cannot be less than "From" date')
      return
    }

    const payload = {
      startDate: this.applyForm.startDate,
      endDate: this.applyForm.endDate,
      type: this.applyForm.type, // Fixed: Using type instead of category
      reason: this.applyForm.remark
    }

    this.http.post('/api/v1/attendance/leave', payload).subscribe({
      next: () => {
        this.showApplyDialog.set(false)
        this.reload()
        // Reset form
        this.applyForm = {
          category: '',
          durationType: 'FULL',
          startDate: null,
          endDate: null,
          type: '',
          remark: ''
        }
      },
      error: (err) => alert('Error applying leave: ' + (err.error?.message || 'Server error'))
    })
  }

  getMonthLeaveCount(row: LeaveRow, monthIndex: number) {
    const leaves = this.items().filter(x => {
      const d = new Date(x.startDate)
      return x.employeeName === row.employeeName && d.getMonth() === monthIndex && (x.status === 'APPROVED' || x.status === 'PENDING')
    })
    return leaves.reduce((acc, curr) => acc + curr.days, 0)
  }

  reload() {
    this.loading.set(true)
    this.http.get<any[]>('/api/v1/attendance/leaves')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.items.set(res.map(x => ({
            id: x.id,
            employeeName: x.requester?.name || 'Unknown',
            reportingManager: x.requester?.reportingTo?.name,
            leaveType: x.type,
            leaveCategory: x.category || 'PAID',
            startDate: x.startDate,
            endDate: x.endDate,
            days: this.calcDays(x.startDate, x.endDate),
            status: x.status,
            reason: x.reason,
            createdAt: x.createdAt,
            decisionAt: x.decisionAt,
            approverName: x.approver?.name
          })))
          this.loading.set(false)
        },
        error: () => this.loading.set(false)
      })
  }

  private calcDays(start: string, end: string) {
    const s = new Date(start)
    const e = new Date(end)
    const diff = e.getTime() - s.getTime()
    return Math.max(1, Math.round(diff / (1000 * 60 * 60 * 24)) + 1)
  }
}
