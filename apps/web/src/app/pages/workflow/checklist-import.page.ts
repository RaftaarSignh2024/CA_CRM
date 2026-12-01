import { NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { CheckboxModule } from 'primeng/checkbox'

@Component({
  selector: 'app-checklist-import-page',
  standalone: true,
  imports: [NgIf, FormsModule, ButtonModule, DropdownModule, CheckboxModule],
  template: `
    <div class="px-4 py-3">
      <div class="text-sm text-slate-500 dark:text-slate-400 mb-2">
        <a href="javascript:void(0)" class="text-blue-600 hover:underline" (click)="router.navigateByUrl('/app/workflow')">WorkFlow</a> &raquo;
        <a href="javascript:void(0)" class="text-blue-600 hover:underline">Manage Department</a> &raquo;
        <span class="text-slate-500">Import Workcategory checklist</span>
      </div>
      <div class="flex items-center gap-2 mb-6">
        <i class="pi pi-user text-xl text-slate-700 dark:text-slate-200"></i>
        <div class="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Manage Department</div>
      </div>
    </div>

    <div class="mx-4 app-card bg-white dark:bg-slate-900 rounded shadow-sm border border-slate-200 dark:border-slate-800 p-6">
      <div class="border-b border-slate-200 dark:border-slate-700 pb-2 mb-6">
        <h2 class="text-lg font-medium text-slate-800 dark:text-slate-100">Import Checklist(s)</h2>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <div class="flex items-center gap-4 mb-4">
            <label class="text-sm font-semibold text-slate-700 dark:text-slate-200 w-[120px] text-right">Department<span class="text-red-500">*</span></label>
            <div class="flex-1">
              <p-dropdown [options]="[]" placeholder="SELECT DEPARTMENT" styleClass="w-full p-dropdown-sm border-slate-300"></p-dropdown>
            </div>
          </div>

          <div class="flex items-center gap-4 mb-4">
            <label class="text-sm font-semibold text-slate-700 dark:text-slate-200 w-[120px] text-right">Workcategory<span class="text-red-500">*</span></label>
            <div class="flex-1">
              <p-dropdown [options]="[]" placeholder="SELECT WORKCATEGORY" styleClass="w-full p-dropdown-sm border-slate-300"></p-dropdown>
            </div>
          </div>

          <div class="flex items-center gap-4 mb-4">
            <label class="text-sm font-semibold text-slate-700 dark:text-slate-200 w-[120px] text-right">Checklist type<span class="text-red-500">*</span></label>
            <div class="flex-1">
              <p-dropdown [options]="[]" placeholder="SELECT TYPE" styleClass="w-full p-dropdown-sm border-slate-300"></p-dropdown>
            </div>
          </div>

          <div class="flex items-start gap-4 mb-4">
            <label class="text-sm font-semibold text-slate-700 dark:text-slate-200 w-[120px] text-right mt-2">Upload File<span class="text-red-500">*</span></label>
            <div class="flex-1">
              <div class="flex items-center gap-2">
                <input type="file" #fileInput accept=".xls,.xlsx" class="hidden" (change)="onFile($event)" />
                <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 py-1" label="Choose File" (click)="fileInput.click()"></button>
                <span class="text-sm text-slate-600 dark:text-slate-400">{{ selectedFileName() || 'No file chosen' }}</span>
              </div>
              <div class="text-xs text-slate-400 mt-1">Upload Only .xls</div>
              <div *ngIf="fileError()" class="text-xs text-red-500 mt-1">{{ fileError() }}</div>
            </div>
          </div>

          <div class="flex items-center gap-4 mb-4">
            <div class="w-[120px]"></div>
            <div class="flex-1">
              <div class="flex items-center gap-2">
                <p-checkbox [(ngModel)]="applyToAll" [binary]="true" inputId="applyAll"></p-checkbox>
                <label for="applyAll" class="text-xs font-semibold text-slate-700 dark:text-slate-200 uppercase tracking-wide cursor-pointer">Apply to all ongoing and planned task(s)</label>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-3 ml-[136px]">
            <button pButton type="button" class="p-button-sm p-button-outlined p-button-success border-green-500 text-green-600 hover:bg-green-50 bg-white" label="Import" (click)="import()" [disabled]="!selectedFileName()"></button>
            <button pButton type="button" class="p-button-sm p-button-outlined p-button-danger border-red-500 text-red-600 hover:bg-red-50 bg-white" label="Cancel" (click)="clear()"></button>
          </div>
          
          <div *ngIf="error()" class="mt-3 text-sm text-red-700 dark:text-red-300 ml-[136px]">{{ error() }}</div>
          <div *ngIf="result()" class="mt-3 text-sm text-slate-700 dark:text-slate-200 ml-[136px]">{{ result() }}</div>

          <div class="mt-8">
            <div class="text-sm text-slate-700 dark:text-slate-200 mb-3">Import formats :</div>
            <div class="border border-slate-200 dark:border-slate-700 rounded overflow-hidden">
              <table class="w-full text-sm text-left">
                <tbody>
                  <tr class="border-b border-slate-200 dark:border-slate-700">
                    <td class="px-4 py-2.5 text-slate-700 dark:text-slate-300">Required Document List import format</td>
                    <td class="px-4 py-2.5 text-center border-l border-slate-200 dark:border-slate-700 w-32"><a href="javascript:void(0)" class="text-blue-500 hover:underline">Download</a></td>
                  </tr>
                  <tr class="border-b border-slate-200 dark:border-slate-700">
                    <td class="px-4 py-2.5 text-slate-700 dark:text-slate-300">Activity List import format</td>
                    <td class="px-4 py-2.5 text-center border-l border-slate-200 dark:border-slate-700 w-32"><a href="javascript:void(0)" class="text-blue-500 hover:underline">Download</a></td>
                  </tr>
                  <tr>
                    <td class="px-4 py-2.5 text-slate-700 dark:text-slate-300">Output Document List import format</td>
                    <td class="px-4 py-2.5 text-center border-l border-slate-200 dark:border-slate-700 w-32"><a href="javascript:void(0)" class="text-blue-500 hover:underline">Download</a></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="mt-6">
            <div class="text-sm text-red-500 mb-2">Instruction :</div>
            <ol class="list-decimal pl-5 text-xs text-red-500 space-y-1">
              <li>Mandatory fields are marked as * in corresponding sheet</li>
              <li>User manual <a href="https://bit.ly/41tq7DH" target="_blank" class="text-blue-600 hover:underline">https://bit.ly/41tq7DH</a> for importing checklist in bulk in detailed</li>
              <li class="uppercase">This module will ONLY allow to import the checklists of workcategories where NO CHECKLIST AVAILABLE</li>
              <li>Any changes in import format field or putting values in wrong column will lead to wrong upload of data. ERPCA WILL NOT be responsible for the wrong data upload.</li>
              <li>This tool will not check for any duplicate records within your excel sheet data</li>
              <li>Do not use (') or (") anywhere in the Import Sheet</li>
              <li>Do not keep empty Spaces inside the cell value</li>
              <li>Wrongly imported data needs to be edited/deleted by account administrator only</li>
            </ol>
          </div>
        </div>
        
        <div>
          <!-- Right side is empty -->
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChecklistImportPageComponent {
  readonly router = inject(Router)
  
  readonly applyToAll = false
  readonly selectedFileName = signal<string>('')
  readonly fileError = signal<string | null>(null)
  readonly error = signal<string | null>(null)
  readonly result = signal<string | null>(null)

  onFile(evt: Event) {
    this.error.set(null)
    this.result.set(null)
    this.fileError.set(null)
    this.selectedFileName.set('')
    
    const input = evt.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return

    this.selectedFileName.set(file.name)
    const ext = file.name.split('.').pop()?.toLowerCase()
    
    if (ext !== 'xls' && ext !== 'xlsx') {
      this.fileError.set('Invalid file format. Please upload .xls or .xlsx files only.')
      return
    }
  }

  clear() {
    this.selectedFileName.set('')
    this.fileError.set(null)
    this.error.set(null)
    this.result.set(null)
  }

  import() {
    // mock import
    this.result.set('Import simulated successfully.')
  }
}
