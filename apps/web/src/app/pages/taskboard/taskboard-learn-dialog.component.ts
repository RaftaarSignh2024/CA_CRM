import { NgFor } from '@angular/common'
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core'
import { ButtonModule } from 'primeng/button'
import { DialogModule } from 'primeng/dialog'

type LearnLink = { label: string; href: string }

@Component({
  selector: 'app-taskboard-learn-dialog',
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
    </p-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskboardLearnDialogComponent {
  @Input() visible = false
  @Output() visibleChange = new EventEmitter<boolean>()

  readonly links: LearnLink[] = [
    { label: 'Create schedule', href: '#' },
    { label: 'Team schedule', href: '#' },
    { label: 'My schedule', href: '#' },
    { label: 'Create new task', href: '#' },
    { label: 'Taskboard filters', href: '#' },
    { label: 'Export task list', href: '#' },
  ]
}

