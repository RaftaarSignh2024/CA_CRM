import { NgClass, NgFor } from '@angular/common'
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { TableModule } from 'primeng/table'

type StatCard = { key: string; label: string; count: number; icon: string; color: 'slate' | 'red' | 'orange' | 'purple' }
type ReviewRow = { task: string; customer: string; assignedTo: string; dueDate: string; hrsSpent: string; priority: string; progress: string }

@Component({
  selector: 'app-review-board-page',
  standalone: true,
  imports: [NgFor, NgClass, FormsModule, ButtonModule, DropdownModule, TableModule],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-start justify-between gap-4">
        <div class="min-w-0">
          <div class="text-xs text-slate-500 dark:text-slate-400">Task</div>
          <div class="mt-1 flex items-center gap-2">
            <span class="pi pi-list text-slate-500 dark:text-slate-400"></span>
            <div class="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">TASK REVIEW BOARD</div>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-refresh" label="Refresh" (click)="reload()"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" label="MY TASKBOARD" (click)="router.navigateByUrl('/app/taskboard')"></button>
          <button pButton type="button" class="p-button-sm p-button-danger" icon="pi pi-graduation-cap" label="Learn" (click)="router.navigateByUrl('/app/insights')"></button>
          <label class="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 select-none ml-2">
            <input type="checkbox" [(ngModel)]="makeDefault" />
            <span>Make this page default</span>
          </label>
        </div>
      </div>
    </div>

    <div class="mt-4 grid grid-cols-12 gap-4">
      <div class="col-span-3 app-card overflow-hidden border" [ngClass]="cardBorderClass(c.color)" *ngFor="let c of cards()">
        <div class="grid grid-cols-[64px_1fr]">
          <div class="grid place-items-center text-white" [ngClass]="cardIconBgClass(c.color)">
            <span class="pi text-xl" [class]="c.icon"></span>
          </div>
          <div class="px-4 py-3 flex items-center justify-between">
            <div class="text-sm font-semibold" [ngClass]="cardTextClass(c.color)">{{ c.label }}</div>
            <div class="app-mono text-xl" [ngClass]="cardTextClass(c.color)">{{ c.count }}</div>
          </div>
        </div>
      </div>

      <div class="col-span-3 app-card overflow-hidden border border-purple-500/40">
        <div class="grid grid-cols-[64px_1fr]">
          <div class="bg-purple-500 text-white grid place-items-center">
            <span class="pi pi-inbox text-xl"></span>
          </div>
          <div class="px-4 py-3 flex items-center justify-between">
            <div class="text-sm font-semibold text-purple-600">Review(FWD)</div>
            <div class="app-mono text-xl text-purple-600">0</div>
          </div>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-4 py-3">
      <div class="border border-slate-200/70 dark:border-slate-700/60 rounded-lg overflow-hidden">
        <div class="grid grid-cols-12 gap-0 border-b border-slate-200/70 dark:border-slate-700/60 bg-slate-50 dark:bg-slate-900/30">
          <div class="col-span-2 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">Review Status</div>
          <div class="col-span-2 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">Submission by</div>
          <div class="col-span-2 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">Customer</div>
          <div class="col-span-2 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">Workcategory</div>
          <div class="col-span-2 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">Task Assignee</div>
          <div class="col-span-2 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300">Tax/Work Period</div>
        </div>

        <div class="grid grid-cols-12 gap-3 px-3 py-3">
          <div class="col-span-2">
            <p-dropdown class="block" styleClass="w-full" [options]="reviewStatusOptions" [(ngModel)]="reviewStatus" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
          </div>
          <div class="col-span-2">
            <p-dropdown class="block" styleClass="w-full" [options]="submissionOptions" [(ngModel)]="submissionBy" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
          </div>
          <div class="col-span-2">
            <p-dropdown class="block" styleClass="w-full" [options]="customerOptions" [(ngModel)]="customer" optionLabel="label" optionValue="value" appendTo="body" placeholder="Choose a customer..."></p-dropdown>
          </div>
          <div class="col-span-2">
            <p-dropdown class="block" styleClass="w-full" [options]="workcategoryOptions" [(ngModel)]="workcategory" optionLabel="label" optionValue="value" appendTo="body" placeholder="Choose Workcategory"></p-dropdown>
          </div>
          <div class="col-span-2">
            <p-dropdown class="block" styleClass="w-full" [options]="assigneeOptions" [(ngModel)]="assignee" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
          </div>
          <div class="col-span-2">
            <p-dropdown class="block" styleClass="w-full" [options]="periodOptions" [(ngModel)]="period" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
          </div>
        </div>

        <p-table [value]="rows()" styleClass="p-datatable-sm">
          <ng-template pTemplate="header">
            <tr class="bg-slate-800 text-white">
              <th>TASK</th>
              <th>CUSTOMER</th>
              <th>ASSIGNED TO</th>
              <th>DUE DATE</th>
              <th>HRS. SPENT</th>
              <th>PRIORITY</th>
              <th>PROGRESS</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row>
            <tr>
              <td>{{ row.task }}</td>
              <td>{{ row.customer }}</td>
              <td>{{ row.assignedTo }}</td>
              <td class="app-mono text-xs text-slate-600 dark:text-slate-300">{{ row.dueDate }}</td>
              <td class="app-mono text-xs text-slate-600 dark:text-slate-300">{{ row.hrsSpent }}</td>
              <td>{{ row.priority }}</td>
              <td>{{ row.progress }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="7">
                <div class="py-6 text-center text-sm text-red-600">No Task(s) found for your review</div>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewBoardPageComponent {
  readonly router = inject(Router)

  makeDefault = false

  readonly cards = signal<StatCard[]>([
    { key: 'awaiting', label: 'Awaiting Submission', count: 0, icon: 'pi-bell', color: 'slate' },
    { key: 'query', label: 'Under Query', count: 0, icon: 'pi-exclamation-triangle', color: 'red' },
    { key: 'review', label: 'Under Review', count: 0, icon: 'pi-check-square', color: 'orange' },
    { key: 'replied', label: 'Query replied', count: 0, icon: 'pi-inbox', color: 'purple' },
  ])

  readonly rows = signal<ReviewRow[]>([])

  reviewStatus = 'all'
  submissionBy = 'choose'
  customer = ''
  workcategory = ''
  assignee = 'all'
  period = 'all'

  readonly reviewStatusOptions = [
    { label: 'All', value: 'all' },
    { label: 'Awaiting Submission', value: 'awaiting' },
    { label: 'Under Query', value: 'query' },
    { label: 'Under Review', value: 'review' },
    { label: 'Query replied', value: 'replied' },
  ]
  readonly submissionOptions = [{ label: 'Choose', value: 'choose' }]
  readonly customerOptions = [{ label: 'Choose a customer...', value: '' }]
  readonly workcategoryOptions = [{ label: 'Choose Workcategory', value: '' }]
  readonly assigneeOptions = [
    { label: 'All', value: 'all' },
    { label: 'Choose', value: 'choose' },
  ]
  readonly periodOptions = [
    { label: 'All', value: 'all' },
    { label: 'Choose', value: 'choose' },
  ]

  cardBorderClass(color: StatCard['color']) {
    if (color === 'red') return 'border-red-500/40'
    if (color === 'orange') return 'border-orange-500/40'
    if (color === 'purple') return 'border-purple-500/40'
    return 'border-slate-800/50'
  }

  cardIconBgClass(color: StatCard['color']) {
    if (color === 'red') return 'bg-red-500'
    if (color === 'orange') return 'bg-orange-500'
    if (color === 'purple') return 'bg-purple-500'
    return 'bg-slate-800'
  }

  cardTextClass(color: StatCard['color']) {
    if (color === 'red') return 'text-red-600'
    if (color === 'orange') return 'text-orange-600'
    if (color === 'purple') return 'text-purple-600'
    return 'text-slate-700 dark:text-slate-200'
  }

  reload() {
    this.rows.set([])
  }
}
