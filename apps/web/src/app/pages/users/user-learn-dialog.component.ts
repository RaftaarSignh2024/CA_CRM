import { NgFor } from '@angular/common'
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core'
import { ButtonModule } from 'primeng/button'
import { DialogModule } from 'primeng/dialog'

type LearnLink = { label: string; href: string }

@Component({
  selector: 'app-user-learn-dialog',
  standalone: true,
  imports: [NgFor, DialogModule, ButtonModule],
  template: `
    <p-dialog
      [(visible)]="visible"
      [modal]="true"
      [draggable]="false"
      [resizable]="false"
      [dismissableMask]="true"
      [style]="{ width: '420px' }"
      [position]="'right'"
    >
      <ng-template pTemplate="header">
        <div class="flex items-center justify-between gap-3 w-full">
          <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Learn Tutorial</div>
          <button pButton type="button" class="p-button-text p-button-sm" label="Close" (click)="visibleChange.emit(false)"></button>
        </div>
      </ng-template>

      <div class="text-sm text-slate-600 dark:text-slate-300">
        Refer links below to take a walk-through of our user manual for this module.
      </div>

      <div class="mt-4 rounded-xl border border-slate-200/70 dark:border-slate-700/60 overflow-hidden">
        <a
          *ngFor="let item of links"
          class="block px-4 py-3 text-sm text-blue-700 dark:text-blue-300 hover:bg-slate-50 dark:hover:bg-slate-900/40 border-b border-slate-200/70 dark:border-slate-700/60 last:border-b-0"
          [href]="item.href"
          target="_blank"
          rel="noreferrer"
        >
          {{ item.label }}
        </a>
      </div>

      <div class="mt-6 rounded-xl border border-slate-200/70 dark:border-slate-700/60 px-4 py-3">
        <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Need Assistance</div>
        <div class="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Need help or advice on using ERP? Please contact your administrator or support team.
        </div>
      </div>
    </p-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserLearnDialogComponent {
  @Input() visible = false
  @Output() visibleChange = new EventEmitter<boolean>()

  readonly links: LearnLink[] = [
    { label: 'Create new user account', href: '#' },
    { label: 'Import Users', href: '#' },
    { label: 'Assign account access rights to users', href: '#' },
    { label: 'Reset user password', href: '#' },
    { label: 'Transfer all task(s) of one user to another user', href: '#' },
    { label: 'Easiest navigation to add data in ERP', href: '#' },
    { label: 'See organization tree structure', href: '#' },
    { label: 'Simpler ways to open any page in ERP', href: '#' },
    { label: 'How to create teams for different department to be assigned to task?', href: '#' },
  ]
}

