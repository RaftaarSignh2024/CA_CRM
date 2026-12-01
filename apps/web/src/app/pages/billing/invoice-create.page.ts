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
import { TooltipModule } from 'primeng/tooltip'

type CompanyRow   = { id: string; code: string; name: string; bank?: string; gstin?: string }
type ClientRow    = { id: string; legalName: string; address?: string; gstin?: string }
type InvoiceLine  = { description: string; sacHsn: string; amount: number | null }

const SUPPLY_TYPES = [
  { label: 'B2B', value: 'B2B' },
  { label: 'B2C', value: 'B2C' },
]
const SUPPLY_PLACES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
  'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
  'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh',
  'Uttarakhand','West Bengal','Delhi','Jammu & Kashmir','Ladakh',
].map(s => ({ label: s, value: s }))

const GST_RATE = 0.09   // SGST + CGST each

@Component({
  selector: 'app-invoice-create-page',
  standalone: true,
  imports: [NgIf, NgFor, FormsModule, CurrencyPipe, ButtonModule, DropdownModule, InputTextModule, InputNumberModule, TooltipModule],
  styles: [`
    /* Page header */
    .page-hdr { display:flex; align-items:center; justify-content:space-between; margin-bottom:1.25rem; }
    .page-breadcrumb { font-size:0.75rem; color:#64748b; margin-bottom:0.25rem; }
    .page-title { font-size:1.3rem; font-weight:700; color:#0f172a; display:flex; align-items:center; gap:0.5rem; }

    /* Two-column layout */
    .bill-layout { display:grid; grid-template-columns:1fr 1fr; gap:1.5rem; align-items:start; }

    /* Card */
    .bill-card {
      background:white; border:1px solid rgba(15,23,42,0.07);
      border-radius:0.9rem; box-shadow:0 2px 12px rgba(15,23,42,0.05);
      overflow:hidden;
    }
    .bill-card-hdr {
      padding:0.85rem 1.25rem; border-bottom:1px solid #f1f5f9;
      font-size:0.88rem; font-weight:700; color:#334155;
      display:flex; align-items:center; gap:0.5rem;
    }
    .bill-card-hdr .pi { color:#0ea5e9; font-size:0.8rem; }
    .bill-card-body { padding:1.25rem; }

    /* ── Horizontal form rows (label left, input right) ── */
    .form-row {
      display: grid;
      grid-template-columns: 140px 1fr;
      align-items: start;
      gap: 0.5rem;
      padding: 0.55rem 0;
      border-bottom: 1px solid #f1f5f9;
    }
    .form-row:last-of-type { border-bottom: 0; }
    .form-row-label {
      font-size: 0.78rem; font-weight: 600; color: #374151;
      padding-top: 0.5rem; text-align: right; line-height: 1.3;
    }
    .form-row-label .req { color: #ef4444; margin-left: 2px; }
    .form-row-input { min-width: 0; }
    .form-row-input ::ng-deep .p-dropdown { width: 100%; }
    .form-row-input ::ng-deep input.p-inputtext { width: 100%; }
    .form-row-input ::ng-deep .p-inputnumber { width: 100%; }
    .form-row-input ::ng-deep .p-inputnumber input { width: 100%; }
    .form-hint {
      font-size: 0.68rem; color: #94a3b8; margin-top: 0.3rem; line-height: 1.45;
    }
    /* Line items table */
    .li-table { width:100%; border-collapse:collapse; margin-top:0.4rem; }
    .li-table th {
      font-size:0.68rem; font-weight:700; text-transform:uppercase;
      letter-spacing:0.05em; color:#64748b;
      padding:0.45rem 0.4rem; border-bottom:2px solid #e2e8f0; text-align:left;
    }
    .li-table td { padding:0.3rem 0.4rem; vertical-align:middle; }
    .li-table td ::ng-deep input.p-inputtext { width:100%; font-size:0.81rem; }
    .li-table td ::ng-deep .p-inputnumber { width:100%; }
    .li-table td ::ng-deep .p-inputnumber input { width:100%; font-size:0.81rem; text-align:right; }
    .add-line-btn {
      display:inline-flex; align-items:center; gap:0.4rem;
      font-size:0.78rem; color:#0ea5e9; font-weight:600;
      background:none; border:none; cursor:pointer; padding:0.5rem 0;
    }
    .add-line-btn:hover { color:#0284c7; }
    .del-btn {
      background:none; border:none; cursor:pointer; padding:0.2rem 0.4rem;
      color:#94a3b8; border-radius:0.35rem;
    }
    .del-btn:hover { color:#ef4444; background:rgba(239,68,68,0.07); }
    /* Submit row */
    .submit-row { margin-top:1rem; display:flex; align-items:center; gap:0.75rem; padding-top:0.75rem; border-top:1px solid #f1f5f9; }
    .submit-btn {
      flex:1; height:2.5rem; border-radius:0.6rem;
      background:linear-gradient(135deg,#0284c7,#0ea5e9);
      border:0; color:white; font-size:0.875rem; font-weight:700;
      cursor:pointer; display:flex; align-items:center; justify-content:center; gap:0.5rem;
      box-shadow:0 3px 10px rgba(14,165,233,0.3);
    }
    .submit-btn:disabled { opacity:0.5; cursor:not-allowed; }
    .err-box {
      font-size:0.78rem; color:#dc2626; background:#fef2f2;
      border:1px solid #fecaca; border-radius:0.5rem;
      padding:0.45rem 0.75rem; margin-top:0.5rem;
      display:flex; align-items:center; gap:0.5rem;
    }

    /* ── Bill Preview ── */
    .invoice-wrap { font-family:'Times New Roman',serif; font-size:0.82rem; color:#111; }
    .invoice-title { text-align:center; font-size:1.05rem; font-weight:700; text-decoration:underline; margin-bottom:0.75rem; letter-spacing:0.05em; }
    .invoice-meta { display:grid; grid-template-columns:1fr 1fr; gap:0.25rem; border:1px solid #ccc; margin-bottom:0.5rem; }
    .invoice-meta-left, .invoice-meta-right { padding:0.5rem 0.65rem; }
    .invoice-meta-right { border-left:1px solid #ccc; }
    .meta-row { font-size:0.76rem; margin-bottom:0.18rem; }
    .meta-key { font-weight:600; }

    .inv-table { width:100%; border-collapse:collapse; }
    .inv-table th {
      border:1px solid #ccc; padding:0.4rem 0.5rem;
      font-size:0.74rem; font-weight:700; background:#f8f9fa; text-align:left;
    }
    .inv-table th.num, .inv-table td.num { text-align:right; }
    .inv-table th.ctr, .inv-table td.ctr { text-align:center; width:28px; }
    .inv-table td { border:1px solid #ccc; padding:0.35rem 0.5rem; font-size:0.74rem; vertical-align:top; min-height:1.5rem; }
    .inv-body-rows td { min-height:2rem; }
    .inv-table tr.summary td { background:#f8f9fa; font-weight:600; }
    .inv-table tr.grand-total td { background:#0f172a; color:white; font-weight:700; }
    .inv-empty { height:2.5rem; }

    .inv-footer { margin-top:0.75rem; font-size:0.72rem; color:#475569; }
    /* Computed summary display rows */
    .summary-grid { display:grid; grid-template-columns:140px 1fr; gap:0.3rem 0.5rem; margin-top:0.5rem; }
    .sg-label { font-size:0.78rem; color:#475569; text-align:right; padding:0.15rem 0; }
    .sg-value { font-size:0.78rem; color:#0f172a; font-weight:500; padding:0.15rem 0; }
    .sg-divider { grid-column:1/-1; height:1px; background:#f1f5f9; margin:0.25rem 0; }
    /* Checkbox row */
    .check-row { display:flex; align-items:center; gap:0.5rem; padding:0.55rem 0; font-size:0.78rem; color:#374151; }
    /* Note box */
    .note-box { font-size:0.7rem; color:#94a3b8; background:#fafafa; border:1px solid #e2e8f0; border-radius:0.45rem; padding:0.45rem 0.65rem; margin-top:0.35rem; line-height:1.5; }
  `],
  template: `
    <!-- Page header -->
    <div class="page-hdr">
      <div>
        <div class="page-breadcrumb">Billing › Create</div>
        <div class="page-title">
          <span style="color:#0ea5e9">₹</span> Billing
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:0.75rem">
        <label style="display:flex;align-items:center;gap:0.4rem;font-size:0.78rem;color:#475569;cursor:pointer">
          <input type="checkbox" [(ngModel)]="makeDefault" /> Make this page default
        </label>
        <button pButton type="button" class="p-button-danger p-button-sm" icon="pi pi-graduation-cap" label="Learn" (click)="noop()"></button>
      </div>
    </div>

    <div class="bill-layout">

      <!-- ── LEFT: Create Bill Form ── -->
      <div class="bill-card">
        <div class="bill-card-hdr"><span class="pi pi-file-edit"></span> Create Bill</div>
        <div class="bill-card-body">

          <!-- Billing Company -->
          <div class="form-row">
            <div class="form-row-label">Billing Company<span class="req">*</span></div>
            <div class="form-row-input">
              <p-dropdown [options]="companies()" [(ngModel)]="companyId" optionLabel="name" optionValue="id" placeholder="Select Company" [showClear]="true" appendTo="body"></p-dropdown>
            </div>
          </div>

          <!-- Bank -->
          <div class="form-row">
            <div class="form-row-label">Bank</div>
            <div class="form-row-input">
              <p-dropdown [options]="bankOptions" [(ngModel)]="bank" optionLabel="label" optionValue="value" placeholder="Select Bank" [showClear]="true" appendTo="body"></p-dropdown>
            </div>
          </div>

          <!-- Financial Year -->
          <div class="form-row">
            <div class="form-row-label">Financial Year<span class="req">*</span></div>
            <div class="form-row-input">
              <p-dropdown [options]="fyOptions" [(ngModel)]="financialYear" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
              <div class="form-hint">This F.Y. selection is just to filter the appropriate task for billing. This is not related to Invoice No.</div>
            </div>
          </div>

          <!-- Customer -->
          <div class="form-row">
            <div class="form-row-label">Customer<span class="req">*</span></div>
            <div class="form-row-input">
              <p-dropdown [options]="clients()" [(ngModel)]="clientId" optionLabel="legalName" optionValue="id" placeholder="Choose a customer..." [filter]="true" filterBy="legalName" [showClear]="true" appendTo="body"></p-dropdown>
            </div>
          </div>

          <!-- Type of Supply -->
          <div class="form-row">
            <div class="form-row-label">Type Of Supply</div>
            <div class="form-row-input">
              <p-dropdown [options]="supplyTypes" [(ngModel)]="supplyType" optionLabel="label" optionValue="value" [showClear]="true" appendTo="body"></p-dropdown>
            </div>
          </div>

          <!-- Place of Supply -->
          <div class="form-row">
            <div class="form-row-label">Place Of Supply<span class="req">*</span></div>
            <div class="form-row-input">
              <p-dropdown [options]="supplyPlaces" [(ngModel)]="placeOfSupply" optionLabel="label" optionValue="value" placeholder="Select" [filter]="true" [showClear]="true" appendTo="body"></p-dropdown>
            </div>
          </div>

          <!-- Task -->
          <div class="form-row">
            <div class="form-row-label">Task</div>
            <div class="form-row-input">
              <p-dropdown [options]="taskOptions()" [(ngModel)]="taskId" optionLabel="label" optionValue="value" placeholder="Choose a task..." [filter]="true" [showClear]="true" appendTo="body"></p-dropdown>
            </div>
          </div>

          <!-- Hrs Spent -->
          <div class="form-row">
            <div class="form-row-label">Hrs. Spent</div>
            <div class="form-row-input">
              <input pInputText [(ngModel)]="hrsSpent" placeholder="0" style="width:100px" />
            </div>
          </div>

          <!-- Invoice Items -->
          <div class="form-row" style="align-items:start">
            <div class="form-row-label" style="padding-top:0.55rem">Invoice Item(s)<span class="req">*</span></div>
            <div class="form-row-input">
              <table class="li-table">
                <thead>
                  <tr>
                    <th style="width:40%">Description</th>
                    <th style="width:24%">SAC/HSN</th>
                    <th style="width:26%">Amount (₹)</th>
                    <th style="width:10%"></th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let line of lines(); let i = index; trackBy: trackByFn">
                    <td><input pInputText [ngModel]="line.description" (ngModelChange)="updateLine(i,'description',$event)" placeholder="Professional fees" /></td>
                    <td><input pInputText [ngModel]="line.sacHsn" (ngModelChange)="updateLine(i,'sacHsn',$event)" placeholder="998312" /></td>
                    <td><p-inputNumber [ngModel]="line.amount" (ngModelChange)="updateLine(i,'amount',$event)" mode="decimal" [minFractionDigits]="2" placeholder="0.00"></p-inputNumber></td>
                    <td><button class="del-btn" type="button" (click)="removeLine(i)"><span class="pi pi-trash" style="font-size:0.75rem"></span></button></td>
                  </tr>
                </tbody>
              </table>
              <button class="add-line-btn" type="button" (click)="addLine()">
                <span class="pi pi-plus-circle"></span> Add Item
              </button>
            </div>
          </div>

          <!-- Include Expense Reimbursement -->
          <div class="check-row">
            <input type="checkbox" id="expReimb" [(ngModel)]="includeExpense" />
            <label for="expReimb">Include Expense reimbursement</label>
          </div>

          <!-- Invoice Date -->
          <div class="form-row">
            <div class="form-row-label">Invoice Date<span class="req">*</span></div>
            <div class="form-row-input">
              <input pInputText type="date" [(ngModel)]="invoiceDate" />
            </div>
          </div>

          <!-- Proforma Invoice -->
          <div class="form-row" style="align-items:start">
            <div class="form-row-label" style="padding-top:0.4rem"></div>
            <div class="form-row-input">
              <div class="check-row" style="padding:0">
                <input type="checkbox" id="proforma" [(ngModel)]="isProforma" />
                <label for="proforma">Proforma Invoice</label>
              </div>
              <div class="note-box" *ngIf="isProforma">
                NOTE: You can not change the invoice type later. You must have to convert this to regular invoice once you receive the payment.
              </div>
            </div>
          </div>

          <!-- Requested By -->
          <div class="form-row">
            <div class="form-row-label">Requested By</div>
            <div class="form-row-input">
              <p-dropdown [options]="requestedByOptions" [(ngModel)]="requestedBy" optionLabel="label" optionValue="value" placeholder="Choose a Requested By..." [showClear]="true" appendTo="body"></p-dropdown>
            </div>
          </div>

          <!-- Narration -->
          <div class="form-row" style="align-items:start">
            <div class="form-row-label" style="padding-top:0.5rem">Narration</div>
            <div class="form-row-input">
              <textarea pInputText [(ngModel)]="narration" placeholder="Narration" rows="3" style="width:100%;resize:vertical;font-size:0.82rem"></textarea>
            </div>
          </div>

          <!-- Computed summary -->
          <div class="summary-grid" style="margin-top:0.75rem;padding-top:0.75rem;border-top:1px solid #f1f5f9">
            <div class="sg-label">Sub Total</div>
            <div class="sg-value">{{ subtotal() | currency:'INR':'symbol':'1.2-2' }}</div>

            <div class="sg-label">Discount</div>
            <div class="sg-value" style="display:flex;align-items:center;gap:0.4rem">
              <input pInputText [(ngModel)]="discountValue" type="number" min="0" style="width:70px;font-size:0.82rem" />
              <select [(ngModel)]="discountType" style="border:1px solid #e2e8f0;border-radius:0.4rem;padding:0.3rem 0.4rem;font-size:0.8rem;color:#374151">
                <option value="pct">%</option>
                <option value="flat">₹</option>
              </select>
            </div>

            <div class="sg-label">Discount Amount</div>
            <div class="sg-value">{{ discountAmt() | currency:'INR':'symbol':'1.2-2' }}</div>

            <div class="sg-divider"></div>

            <div class="sg-label">GST ({{ gstPct }}%)</div>
            <div class="sg-value">{{ gstAmt() | currency:'INR':'symbol':'1.2-2' }}</div>

            <div class="sg-label">Total</div>
            <div class="sg-value" style="font-weight:700">{{ totalAfterGst() | currency:'INR':'symbol':'1.2-2' }}</div>

            <div class="sg-label">Round Off</div>
            <div class="sg-value">{{ roundOff() | currency:'INR':'symbol':'1.2-2' }}</div>

            <div class="sg-label">Net Amount</div>
            <div class="sg-value" style="font-weight:700;color:#059669">{{ grandTotal() | currency:'INR':'symbol':'1.2-2' }}</div>

            <div class="sg-divider"></div>

            <div class="sg-label">Reverse Charges</div>
            <div class="sg-value">
              <select [(ngModel)]="reverseCharge" style="border:1px solid #e2e8f0;border-radius:0.4rem;padding:0.3rem 0.5rem;font-size:0.8rem;color:#374151">
                <option value="No">No</option>
                <option value="Yes">Yes</option>
              </select>
            </div>
          </div>

          <!-- Error -->
          <div class="err-box" *ngIf="error()">
            <span class="pi pi-exclamation-circle"></span> {{ error() }}
          </div>

          <!-- Submit -->
          <div class="submit-row">
            <button class="submit-btn" type="button" (click)="submit()" [disabled]="submitting()">
              <span class="pi pi-spin pi-spinner" *ngIf="submitting()"></span>
              <span class="pi pi-check-circle" *ngIf="!submitting()"></span>
              {{ submitting() ? 'Creating…' : 'Submit' }}
            </button>
            <button pButton type="button" class="p-button-outlined p-button-danger p-button-sm" label="Cancel" (click)="router.navigateByUrl('/app/billing/register')"></button>
          </div>

        </div>
      </div>

      <!-- ── RIGHT: Bill Preview ── -->
      <div class="bill-card">
        <div class="bill-card-hdr"><span class="pi pi-eye"></span> Bill Preview</div>
        <div class="bill-card-body">

          <div class="invoice-wrap">
            <div class="invoice-title">INVOICE</div>

            <!-- Address / meta block -->
            <div class="invoice-meta">
              <div class="invoice-meta-left">
                <div class="meta-row">To,</div>
                <div class="meta-row"><span class="meta-key">M/S:</span> {{ selectedClient()?.legalName || '—' }}</div>
                <div class="meta-row"><span class="meta-key">Address:</span> {{ selectedClient()?.address || '—' }}</div>
                <div class="meta-row"><span class="meta-key">GSTIN:</span> {{ selectedClient()?.gstin || '—' }}</div>
              </div>
              <div class="invoice-meta-right">
                <div class="meta-row"><span class="meta-key">Invoice Date:</span> {{ today }}</div>
                <div class="meta-row"><span class="meta-key">Invoice Number:</span> {{ invoiceNo || '—' }}</div>
                <div class="meta-row"><span class="meta-key">GSTIN:</span> {{ selectedCompany()?.gstin || '—' }}</div>
                <div class="meta-row"><span class="meta-key">Place of Supply:</span> {{ placeOfSupply || '—' }}</div>
              </div>
            </div>

            <!-- Line items -->
            <table class="inv-table">
              <thead>
                <tr>
                  <th class="ctr">#</th>
                  <th>Description of Services</th>
                  <th style="width:90px;text-align:center">SAC/HSN Code</th>
                  <th class="num" style="width:80px">Amount (₹)</th>
                </tr>
              </thead>
              <tbody class="inv-body-rows">
                <tr *ngFor="let line of lines(); let i = index">
                  <td class="ctr">{{ i + 1 }}</td>
                  <td>{{ line.description || '—' }}</td>
                  <td style="text-align:center">{{ line.sacHsn || '—' }}</td>
                  <td class="num">{{ (line.amount ?? 0) | currency:'INR':'symbol':'1.2-2' }}</td>
                </tr>
                <tr *ngIf="!lines().length"><td colspan="4" class="inv-empty"></td></tr>
              </tbody>
              <tfoot>
                <tr class="summary">
                  <td colspan="3" style="text-align:right">Total</td>
                  <td class="num">{{ subtotal() | currency:'INR':'symbol':'1.2-2' }}</td>
                </tr>
                <tr>
                  <td colspan="3" style="text-align:right">Add: SGST 9%</td>
                  <td class="num">{{ sgst() | currency:'INR':'symbol':'1.2-2' }}</td>
                </tr>
                <tr>
                  <td colspan="3" style="text-align:right">Add: CGST 9%</td>
                  <td class="num">{{ cgst() | currency:'INR':'symbol':'1.2-2' }}</td>
                </tr>
                <tr>
                  <td colspan="3" style="text-align:right">Round Off</td>
                  <td class="num">{{ roundOff() | currency:'INR':'symbol':'1.2-2' }}</td>
                </tr>
                <tr>
                  <td colspan="3" style="text-align:right">Total Expense(s) Reimbursement</td>
                  <td class="num">{{ includeExpense ? '0.00' : '—' }}</td>
                </tr>
                <tr class="grand-total">
                  <td colspan="4" style="text-align:center;font-size:0.82rem;letter-spacing:0.04em">Grand Total</td>
                </tr>
                <tr>
                  <td colspan="4" style="padding:0">
                    <table style="width:100%;border-collapse:collapse;font-size:0.74rem">
                      <tr>
                        <td style="padding:0.35rem 0.5rem;border-right:1px solid #ccc;width:50%">
                          Invoice Amount in words: <strong>{{ amountInWords() }}</strong>
                        </td>
                        <td style="padding:0.35rem 0.5rem">For {{ selectedCompany()?.name || '—' }}</td>
                      </tr>
                      <tr style="border-top:1px solid #ccc">
                        <td style="padding:0.35rem 0.5rem;border-right:1px solid #ccc">
                          <div>CGST : <span style="color:#0284c7">{{ cgst() > 0 ? (cgst() | currency:'INR':'symbol':'1.2-2') : 'NIL' }}</span></div>
                          <div>SGST : <span style="color:#0284c7">{{ sgst() > 0 ? (sgst() | currency:'INR':'symbol':'1.2-2') : 'NIL' }}</span></div>
                          <div>IGST : <span style="color:#0284c7">NIL</span></div>
                          <div style="margin-top:0.25rem">Whether Tax is payable on Reverse Charge: {{ reverseCharge }}</div>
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
              <div style="margin-bottom:0.3rem">Narration :</div>
              <div style="font-weight:500">{{ narration || 'Thank for your business' }}</div>
              <div style="margin-top:0.5rem">
                <div>Bank Details:</div>
                <div>PAN No. : {{ selectedCompany()?.gstin ? selectedCompany()!.gstin!.substring(2,12) : '—' }}</div>
              </div>
            </div>
          </div>

        </div>
      </div>

    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceCreatePageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)

  // ── Lookup data ──────────────────────────────────────────────────────────
  readonly companies = signal<CompanyRow[]>([])
  readonly clients   = signal<ClientRow[]>([])

  supplyTypes  = SUPPLY_TYPES
  supplyPlaces = SUPPLY_PLACES
  bankOptions  = [{ label: 'HDFC Bank', value: 'HDFC' }, { label: 'SBI', value: 'SBI' }, { label: 'ICICI', value: 'ICICI' }, { label: 'Axis Bank', value: 'Axis' }]
  taskOptions  = signal<{ label: string; value: string }[]>([])
  fyOptions    = this.buildFyOptions()

  // ── Form state ───────────────────────────────────────────────────────────
  companyId    : string | null = null
  clientId     : string | null = null
  bank         : string | null = null
  financialYear: string = localStorage.getItem('ca_crm.session_year.v1') ?? this.fyOptions[1]?.value ?? ''
  invoiceNo    = ''
  invoiceDate  = new Date().toISOString().slice(0, 10)
  supplyType   = 'B2B'
  placeOfSupply: string | null = null
  taskId       : string | null = null
  hrsSpent     = ''
  makeDefault  = false
  isProforma   = false
  includeExpense = false
  requestedBy  : string | null = null
  narration    = ''
  discountValue = 0
  discountType  = 'pct'   // 'pct' | 'flat'
  reverseCharge = 'No'
  gstPct        = 18

  requestedByOptions = [
    { label: 'Admin', value: 'admin' },
    { label: 'Manager', value: 'manager' },
  ]

  readonly today = new Date().toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' })

  readonly lines = signal<InvoiceLine[]>([{ description: 'Professional fees', sacHsn: '998312', amount: null }])

  readonly submitting = signal(false)
  readonly error      = signal<string | null>(null)

  // ── Derived ──────────────────────────────────────────────────────────────
  readonly selectedCompany = computed(() => this.companies().find(c => c.id === this.companyId) ?? null)
  readonly selectedClient  = computed(() => this.clients().find(c => c.id === this.clientId) ?? null)

  readonly subtotal    = computed(() => this.lines().reduce((s, l) => s + (l.amount ?? 0), 0))
  readonly discountAmt = computed(() => {
    if (!this.discountValue) return 0
    return this.discountType === 'pct'
      ? Math.round(this.subtotal() * this.discountValue / 100 * 100) / 100
      : Math.min(this.discountValue, this.subtotal())
  })
  readonly taxableAmt  = computed(() => this.subtotal() - this.discountAmt())
  readonly sgst        = computed(() => Math.round(this.taxableAmt() * (this.gstPct / 2) / 100 * 100) / 100)
  readonly cgst        = computed(() => this.sgst())
  readonly gstAmt      = computed(() => this.sgst() + this.cgst())
  readonly totalAfterGst = computed(() => this.taxableAmt() + this.gstAmt())
  readonly _rawTotal   = computed(() => this.totalAfterGst())
  readonly grandTotal  = computed(() => Math.round(this._rawTotal()))
  readonly roundOff    = computed(() => +(this.grandTotal() - this._rawTotal()).toFixed(2))

  amountInWords() {
    const n = this.grandTotal()
    if (!n) return 'Zero Rupees Only'
    return `${this.numToWords(n)} Rupees Only`
  }

  // ── Constructor ──────────────────────────────────────────────────────────
  constructor() {
    this.http.get<CompanyRow[]>('/api/v1/billing/companies')
      .pipe(takeUntilDestroyed())
      .subscribe(res => { this.companies.set(res); if (!this.companyId && res[0]?.id) this.companyId = res[0].id })

    this.http.get<{ items: ClientRow[] }>('/api/v1/clients', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed())
      .subscribe(res => this.clients.set(res.items))
  }

  // ── Line items ───────────────────────────────────────────────────────────
  addLine() {
    this.lines.set([...this.lines(), { description: '', sacHsn: '', amount: null }])
  }

  removeLine(i: number) {
    const next = [...this.lines()]
    next.splice(i, 1)
    this.lines.set(next.length ? next : [{ description: '', sacHsn: '', amount: null }])
  }

  updateLine(i: number, field: keyof InvoiceLine, value: any) {
    const next = [...this.lines()]
    next[i] = { ...next[i], [field]: value }
    this.lines.set(next)
  }

  trackByFn(index: number, item: InvoiceLine) {
    return index
  }

  // ── Submit ───────────────────────────────────────────────────────────────
  submit() {
    this.error.set(null)
    if (!this.companyId) { this.error.set('Billing Company is required'); return }
    if (!this.clientId)  { this.error.set('Customer is required'); return }
    if (!this.placeOfSupply) { this.error.set('Place of Supply is required'); return }
    const cleaned = this.lines().filter(l => l.description.trim() && (l.amount ?? 0) > 0)
    if (!cleaned.length) { this.error.set('Add at least one valid invoice item'); return }

    this.submitting.set(true)
    this.http.post('/api/v1/billing/invoices', {
      companyId: this.companyId,
      clientId: this.clientId,
      bank: this.bank,
      financialYear: this.financialYear,
      invoiceNo: this.invoiceNo || undefined,
      supplyType: this.supplyType,
      placeOfSupply: this.placeOfSupply,
      taskId: this.taskId || undefined,
      hrsSpent: this.hrsSpent || undefined,
      lines: cleaned,
    })
    .pipe(takeUntilDestroyed())
    .subscribe({
      next: () => this.router.navigateByUrl('/app/billing/register'),
      error: (e) => {
        this.error.set(typeof e?.error?.message === 'string' ? e.error.message : 'Failed to create bill')
        this.submitting.set(false)
      },
    })
  }

  noop() {}

  // ── Helpers ──────────────────────────────────────────────────────────────
  private buildFyOptions() {
    const today = new Date(); const y = today.getFullYear()
    const fyStart = today.getMonth() >= 3 ? y : y - 1
    return [-1, 0, 1].map(i => ({ label: `${fyStart+i} - ${fyStart+i+1}`, value: `${fyStart+i}-${fyStart+i+1}` }))
  }

  private numToWords(n: number): string {
    const ones = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine',
                  'Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen',
                  'Seventeen','Eighteen','Nineteen']
    const tens = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety']
    if (n === 0) return ''
    if (n < 20) return ones[n]
    if (n < 100) return tens[Math.floor(n/10)] + (n%10 ? ' ' + ones[n%10] : '')
    if (n < 1000) return ones[Math.floor(n/100)] + ' Hundred' + (n%100 ? ' ' + this.numToWords(n%100) : '')
    if (n < 100000) return this.numToWords(Math.floor(n/1000)) + ' Thousand' + (n%1000 ? ' ' + this.numToWords(n%1000) : '')
    if (n < 10000000) return this.numToWords(Math.floor(n/100000)) + ' Lakh' + (n%100000 ? ' ' + this.numToWords(n%100000) : '')
    return this.numToWords(Math.floor(n/10000000)) + ' Crore' + (n%10000000 ? ' ' + this.numToWords(n%10000000) : '')
  }
}
