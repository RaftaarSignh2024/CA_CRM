import { CurrencyPipe, DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { ActivatedRoute, Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { InputNumberModule } from 'primeng/inputnumber'
import { TooltipModule } from 'primeng/tooltip'
import { DialogModule } from 'primeng/dialog'

type CompanyRow = { id: string; name: string; gstin?: string }
type ClientRow  = { id: string; legalName: string; gstin?: string }
type InvoiceRow = { id: string; invoiceNo: string; totalAmount: number }
type LineItem   = { description: string; amount: number | null; sacHsn: string }

@Component({
  selector: 'app-adjustment-create-page',
  standalone: true,
  imports: [NgIf, NgFor, DatePipe, DecimalPipe, FormsModule, CurrencyPipe, ButtonModule, DropdownModule, InputTextModule, InputNumberModule, TooltipModule, DialogModule],
  styles: [`
    .page-hdr { display:flex; align-items:center; justify-content:space-between; margin-bottom:1.5rem; background:white; padding:1.25rem 1.5rem; border-radius:0.75rem; border:1px solid rgba(15,23,42,0.06); box-shadow:0 1px 3px rgba(15,23,42,0.03); }
    .page-breadcrumb { font-size:0.75rem; font-weight:600; color:#64748b; margin-bottom:0.25rem; text-transform:uppercase; letter-spacing:0.025em; }
    .page-title { font-size:1.5rem; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:0.6rem; letter-spacing:-0.02em; }

    .bill-layout { display:grid; grid-template-columns:1.2fr 0.8fr; gap:1.5rem; align-items:start; }

    .bill-card {
      background:white; border:1px solid rgba(15,23,42,0.08);
      border-radius:1rem; box-shadow:0 4px 20px rgba(15,23,42,0.04);
      overflow:hidden;
    }
    .bill-card-hdr {
      padding:1rem 1.5rem; border-bottom:1px solid #f1f5f9;
      font-size:0.95rem; font-weight:700; color:#1e293b;
      display:flex; align-items:center; gap:0.6rem; background:#f8fafc;
    }
    .bill-card-hdr .pi { color:#0ea5e9; font-size:0.9rem; }
    .bill-card-body { padding:1.5rem; }

    .form-grid { display:grid; grid-template-columns:repeat(2, 1fr); gap:1.25rem; }
    .form-group { display:flex; flex-direction:column; gap:0.4rem; }
    .form-label { font-size:0.78rem; font-weight:700; color:#475569; text-transform:uppercase; letter-spacing:0.025em; }
    .form-label .req { color:#ef4444; margin-left:2px; }

    .li-table { width:100%; border-collapse:collapse; margin-top:1rem; }
    .li-table th {
      font-size:0.7rem; font-weight:700; text-transform:uppercase;
      letter-spacing:0.05em; color:#64748b;
      padding:0.6rem 0.5rem; border-bottom:2px solid #f1f5f9; text-align:left;
    }
    .li-table td { padding:0.75rem 0.5rem; vertical-align:top; border-bottom:1px solid #f8fafc; }

    .add-line-btn {
      display:inline-flex; align-items:center; gap:0.5rem;
      font-size:0.8rem; color:#0ea5e9; font-weight:700;
      background:rgba(14,165,233,0.06); border:1px dashed rgba(14,165,233,0.3); border-radius:0.5rem;
      cursor:pointer; padding:0.6rem 1rem; width:100%; justify-content:center; margin-top:0.5rem;
      transition:all 0.2s;
    }
    .add-line-btn:hover { background:rgba(14,165,233,0.1); border-color:rgba(14,165,233,0.5); }

    .del-btn { background:none; border:none; cursor:pointer; padding:0.4rem; color:#94a3b8; border-radius:0.5rem; transition:all 0.2s; }
    .del-btn:hover { color:#ef4444; background:rgba(239,68,68,0.08); }

    .summary-section {
      margin-top:2rem; padding-top:1.5rem; border-top:1px solid #f1f5f9;
      display:flex; flex-direction:column; gap:0.5rem; align-items:flex-end;
    }
    .summary-row { display:flex; justify-content:space-between; width:220px; font-size:0.85rem; }
    .summary-label { color:#64748b; font-weight:500; }
    .summary-value { color:#1e293b; font-weight:700; }
    .summary-total { font-size:1.1rem; color:#059669; border-top:2px solid #f1f5f9; margin-top:0.5rem; padding-top:0.5rem; }

    .submit-btn {
      width:100%; height:3rem; border-radius:0.75rem;
      background:linear-gradient(135deg,#0284c7,#0ea5e9);
      border:0; color:white; font-size:0.95rem; font-weight:700;
      cursor:pointer; display:flex; align-items:center; justify-content:center; gap:0.6rem;
      box-shadow:0 4px 12px rgba(14,165,233,0.25); transition:all 0.2s;
    }
    .submit-btn:hover { transform:translateY(-1px); box-shadow:0 6px 16px rgba(14,165,233,0.3); }
    .submit-btn:active { transform:translateY(0); }
    .submit-btn:disabled { opacity:0.7; cursor:not-allowed; transform:none; }

    .preview-wrap {
      background:#fff; border:1px solid #e2e8f0; border-radius:0.75rem;
      padding:2rem; box-shadow:0 10px 30px rgba(0,0,0,0.03);
      font-family:'Inter', sans-serif;
    }
    .preview-header { border-bottom:2px solid #0f172a; padding-bottom:1.5rem; margin-bottom:1.5rem; display:flex; justify-content:space-between; align-items:flex-start; }
    .preview-title { font-size:1.75rem; font-weight:900; color:#0f172a; text-transform:uppercase; letter-spacing:0.05em; }
    
    .meta-grid { display:grid; grid-template-columns:1fr 1fr; gap:2rem; margin-bottom:2rem; }
    .meta-box h4 { font-size:0.7rem; font-weight:800; color:#64748b; text-transform:uppercase; margin-bottom:0.5rem; letter-spacing:0.05em; }
    .meta-content { font-size:0.85rem; line-height:1.5; color:#1e293b; }

    .p-table { width:100%; border-collapse:collapse; }
    .p-table th { background:#f8fafc; padding:0.75rem; font-size:0.75rem; font-weight:700; text-align:left; border:1px solid #e2e8f0; color:#475569; }
    .p-table td { padding:0.75rem; font-size:0.8rem; border:1px solid #e2e8f0; color:#1e293b; }
  `],
  template: `
    <div class="page-hdr">
      <div>
        <div class="page-breadcrumb">{{ typeLabel() }} › Create</div>
        <div class="page-title">
          <i class="pi pi-receipt text-blue-500 text-2xl"></i> {{ typeLabel() }}
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:1rem">
        <button pButton type="button" class="p-button-secondary p-button-outlined p-button-sm" icon="pi pi-graduation-cap" label="Guidelines"></button>
        <button pButton type="button" class="p-button-sm" icon="pi pi-arrow-left" label="Back" (click)="goBack()"></button>
      </div>
    </div>

    <div class="bill-layout">
      <!-- Form Side -->
      <div class="bill-card">
        <div class="bill-card-hdr"><i class="pi pi-file-edit"></i> Basic Information</div>
        <div class="bill-card-body">
          
          <div class="form-grid">
            <div class="form-group col-span-2">
              <label class="form-label">Billing Company<span class="req">*</span></label>
              <p-dropdown [options]="companies()" [(ngModel)]="companyId" optionLabel="name" optionValue="id" placeholder="Select Company" [showClear]="true" appendTo="body" styleClass="w-full"></p-dropdown>
            </div>

            <div class="form-group col-span-2">
              <label class="form-label">Customer / Client<span class="req">*</span></label>
              <p-dropdown [options]="clients()" [(ngModel)]="clientId" (onChange)="onClientChange()" optionLabel="legalName" optionValue="id" placeholder="Choose a customer..." [filter]="true" [showClear]="true" appendTo="body" styleClass="w-full"></p-dropdown>
            </div>

            <div class="form-group">
              <label class="form-label">Reason For Note<span class="req">*</span></label>
              <p-dropdown [options]="reasons" [(ngModel)]="reason" placeholder="Select Reason" [showClear]="true" appendTo="body" styleClass="w-full"></p-dropdown>
            </div>

            <div class="form-group">
              <label class="form-label">Adjustment Date<span class="req">*</span></label>
              <input pInputText type="date" [(ngModel)]="adjustmentDate" class="w-full" />
            </div>

            <div class="form-group">
              <label class="form-label">Type Of Supply<span class="req">*</span></label>
              <p-dropdown [options]="supplyTypes" [(ngModel)]="supplyType" appendTo="body" styleClass="w-full"></p-dropdown>
            </div>

            <div class="form-group">
              <label class="form-label">Place Of Supply<span class="req">*</span></label>
              <p-dropdown [options]="supplyPlaces" [(ngModel)]="placeOfSupply" [filter]="true" placeholder="Select Place" [showClear]="true" appendTo="body" styleClass="w-full"></p-dropdown>
            </div>

            <div class="form-group col-span-2">
              <label class="form-label">Adjust Against Bill (Optional)</label>
              <p-dropdown [options]="invoices()" [(ngModel)]="invoiceId" optionLabel="invoiceNo" optionValue="id" placeholder="Select an existing invoice to link" [showClear]="true" appendTo="body" styleClass="w-full"></p-dropdown>
            </div>
          </div>

          <div class="mt-8">
            <div class="flex items-center justify-between mb-2">
              <div class="form-label">Line Items (Charges)</div>
              <div class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">At least one item required</div>
            </div>
            <table class="li-table">
              <thead>
                <tr>
                  <th>Description & SAC Code</th>
                  <th style="width:160px">Fees (₹)</th>
                  <th style="width:50px"></th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let line of lines(); let i = index; trackBy: trackByFn">
                  <td>
                    <input pInputText [(ngModel)]="line.description" placeholder="Description of service..." class="w-full mb-2 p-inputtext-sm" />
                    <p-dropdown [options]="sacOptions" [(ngModel)]="line.sacHsn" [filter]="true" placeholder="Select SAC/HSN Code" appendTo="body" styleClass="w-full p-dropdown-sm"></p-dropdown>
                  </td>
                  <td>
                    <p-inputNumber [ngModel]="line.amount" (ngModelChange)="updateLineAmount(i, $event)" mode="decimal" [minFractionDigits]="2" placeholder="0.00" styleClass="w-full p-inputnumber-sm"></p-inputNumber>
                  </td>
                  <td>
                    <button class="del-btn" type="button" (click)="removeLine(i)" pTooltip="Remove Item"><i class="pi pi-trash"></i></button>
                  </td>
                </tr>
              </tbody>
            </table>
            <button class="add-line-btn" type="button" (click)="addLine()">
              <i class="pi pi-plus-circle"></i> Add New Charge Item
            </button>
          </div>

          <div class="summary-section">
            <div class="summary-row">
              <span class="summary-label">Subtotal</span>
              <span class="summary-value">₹{{ subtotal() | number:'1.2-2' }}</span>
            </div>
            <div class="summary-row">
              <span class="summary-label">CGST (9%)</span>
              <span class="summary-value">₹{{ cgst() | number:'1.2-2' }}</span>
            </div>
            <div class="summary-row">
              <span class="summary-label">SGST (9%)</span>
              <span class="summary-value">₹{{ sgst() | number:'1.2-2' }}</span>
            </div>
            <div class="summary-row summary-total">
              <span class="summary-label text-emerald-700">Grand Total</span>
              <span class="summary-value">₹{{ total() | number:'1.2-2' }}</span>
            </div>
          </div>

          <div class="mt-8 flex flex-col gap-4">
            <button class="submit-btn" type="button" (click)="submit()" [disabled]="submitting()">
              <i [class]="submitting() ? 'pi pi-spin pi-spinner' : 'pi pi-check-circle'"></i> 
              <span>{{ submitting() ? 'Creating Note...' : 'Create ' + typeLabel() }}</span>
            </button>
            <div *ngIf="error()" class="p-3 bg-red-50 border border-red-100 rounded-lg text-xs text-red-600 font-semibold flex items-center gap-2">
              <i class="pi pi-exclamation-circle"></i> {{ error() }}
            </div>
          </div>
        </div>
      </div>

      <!-- Preview Side -->
      <div class="bill-card sticky top-6">
        <div class="bill-card-hdr"><i class="pi pi-eye"></i> Live Document Preview</div>
        <div class="bill-card-body" style="background:#f1f5f9">
          <div class="preview-wrap">
            <div class="preview-header">
              <div class="preview-title">{{ typeLabel() }}</div>
              <div class="text-right">
                <div class="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Date</div>
                <div class="text-sm font-bold text-slate-900">{{ (adjustmentDate() | date:'dd-MMM-yyyy') || '—' }}</div>
              </div>
            </div>
            
            <div class="meta-grid">
              <div class="meta-box">
                <h4>Bill To</h4>
                <div class="meta-content">
                  <div class="font-bold text-base mb-1">{{ selectedClient()?.legalName || 'Select a Client' }}</div>
                  <div class="text-slate-500" *ngIf="selectedClient()?.gstin">GSTIN: {{ selectedClient()?.gstin }}</div>
                </div>
              </div>
              <div class="meta-box">
                <h4>Bill From</h4>
                <div class="meta-content">
                  <div class="font-bold text-base mb-1">{{ selectedCompany()?.name || 'Select a Company' }}</div>
                  <div class="text-slate-500" *ngIf="selectedCompany()?.gstin">GSTIN: {{ selectedCompany()?.gstin }}</div>
                </div>
              </div>
            </div>

            <table class="p-table mb-8">
              <thead>
                <tr>
                  <th style="width:40px">#</th>
                  <th>Service Description</th>
                  <th style="width:120px; text-align:right">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let line of lines(); let i = index">
                  <td>{{ i + 1 }}</td>
                  <td>{{ line.description || 'New Service Item' }}</td>
                  <td style="text-align:right; font-weight:700">₹{{ (line.amount ?? 0) | number:'1.2-2' }}</td>
                </tr>
              </tbody>
            </table>

            <div style="display:flex; justify-content:flex-end">
              <div style="width:240px">
                <div class="flex justify-between py-1 text-xs text-slate-500">
                  <span>Subtotal</span>
                  <span>₹{{ subtotal() | number:'1.2-2' }}</span>
                </div>
                <div class="flex justify-between py-1 text-xs text-slate-500">
                  <span>GST (18%)</span>
                  <span>₹{{ gstAmt() | number:'1.2-2' }}</span>
                </div>
                <div class="flex justify-between py-2 text-sm font-black text-slate-900 border-t border-slate-900 mt-2">
                  <span>GRAND TOTAL</span>
                  <span>₹{{ total() | number:'1.2-2' }}</span>
                </div>
              </div>
            </div>

            <div class="mt-12 pt-8 border-t border-slate-100 flex justify-between items-end">
              <div class="text-[10px] text-slate-400 max-w-[200px]">
                Note: This is a computer generated {{ typeLabel() }} and does not require a physical signature.
              </div>
              <div class="text-center">
                <div class="h-1 w-32 border-b border-slate-900 mb-2"></div>
                <div class="text-[10px] font-bold uppercase tracking-widest">Authorised Signatory</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <p-dialog [(visible)]="successVisible" [modal]="true" [closable]="false" [style]="{width: '400px', borderRadius:'1rem'}" header="Document Created">
      <div class="text-center py-6">
        <div class="h-20 w-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
          <i class="pi pi-check text-4xl"></i>
        </div>
        <div class="text-xl font-black text-slate-900 mb-2">{{ typeLabel() }} Generated!</div>
        <p class="text-slate-500 mb-8 px-4">Your document has been successfully generated and recorded in the system.</p>
        <button pButton label="Go to Register" class="w-full h-12 p-button-success shadow-lg" (click)="onSuccessOk()"></button>
      </div>
    </p-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdjustmentCreatePageComponent {
  private readonly http = inject(HttpClient)
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  readonly type = computed(() => String(this.route.snapshot.queryParamMap.get('type') ?? 'CREDIT'))
  readonly typeLabel = computed(() => this.type() === 'DEBIT' ? 'Debit Note' : 'Credit Note')

  readonly companies = signal<CompanyRow[]>([])
  readonly clients   = signal<ClientRow[]>([])
  readonly invoices  = signal<InvoiceRow[]>([])

  readonly companyId = signal<string | null>(null)
  readonly clientId  = signal<string | null>(null)
  readonly reason    = signal<string | null>(null)
  readonly supplyType = signal<string>('B2B')
  readonly placeOfSupply = signal<string | null>(null)
  readonly adjustmentDate = signal<string>(new Date().toISOString().slice(0, 10))
  readonly invoiceId = signal<string | null>(null)
  
  lines = signal<LineItem[]>([{ description: '', amount: null, sacHsn: '' }])
  successVisible = false

  readonly submitting = signal(false)
  readonly error      = signal<string | null>(null)

  reasons = ['Correction in Invoice', 'Cancellation of Invoice', 'Change in Taxable Value', 'Change in Tax Rate', 'Deficiency in Services', 'Sales Return', 'Other'].map(r => ({ label: r, value: r }))
  supplyTypes = [{ label: 'B2B', value: 'B2B' }, { label: 'B2C', value: 'B2C' }]
  supplyPlaces = ['Maharashtra', 'Delhi', 'Gujarat', 'Karnataka', 'Tamil Nadu', 'West Bengal'].map(s => ({ label: s, value: s }))
  sacOptions = ['998311', '998312', '998313', '998314', '998315'].map(s => ({ label: s, value: s }))

  readonly selectedCompany = computed(() => this.companies().find(c => c.id === this.companyId()))
  readonly selectedClient  = computed(() => this.clients().find(c => c.id === this.clientId()))

  readonly subtotal = computed(() => this.lines().reduce((s, l) => s + (l.amount ?? 0), 0))
  readonly sgst     = computed(() => Math.round(this.subtotal() * 0.09 * 100) / 100)
  readonly cgst     = computed(() => this.sgst())
  readonly gstAmt   = computed(() => this.sgst() + this.cgst())
  readonly total    = computed(() => this.subtotal() + this.gstAmt())

  constructor() {
    this.http.get<CompanyRow[]>('/api/v1/billing/companies').pipe(takeUntilDestroyed())
      .subscribe(r => this.companies.set(r))
    this.http.get<{ items: ClientRow[] }>('/api/v1/clients', { params: { pageSize: '200' } }).pipe(takeUntilDestroyed())
      .subscribe(r => this.clients.set(r.items || []))
  }

  onClientChange() {
    const cid = this.clientId()
    if (!cid) { this.invoices.set([]); return }
    this.http.get<{ items: InvoiceRow[] }>('/api/v1/billing/invoices', { params: { clientId: cid, pageSize: '100' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(r => this.invoices.set(r.items || []))
  }

  addLine() { this.lines.update(ls => [...ls, { description: '', amount: null, sacHsn: '' }]) }
  removeLine(i: number) { this.lines.update(ls => ls.filter((_, idx) => idx !== i)) }

  updateLineAmount(i: number, val: number | null) {
    this.lines.update(ls => {
      const next = [...ls]
      next[i] = { ...next[i], amount: val }
      return next
    })
  }

  submit() {
    if (!this.companyId() || !this.clientId() || !this.reason() || !this.adjustmentDate()) {
      this.error.set('Please fill all required fields')
      return
    }
    const cleanLines = this.lines().filter(l => l.description.trim() && (l.amount ?? 0) > 0)
    if (!cleanLines.length) {
      this.error.set('Add at least one valid item with description and amount')
      return
    }

    this.submitting.set(true)
    this.error.set(null)

    const targetId = this.invoiceId() || 'standalone'

    this.http.post(`/api/v1/billing/invoices/${targetId}/adjustments`, {
      type: this.type(),
      amount: String(this.total()),
      note: `${this.reason()}: ${cleanLines.map(l => l.description).join(', ')}`,
      companyId: this.companyId(),
      clientId: this.clientId()
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.submitting.set(false)
        this.successVisible = true
      },
      error: (err) => { 
        this.submitting.set(false)
        this.error.set(err?.error?.message || 'An unexpected error occurred while saving.')
      }
    })
  }

  onSuccessOk() {
    this.successVisible = false
    this.router.navigateByUrl(this.type() === 'DEBIT' ? '/app/billing/debit-notes' : '/app/billing/credit-notes')
  }

  goBack() {
    this.router.navigateByUrl(this.type() === 'DEBIT' ? '/app/billing/debit-notes' : '/app/billing/credit-notes')
  }

  trackByFn(index: number) { return index }
}
