import { NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { CustomerLearnDialogComponent } from './customer-learn-dialog.component'

@Component({
  selector: 'app-customer-group-import-page',
  standalone: true,
  imports: [NgIf, FormsModule, ButtonModule, CustomerLearnDialogComponent],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div class="min-w-0">
          <div class="text-xs text-slate-500 dark:text-slate-400">Customer » Import Customer Group</div>
          <div class="mt-1 flex items-center gap-2">
            <span class="pi pi-users text-slate-500 dark:text-slate-400"></span>
            <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Customer</div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-2 shrink-0">
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-plus" label="New Customer" (click)="router.navigateByUrl('/app/customers/new')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-users" label="Customer Group" (click)="router.navigateByUrl('/app/customers/groups')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-download" label="Import" (click)="noop()"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-table" label="Customer Index" (click)="router.navigateByUrl('/app/customers/index')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-th-large" label="Customer Matrix" (click)="router.navigateByUrl('/app/matrix')"></button>
          <button pButton type="button" class="p-button-sm p-button-danger" icon="pi pi-graduation-cap" label="Learn" (click)="learnVisible = true"></button>
        </div>
      </div>
    </div>

    <div class="mt-6 mx-4 app-card bg-white dark:bg-slate-900 rounded shadow-sm border border-slate-200 dark:border-slate-800 p-6">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h2 class="text-lg font-medium text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-700 pb-2 mb-6">Import Customer Group</h2>
          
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
          <li>All the fields are compulsary</li>
          <li>Columns marked as * in excel format are mandatory</li>
          <li>Do not use (') or (") anywhere in the Import Sheet</li>
          <li>Do not keep empty Spaces inside the cell value</li>
          <li>Any changes in import format field will lead to wrong upload of data. ERPCA will not be responsible for the wrong data upload.</li>
        </ul>
      </div>
    </div>

    <app-customer-learn-dialog [(visible)]="learnVisible"></app-customer-learn-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerGroupImportPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  learnVisible = false
  readonly items = signal<any[]>([])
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

    // Mock parsing
    this.items.set([{ dummy: true }])
  }

  clear() {
    this.items.set([])
    this.error.set(null)
    this.result.set(null)
    this.selectedFileName.set('')
    this.fileError.set(null)
  }

  import() {
    this.loading.set(true)
    setTimeout(() => {
        this.loading.set(false)
        this.result.set('Import successful (mock)')
    }, 1000)
  }

  downloadTemplate() {
    console.log('Download template')
  }

  noop() {}
}
