import { NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { TableModule } from 'primeng/table'

type ImportRow = {
  email: string
  name: string
  phone?: string
  designation?: string
  employeeCode?: string
  reportingToEmail?: string
  workingUnderEmail?: string
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    const next = text[i + 1]
    if (ch === '"' && inQuotes && next === '"') {
      cell += '"'
      i += 1
      continue
    }
    if (ch === '"') {
      inQuotes = !inQuotes
      continue
    }
    if (!inQuotes && (ch === '\n' || ch === '\r')) {
      if (ch === '\r' && next === '\n') i += 1
      row.push(cell.trim())
      if (row.some((c) => c.length)) rows.push(row)
      row = []
      cell = ''
      continue
    }
    if (!inQuotes && ch === ',') {
      row.push(cell.trim())
      cell = ''
      continue
    }
    cell += ch
  }
  row.push(cell.trim())
  if (row.some((c) => c.length)) rows.push(row)
  return rows
}

@Component({
  selector: 'app-user-import-page',
  standalone: true,
  imports: [NgIf, ButtonModule, TableModule],
  template: `
    <div class="app-card px-4 py-3 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div class="flex items-center gap-2">
        <i class="pi pi-user text-xl text-slate-700 dark:text-slate-200"></i>
        <div class="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Import Users</div>
      </div>
      <div class="flex items-center gap-2">
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary bg-white text-slate-700 border-slate-300 hover:bg-slate-50" icon="pi pi-list" label="Users" (click)="router.navigateByUrl('/app/users')"></button>
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary bg-white text-slate-700 border-slate-300 hover:bg-slate-50" icon="pi pi-plus" label="New User" (click)="router.navigateByUrl('/app/users/create')"></button>
        <button pButton type="button" class="p-button-sm p-button-danger bg-red-500 hover:bg-red-600 border-red-500 text-white" icon="pi pi-book" label="Learn"></button>
      </div>
    </div>

    <div class="mt-4 px-4">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="flex items-center border border-green-200 dark:border-green-800 rounded shadow-sm overflow-hidden bg-white dark:bg-slate-900">
          <div class="bg-green-500 text-white p-3 flex items-center justify-center min-h-[50px] min-w-[50px]">
            <i class="pi pi-check-square text-xl"></i>
          </div>
          <div class="flex-1 p-3 flex justify-between items-center">
            <span class="text-green-500 font-medium text-sm">Active Users</span>
            <span class="text-green-500 font-semibold text-sm">1/100</span>
          </div>
        </div>

        <div class="flex items-center border border-blue-200 dark:border-blue-800 rounded shadow-sm overflow-hidden bg-white dark:bg-slate-900">
          <div class="bg-blue-500 text-white p-3 flex items-center justify-center min-h-[50px] min-w-[50px]">
            <i class="pi pi-exclamation-triangle text-xl"></i>
          </div>
          <div class="flex-1 p-3 flex justify-between items-center">
            <span class="text-blue-500 font-medium text-sm">Users with no tasks</span>
            <span class="text-blue-500 font-semibold text-sm">1</span>
          </div>
        </div>

        <div class="flex items-center border border-orange-200 dark:border-orange-800 rounded shadow-sm overflow-hidden bg-white dark:bg-slate-900">
          <div class="bg-orange-500 text-white p-3 flex items-center justify-center min-h-[50px] min-w-[50px]">
            <i class="pi pi-power-off text-xl"></i>
          </div>
          <div class="flex-1 p-3 flex justify-between items-center">
            <span class="text-orange-500 font-medium text-sm">Users on-leave</span>
            <span class="text-orange-500 font-semibold text-sm">0</span>
          </div>
        </div>

        <div class="flex items-center border border-red-200 dark:border-red-800 rounded shadow-sm overflow-hidden bg-white dark:bg-slate-900">
          <div class="bg-red-500 text-white p-3 flex items-center justify-center min-h-[50px] min-w-[50px]">
            <i class="pi pi-ban text-xl"></i>
          </div>
          <div class="flex-1 p-3 flex justify-between items-center">
            <span class="text-red-500 font-medium text-sm">Profile disabled</span>
            <span class="text-red-500 font-semibold text-sm">0</span>
          </div>
        </div>
      </div>
    </div>

    <div class="mt-6 mx-4 app-card bg-white dark:bg-slate-900 rounded shadow-sm border border-slate-200 dark:border-slate-800 p-6">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h2 class="text-lg font-medium text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-700 pb-2 mb-6">Import Users</h2>
          
          <div class="flex items-start gap-4">
            <label class="text-sm font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap mt-2 min-w-[100px] text-right">Upload File <span class="text-red-500">*</span></label>
            <div>
              <div class="flex items-center gap-2">
                <input type="file" #fileInput accept=".csv,.xls,.xlsx" class="hidden" (change)="onFile($event)" />
                <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300" label="Choose File" (click)="fileInput.click()"></button>
                <span class="text-sm text-slate-600 dark:text-slate-400">{{ selectedFileName() || 'No file chosen' }}</span>
              </div>
              <div class="text-xs text-slate-400 mt-1">Upload Only .xls</div>
              <div *ngIf="fileError()" class="text-xs text-red-500 mt-1">{{ fileError() }}</div>
            </div>
          </div>
          
          <div class="mt-6 flex items-center gap-3 ml-[116px]">
            <button pButton type="button" class="p-button-sm p-button-outlined p-button-success border-green-500 text-green-600 hover:bg-green-50 bg-white" label="Import" (click)="import()" [disabled]="loading() || items().length === 0"></button>
            <button pButton type="button" class="p-button-sm p-button-outlined p-button-danger border-red-500 text-red-600 hover:bg-red-50 bg-white" label="Cancel" (click)="clear()"></button>
          </div>
          
          <div *ngIf="error()" class="mt-3 text-sm text-red-700 dark:text-red-300 ml-[116px]">{{ error() }}</div>
          <div *ngIf="result()" class="mt-3 text-sm text-slate-700 dark:text-slate-200 ml-[116px]">{{ result() }}</div>
        </div>
        
        <div>
          <div class="border-b border-slate-200 dark:border-slate-700 pb-2 mb-6 min-h-[35px] hidden lg:block"></div>
          <!-- Right side is empty based on the UI screenshot -->
        </div>
      </div>
      
      <div class="mt-10">
        <div class="font-bold text-sm text-slate-800 dark:text-slate-200 mb-2">Note :</div>
        <ul class="list-disc pl-5 text-sm text-slate-700 dark:text-slate-300 space-y-1.5">
          <li><strong>Click Here</strong> to <a href="javascript:void(0)" (click)="downloadTemplate()" class="text-blue-600 hover:underline">download the import format.</a></li>
          <li>User manual <a href="https://bit.ly/3GPYcUz" target="_blank" class="text-blue-600 hover:underline">https://bit.ly/3GPYcUz</a> for importing user in bulk in detailed</li>
          <li>User Name, Email ID, Designation is compulsory.</li>
          <li>If <strong>Email ID</strong> is missing then the User will not be imported.</li>
          <li>Please fill the heirarchy wise data in the excel sheet i.e. Start with Partner followed by Manager followed by Employee/Article.</li>
          <li>Do not use (') or (") anywhere in the Import Sheet</li>
          <li>Do not keep empty Spaces inside the cell value</li>
          <li>Any changes in import format field will lead to wrong upload of data.</li>
          <li>ERPCA will not be responsible for the wrong data upload.</li>
        </ul>
      </div>
    </div>

    <div class="mt-4 mx-4 app-card px-3 py-2 bg-white dark:bg-slate-900 rounded shadow-sm border border-slate-200 dark:border-slate-800" *ngIf="items().length">
      <div class="flex items-center justify-between px-1 py-2">
        <div class="app-title">Preview (first 50)</div>
        <div class="text-xs text-slate-500 dark:text-slate-400">{{ items().length }} row(s)</div>
      </div>
      <p-table [value]="items().slice(0, 50)" styleClass="p-datatable-sm">
        <ng-template pTemplate="header">
          <tr>
            <th>Email</th>
            <th>Name</th>
            <th>Phone</th>
            <th>Designation</th>
            <th>Employee Code</th>
            <th>Reporting To (email)</th>
            <th>Working Under (email)</th>
          </tr>
        </ng-template>
        <ng-template pTemplate="body" let-row>
          <tr>
            <td class="app-mono text-xs text-slate-700 dark:text-slate-200">{{ row.email }}</td>
            <td class="text-sm text-slate-900 dark:text-slate-100">{{ row.name }}</td>
            <td class="app-mono text-xs text-slate-700 dark:text-slate-200">{{ row.phone || '—' }}</td>
            <td class="text-sm text-slate-700 dark:text-slate-200">{{ row.designation || '—' }}</td>
            <td class="app-mono text-xs text-slate-700 dark:text-slate-200">{{ row.employeeCode || '—' }}</td>
            <td class="app-mono text-xs text-slate-700 dark:text-slate-200">{{ row.reportingToEmail || '—' }}</td>
            <td class="app-mono text-xs text-slate-700 dark:text-slate-200">{{ row.workingUnderEmail || '—' }}</td>
          </tr>
        </ng-template>
      </p-table>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserImportPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)

  readonly items = signal<ImportRow[]>([])
  readonly loading = signal(false)
  readonly error = signal<string | null>(null)
  readonly result = signal<string | null>(null)
  readonly selectedFileName = signal<string>('')
  readonly fileError = signal<string | null>(null)

  onFile(evt: Event) {
    this.error.set(null)
    this.result.set(null)
    this.fileError.set(null)
    this.selectedFileName.set('')
    this.items.set([])
    const input = evt.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return

    this.selectedFileName.set(file.name)
    const ext = file.name.split('.').pop()?.toLowerCase()
    
    if (ext !== 'xls' && ext !== 'xlsx' && ext !== 'csv') {
      this.fileError.set('Invalid file format. Please upload .xls, .xlsx or .csv files only.')
      return
    }

    if (ext === 'xls' || ext === 'xlsx') {
       this.fileError.set('Excel parsing is not implemented in this demo. Please use CSV format.')
       return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      const rows = parseCsv(text)
      if (!rows.length) {
        this.error.set('Empty file')
        return
      }
      const header = rows[0].map((h) => h.trim())
      const idx = (name: string) => header.indexOf(name)
      const emailI = idx('email')
      const nameI = idx('name')
      if (emailI < 0 || nameI < 0) {
        this.error.set('CSV must include header columns: email,name')
        return
      }
      const phoneI = idx('phone')
      const designationI = idx('designation')
      const employeeCodeI = idx('employeeCode')
      const reportingToEmailI = idx('reportingToEmail')
      const workingUnderEmailI = idx('workingUnderEmail')
      const items: ImportRow[] = rows.slice(1).map((r) => ({
        email: r[emailI] ?? '',
        name: r[nameI] ?? '',
        phone: phoneI >= 0 ? (r[phoneI] ?? '') : undefined,
        designation: designationI >= 0 ? (r[designationI] ?? '') : undefined,
        employeeCode: employeeCodeI >= 0 ? (r[employeeCodeI] ?? '') : undefined,
        reportingToEmail: reportingToEmailI >= 0 ? (r[reportingToEmailI] ?? '') : undefined,
        workingUnderEmail: workingUnderEmailI >= 0 ? (r[workingUnderEmailI] ?? '') : undefined,
      }))
      this.items.set(items.filter((x) => x.email && x.name))
    }
    reader.readAsText(file)
  }

  clear() {
    this.items.set([])
    this.error.set(null)
    this.result.set(null)
    this.selectedFileName.set('')
    this.fileError.set(null)
  }

  import() {
    const items = this.items()
    if (!items.length) return
    this.loading.set(true)
    this.http
      .post<{ created: number; skipped: number }>('/api/v1/users/import', { items })
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (res) => {
          this.result.set(`Imported: ${res.created}, skipped(existing): ${res.skipped}`)
          this.loading.set(false)
        },
        error: (e) => {
          this.error.set(typeof e?.error?.message === 'string' ? e.error.message : 'Import failed')
          this.loading.set(false)
        },
      })
  }

  downloadTemplate() {
    const header = ['email', 'name', 'phone', 'designation', 'employeeCode', 'reportingToEmail', 'workingUnderEmail']
    const csv = `${header.join(',')}\n`
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'users_import_template.csv'
    a.click()
    URL.revokeObjectURL(url)
  }
}
