import { NgIf, NgFor } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { CustomerLearnDialogComponent } from './customer-learn-dialog.component'

type FormatPick = { label: string; value: 'detailed' | 'minimal' }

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
  selector: 'app-customer-import-page',
  standalone: true,
  imports: [NgIf, NgFor, FormsModule, ButtonModule, DropdownModule, InputTextModule, CustomerLearnDialogComponent],
  template: `
    <div class="app-card px-4 py-3 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div class="flex items-center gap-2">
        <i class="pi pi-users text-xl text-slate-700 dark:text-slate-200"></i>
        <div class="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Customer</div>
      </div>
      <div class="flex items-center gap-2 flex-wrap">
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary bg-white text-slate-700 border-slate-300 hover:bg-slate-50" icon="pi pi-plus" label="New Customer" (click)="router.navigateByUrl('/app/customers/new')"></button>
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary bg-white text-slate-700 border-slate-300 hover:bg-slate-50" icon="pi pi-users" label="Customer Group" (click)="router.navigateByUrl('/app/customers/groups')"></button>
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary bg-white text-slate-700 border-slate-300 hover:bg-slate-50" icon="pi pi-download" label="Import" (click)="noop()"></button>
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary bg-white text-slate-700 border-slate-300 hover:bg-slate-50" icon="pi pi-table" label="Customer Index" (click)="router.navigateByUrl('/app/customers/index')"></button>
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary bg-white text-slate-700 border-slate-300 hover:bg-slate-50" icon="pi pi-th-large" label="Customer Matrix" (click)="router.navigateByUrl('/app/matrix')"></button>
        <button pButton type="button" class="p-button-sm p-button-danger bg-red-500 hover:bg-red-600 border-red-500 text-white" icon="pi pi-graduation-cap" label="Learn" (click)="learnVisible = true"></button>
      </div>
    </div>

    <div class="mt-4 grid grid-cols-12 gap-6 px-4">
      <!-- Import New Card -->
      <div class="col-span-12 lg:col-span-6 app-card bg-white dark:bg-slate-900 rounded shadow-sm border border-slate-200 dark:border-slate-800 p-6">
        <h2 class="text-lg font-medium text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-700 pb-2 mb-6">Import Customer (New)</h2>
        
        <div class="space-y-4">
          <div class="flex items-start gap-4">
            <label class="text-sm font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap mt-2 min-w-[120px] text-right">Branch</label>
            <input pInputText class="w-full max-w-[300px] p-inputtext-sm" [(ngModel)]="newBranch" placeholder="Select Branch" />
          </div>

          <div class="flex items-start gap-4">
            <label class="text-sm font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap mt-2 min-w-[120px] text-right">Formate Type <span class="text-red-500">*</span></label>
            <p-dropdown class="w-full max-w-[300px]" styleClass="w-full p-inputtext-sm" [options]="formatOptions" [(ngModel)]="newFormat" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
          </div>

          <div class="flex items-start gap-4">
            <label class="text-sm font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap mt-2 min-w-[120px] text-right">Upload File <span class="text-red-500">*</span></label>
            <div>
              <div class="flex items-center gap-2">
                <input type="file" #fileInputNew accept=".csv,text/csv" class="hidden" (change)="onNewFile($event)" />
                <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300" label="Choose File" (click)="fileInputNew.click()"></button>
                <span class="text-sm text-slate-600 dark:text-slate-400">{{ selectedNewFileName() || 'No file chosen' }}</span>
              </div>
              <div class="text-xs text-slate-400 mt-1">Upload Only .csv</div>
            </div>
          </div>
          
          <div class="mt-6 flex items-center gap-3 ml-[136px]">
            <button pButton type="button" class="p-button-sm p-button-outlined p-button-success border-green-500 text-green-600 hover:bg-green-50 bg-white px-6" label="Import" (click)="importNew()" [disabled]="loadingNew() || newItems().length === 0"></button>
            <button pButton type="button" class="p-button-sm p-button-outlined p-button-danger border-red-500 text-red-600 hover:bg-red-50 bg-white px-6" label="Cancel" (click)="clearNew()"></button>
          </div>
        </div>

        <div class="mt-8">
          <div class="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">Import formats :</div>
          <div class="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <button type="button" class="w-full flex items-center justify-between px-4 py-3 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 border-b border-slate-200 dark:border-slate-700" (click)="downloadTemplate('detailed')">
              <span>Customer Import Formate Detailed Version</span>
              <span class="text-blue-600 font-medium">Download</span>
            </button>
            <button type="button" class="w-full flex items-center justify-between px-4 py-3 text-sm hover:bg-slate-50 dark:hover:bg-slate-800" (click)="downloadTemplate('minimal')">
              <span>Customer Import Formate Minimal Version</span>
              <span class="text-blue-600 font-medium">Download</span>
            </button>
          </div>
        </div>

        <div class="mt-8">
          <div class="font-bold text-sm text-slate-800 dark:text-slate-200 mb-2">Note :</div>
          <ul class="list-disc pl-5 text-sm text-slate-600 dark:text-slate-300 space-y-1.5">
            <li>User manual link for importing customer in bulk in detailed.</li>
            <li>Customer Group, Name of business and first name. Only these fields are mandatory in both versions</li>
            <li>If Pan Number is missing then the customer will not be imported.</li>
          </ul>
        </div>
      </div>

      <!-- Update Existing Card -->
      <div class="col-span-12 lg:col-span-6 app-card bg-white dark:bg-slate-900 rounded shadow-sm border border-slate-200 dark:border-slate-800 p-6">
        <h2 class="text-lg font-medium text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-700 pb-2 mb-6">Import Customer (Update Existing)</h2>

        <div class="space-y-4">
          <div class="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden mb-6">
            <div class="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
              <span class="text-sm text-slate-700 dark:text-slate-200">Download existing customer data Part 1</span>
              <button pButton type="button" class="p-button-sm p-button-danger bg-red-500" label="Download" (click)="downloadExisting(1)"></button>
            </div>
            <div class="flex items-center justify-between px-4 py-3">
              <span class="text-sm text-slate-700 dark:text-slate-200">Download existing customer data Part 2</span>
              <button pButton type="button" class="p-button-sm p-button-danger bg-red-500" label="Download" (click)="downloadExisting(2)"></button>
            </div>
          </div>

          <div class="text-xs text-rose-600 font-medium mb-6">Kindly save the file as .csv after download completes.</div>

          <div class="flex items-start gap-4">
            <label class="text-sm font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap mt-2 min-w-[120px] text-right">Upload File <span class="text-red-500">*</span></label>
            <div>
              <div class="flex items-center gap-2">
                <input type="file" #fileInputUpdate accept=".csv,text/csv" class="hidden" (change)="onUpdateFile($event)" />
                <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300" label="Choose File" (click)="fileInputUpdate.click()"></button>
                <span class="text-sm text-slate-600 dark:text-slate-400">{{ selectedUpdateFileName() || 'No file chosen' }}</span>
              </div>
              <div class="text-xs text-slate-400 mt-1">Upload Only .csv</div>
            </div>
          </div>

          <div class="mt-6 flex items-center gap-3 ml-[136px]">
            <button pButton type="button" class="p-button-sm p-button-outlined p-button-success border-green-500 text-green-600 hover:bg-green-50 bg-white px-6" label="Import" (click)="importUpdate()" [disabled]="loadingUpdate() || updateItems().length === 0"></button>
            <button pButton type="button" class="p-button-sm p-button-outlined p-button-danger border-red-500 text-red-600 hover:bg-red-50 bg-white px-6" label="Cancel" (click)="clearUpdate()"></button>
          </div>
        </div>

        <div class="mt-10 pt-4">
          <div class="font-bold text-sm text-slate-800 dark:text-slate-200 mb-2">Note :</div>
          <ul class="list-disc pl-5 text-sm text-slate-600 dark:text-slate-300 space-y-1.5">
            <li>Don't Change COLUMN A value. It is mandatory to have for update. Any change in COLUMN B will definitely lead to wrong data update.</li>
            <li>If Pan number is missing then the customer will not be imported.</li>
            <li>Do not use (') or (") anywhere in the import sheet</li>
            <li>Do not keep empty spaces inside the cell value</li>
          </ul>
        </div>
      </div>
    </div>

    <app-customer-learn-dialog [(visible)]="learnVisible"></app-customer-learn-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerImportPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  learnVisible = false

  newBranch = ''
  readonly formatOptions: FormatPick[] = [
    { label: 'Detailed Version', value: 'detailed' },
    { label: 'Minimal Version', value: 'minimal' },
  ]
  newFormat: FormatPick['value'] = 'detailed'

  readonly newItems = signal<any[]>([])
  readonly loadingNew = signal(false)
  readonly errorNew = signal<string | null>(null)
  readonly resultNew = signal<string | null>(null)
  readonly selectedNewFileName = signal<string>('')

  readonly updateItems = signal<any[]>([])
  readonly loadingUpdate = signal(false)
  readonly errorUpdate = signal<string | null>(null)
  readonly resultUpdate = signal<string | null>(null)
  readonly selectedUpdateFileName = signal<string>('')

  private msg(e: any, fallback: string) {
    const m = e?.error?.message
    if (typeof m === 'string') return m
    if (Array.isArray(m)) return String(m[0] ?? fallback)
    return fallback
  }

  onNewFile(evt: Event) {
    this.errorNew.set(null)
    this.resultNew.set(null)
    this.selectedNewFileName.set('')
    const input = evt.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    this.selectedNewFileName.set(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      const rows = parseCsv(text)
      if (!rows.length) {
        this.errorNew.set('Empty file')
        return
      }
      const header = rows[0].map((h) => h.trim())
      const idx = (name: string) => header.indexOf(name)
      const legalNameI = idx('legalName')
      if (legalNameI < 0) {
        this.errorNew.set('CSV must include header column: legalName')
        return
      }
      const get = (r: string[], name: string) => {
        const i = idx(name)
        return i >= 0 ? (r[i] ?? '').trim() : ''
      }
      const items = rows.slice(1).map((r) => ({
        customerCode: get(r, 'customerCode'),
        legalName: get(r, 'legalName'),
        groupName: get(r, 'groupName'),
        departmentName: get(r, 'departmentName'),
        branch: get(r, 'branch') || this.newBranch,
        pan: get(r, 'pan'),
        gstin: get(r, 'gstin'),
        constitution: get(r, 'constitution'),
        accountManagerEmail: get(r, 'accountManagerEmail'),
        contactFirstName: get(r, 'contactFirstName'),
        contactLastName: get(r, 'contactLastName'),
        contactEmail: get(r, 'contactEmail'),
        contactMobile: get(r, 'contactMobile'),
      }))
      this.newItems.set(items.filter((x) => x.legalName))
    }
    reader.readAsText(file)
  }

  onUpdateFile(evt: Event) {
    this.errorUpdate.set(null)
    this.resultUpdate.set(null)
    this.selectedUpdateFileName.set('')
    const input = evt.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    this.selectedUpdateFileName.set(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      const rows = parseCsv(text)
      if (!rows.length) {
        this.errorUpdate.set('Empty file')
        return
      }
      const header = rows[0].map((h) => h.trim())
      const idx = (name: string) => header.indexOf(name)
      const codeI = idx('customerCode')
      if (codeI < 0) {
        this.errorUpdate.set('CSV must include header column: customerCode')
        return
      }
      const get = (r: string[], name: string) => {
        const i = idx(name)
        return i >= 0 ? (r[i] ?? '').trim() : ''
      }
      const items = rows.slice(1).map((r) => ({
        customerCode: r[codeI] ?? '',
        legalName: get(r, 'legalName'),
        groupName: get(r, 'groupName'),
        departmentName: get(r, 'departmentName'),
        branch: get(r, 'branch'),
        pan: get(r, 'pan'),
        gstin: get(r, 'gstin'),
        constitution: get(r, 'constitution'),
        accountManagerEmail: get(r, 'accountManagerEmail'),
      }))
      this.updateItems.set(items.filter((x) => String(x.customerCode ?? '').trim()))
    }
    reader.readAsText(file)
  }

  clearNew() {
    this.newItems.set([])
    this.errorNew.set(null)
    this.resultNew.set(null)
    this.selectedNewFileName.set('')
  }

  clearUpdate() {
    this.updateItems.set([])
    this.errorUpdate.set(null)
    this.resultUpdate.set(null)
    this.selectedUpdateFileName.set('')
  }

  downloadTemplate(type: 'detailed' | 'minimal') {
    this.http
      .get(`/api/v1/clients/import/template`, { params: { type }, responseType: 'text' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((csv) => {
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `customer_import_${type}_template.csv`
        a.click()
        URL.revokeObjectURL(url)
      })
  }

  downloadExisting(part: number) {
    this.http
      .get(`/api/v1/clients/import/export`, { params: { part: String(part) }, responseType: 'text' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((csv) => {
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `customers_existing_part_${part}.csv`
        a.click()
        URL.revokeObjectURL(url)
      })
  }

  importNew() {
    const items = this.newItems()
    if (!items.length) return
    this.loadingNew.set(true)
    this.http
      .post<{ created: number; skipped: number }>('/api/v1/clients/import/new', { items })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.loadingNew.set(false)
          this.resultNew.set(`Imported: ${res.created}, skipped(existing): ${res.skipped}`)
        },
        error: (e) => {
          this.loadingNew.set(false)
          this.errorNew.set(this.msg(e, 'Import failed'))
        },
      })
  }

  importUpdate() {
    const items = this.updateItems()
    if (!items.length) return
    this.loadingUpdate.set(true)
    this.http
      .post<{ updated: number; skipped: number }>('/api/v1/clients/import/update', { items })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.loadingUpdate.set(false)
          this.resultUpdate.set(`Updated: ${res.updated}, skipped(missing): ${res.skipped}`)
        },
        error: (e) => {
          this.loadingUpdate.set(false)
          this.errorUpdate.set(this.msg(e, 'Import failed'))
        },
      })
  }

  noop() {}
}
