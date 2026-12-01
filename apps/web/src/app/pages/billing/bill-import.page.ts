import { NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'

@Component({
  selector: 'app-bill-import-page',
  standalone: true,
  imports: [NgIf, FormsModule, ButtonModule, DropdownModule],
  template: `
    <div class="app-card px-4 py-3 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div class="flex items-center gap-2">
        <i class="pi pi-indian-rupee text-xl text-slate-700 dark:text-slate-200 font-bold"></i>
        <div class="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Billing</div>
      </div>
      <div class="flex items-center gap-2 flex-wrap">
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary bg-white text-slate-700 border-slate-300 hover:bg-slate-50" icon="pi pi-list" label="Register" (click)="router.navigateByUrl('/app/billing/register')"></button>
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary bg-white text-slate-700 border-slate-300 hover:bg-slate-50" icon="pi pi-plus" label="New Ad-hoc" (click)="router.navigateByUrl('/app/billing/new-ad-hoc')"></button>
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary bg-white text-slate-700 border-slate-300 hover:bg-slate-50" icon="pi pi-file" label="New Bill (Structured)" (click)="router.navigateByUrl('/app/billing/new-bill-structured')"></button>
        <button pButton type="button" class="p-button-sm p-button-danger bg-red-500 hover:bg-red-600 border-red-500 text-white" icon="pi pi-book" label="Learn"></button>
      </div>
    </div>

    <div class="mt-6 mx-4 app-card bg-white dark:bg-slate-900 rounded shadow-sm border border-slate-200 dark:border-slate-800 p-6">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h2 class="text-lg font-medium text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-700 pb-2 mb-6 text-blue-700">Import Ad-hoc Billing</h2>
          
          <div class="space-y-4">
            <div class="flex items-start gap-4">
              <label class="text-sm font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap mt-2 min-w-[130px] text-right">Billing Company <span class="text-red-500">*</span></label>
              <p-dropdown class="w-full max-w-[360px]" styleClass="w-full p-inputtext-sm" [options]="companies" [(ngModel)]="selectedCompany" placeholder="Select Company" appendTo="body"></p-dropdown>
            </div>

            <div class="flex items-start gap-4">
              <label class="text-sm font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap mt-2 min-w-[130px] text-right">Financial Year <span class="text-red-500">*</span></label>
              <p-dropdown class="w-full max-w-[360px]" styleClass="w-full p-inputtext-sm" [options]="years" [(ngModel)]="selectedYear" placeholder="Financial Year" appendTo="body"></p-dropdown>
            </div>

            <div class="flex items-start gap-4">
              <label class="text-sm font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap mt-2 min-w-[130px] text-right">Upload File <span class="text-red-500">*</span></label>
              <div>
                <div class="flex items-center gap-2">
                  <input type="file" #fileInput accept=".csv,.xls,.xlsx" class="hidden" (change)="onFile($event)" />
                  <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300" label="Choose File" (click)="fileInput.click()"></button>
                  <span class="text-sm text-slate-600 dark:text-slate-400">{{ selectedFileName() || 'No file chosen' }}</span>
                </div>
                <div class="text-xs text-slate-400 mt-1">Upload Only .xlsx</div>
                <div *ngIf="fileError()" class="text-xs text-red-500 mt-1">{{ fileError() }}</div>
              </div>
            </div>
          </div>
          
          <div class="mt-6 flex items-center gap-3 ml-[146px]">
            <button pButton type="button" class="p-button-sm p-button-outlined p-button-success border-green-500 text-green-600 hover:bg-green-50 bg-white px-6" label="Import" (click)="import()" [disabled]="loading() || !selectedFileName()"></button>
            <button pButton type="button" class="p-button-sm p-button-outlined p-button-danger border-red-500 text-red-600 hover:bg-red-50 bg-white px-6" label="Cancel" (click)="clear()"></button>
          </div>
          
          <div *ngIf="error()" class="mt-3 text-sm text-red-700 dark:text-red-300 ml-[146px]">{{ error() }}</div>
          <div *ngIf="result()" class="mt-3 text-sm text-slate-700 dark:text-slate-200 ml-[146px]">{{ result() }}</div>
        </div>
        
        <div>
          <!-- Right side empty as per image -->
        </div>
      </div>
      
      <div class="mt-10">
        <div class="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-2">Import formats :</div>
        <div class="w-full max-w-[500px] border border-slate-200 dark:border-slate-700 rounded overflow-hidden">
          <div class="flex items-center justify-between px-4 py-2 hover:bg-slate-50 dark:hover:bg-slate-800">
            <span class="text-sm text-slate-600 dark:text-slate-400 font-medium">Billing Import Format</span>
            <button type="button" class="text-sm text-blue-500 font-medium hover:underline">Download</button>
          </div>
        </div>
      </div>

      <div class="mt-10">
        <div class="font-bold text-sm text-rose-600 mb-2">Instruction :</div>
        <ol class="list-none text-sm text-rose-600/90 dark:text-rose-400/90 space-y-1.5">
          <li>1. All <span class="text-red-500 font-bold">*</span> marked fields are compulsary</li>
          <li>2. User manual <a href="https://bit.ly/3RsfXyP" target="_blank" class="text-blue-600 hover:underline">https://bit.ly/3RsfXyP</a> for importing Bill in bulk in detailed</li>
          <li>3. <strong>Customer ERPCA UID</strong> in excel is your customer UID in ERPCA. To get your customer's ERPCA UID, download/export customer report from <br/> <span class="ml-4">Report > Customer Report > <span class="text-blue-700 font-bold underline">Customer Details</span></span></li>
          <li>4. Date format is <strong>"YYYY-MM-DD"</strong></li>
          <li>5. Do not use (') or (") anywhere in the Import Sheet</li>
          <li>6. Do not keep empty Spaces inside the cell value</li>
          <li>7. Any changes in import format field will lead to wrong upload of data. ERPCA will not be responsible for the wrong data upload.</li>
        </ol>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BillImportPageComponent {
  readonly router = inject(Router)
  readonly loading = signal(false)
  readonly error = signal<string | null>(null)
  readonly result = signal<string | null>(null)
  readonly selectedFileName = signal<string>('')
  readonly fileError = signal<string | null>(null)

  readonly companies = [
    { label: 'Select Company', value: null },
    { label: 'Example Company 1', value: 1 },
    { label: 'Example Company 2', value: 2 },
  ]
  selectedCompany = null

  readonly years = [
    { label: 'Financial Year', value: null },
    { label: '2023-2024', value: '2023-24' },
    { label: '2024-2025', value: '2024-25' },
  ]
  selectedYear = null

  onFile(evt: Event) {
    this.error.set(null)
    this.result.set(null)
    this.fileError.set(null)
    const input = evt.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    this.selectedFileName.set(file.name)
    const ext = file.name.split('.').pop()?.toLowerCase()
    if (ext !== 'xlsx') {
      this.fileError.set('Invalid format. Please upload .xlsx file only.')
    }
  }

  clear() {
    this.selectedFileName.set('')
    this.fileError.set(null)
    this.error.set(null)
    this.result.set(null)
    this.selectedCompany = null
    this.selectedYear = null
  }

  import() {
    if (!this.selectedCompany || !this.selectedYear || !this.selectedFileName()) {
        this.error.set('Please fill all mandatory fields.')
        return
    }
    this.loading.set(true)
    setTimeout(() => {
      this.loading.set(false)
      this.result.set('Bills imported successfully (simulated)')
    }, 1000)
  }
}
