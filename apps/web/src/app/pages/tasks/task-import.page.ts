import { NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { ButtonModule } from 'primeng/button'

@Component({
  selector: 'app-task-import-page',
  standalone: true,
  imports: [NgIf, FormsModule, ButtonModule],
  template: `
    <div class="app-card px-4 py-3 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div class="flex items-center gap-2">
        <i class="pi pi-check-square text-xl text-slate-700 dark:text-slate-200"></i>
        <div class="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Import Tasks</div>
      </div>
      <div class="flex items-center gap-2">
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary bg-white text-slate-700 border-slate-300 hover:bg-slate-50" icon="pi pi-list" label="Tasks" (click)="router.navigateByUrl('/app/tasks')"></button>
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary bg-white text-slate-700 border-slate-300 hover:bg-slate-50" icon="pi pi-plus" label="New Task" (click)="router.navigateByUrl('/app/tasks/new')"></button>
        <button pButton type="button" class="p-button-sm p-button-danger bg-red-500 hover:bg-red-600 border-red-500 text-white" icon="pi pi-book" label="Learn"></button>
      </div>
    </div>

    <div class="mt-6 mx-4 app-card bg-white dark:bg-slate-900 rounded shadow-sm border border-slate-200 dark:border-slate-800 p-6">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h2 class="text-lg font-medium text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-700 pb-2 mb-6">Import Task(s)</h2>
          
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
            <button pButton type="button" class="p-button-sm p-button-outlined p-button-success border-green-500 text-green-600 hover:bg-green-50 bg-white" label="Import" (click)="import()" [disabled]="loading() || !selectedFileName()"></button>
            <button pButton type="button" class="p-button-sm p-button-outlined p-button-danger border-red-500 text-red-600 hover:bg-red-50 bg-white" label="Cancel" (click)="clear()"></button>
          </div>
          
          <div *ngIf="error()" class="mt-3 text-sm text-red-700 dark:text-red-300 ml-[116px]">{{ error() }}</div>
          <div *ngIf="result()" class="mt-3 text-sm text-slate-700 dark:text-slate-200 ml-[116px]">{{ result() }}</div>
        </div>
        
        <div>
          <!-- Right side empty -->
        </div>
      </div>
      
      <div class="mt-10">
        <div class="font-bold text-sm text-slate-800 dark:text-slate-200 mb-2">Note :</div>
        <ul class="list-disc pl-5 text-sm text-slate-700 dark:text-slate-300 space-y-1.5">
          <li><strong>Click Here</strong> to <a href="javascript:void(0)" class="text-blue-600 hover:underline">download the import format.</a></li>
          <li>All fields marked with <span class="text-red-500">*</span> are mandatory.</li>
          <li>Do not change column headers in the template.</li>
          <li>Ensure dates are in DD/MM/YYYY format.</li>
          <li>Do not use (') or (") anywhere in the Import Sheet.</li>
          <li>ERPCA will not be responsible for data errors due to incorrect formatting.</li>
        </ul>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskImportPageComponent {
  readonly router = inject(Router)
  readonly loading = signal(false)
  readonly error = signal<string | null>(null)
  readonly result = signal<string | null>(null)
  readonly selectedFileName = signal<string>('')
  readonly fileError = signal<string | null>(null)

  onFile(evt: Event) {
    this.error.set(null)
    this.result.set(null)
    this.fileError.set(null)
    const input = evt.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    this.selectedFileName.set(file.name)
    const ext = file.name.split('.').pop()?.toLowerCase()
    if (ext !== 'xls' && ext !== 'xlsx' && ext !== 'csv') {
      this.fileError.set('Invalid format. Use .xls, .xlsx or .csv')
    }
  }

  clear() {
    this.selectedFileName.set('')
    this.fileError.set(null)
    this.error.set(null)
    this.result.set(null)
  }

  import() {
    this.loading.set(true)
    setTimeout(() => {
      this.loading.set(false)
      this.result.set('Tasks imported successfully (simulated)')
    }, 1000)
  }
}
