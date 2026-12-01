import { DatePipe, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'

type ClientPick = { id: string; legalName: string }
type CompanyPick = { id: string; name: string }

@Component({
  selector: 'app-outward-create-page',
  standalone: true,
  imports: [NgIf, DatePipe, FormsModule, DropdownModule, InputTextModule],
  styles: [`
    .page-hdr{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:1.25rem}
    .breadcrumb{font-size:.74rem;color:#0ea5e9;margin-bottom:.3rem}
    .breadcrumb span{color:#64748b}
    .page-title{font-size:1.35rem;font-weight:700;color:#1e293b;display:flex;align-items:center;gap:.5rem}
    .hdr-right{display:flex;flex-direction:column;align-items:flex-end;gap:.4rem}
    .default-chk{display:flex;align-items:center;gap:.4rem;font-size:.74rem;color:#64748b;cursor:pointer}
    .hdr-btns{display:flex;gap:.4rem}
    .split{display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;align-items:start}
    .form-panel{border:1px solid #dee2e6;border-radius:.35rem;background:#fff;overflow:hidden}
    .fp-title{background:#f8f9fa;border-bottom:1px solid #dee2e6;padding:.6rem 1rem;font-size:.88rem;font-weight:600;color:#374151}
    .form-row{display:grid;grid-template-columns:155px 1fr;border-bottom:1px solid #dee2e6}
    .lbl{padding:.55rem .75rem;text-align:right;font-size:.8rem;font-weight:600;color:#374151;border-right:1px solid #dee2e6;background:#f8f9fa;display:flex;align-items:center;justify-content:flex-end}
    .req{color:#ef4444;margin-left:2px}
    .inp{padding:.4rem .6rem;background:#fff;display:flex;align-items:center}
    .inp ::ng-deep .p-dropdown{width:100%}
    .inp ::ng-deep input.p-inputtext{width:100%;font-size:.82rem}
    textarea.ab{width:100%;min-height:65px;border:1px solid #ced4da;border-radius:.25rem;padding:.4rem .5rem;font-size:.82rem;resize:vertical;font-family:inherit;outline:none}
    textarea.ab:focus{border-color:#0ea5e9}
    .radio-row{display:flex;flex-direction:column;gap:.4rem;font-size:.82rem;color:#374151}
    .radio-row label{display:flex;align-items:center;gap:.35rem;cursor:pointer}
    .fp-footer{display:flex;gap:.5rem;align-items:center;padding:.6rem 1rem;background:#f8f9fa;border-top:1px solid #dee2e6}
    .btn-sub{padding:.3rem 1rem;border-radius:.25rem;background:#fff;border:1px solid #16a34a;color:#16a34a;font-size:.82rem;font-weight:600;cursor:pointer}
    .btn-sub:disabled{opacity:.5;cursor:not-allowed}
    .btn-sub:hover:not(:disabled){background:#f0fdf4}
    .btn-can{padding:.3rem .9rem;border-radius:.25rem;background:#fff;border:1px solid #ef4444;color:#ef4444;font-size:.82rem;font-weight:600;cursor:pointer}
    .btn-can:hover{background:#fef2f2}
    .err{color:#dc2626;font-size:.78rem}
    .btn-act{padding:0 .8rem;height:2rem;border-radius:.35rem 0 0 .35rem;background:#fff;border:1px solid #cbd5e1;color:#374151;font-size:.8rem;font-weight:600;cursor:pointer}
    .btn-caret{padding:0 .45rem;height:2rem;border-radius:0 .35rem .35rem 0;background:#fff;border:1px solid #cbd5e1;border-left:0;color:#374151;cursor:pointer}
    .btn-learn{padding:0 .9rem;height:2rem;border-radius:.35rem;background:#ef4444;border:0;color:#fff;font-size:.8rem;font-weight:600;cursor:pointer}
    .receipt-panel{border:1px solid #dee2e6;border-radius:.35rem;background:#fff;overflow:hidden}
    .rp-title{padding:.5rem .75rem;font-size:.88rem;font-weight:600;color:#374151;border-bottom:1px solid #dee2e6}
    .rp-body{padding:1rem}
    .rc-hdr{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:.75rem}
    .logo-box{border:2px solid #1e3a8a;display:inline-block}
    .logo-top{background:#1e3a8a;color:#fff;font-weight:900;font-size:.9rem;padding:.12rem .45rem;text-align:center}
    .logo-bot{background:#fbbf24;color:#1e3a8a;font-size:.52rem;padding:.06rem .45rem;font-weight:600}
    .comp-addr{text-align:right;font-size:.64rem;color:#374151;line-height:1.7}
    .comp-addr strong{font-size:.72rem}
    .rc-meta{display:flex;justify-content:space-between;font-size:.72rem;color:#374151;font-weight:600;margin-bottom:.5rem}
    .rc-table{width:100%;border-collapse:collapse;font-size:.75rem;margin-bottom:.75rem}
    .rc-table td{border:1px solid #dee2e6;padding:.38rem .55rem}
    .rc-table td:first-child{font-weight:600;background:#f8f9fa;width:38%}
    .rc-footer{display:flex;justify-content:space-between;font-size:.72rem;color:#374151;font-weight:600;border-top:1px dashed #dee2e6;padding-top:.5rem;margin-top:.25rem}
    .sign-line{display:block;border-top:1px dashed #94a3b8;width:100px;margin-top:.4rem}
  `],
  template: `
    <div class="page-hdr">
      <div>
        <div class="breadcrumb">Outwards Register <span>» Create Outward</span></div>
        <div class="page-title"><span class="pi pi-send" style="font-size:1rem"></span> Create Outward</div>
      </div>
      <div class="hdr-right">
        <label class="default-chk"><input type="checkbox" [(ngModel)]="makeDefault" /> Make this page default</label>
        <div class="hdr-btns">
          <button class="btn-act" type="button">+ Actions</button>
          <button class="btn-caret" type="button"><span class="pi pi-chevron-down" style="font-size:.6rem"></span></button>
          <button class="btn-learn" type="button"><span class="pi pi-book"></span> Learn</button>
        </div>
      </div>
    </div>

    <div class="split">
      <div class="form-panel">
        <div class="fp-title">Fill Outward Details</div>

        <div class="form-row">
          <div class="lbl">Customer Name<span class="req">*</span></div>
          <div class="inp">
            <p-dropdown [options]="clientOptions()" [(ngModel)]="clientId" placeholder="Choose customer" optionLabel="label" optionValue="value" [filter]="true" [showClear]="true" appendTo="body"></p-dropdown>
          </div>
        </div>
        <div class="form-row" style="align-items:start">
          <div class="lbl" style="padding-top:.7rem">Outward Reference<span class="req">*</span></div>
          <div class="inp">
            <div class="radio-row">
              <label><input type="radio" [(ngModel)]="outwardRef" value="Non-Inward Entry" /> Non-Inward Entry</label>
              <label><input type="radio" [(ngModel)]="outwardRef" value="Inward Entry" /> Inward Entry</label>
            </div>
          </div>
        </div>
        <div class="form-row">
          <div class="lbl">Company<span class="req">*</span></div>
          <div class="inp">
            <p-dropdown [options]="companyOptions()" [(ngModel)]="companyId" placeholder="Select Company" optionLabel="label" optionValue="value" [filter]="true" [showClear]="true" appendTo="body"></p-dropdown>
          </div>
        </div>
        <div class="form-row">
          <div class="lbl">Outward Title<span class="req">*</span></div>
          <div class="inp"><input pInputText [(ngModel)]="outwardTitle" placeholder="Outward Title" style="width:100%" /></div>
        </div>
        <div class="form-row" style="align-items:start">
          <div class="lbl" style="padding-top:.7rem">About Outward<span class="req">*</span></div>
          <div class="inp"><textarea class="ab" [(ngModel)]="aboutOutward" placeholder="About Outward"></textarea></div>
        </div>
        <div class="form-row">
          <div class="lbl">Outward Through</div>
          <div class="inp">
            <p-dropdown [options]="throughOptions" [(ngModel)]="outwardThrough" placeholder="Choose outward through" optionLabel="label" optionValue="value" [filter]="true" [showClear]="true" appendTo="body"></p-dropdown>
          </div>
        </div>
        <div class="form-row">
          <div class="lbl">Outward Date<span class="req">*</span></div>
          <div class="inp"><input pInputText type="date" [(ngModel)]="outwardDate" style="width:160px" /></div>
        </div>

        <div class="fp-footer">
          <button class="btn-sub" type="button" (click)="submit()" [disabled]="saving()">{{ saving() ? 'Saving...' : 'Submit' }}</button>
          <button class="btn-can" type="button" (click)="router.navigateByUrl('/app/dashboard')">Cancel</button>
          <span *ngIf="error()" class="err">{{ error() }}</span>
        </div>
      </div>

      <div class="receipt-panel">
        <div class="rp-title">Receipt</div>
        <div class="rp-body">
          <div class="rc-hdr">
            <div class="logo-box">
              <div class="logo-top">STANFORD</div>
              <div class="logo-bot">Your Wealth Creator's</div>
            </div>
            <div class="comp-addr">
              <strong>STANFORD CAPITAL SERVICES</strong><br/>
              124 | VEENA BEENA | STATION ROAD | BANDRA<br/>
              WEST | MUMBAI | 400050.<br/>
              accounts&#64;stanfordcapital.in | +91 22 4177 4177
            </div>
          </div>
          <div class="rc-meta">
            <span>Outward No. : <strong>{{ outwardNo }}</strong></span>
            <span>Date : <strong>{{ today | date:'d MMMM yyyy' }}</strong></span>
          </div>
          <table class="rc-table">
            <tr><td>Outward Title</td><td>{{ outwardTitle }}</td></tr>
            <tr><td>Customer Name</td><td>{{ selectedClientName() }}</td></tr>
            <tr><td>Name of person</td><td></td></tr>
            <tr><td>About Outward</td><td>{{ aboutOutward }}</td></tr>
          </table>
          <div class="rc-footer">
            <span>For : <strong>STANFORD CAPITAL SERVICES</strong></span>
            <div>Authorised Signatory<span class="sign-line"></span></div>
          </div>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OutwardCreatePageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  makeDefault = false
  clientId: string | null = null
  outwardRef = 'Non-Inward Entry'
  companyId = ''
  outwardTitle = ''
  aboutOutward = ''
  outwardThrough: string | null = null
  outwardDate = new Date().toISOString().slice(0, 10)

  readonly companies = signal<CompanyPick[]>([])
  readonly clients = signal<ClientPick[]>([])
  readonly saving = signal(false)
  readonly error = signal<string | null>(null)

  readonly today = new Date()
  readonly outwardNo = '2026051' + Math.floor(Math.random() * 9000000 + 1000000)

  throughOptions = [
    { label: 'Hand Delivery', value: 'Hand Delivery' },
    { label: 'Courier', value: 'Courier' },
    { label: 'Speed Post', value: 'Speed Post' },
    { label: 'Email', value: 'Email' },
  ]

  companyOptions() {
    return this.companies().map((c) => ({ label: c.name, value: c.id }))
  }

  clientOptions() {
    return this.clients().map((c) => ({ label: c.legalName, value: c.id }))
  }

  selectedClientName() {
    if (!this.clientId) return ''
    return this.clients().find((c) => c.id === this.clientId)?.legalName ?? ''
  }

  constructor() {
    this.http.get<CompanyPick[]>('/api/v1/billing/companies')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.companies.set(res ?? []))

    this.http.get<{ items: ClientPick[] }>('/api/v1/clients', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.clients.set(res.items ?? []))
  }

  submit() {
    this.error.set(null)
    if (!this.clientId || !this.companyId || !this.outwardTitle || !this.aboutOutward || !this.outwardDate) {
      this.error.set('Please fill all required fields marked with *')
      return
    }
    this.saving.set(true)
    this.http.post('/api/v1/outwards', {
      clientId: this.clientId, outwardRef: this.outwardRef, companyId: this.companyId,
      outwardTitle: this.outwardTitle, aboutOutward: this.aboutOutward,
      outwardThrough: this.outwardThrough || undefined,
      outwardDate: new Date(this.outwardDate).toISOString(),
    })
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe({
      next: () => this.router.navigateByUrl('/app/dashboard'),
      error: (err) => { this.error.set(err?.error?.message ?? 'Failed to create outward'); this.saving.set(false) },
    })
  }
}
