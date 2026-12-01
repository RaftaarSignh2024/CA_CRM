import { NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { ActivatedRoute, Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { DialogModule } from 'primeng/dialog'
import { InputTextarea } from 'primeng/inputtextarea'

type ClientPick = { id: string; legalName: string }

@Component({
  selector: 'app-dsc-create-page',
  standalone: true,
  imports: [NgIf, FormsModule, ButtonModule, DropdownModule, InputTextModule, DialogModule, InputTextarea],
  styles: [`
    .form-row {
      display: grid;
      grid-template-columns: 180px 1fr;
      align-items: center;
      gap: 1rem;
      margin-bottom: 1rem;
    }
    .form-row-label {
      text-align: right;
      font-size: 0.85rem;
      font-weight: 600;
      color: #374151;
    }
    .req { color: #ef4444; margin-left: 2px; }
    .form-row-input { min-width: 0; max-width: 500px; }
    .form-row-input ::ng-deep .p-dropdown, .form-row-input ::ng-deep input.p-inputtext { width: 100%; }
    .actions { display: flex; gap: 0.5rem; margin-top: 1.5rem; justify-content: flex-start; margin-left: calc(180px + 1rem); }
  `],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">DSC Management</div>
          <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">{{ isEdit ? 'Edit' : 'Add' }} DSC</div>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-8 py-6">
      
      <div class="form-row">
        <div class="form-row-label">Customer</div>
        <div class="form-row-input">
          <p-dropdown [options]="clients()" [(ngModel)]="customerId" optionLabel="legalName" optionValue="id" placeholder="Choose customer..." [filter]="true" [showClear]="true" appendTo="body"></p-dropdown>
        </div>
      </div>

      <div class="form-row">
        <div class="form-row-label">PAN No.<span class="req">*</span></div>
        <div class="form-row-input">
          <input pInputText [ngModel]="panNo" (ngModelChange)="panNo = $event.toUpperCase()" placeholder="Enter PAN" style="text-transform: uppercase;" />
        </div>
      </div>

      <div class="form-row">
        <div class="form-row-label">Name<span class="req">*</span></div>
        <div class="form-row-input">
          <input pInputText [(ngModel)]="name" placeholder="Enter Name" />
        </div>
      </div>

      <div class="form-row">
        <div class="form-row-label">Related Company<span class="req">*</span></div>
        <div class="form-row-input">
          <input pInputText [(ngModel)]="relatedCompany" placeholder="Enter Related Company" />
        </div>
      </div>

      <div class="form-row">
        <div class="form-row-label">Issue Date<span class="req">*</span></div>
        <div class="form-row-input">
          <input pInputText type="date" [(ngModel)]="issueDate" />
        </div>
      </div>

      <div class="form-row">
        <div class="form-row-label">Valid Till Date<span class="req">*</span></div>
        <div class="form-row-input">
          <input pInputText type="date" [(ngModel)]="validTillDate" />
        </div>
      </div>

      <div class="form-row">
        <div class="form-row-label">Issuing Authority</div>
        <div class="form-row-input">
          <input pInputText [(ngModel)]="issuingAuthority" placeholder="Enter Issuing Authority" />
        </div>
      </div>

      <div class="form-row">
        <div class="form-row-label">Password<span class="req">*</span></div>
        <div class="form-row-input">
          <input pInputText type="password" [(ngModel)]="password" placeholder="Enter Password" />
        </div>
      </div>

      <div class="form-row">
        <div class="form-row-label">Position<span class="req">*</span></div>
        <div class="form-row-input">
          <p-dropdown [options]="positionOptions" [(ngModel)]="position" optionLabel="label" optionValue="value" placeholder="Select Position" appendTo="body"></p-dropdown>
        </div>
      </div>

      <div class="form-row">
        <div class="form-row-label">Class Type<span class="req">*</span></div>
        <div class="form-row-input">
          <p-dropdown [options]="classTypeOptions" [(ngModel)]="classType" optionLabel="label" optionValue="value" placeholder="Select Class Type" appendTo="body"></p-dropdown>
        </div>
      </div>

      <div class="form-row">
        <div class="form-row-label">Mobile No.</div>
        <div class="form-row-input">
          <input pInputText [(ngModel)]="mobileNo" placeholder="Enter Mobile No." />
        </div>
      </div>

      <div class="form-row">
        <div class="form-row-label">Email</div>
        <div class="form-row-input">
          <input pInputText [(ngModel)]="email" placeholder="Enter Email" />
        </div>
      </div>

      <div class="form-row">
        <div class="form-row-label">Custodian Name<span class="req">*</span></div>
        <div class="form-row-input">
          <input pInputText [(ngModel)]="custodianName" placeholder="Enter Custodian Name" />
        </div>
      </div>

      <div class="form-row" *ngIf="isEdit">
        <div class="form-row-label">Purpose Of Edit</div>
        <div class="form-row-input">
          <textarea pInputTextarea [rows]="4" [(ngModel)]="purposeOfEdit" placeholder="Enter Purpose Of Edit"></textarea>
        </div>
      </div>

      <div class="actions">
        <button pButton type="button" class="p-button-outlined p-button-success p-button-sm" label="Submit" (click)="submit()"></button>
        <button pButton type="button" class="p-button-outlined p-button-danger p-button-sm" label="Cancel" (click)="cancel()"></button>
      </div>

    </div>

    <p-dialog [(visible)]="errorVisible" [modal]="true" [closable]="true" [style]="{width: '400px', borderRadius:'1rem'}" header="Error">
      <div class="text-center py-6">
        <div class="h-20 w-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
          <i class="pi pi-times-circle text-4xl"></i>
        </div>
        <div class="text-xl font-black text-slate-900 mb-2">Submission Failed</div>
        <p class="text-slate-500 mb-8 px-4">{{ error() }}</p>
        <button pButton label="Close" class="w-full h-12 p-button-danger shadow-lg" (click)="errorVisible = false"></button>
      </div>
    </p-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DscCreatePageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly route = inject(ActivatedRoute)
  private readonly destroyRef = inject(DestroyRef)

  customerId = ''
  panNo = ''
  name = ''
  relatedCompany = ''
  issueDate = ''
  validTillDate = ''
  issuingAuthority = ''
  password = ''
  position = ''
  classType = ''
  mobileNo = ''
  email = ''
  custodianName = ''
  purposeOfEdit = ''
  
  dscId?: string
  isEdit = false

  readonly clients = signal<ClientPick[]>([])
  readonly error = signal<string | null>(null)
  readonly saving = signal(false)
  errorVisible = false

  positionOptions = [
    { label: 'Director', value: 'Director' },
    { label: 'Partner', value: 'Partner' },
    { label: 'Proprietor', value: 'Proprietor' },
    { label: 'Authorized Signatory', value: 'Authorized Signatory' },
    { label: 'Individual', value: 'Individual' }
  ]

  classTypeOptions = [
    { label: 'Class 2', value: 'Class 2' },
    { label: 'Class 3', value: 'Class 3' }
  ]

  constructor() {
    this.http
      .get<{ items: ClientPick[] }>('/api/v1/clients', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed())
      .subscribe((res) => {
        this.clients.set(res.items || [])
      })

    const id = this.route.snapshot.params['id']
    if (id) {
      this.dscId = id
      this.isEdit = true
      this.loadDsc(id)
    }
  }

  loadDsc(id: string) {
    this.http.get<any>(`/api/v1/dsc/${id}`)
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe({
      next: (data) => {
        this.customerId = data.clientId || ''
        this.panNo = data.panNo || ''
        this.name = data.name || ''
        this.relatedCompany = data.relatedCompany || ''
        this.issueDate = data.issueDate ? new Date(data.issueDate).toISOString().split('T')[0] : ''
        this.validTillDate = data.validTillDate ? new Date(data.validTillDate).toISOString().split('T')[0] : ''
        this.issuingAuthority = data.issuingAuthority || ''
        this.password = data.password || ''
        this.position = data.position || ''
        this.classType = data.classType || ''
        this.mobileNo = data.mobileNo || ''
        this.email = data.email || ''
        this.custodianName = data.custodianName || ''
        this.purposeOfEdit = data.purposeOfEdit || ''
      }
    })
  }

  submit() {
    this.error.set(null)
    if (!this.panNo || !this.name || !this.relatedCompany || !this.issueDate || !this.validTillDate || !this.password || !this.position || !this.classType || !this.custodianName) {
      this.error.set('Please fill all required fields marked with *')
      this.errorVisible = true
      return
    }

    this.saving.set(true)
    const payload = {
      customerId: this.customerId || undefined,
      panNo: this.panNo,
      name: this.name,
      relatedCompany: this.relatedCompany,
      issueDate: this.issueDate ? new Date(this.issueDate).toISOString() : undefined,
      validTillDate: this.validTillDate ? new Date(this.validTillDate).toISOString() : undefined,
      issuingAuthority: this.issuingAuthority,
      password: this.password,
      position: this.position,
      classType: this.classType,
      mobileNo: this.mobileNo,
      email: this.email,
      custodianName: this.custodianName,
      purposeOfEdit: this.purposeOfEdit
    }

    const req = this.isEdit 
      ? this.http.put(`/api/v1/dsc/${this.dscId}`, payload)
      : this.http.post('/api/v1/dsc', payload)

    req.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.router.navigateByUrl('/app/dsc-register')
        },
        error: (err) => {
          this.error.set(err?.error?.message || `Failed to ${this.isEdit ? 'update' : 'create'} DSC`)
          this.errorVisible = true
          this.saving.set(false)
        }
      })
  }

  cancel() {
    this.router.navigateByUrl('/app/dsc-register')
  }
}
