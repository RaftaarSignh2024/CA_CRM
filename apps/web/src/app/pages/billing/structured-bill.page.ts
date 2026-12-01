import { CurrencyPipe, NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { InputNumberModule } from 'primeng/inputnumber'

type CompanyRow = { id: string; name: string; gstin?: string }
type ClientRow  = { id: string; legalName: string; address?: string; gstin?: string }

const SUPPLY_TYPES  = [{ label:'B2B', value:'B2B' },{ label:'B2C', value:'B2C' }]
const SUPPLY_PLACES = ['Andhra Pradesh','Bihar','Delhi','Gujarat','Haryana','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Punjab','Rajasthan','Tamil Nadu','Telangana','Uttar Pradesh','West Bengal','Goa','Assam','Jharkhand','Chhattisgarh','Odisha','Jammu & Kashmir'].map(s=>({label:s,value:s}))
const GST_PCT = 18

@Component({
  selector: 'app-structured-bill-page',
  standalone: true,
  imports: [NgIf, NgFor, FormsModule, CurrencyPipe, ButtonModule, DropdownModule, InputTextModule, InputNumberModule],
  styles: [`
    :host { display:block; }
    .tabs { display:flex; gap:0; border-bottom:2px solid #e2e8f0; margin-bottom:1.25rem; }
    .tab { padding:0.55rem 1.25rem; font-size:0.82rem; font-weight:600; color:#64748b; cursor:pointer; border-bottom:2px solid transparent; margin-bottom:-2px; background:none; border-top:0; border-left:0; border-right:0; }
    .tab.active { color:#0ea5e9; border-bottom-color:#0ea5e9; }
    .page-title { font-size:1.15rem; font-weight:700; color:#0f172a; margin-bottom:1rem; display:flex; align-items:center; gap:0.4rem; }
    .form-row { display:grid; grid-template-columns:170px 1fr; align-items:start; gap:0.5rem; padding:0.5rem 0; border-bottom:1px solid #f1f5f9; }
    .form-row:last-of-type { border-bottom:0; }
    .lbl { font-size:0.78rem; font-weight:600; color:#374151; text-align:right; padding-top:0.5rem; }
    .req { color:#ef4444; margin-left:2px; }
    .inp { min-width:0; }
    .inp ::ng-deep .p-dropdown { width:100%; }
    .inp ::ng-deep input.p-inputtext { width:100%; }
    .hint { font-size:0.68rem; color:#94a3b8; margin-top:0.25rem; line-height:1.4; }
    .check-row { display:flex; align-items:center; gap:0.5rem; padding:0.5rem 0; font-size:0.78rem; color:#374151; }
    .note-box { font-size:0.7rem; color:#64748b; background:#fafafa; border:1px solid #e2e8f0; border-radius:0.4rem; padding:0.4rem 0.6rem; margin-top:0.3rem; line-height:1.45; }
    .sg { display:grid; grid-template-columns:170px 1fr; gap:0.2rem 0.5rem; padding-top:0.75rem; margin-top:0.5rem; border-top:1px solid #f1f5f9; }
    .sg-l { font-size:0.78rem; color:#475569; text-align:right; padding:0.15rem 0; }
    .sg-v { font-size:0.78rem; color:#0f172a; font-weight:500; }
    .sg-div { grid-column:1/-1; height:1px; background:#f1f5f9; margin:0.2rem 0; }
    .action-row { display:flex; gap:0.6rem; margin-top:1.1rem; padding-top:0.75rem; border-top:1px solid #f1f5f9; }
    .btn-preview { padding:0 1.1rem; height:2.4rem; border-radius:0.55rem; border:1px solid #0ea5e9; color:#0ea5e9; background:white; font-size:0.82rem; font-weight:600; cursor:pointer; }
    .btn-submit { padding:0 1.1rem; height:2.4rem; border-radius:0.55rem; border:0; background:linear-gradient(135deg,#0284c7,#0ea5e9); color:white; font-size:0.82rem; font-weight:700; cursor:pointer; }
    .btn-cancel { padding:0 1.1rem; height:2.4rem; border-radius:0.55rem; border:1px solid #ef4444; color:#ef4444; background:white; font-size:0.82rem; font-weight:600; cursor:pointer; }
    .err { font-size:0.78rem; color:#dc2626; background:#fef2f2; border:1px solid #fecaca; border-radius:0.5rem; padding:0.45rem 0.75rem; margin-top:0.5rem; }
    /* Preview */
    .inv-wrap { font-family:'Times New Roman',serif; font-size:0.82rem; color:#111; }
    .inv-title { text-align:center; font-size:1rem; font-weight:700; text-decoration:underline; margin-bottom:0.6rem; }
    .inv-meta { display:grid; grid-template-columns:1fr 1fr; border:1px solid #ccc; margin-bottom:0.4rem; }
    .inv-ml, .inv-mr { padding:0.45rem 0.6rem; font-size:0.74rem; }
    .inv-mr { border-left:1px solid #ccc; }
    .inv-table { width:100%; border-collapse:collapse; }
    .inv-table th, .inv-table td { border:1px solid #ccc; padding:0.35rem 0.5rem; font-size:0.74rem; }
    .inv-table th { background:#f8f9fa; font-weight:700; }
    .inv-r { text-align:right; }
    .inv-gt td { background:#0f172a; color:white; font-weight:700; }
    .inv-summary td { background:#f8f9fa; font-weight:600; }
    .inv-footer { font-size:0.72rem; color:#475569; margin-top:0.6rem; }
  `],
  template: `
    <div class="page-title"><span style="color:#0ea5e9">₹</span> Billing › New Bill (Structured)</div>

    <!-- Tabs -->
    <div class="tabs">
      <button class="tab" [class.active]="tab==='form'" (click)="tab='form'">Create Bill</button>
      <button class="tab" [class.active]="tab==='preview'" (click)="tab='preview'">Bill Preview</button>
    </div>

    <!-- ── CREATE BILL TAB ── -->
    <div *ngIf="tab==='form'">

      <div class="form-row">
        <div class="lbl">Billing Company<span class="req">*</span></div>
        <div class="inp">
          <p-dropdown [options]="companies()" [(ngModel)]="companyId" optionLabel="name" optionValue="id" placeholder="Select Company" [showClear]="true" appendTo="body"></p-dropdown>
        </div>
      </div>

      <div class="form-row">
        <div class="lbl">Bank</div>
        <div class="inp">
          <p-dropdown [options]="bankOpts" [(ngModel)]="bank" optionLabel="label" optionValue="value" placeholder="Select Bank" [showClear]="true" appendTo="body"></p-dropdown>
        </div>
      </div>

      <div class="form-row">
        <div class="lbl">Financial year<span class="req">*</span></div>
        <div class="inp">
          <p-dropdown [options]="fyOpts" [(ngModel)]="fy" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
          <div class="hint">This F.Y. selection is just to filter the appropriate task for billing. This is not related to Invoice No.</div>
        </div>
      </div>

      <div class="form-row">
        <div class="lbl">Customer<span class="req">*</span></div>
        <div class="inp">
          <p-dropdown [options]="clients()" [(ngModel)]="clientId" optionLabel="legalName" optionValue="id" placeholder="Choose a customer..." [filter]="true" filterBy="legalName" [showClear]="true" appendTo="body"></p-dropdown>
        </div>
      </div>

      <div class="form-row">
        <div class="lbl">Type Of Supply</div>
        <div class="inp">
          <p-dropdown [options]="supplyTypes" [(ngModel)]="supplyType" optionLabel="label" optionValue="value" [showClear]="true" appendTo="body"></p-dropdown>
        </div>
      </div>

      <div class="form-row">
        <div class="lbl">Place Of Supply<span class="req">*</span></div>
        <div class="inp">
          <p-dropdown [options]="supplyPlaces" [(ngModel)]="placeOfSupply" optionLabel="label" optionValue="value" placeholder="Select" [filter]="true" [showClear]="true" appendTo="body"></p-dropdown>
        </div>
      </div>

      <div class="form-row">
        <div class="lbl">Work Category</div>
        <div class="inp">
          <p-dropdown [options]="workCategoryOpts" [(ngModel)]="workCategory" optionLabel="label" optionValue="value" placeholder="All Task(s)" [showClear]="true" appendTo="body"></p-dropdown>
        </div>
      </div>

      <div class="form-row">
        <div class="lbl">Billing Description</div>
        <div class="inp">
          <p-dropdown [options]="billingDescOpts" [(ngModel)]="billingDesc" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
        </div>
      </div>

      <div class="form-row">
        <div class="lbl">Fees</div>
        <div class="inp">
          <input pInputText [(ngModel)]="fees" type="number" min="0" style="width:160px" placeholder="0" />
        </div>
      </div>

      <div class="check-row">
        <input type="checkbox" id="expReimb" [(ngModel)]="includeExpense" />
        <label for="expReimb">Include expense reimbursement</label>
      </div>

      <div class="form-row">
        <div class="lbl">Invoice Date<span class="req">*</span></div>
        <div class="inp">
          <input pInputText type="date" [(ngModel)]="invoiceDate" style="width:180px" />
        </div>
      </div>

      <div class="form-row" style="align-items:start">
        <div class="lbl" style="padding-top:0.4rem"></div>
        <div class="inp">
          <div class="check-row" style="padding:0">
            <input type="checkbox" id="proforma" [(ngModel)]="isProforma" />
            <label for="proforma">Proforma Invoice</label>
          </div>
          <div class="note-box" *ngIf="isProforma">
            NOTE: You can not change the invoice type later. You must have to convert this to regular invoice once you receive the payment.
          </div>
        </div>
      </div>

      <div class="form-row">
        <div class="lbl">Requested By</div>
        <div class="inp">
          <p-dropdown [options]="requestedByOpts" [(ngModel)]="requestedBy" optionLabel="label" optionValue="value" placeholder="Choose a Requested By..." [showClear]="true" appendTo="body"></p-dropdown>
        </div>
      </div>

      <div class="form-row" style="align-items:start">
        <div class="lbl" style="padding-top:0.5rem">Narration</div>
        <div class="inp">
          <textarea pInputText [(ngModel)]="narration" placeholder="Narration" rows="4" style="width:100%;resize:vertical;font-size:0.82rem"></textarea>
          <div class="hint">Please keep your message between 250 to 500 words.</div>
        </div>
      </div>

      <!-- Summary -->
      <div class="sg">
        <div class="sg-l">Sub Total</div>
        <div class="sg-v">{{ subtotal() | currency:'INR':'symbol':'1.2-2' }}</div>

        <div class="sg-l">Discount</div>
        <div class="sg-v" style="display:flex;align-items:center;gap:0.4rem">
          <input pInputText [(ngModel)]="discountValue" type="number" min="0" style="width:70px;font-size:0.82rem" />
          <select [(ngModel)]="discountType" style="border:1px solid #e2e8f0;border-radius:0.4rem;padding:0.28rem 0.4rem;font-size:0.8rem">
            <option value="pct">%</option>
            <option value="flat">₹</option>
          </select>
        </div>

        <div class="sg-l">Discount Amount</div>
        <div class="sg-v">{{ discountAmt() | currency:'INR':'symbol':'1.2-2' }}</div>

        <div class="sg-div"></div>

        <div class="sg-l">GST ({{ gstPct }}%)</div>
        <div class="sg-v">{{ gstAmt() | currency:'INR':'symbol':'1.2-2' }}</div>

        <div class="sg-l">Total</div>
        <div class="sg-v" style="font-weight:700">{{ totalAmt() | currency:'INR':'symbol':'1.2-2' }}</div>

        <div class="sg-l">Round Off</div>
        <div class="sg-v">{{ roundOff() | currency:'INR':'symbol':'1.2-2' }}</div>

        <div class="sg-l">Net Amount</div>
        <div class="sg-v" style="font-weight:700;color:#059669">{{ grandTotal() | currency:'INR':'symbol':'1.2-2' }}</div>

        <div class="sg-div"></div>

        <div class="sg-l">Reverse Charges</div>
        <div class="sg-v">
          <select [(ngModel)]="reverseCharge" style="border:1px solid #e2e8f0;border-radius:0.4rem;padding:0.28rem 0.5rem;font-size:0.8rem">
            <option value="No">No</option>
            <option value="Yes">Yes</option>
          </select>
        </div>
      </div>

      <div class="err" *ngIf="error()"><span class="pi pi-exclamation-circle"></span> {{ error() }}</div>

      <div class="action-row">
        <button class="btn-preview" type="button" (click)="tab='preview'">Preview</button>
        <button class="btn-submit" type="button" (click)="submit()" [disabled]="submitting()">
          {{ submitting() ? 'Submitting…' : 'Submit' }}
        </button>
        <button class="btn-cancel" type="button" (click)="router.navigateByUrl('/app/billing/register')">Cancel</button>
      </div>
    </div>

    <!-- ── BILL PREVIEW TAB ── -->
    <div *ngIf="tab==='preview'" class="inv-wrap">
      <div class="inv-title">INVOICE</div>
      <div class="inv-meta">
        <div class="inv-ml">
          <div>To,</div>
          <div><b>M/S:</b> {{ selectedClient()?.legalName || '—' }}</div>
          <div><b>Address:</b> {{ selectedClient()?.address || '—' }}</div>
          <div><b>GSTIN:</b> {{ selectedClient()?.gstin || '—' }}</div>
        </div>
        <div class="inv-mr">
          <div><b>Invoice Date:</b> {{ invoiceDate || '—' }}</div>
          <div><b>Invoice Number:</b> —</div>
          <div><b>GSTIN:</b> {{ selectedCompany()?.gstin || '—' }}</div>
          <div><b>Place of Supply:</b> {{ placeOfSupply || '—' }}</div>
        </div>
      </div>

      <table class="inv-table">
        <thead>
          <tr><th style="width:30px">#</th><th>Description of Services</th><th style="width:90px;text-align:center">SAC/HSN</th><th class="inv-r" style="width:100px">Amount (₹)</th></tr>
        </thead>
        <tbody>
          <tr><td>1</td><td>{{ billingDesc || 'Professional fees' }}</td><td style="text-align:center">998312</td><td class="inv-r">{{ fees | currency:'INR':'symbol':'1.2-2' }}</td></tr>
        </tbody>
        <tfoot>
          <tr class="inv-summary"><td colspan="3" style="text-align:right">Total</td><td class="inv-r">{{ subtotal() | currency:'INR':'symbol':'1.2-2' }}</td></tr>
          <tr><td colspan="3" style="text-align:right">Add: SGST {{ gstPct/2 }}%</td><td class="inv-r">{{ sgst() | currency:'INR':'symbol':'1.2-2' }}</td></tr>
          <tr><td colspan="3" style="text-align:right">Add: CGST {{ gstPct/2 }}%</td><td class="inv-r">{{ cgst() | currency:'INR':'symbol':'1.2-2' }}</td></tr>
          <tr><td colspan="3" style="text-align:right">Round Off</td><td class="inv-r">{{ roundOff() | currency:'INR':'symbol':'1.2-2' }}</td></tr>
          <tr class="inv-gt"><td colspan="4" style="text-align:center">Grand Total</td></tr>
          <tr>
            <td colspan="4" style="padding:0">
              <table style="width:100%;border-collapse:collapse">
                <tr>
                  <td style="padding:0.35rem 0.5rem;border-right:1px solid #ccc;width:50%">Invoice Amount in words: <b>{{ amountInWords() }}</b></td>
                  <td style="padding:0.35rem 0.5rem">For {{ selectedCompany()?.name || '—' }}</td>
                </tr>
                <tr style="border-top:1px solid #ccc">
                  <td style="padding:0.35rem 0.5rem;border-right:1px solid #ccc">
                    <div>CGST: {{ cgst() > 0 ? (cgst() | currency:'INR':'symbol':'1.2-2') : 'NIL' }}</div>
                    <div>SGST: {{ sgst() > 0 ? (sgst() | currency:'INR':'symbol':'1.2-2') : 'NIL' }}</div>
                    <div>IGST: NIL</div>
                    <div>Whether Tax is payable on Reverse Charge: {{ reverseCharge }}</div>
                  </td>
                  <td style="padding:0.35rem 0.5rem;vertical-align:bottom">
                    <div style="margin-top:2rem;font-style:italic;color:#94a3b8">Authorised Signatory</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </tfoot>
      </table>

      <div class="inv-footer">
        <div><b>Narration:</b> {{ narration || 'Thank you for your business' }}</div>
      </div>

      <div class="action-row" style="margin-top:1rem">
        <button class="btn-preview" type="button" (click)="tab='form'">← Back to Form</button>
        <button class="btn-submit" type="button" (click)="submit()" [disabled]="submitting()">Submit</button>
        <button class="btn-cancel" type="button" (click)="router.navigateByUrl('/app/billing/register')">Cancel</button>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StructuredBillPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)

  tab: 'form' | 'preview' = 'form'

  readonly companies = signal<CompanyRow[]>([])
  readonly clients   = signal<ClientRow[]>([])

  supplyTypes  = SUPPLY_TYPES
  supplyPlaces = SUPPLY_PLACES
  bankOpts = [{ label:'HDFC Bank', value:'HDFC' },{ label:'SBI', value:'SBI' },{ label:'ICICI', value:'ICICI' },{ label:'Axis Bank', value:'Axis' }]
  fyOpts   = this.buildFy()
  workCategoryOpts  = [{ label:'All Task(s)', value:'all' },{ label:'GST', value:'gst' },{ label:'Income Tax', value:'it' },{ label:'Audit', value:'audit' }]
  billingDescOpts   = [{ label:'Include all selected task(s) title', value:'tasks' },{ label:'Professional Fees', value:'professional' },{ label:'Consultation Charges', value:'consultation' }]
  requestedByOpts   = [{ label:'Admin', value:'admin' },{ label:'Manager', value:'manager' }]

  companyId    : string | null = null
  clientId     : string | null = null
  bank         : string | null = null
  fy           = this.fyOpts[1]?.value ?? ''
  supplyType   = 'B2B'
  placeOfSupply: string | null = null
  workCategory : string | null = null
  billingDesc  = 'tasks'
  fees         = 0
  includeExpense = false
  invoiceDate  = new Date().toISOString().slice(0,10)
  isProforma   = false
  requestedBy  : string | null = null
  narration    = ''
  discountValue = 0
  discountType  = 'pct'
  reverseCharge = 'No'
  gstPct = GST_PCT

  readonly submitting = signal(false)
  readonly error      = signal<string | null>(null)

  readonly selectedCompany = computed(() => this.companies().find(c => c.id === this.companyId) ?? null)
  readonly selectedClient  = computed(() => this.clients().find(c => c.id === this.clientId) ?? null)

  readonly subtotal   = computed(() => this.fees ?? 0)
  readonly discountAmt = computed(() => {
    if (!this.discountValue) return 0
    return this.discountType === 'pct'
      ? Math.round(this.subtotal() * this.discountValue / 100 * 100) / 100
      : Math.min(this.discountValue, this.subtotal())
  })
  readonly taxable    = computed(() => this.subtotal() - this.discountAmt())
  readonly sgst       = computed(() => Math.round(this.taxable() * (this.gstPct / 2) / 100 * 100) / 100)
  readonly cgst       = computed(() => this.sgst())
  readonly gstAmt     = computed(() => this.sgst() + this.cgst())
  readonly totalAmt   = computed(() => this.taxable() + this.gstAmt())
  readonly _raw       = computed(() => this.totalAmt())
  readonly grandTotal = computed(() => Math.round(this._raw()))
  readonly roundOff   = computed(() => +(this.grandTotal() - this._raw()).toFixed(2))

  amountInWords() {
    const n = this.grandTotal()
    if (!n) return 'Zero Rupees Only'
    return this.n2w(n) + ' Rupees Only'
  }

  constructor() {
    this.http.get<CompanyRow[]>('/api/v1/billing/companies').pipe(takeUntilDestroyed())
      .subscribe(r => { this.companies.set(r); if (!this.companyId && r[0]?.id) this.companyId = r[0].id })
    this.http.get<{ items: ClientRow[] }>('/api/v1/clients', { params: { page:'1', pageSize:'200' } }).pipe(takeUntilDestroyed())
      .subscribe(r => this.clients.set(r.items))
  }

  submit() {
    this.error.set(null)
    if (!this.companyId)    { this.error.set('Billing Company is required'); return }
    if (!this.clientId)     { this.error.set('Customer is required'); return }
    if (!this.placeOfSupply){ this.error.set('Place of Supply is required'); return }
    if (!this.invoiceDate)  { this.error.set('Invoice Date is required'); return }
    this.submitting.set(true)
    this.http.post('/api/v1/billing/invoices', {
      companyId: this.companyId, clientId: this.clientId,
      bank: this.bank, financialYear: this.fy,
      supplyType: this.supplyType, placeOfSupply: this.placeOfSupply,
      workCategory: this.workCategory, billingDesc: this.billingDesc,
      fees: this.fees, includeExpense: this.includeExpense,
      invoiceDate: new Date(this.invoiceDate).toISOString(),
      isProforma: this.isProforma, requestedBy: this.requestedBy,
      narration: this.narration, discount: this.discountValue,
      discountType: this.discountType, reverseCharge: this.reverseCharge,
    }).pipe(takeUntilDestroyed()).subscribe({
      next: () => this.router.navigateByUrl('/app/billing/register'),
      error: (e) => { this.error.set(e?.error?.message ?? 'Failed'); this.submitting.set(false) },
    })
  }

  private buildFy() {
    const y = new Date().getFullYear()
    const s = new Date().getMonth() >= 3 ? y : y - 1
    return [-1,0,1].map(i => ({ label:`${s+i} - ${s+i+1}`, value:`${s+i}-${s+i+1}` }))
  }

  private n2w(n: number): string {
    const o = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen']
    const t = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety']
    if (!n) return ''
    if (n < 20) return o[n]
    if (n < 100) return t[Math.floor(n/10)] + (n%10 ? ' '+o[n%10] : '')
    if (n < 1000) return o[Math.floor(n/100)] + ' Hundred' + (n%100 ? ' '+this.n2w(n%100) : '')
    if (n < 100000) return this.n2w(Math.floor(n/1000)) + ' Thousand' + (n%1000 ? ' '+this.n2w(n%1000) : '')
    if (n < 10000000) return this.n2w(Math.floor(n/100000)) + ' Lakh' + (n%100000 ? ' '+this.n2w(n%100000) : '')
    return this.n2w(Math.floor(n/10000000)) + ' Crore' + (n%10000000 ? ' '+this.n2w(n%10000000) : '')
  }
}
