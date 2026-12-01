import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { CommonModule } from '@angular/common'
import { FormsModule } from '@angular/forms'
import { ButtonModule } from 'primeng/button'
import { InputTextModule } from 'primeng/inputtext'
import { TableModule } from 'primeng/table'
import { TagModule } from 'primeng/tag'

@Component({
  selector: 'app-refer-earn-page',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, InputTextModule, TableModule, TagModule],
  styles: [`
    .refer-wrapper {
      min-height: 100vh;
      background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
      padding: 2rem;
    }
    .dark .refer-wrapper {
      background: linear-gradient(135deg, #0b0f19 0%, #020617 100%);
    }

    .glass-card {
      background: rgba(255, 255, 255, 0.7);
      backdrop-filter: blur(12px);
      border: 1px solid rgba(15, 23, 42, 0.08);
      border-radius: 1.5rem;
      padding: 2rem;
      box-shadow: 0 4px 20px -4px rgba(0,0,0,0.05);
    }
    .dark .glass-card {
      background: rgba(30, 41, 59, 0.4);
      border-color: rgba(241, 245, 249, 0.1);
    }

    .stat-card {
      padding: 1.5rem;
      border-radius: 1.25rem;
      display: flex;
      align-items: center;
      gap: 1.25rem;
      border: 1px solid rgba(15, 23, 42, 0.05);
      transition: transform 0.2s;
    }
    .stat-card:hover { transform: translateY(-4px); }

    .stat-icon {
      height: 3rem;
      width: 3rem;
      border-radius: 1rem;
      display: grid;
      place-items: center;
      font-size: 1.25rem;
      color: white;
    }

    .form-label {
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #94a3b8;
      margin-bottom: 0.5rem;
      display: block;
    }

    .premium-input {
      width: 100%;
      border-radius: 0.85rem !important;
      border: 1px solid rgba(15, 23, 42, 0.1) !important;
      padding: 0.75rem 1rem !important;
      background: rgba(255, 255, 255, 0.5) !important;
    }
    .dark .premium-input {
      background: rgba(15, 23, 42, 0.3) !important;
      border-color: rgba(241, 245, 249, 0.1) !important;
    }

    ::ng-deep .p-datatable .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #64748b !important;
      font-size: 0.75rem !important;
      font-weight: 700 !important;
      text-transform: uppercase;
      padding: 1rem 1.5rem !important;
    }
    .dark ::ng-deep .p-datatable .p-datatable-thead > tr > th {
      background: #111827 !important;
      color: #94a3b8 !important;
    }
  `],
  template: `
    <div class="refer-wrapper">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div class="flex items-center gap-2 text-rose-500 font-bold text-xs uppercase tracking-widest mb-1">
            <span class="h-1 w-8 bg-rose-500 rounded-full"></span>
            Affiliate Program
          </div>
          <h1 class="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Refer & Earn</h1>
        </div>
        <div class="flex gap-3">
          <button pButton label="Wallet" icon="pi pi-wallet" class="p-button-outlined p-button-secondary rounded-xl"></button>
          <button pButton label="All Transactions" icon="pi pi-list" class="p-button-outlined p-button-secondary rounded-xl"></button>
        </div>
      </div>

      <!-- Stats Grid -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div class="stat-card bg-white dark:bg-slate-900">
          <div class="stat-icon bg-blue-500 shadow-lg shadow-blue-500/20">
            <i class="pi pi-database"></i>
          </div>
          <div>
            <div class="text-xs font-bold text-slate-400 uppercase tracking-widest">Total Earned</div>
            <div class="text-2xl font-black text-slate-900 dark:text-white">₹0</div>
          </div>
        </div>
        <div class="stat-card bg-white dark:bg-slate-900">
          <div class="stat-icon bg-emerald-500 shadow-lg shadow-emerald-500/20">
            <i class="pi pi-check-circle"></i>
          </div>
          <div>
            <div class="text-xs font-bold text-slate-400 uppercase tracking-widest">Paid Amount</div>
            <div class="text-2xl font-black text-slate-900 dark:text-white">₹0</div>
          </div>
        </div>
        <div class="stat-card bg-white dark:bg-slate-900">
          <div class="stat-icon bg-orange-500 shadow-lg shadow-orange-500/20">
            <i class="pi pi-exclamation-triangle"></i>
          </div>
          <div>
            <div class="text-xs font-bold text-slate-400 uppercase tracking-widest">Unpaid Amount</div>
            <div class="text-2xl font-black text-slate-900 dark:text-white">₹0</div>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <!-- Referrals List -->
        <div class="lg:col-span-8">
          <div class="glass-card">
            <div class="flex items-center justify-between mb-6">
              <h2 class="text-xl font-bold text-slate-800 dark:text-white">Your Referrals</h2>
              <button pButton label="Export" icon="pi pi-download" class="p-button-text p-button-sm"></button>
            </div>
            
            <p class="text-sm text-blue-600 dark:text-blue-400 mb-6 font-medium cursor-pointer hover:underline">
              <i class="pi pi-external-link mr-1"></i> Update Bank Account Details to receive earnings
            </p>

            <p-table [value]="referrals" [rows]="10" [paginator]="true" styleClass="p-datatable-sm">
              <ng-template pTemplate="header">
                <tr>
                  <th style="width: 5%">#</th>
                  <th>Referral Name</th>
                  <th>Organization</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </ng-template>
              <ng-template pTemplate="body" let-row let-i="rowIndex">
                <tr>
                  <td>{{ i + 1 }}</td>
                  <td class="font-bold text-slate-700 dark:text-slate-200">{{ row.name }}</td>
                  <td class="text-sm">{{ row.org }}</td>
                  <td class="text-sm">{{ row.email }}</td>
                  <td><p-tag [value]="row.status" severity="info"></p-tag></td>
                  <td><button pButton icon="pi pi-eye" class="p-button-text p-button-sm"></button></td>
                </tr>
              </ng-template>
              <ng-template pTemplate="emptymessage">
                <tr>
                  <td colspan="6" class="text-center py-12 opacity-40">
                    <i class="pi pi-users text-4xl mb-3"></i>
                    <p>No referrals found yet.</p>
                  </td>
                </tr>
              </ng-template>
            </p-table>
          </div>
        </div>

        <!-- Share Form -->
        <div class="lg:col-span-4">
          <div class="glass-card bg-indigo-50/50 dark:bg-indigo-900/10 border-indigo-100 dark:border-indigo-900/20">
            <h2 class="text-xl font-bold text-slate-800 dark:text-white mb-2">Share Reference</h2>
            <p class="text-sm text-slate-500 mb-8">Invite your colleagues to ERPCA and earn rewards.</p>

            <div class="space-y-6">
              <div>
                <label class="form-label">Contact Name *</label>
                <input pInputText class="premium-input" placeholder="Enter name" />
              </div>
              <div>
                <label class="form-label">Organization Name *</label>
                <input pInputText class="premium-input" placeholder="Enter company" />
              </div>
              <div>
                <label class="form-label">Email Address *</label>
                <input pInputText class="premium-input" placeholder="email@example.com" />
              </div>
              <div>
                <label class="form-label">Contact Number *</label>
                <input pInputText class="premium-input" placeholder="+91 ..." maxlength="10" (keypress)="validatePhone($event)" />
              </div>
              <div>
                <label class="form-label">Message (Optional)</label>
                <textarea pInputTextarea class="premium-input min-h-[100px]" placeholder="Brief note to ERPCA team..."></textarea>
              </div>

              <div class="flex gap-3 pt-2">
                <button pButton label="Submit Reference" class="p-button-primary flex-1 rounded-xl font-bold py-3 shadow-lg shadow-blue-500/20"></button>
                <button pButton label="Cancel" class="p-button-text p-button-secondary px-6"></button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReferEarnPageComponent {
  referrals: any[] = []

  validatePhone(event: KeyboardEvent) {
    const charCode = event.which ? event.which : event.keyCode
    if (charCode > 31 && (charCode < 48 || charCode > 57)) {
      event.preventDefault()
    }
  }
}
