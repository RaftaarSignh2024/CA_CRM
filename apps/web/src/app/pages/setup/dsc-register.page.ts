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
import { CheckboxModule } from 'primeng/checkbox'
import { MenuModule } from 'primeng/menu'
import { MenuItem } from 'primeng/api'
import { DialogModule } from 'primeng/dialog'
import { InputTextarea } from 'primeng/inputtextarea'
import { DropdownModule } from 'primeng/dropdown'

type DscRow = {
  id: string
  panNo: string
  name: string
  relatedCompany: string
  custodianName: string
  validTillDate: string
  issuingAuthority: string
  createdAt: string
  createdBy?: string
  status?: string // Logic-based status
  remark?: string
  fatherName?: string
  aadharNo?: string
  clientId?: string
  client?: { address?: string }
}

@Component({
  selector: 'app-dsc-register-page',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, FormsModule, ButtonModule, InputTextModule, TableModule, TagModule, CheckboxModule, MenuModule, DialogModule, InputTextarea, DropdownModule, DatePipe, DecimalPipe],
  template: `
    <div class="app-card px-4 py-3 mb-4">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">Utilities</div>
          <div class="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <span class="pi pi-id-card text-blue-600"></span> DSC Register
          </div>
        </div>
        <div class="flex items-center gap-2">
           <button pButton type="button" class="p-button-sm p-button-success" icon="pi pi-plus" label="Add New DSC" (click)="router.navigateByUrl('/app/new-dsc')"></button>
           <button pButton type="button" class="p-button-sm p-button-outlined p-button-info" icon="pi pi-upload" label="Import DSC" (click)="router.navigateByUrl('/app/import/dsc-data')"></button>
           <button pButton type="button" class="p-button-sm p-button-outlined p-button-warning" icon="pi pi-key" label="Use DSC" (click)="openUseDsc()"></button>
           <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary" icon="pi pi-download" label="Export"></button>
           <button pButton type="button" class="p-button-sm p-button-danger" icon="pi pi-graduation-cap" label="Learn"></button>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-4 gap-4 mb-4">
      <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg flex overflow-hidden shadow-sm">
        <div class="w-12 bg-blue-500 flex items-center justify-center text-white"><span class="pi pi-list"></span></div>
        <div class="flex-1 p-3 flex items-center justify-between">
          <span class="text-blue-500 font-bold uppercase text-xs">Total</span>
          <span class="text-xl font-bold text-slate-700 dark:text-slate-200">{{ total() }}</span>
        </div>
      </div>
      <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg flex overflow-hidden shadow-sm">
        <div class="w-12 bg-emerald-500 flex items-center justify-center text-white"><span class="pi pi-check-circle"></span></div>
        <div class="flex-1 p-3 flex items-center justify-between">
          <span class="text-emerald-500 font-bold uppercase text-xs">Active</span>
          <span class="text-xl font-bold text-slate-700 dark:text-slate-200">{{ stats().active }}</span>
        </div>
      </div>
      <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg flex overflow-hidden shadow-sm">
        <div class="w-12 bg-orange-500 flex items-center justify-center text-white"><span class="pi pi-exclamation-triangle"></span></div>
        <div class="flex-1 p-3 flex items-center justify-between">
          <span class="text-orange-500 font-bold uppercase text-xs">Expiring This Month</span>
          <span class="text-xl font-bold text-slate-700 dark:text-slate-200">{{ stats().expiring }}</span>
        </div>
      </div>
      <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg flex overflow-hidden shadow-sm">
        <div class="w-12 bg-rose-500 flex items-center justify-center text-white"><span class="pi pi-times-circle"></span></div>
        <div class="flex-1 p-3 flex items-center justify-between">
          <span class="text-rose-500 font-bold uppercase text-xs">Expired</span>
          <span class="text-xl font-bold text-slate-700 dark:text-slate-200">{{ stats().expired }}</span>
        </div>
      </div>
    </div>

    <div class="app-card p-4">
      <div class="flex items-center justify-between mb-4">
        <button pButton type="button" class="p-button-danger p-button-outlined p-button-sm" icon="pi pi-trash" label="Delete" [disabled]="!selectedItems.length"></button>
        <div class="flex items-center gap-2">
          <span class="text-sm text-slate-500">Search:</span>
          <input pInputText type="text" class="p-inputtext-sm w-64" placeholder="Search PAN / Name..." [(ngModel)]="searchQ" (ngModelChange)="reload()" />
        </div>
      </div>

      <p-table 
        [value]="items()" 
        [loading]="loading()" 
        [(selection)]="selectedItems"
        dataKey="id"
        styleClass="p-datatable-sm"
        [rowHover]="true"
      >
        <ng-template pTemplate="header">
          <tr>
            <th style="width: 4rem"><p-tableHeaderCheckbox></p-tableHeaderCheckbox></th>
            <th style="width: 50px">#</th>
            <th pSortableColumn="panNo">PAN No. <p-sortIcon field="panNo"></p-sortIcon></th>
            <th pSortableColumn="name">Name <p-sortIcon field="name"></p-sortIcon></th>
            <th>Related Company</th>
            <th>Custodian</th>
            <th>Valid Till Date</th>
            <th>Issuing Authority</th>
            <th class="text-right">Action</th>
          </tr>
        </ng-template>
        <ng-template pTemplate="body" let-row let-i="rowIndex">
          <tr>
            <td><p-tableCheckbox [value]="row"></p-tableCheckbox></td>
            <td class="text-slate-400 text-xs">{{ i + 1 }}</td>
            <td>
              <div class="flex flex-col">
                <span class="font-bold text-slate-700 dark:text-slate-200">{{ row.panNo }}</span>
                <span class="text-[10px] text-slate-400 italic">Created by: {{ row.createdBy || 'SYSTEM' }}</span>
              </div>
            </td>
            <td>
              <div class="flex items-center gap-2">
                <div class="flex flex-col min-w-0">
                  <span class="font-bold text-slate-800 dark:text-slate-100 truncate uppercase">{{ row.name }}</span>
                  <span class="text-[10px] text-slate-400">Created On: {{ row.createdAt | date:'dd-MMM-yyyy' }}</span>
                </div>
                <p-tag *ngIf="getStatus(row) === 'expired'" value="Expired" severity="danger" styleClass="text-[9px] uppercase"></p-tag>
                <p-tag *ngIf="getStatus(row) === 'expiring'" value="Expiring This Month" severity="warning" styleClass="text-[9px] uppercase"></p-tag>
              </div>
            </td>
            <td class="text-sm font-semibold text-slate-600 dark:text-slate-300">{{ row.relatedCompany }}</td>
            <td class="text-sm text-slate-700 dark:text-slate-200 uppercase">{{ row.custodianName }}</td>
            <td class="text-sm font-mono">{{ row.validTillDate | date:'dd-MMM-yyyy' }}</td>
            <td class="text-xs font-bold text-slate-500 uppercase">{{ row.issuingAuthority }}</td>
            <td class="text-right">
               <button pButton type="button" class="p-button-text p-button-sm p-button-secondary" 
                 label="Action" icon="pi pi-chevron-down" iconPos="right"
                 (click)="activeRow = row; menu.toggle($event)"></button>
            </td>
          </tr>
        </ng-template>
        <ng-template pTemplate="emptymessage">
          <tr>
            <td colspan="9" class="text-center py-8 text-slate-500">No DSC Records Found!!</td>
          </tr>
        </ng-template>
      </p-table>
    </div>

    <p-menu #menu [model]="menuItems" [popup]="true" appendTo="body"></p-menu>

    <p-dialog [(visible)]="renewVisible" [modal]="true" [style]="{width: '700px'}" header="Renew DSC" [closable]="true">
      <div class="p-4" *ngIf="activeRow">
        <div class="grid grid-cols-4 gap-4 pb-4 border-b border-slate-200 mb-6 text-center">
          <div class="flex flex-col">
            <span class="text-[10px] uppercase font-bold text-slate-400">PAN No.</span>
            <span class="text-sm font-semibold text-slate-700">{{ activeRow.panNo }}</span>
          </div>
          <div class="flex flex-col">
            <span class="text-[10px] uppercase font-bold text-slate-400">Name</span>
            <span class="text-sm font-semibold text-slate-700">{{ activeRow.name }}</span>
          </div>
          <div class="flex flex-col">
            <span class="text-[10px] uppercase font-bold text-slate-400">Related Company</span>
            <span class="text-sm font-semibold text-slate-700">{{ activeRow.relatedCompany }}</span>
          </div>
          <div class="flex flex-col">
            <span class="text-[10px] uppercase font-bold text-slate-400">Valid Till Date</span>
            <span class="text-sm font-semibold text-slate-700">{{ activeRow.validTillDate | date:'dd-MMM-yyyy' }}</span>
          </div>
        </div>

        <div class="flex flex-col gap-4 max-w-lg mx-auto">
          <div class="grid grid-cols-[150px_1fr] items-center gap-4">
            <label class="text-right text-sm font-bold text-slate-600">Valid Till Date<span class="text-red-500">*</span></label>
            <input pInputText type="date" [(ngModel)]="renewForm.validTillDate" class="w-full" />
          </div>
          <div class="grid grid-cols-[150px_1fr] items-center gap-4">
            <label class="text-right text-sm font-bold text-slate-600">Custodian Name<span class="text-red-500">*</span></label>
            <input pInputText [(ngModel)]="renewForm.custodianName" class="w-full" placeholder="Enter Custodian Name" />
          </div>
          <div class="grid grid-cols-[150px_1fr] items-start gap-4">
            <label class="text-right text-sm font-bold text-slate-600 pt-2">Remark</label>
            <textarea pInputTextarea [rows]="4" [(ngModel)]="renewForm.remark" class="w-full" placeholder="Enter Remark"></textarea>
          </div>
        </div>

        <div class="flex items-center justify-center gap-3 mt-8 pt-6 border-t border-slate-100">
          <button pButton type="button" class="p-button-success p-button-outlined p-button-sm px-6" label="Submit" (click)="submitRenew()" [loading]="renewLoading"></button>
          <button pButton type="button" class="p-button-danger p-button-outlined p-button-sm px-6" label="Cancel" (click)="renewVisible = false"></button>
        </div>
      </div>
    </p-dialog>

    <p-dialog [(visible)]="deleteVisible" [modal]="true" [closable]="false" [style]="{width: '450px', borderRadius: '1rem'}" header="Confirm Deletion">
      <div class="text-center py-6">
        <div class="h-20 w-20 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
          <i class="pi pi-exclamation-triangle text-4xl"></i>
        </div>
        <div class="text-xl font-black text-slate-900 mb-2">Are you sure?</div>
        <p class="text-slate-500 mb-8 px-4">
          You are about to delete the DSC record for <span class="font-bold text-slate-700">"{{ activeRow?.name }}"</span>. 
          This action cannot be undone.
        </p>
        <div class="flex gap-3 px-4">
          <button pButton label="Yes, Delete" class="flex-1 h-12 p-button-danger shadow-lg" (click)="submitDelete()" [loading]="deleteLoading"></button>
          <button pButton label="Cancel" class="flex-1 h-12 p-button-outlined p-button-secondary" (click)="deleteVisible = false"></button>
        </div>
      </div>
    </p-dialog>

    <p-dialog [(visible)]="successVisible" [modal]="true" [closable]="true" [style]="{width: '400px', borderRadius: '1rem'}" header="Success">
      <div class="text-center py-6">
        <div class="h-20 w-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
          <i class="pi pi-check-circle text-4xl"></i>
        </div>
        <div class="text-xl font-black text-slate-900 mb-2">Action Successful</div>
        <p class="text-slate-500 mb-8 px-4">The DSC record has been deleted successfully.</p>
        <button pButton label="Great!" class="w-full h-12 p-button-success shadow-lg" (click)="successVisible = false"></button>
      </div>
    </p-dialog>

    <!-- Use DSC Dialog -->
    <p-dialog [(visible)]="useDscVisible" [modal]="true" [style]="{width: '800px', borderRadius: '1rem'}" header="Use DSC" [closable]="true">
      <div class="p-8">
        <div class="flex flex-col gap-6 max-w-2xl mx-auto">
          <!-- Company Dropdown (Selects DSC Record) -->
          <div class="grid grid-cols-[180px_1fr] items-center gap-6">
            <label class="text-right text-base font-bold text-slate-700">Company<span class="text-red-500">*</span></label>
            <p-dropdown [options]="dscOptions" [(ngModel)]="selectedDscId" (onChange)="onDscSelect()" 
              placeholder="Select Company" styleClass="w-full h-12 flex items-center" [filter]="true"></p-dropdown>
          </div>

          <!-- Name (Read-only) -->
          <div class="grid grid-cols-[180px_1fr] items-center gap-6">
            <label class="text-right text-base font-bold text-slate-700">Name<span class="text-red-500">*</span></label>
            <input pInputText [value]="useDscForm.name" class="w-full h-12 bg-slate-50 font-bold" readonly placeholder="Name will appear here" />
          </div>

          <!-- PAN No. (Read-only) -->
          <div class="grid grid-cols-[180px_1fr] items-center gap-6">
            <label class="text-right text-base font-bold text-slate-700">PAN No.<span class="text-red-500">*</span></label>
            <input pInputText [value]="useDscForm.panNo" class="w-full h-12 bg-slate-50 font-mono" readonly placeholder="PAN will appear here" />
          </div>

          <!-- Usage Purpose -->
          <div class="grid grid-cols-[180px_1fr] items-start gap-6">
            <label class="text-right text-base font-bold text-slate-700 pt-3">Usage Purpose<span class="text-red-500">*</span></label>
            <textarea pInputTextarea [rows]="6" [(ngModel)]="useDscForm.purpose" class="w-full p-4 text-base" placeholder="Enter Usage Purpose"></textarea>
          </div>
        </div>

        <!-- Actions -->
        <div class="flex items-center justify-start gap-3 mt-10 pl-[204px]">
          <button pButton type="button" class="p-button-success p-button-outlined h-11 px-8" label="Submit" (click)="submitUseDsc()" [loading]="useDscLoading"></button>
          <button pButton type="button" class="p-button-danger p-button-outlined h-11 px-8" label="Cancel" (click)="useDscVisible = false"></button>
        </div>
      </div>
    </p-dialog>
  `,
  styles: [`
    :host ::ng-deep .p-datatable .p-datatable-thead > tr > th {
      background: #f8fafc;
      color: #64748b;
      font-size: 0.75rem;
      text-transform: uppercase;
      font-weight: 700;
      border-bottom: 2px solid #e2e8f0;
    }
    :host ::ng-deep .p-datatable .p-datatable-tbody > tr {
      border-bottom: 1px solid #f1f5f9;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DscRegisterPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  readonly items = signal<DscRow[]>([])
  readonly total = signal(0)
  readonly loading = signal(false)
  searchQ = ''
  selectedItems: DscRow[] = []
  activeRow?: DscRow
  
  renewVisible = false
  renewLoading = false
  renewForm = {
    validTillDate: '',
    custodianName: '',
    remark: ''
  }

  deleteVisible = false
  deleteLoading = false
  successVisible = false

  useDscVisible = false
  useDscLoading = false
  selectedDscId = ''
  useDscForm = {
    name: '',
    panNo: '',
    purpose: ''
  }

  allDscs: any[] = []
  dscOptions: any[] = []

  readonly menuItems: MenuItem[] = [
    { 
      label: 'Renew', 
      icon: 'pi pi-refresh',
      command: () => this.onRenew(this.activeRow)
    },
    { 
      label: 'Download Consent Form', 
      icon: 'pi pi-file-pdf',
      command: () => this.onDownloadConsent(this.activeRow)
    },
    { 
      label: 'Edit', 
      icon: 'pi pi-pencil',
      command: () => this.onEdit(this.activeRow)
    },
    { 
      separator: true
    },
    { 
      label: 'Delete', 
      icon: 'pi pi-trash',
      styleClass: 'text-red-500',
      command: () => this.onDelete(this.activeRow)
    }
  ]

  readonly stats = computed(() => {
    const list = this.items()
    const now = new Date()
    const thisMonth = now.getMonth()
    const thisYear = now.getFullYear()

    return {
      active: list.filter(x => new Date(x.validTillDate) > now).length,
      expired: list.filter(x => new Date(x.validTillDate) < now).length,
      expiring: list.filter(x => {
        const d = new Date(x.validTillDate)
        return d > now && d.getMonth() === thisMonth && d.getFullYear() === thisYear
      }).length
    }
  })

  constructor() {
    this.reload()
  }

  getStatus(row: DscRow) {
    const now = new Date()
    const validDate = new Date(row.validTillDate)
    if (validDate < now) return 'expired'
    
    const thisMonth = now.getMonth()
    const thisYear = now.getFullYear()
    if (validDate.getMonth() === thisMonth && validDate.getFullYear() === thisYear) return 'expiring'
    
    return 'active'
  }

  reload() {
    this.loading.set(true)
    this.http.get<{ items: DscRow[], total: number }>('/api/v1/dsc', { 
      params: { 
        search: this.searchQ,
        page: '1',
        pageSize: '100'
      } 
    })
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe({
      next: (res) => {
        this.items.set(res.items || [])
        this.total.set(res.total || 0)
        this.loading.set(false)
      },
      error: () => {
        this.items.set([])
        this.total.set(0)
        this.loading.set(false)
      }
    })
  }

  onRenew(row?: DscRow) {
    if (!row) return
    this.activeRow = row
    this.renewForm = {
      validTillDate: '',
      custodianName: row.custodianName,
      remark: row.remark || ''
    }
    this.renewVisible = true
  }

  submitRenew() {
    if (!this.activeRow || !this.renewForm.validTillDate || !this.renewForm.custodianName) {
      alert('Please fill all required fields')
      return
    }

    this.renewLoading = true
    const payload = {
      validTillDate: new Date(this.renewForm.validTillDate).toISOString(),
      custodianName: this.renewForm.custodianName,
      remark: this.renewForm.remark
    }

    this.http.put(`/api/v1/dsc/${this.activeRow.id}`, payload)
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe({
      next: () => {
        this.renewLoading = false
        this.renewVisible = false
        this.reload()
      },
      error: (err) => {
        console.error('Renewal failed', err)
        alert('Failed to renew DSC')
        this.renewLoading = false
      }
    })
  }

  onDownloadConsent(row?: DscRow) {
    if (!row) return
    
    this.http.get<any>(`/api/v1/dsc/${row.id}`)
    .subscribe({
      next: (fullData) => {
        const docHtml = this.generateConsentHtml(fullData)
        const blob = new Blob([docHtml], { type: 'application/msword' })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `Consent_Form_${fullData.name.replace(/\s+/g, '_')}.doc`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      },
      error: (err) => {
        console.error('Failed to fetch full DSC data', err)
        alert('Failed to generate consent form')
      }
    })
  }

  private generateConsentHtml(data: any): string {
    const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    const clientAddress = data.client?.address || '________________________________________________'
    
    return `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>Consent Form</title>
      <style>
        body { font-family: 'Calibri', 'Arial', sans-serif; line-height: 1.6; color: #000; padding: 40px; }
        .header { text-align: right; font-weight: bold; margin-bottom: 20px; border-bottom: 1px solid #000; padding-bottom: 5px; }
        .date { margin-bottom: 20px; }
        .to { margin-bottom: 20px; }
        .subject { font-weight: bold; text-decoration: underline; margin-bottom: 20px; }
        .content { text-align: justify; margin-bottom: 30px; }
        .footer { margin-top: 50px; }
        .signature-line { border-top: 1px solid #000; width: 200px; margin-top: 40px; }
      </style>
      </head>
      <body>
        <div class="header">Appendix 1</div>
        <div class="date">Date: ${today}</div>
        <div class="to">
          To,<br>
          M/s. STANFORD CAPITAL<br>
          Chartered Accountants,<br>
          Kind Attn. CA. ____________________
        </div>
        
        <p>Dear Sir,</p>
        
        <div class="subject">Subject: Authorization to obtain and use Digital Signature Certificate</div>
        
        <div class="content">
          With reference to the above subject, I, Mr/Ms. <b>${data.name.toUpperCase()}</b>, 
          s/o Mr/Ms. <b>${(data.fatherName || '____________________').toUpperCase()}</b>, 
          having PAN as <b>${data.panNo.toUpperCase()}</b> and UIDAI Aadhar No. as <b>${data.aadharNo || '____________________'}</b>, 
          having my sole-proprietary business at the above-mentioned address in the name and style of 
          <b>${data.relatedCompany.toUpperCase()}</b> am residing at <b>${clientAddress.toUpperCase()}</b>.
        </div>
        
        <div class="content">
          As required under various laws of India, including, but not limited to, the Income Tax Act, 1961, 
          the Integrated Goods and Services Tax Act, 2017, the Central Goods and Services Tax Act, 2017, 
          the Maharashtra State Goods and Services Tax Act, 2017, etc., a Proprietor's Digital Signature Certificate 
          may be required to verify and authenticate various documents, returns, forms, etc.
        </div>
        
        <div class="content">
          For the same purposes, I hereby irrevocably authorize Mr/Ms. NIZAM SHAIKH, Chartered Accountant, 
          ____________________, to obtain and use, wherever required, my Digital Signature Certificate, 
          in my capacity as Proprietor of M/s. <b>${data.relatedCompany.toUpperCase()}</b>, 
          <b>${clientAddress.toUpperCase()}</b>, under all the laws in India, and the same will be binding on me at all times.
        </div>
        
        <div class="footer">
          Thanking you.<br>
          Yours faithfully,<br><br>
          <div class="signature-line"></div>
          Proprietor
        </div>
      </body>
      </html>
    `
  }

  onEdit(row?: DscRow) {
    if (!row) return
    this.router.navigate(['/app/dsc-edit', row.id])
  }

  onDelete(row?: DscRow) {
    if (!row) return
    this.activeRow = row
    this.deleteVisible = true
  }

  submitDelete() {
    if (!this.activeRow) return
    
    this.deleteLoading = true
    this.http.delete(`/api/v1/dsc/${this.activeRow.id}`)
    .subscribe({
      next: () => {
        this.deleteLoading = false
        this.deleteVisible = false
        this.successVisible = true
        this.reload()
      },
      error: (err) => {
        console.error('Delete failed', err)
        alert('Failed to delete DSC record')
        this.deleteLoading = false
      }
    })
  }

  openUseDsc() {
    this.selectedDscId = ''
    this.useDscForm = { name: '', panNo: '', purpose: '' }
    this.useDscVisible = true
    
    this.http.get<any>('/api/v1/dsc?pageSize=1000').subscribe(res => {
      this.allDscs = res.items
      this.dscOptions = this.allDscs.map(d => ({
        label: d.relatedCompany,
        value: d.id
      }))
    })
  }

  onDscSelect() {
    const selected = this.allDscs.find(d => d.id === this.selectedDscId)
    if (selected) {
      this.useDscForm.name = selected.name
      this.useDscForm.panNo = selected.panNo
    } else {
      this.useDscForm.name = ''
      this.useDscForm.panNo = ''
    }
  }

  submitUseDsc() {
    if (!this.selectedDscId || !this.useDscForm.purpose) {
      alert('Please fill all required fields')
      return
    }

    this.useDscLoading = true
    this.http.post(`/api/v1/dsc/${this.selectedDscId}/usage`, {
      purpose: this.useDscForm.purpose
    }).subscribe({
      next: () => {
        this.useDscLoading = false
        this.useDscVisible = false
        this.successVisible = true
      },
      error: (err) => {
        console.error('Failed to record usage', err)
        this.useDscLoading = false
        alert('Failed to record DSC usage')
      }
    })
  }
}
