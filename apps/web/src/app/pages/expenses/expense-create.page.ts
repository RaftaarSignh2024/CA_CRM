import { NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { InputNumberModule } from 'primeng/inputnumber'

@Component({
  selector: 'app-expense-create-page',
  standalone: true,
  imports: [NgIf, FormsModule, ButtonModule, DropdownModule, InputTextModule, InputNumberModule],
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
    .form-row-input ::ng-deep .p-dropdown, .form-row-input ::ng-deep input.p-inputtext, .form-row-input ::ng-deep .p-inputnumber { width: 100%; }
    .form-row-input ::ng-deep .p-inputnumber input { width: 100%; }
    .actions { display: flex; gap: 0.5rem; margin-top: 1.5rem; justify-content: flex-start; margin-left: calc(180px + 1rem); }
  `],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">Expense Book</div>
          <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Create New Expense</div>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-8 py-6">
      
      <div class="form-row">
        <div class="form-row-label">Expense Title<span class="req">*</span></div>
        <div class="form-row-input">
          <input pInputText [(ngModel)]="expenseTitle" placeholder="Enter Title" />
        </div>
      </div>

      <div class="form-row">
        <div class="form-row-label">Expense Type</div>
        <div class="form-row-input">
          <p-dropdown [options]="typeOptions" [(ngModel)]="expenseType" placeholder="Select Type" appendTo="body"></p-dropdown>
        </div>
      </div>

      <div class="form-row">
        <div class="form-row-label">Date<span class="req">*</span></div>
        <div class="form-row-input">
          <input pInputText type="date" [(ngModel)]="date" />
        </div>
      </div>

      <div class="form-row">
        <div class="form-row-label">Amount<span class="req">*</span></div>
        <div class="form-row-input">
          <p-inputNumber [(ngModel)]="amount" mode="currency" currency="INR" locale="en-IN" placeholder="0.00"></p-inputNumber>
        </div>
      </div>

      <div class="form-row">
        <div class="form-row-label">Description</div>
        <div class="form-row-input">
          <textarea pInputText [(ngModel)]="description" placeholder="Description" rows="3" style="width:100%;resize:vertical;"></textarea>
        </div>
      </div>

      <div class="actions">
        <button pButton type="button" class="p-button-outlined p-button-success p-button-sm" label="Submit" (click)="submit()" [loading]="saving()"></button>
        <button pButton type="button" class="p-button-outlined p-button-danger p-button-sm" label="Cancel" (click)="cancel()"></button>
      </div>

      <div *ngIf="error()" class="mt-4 text-sm text-red-600 font-semibold">{{ error() }}</div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpenseCreatePageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  expenseTitle = ''
  expenseType = 'Office'
  date = new Date().toISOString().slice(0, 10)
  amount: number | null = null
  description = ''

  readonly saving = signal(false)
  readonly error = signal<string | null>(null)

  typeOptions = [
    { label: 'Office Supplies', value: 'Office' },
    { label: 'Travel', value: 'Travel' },
    { label: 'Meals & Entertainment', value: 'Meals' },
    { label: 'Software/IT', value: 'Software' },
    { label: 'Miscellaneous', value: 'Misc' }
  ]

  submit() {
    this.error.set(null)
    if (!this.expenseTitle || !this.date || !this.amount) {
      this.error.set('Please fill all required fields marked with *')
      return
    }

    this.saving.set(true)
    this.http
      .post('/api/v1/expenses', {
        expenseTitle: this.expenseTitle,
        expenseType: this.expenseType,
        date: new Date(this.date).toISOString(),
        amount: this.amount,
        description: this.description
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.router.navigateByUrl('/app/expenses')
        },
        error: (err) => {
          this.error.set(err?.error?.message || 'Failed to create expense')
          this.saving.set(false)
        }
      })
  }

  cancel() {
    this.router.navigateByUrl('/app/expenses')
  }
}
