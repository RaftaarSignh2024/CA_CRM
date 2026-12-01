import { NgFor, NgIf, NgTemplateOutlet } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'

type OrgNode = {
  id: string
  name: string
  email: string
  designation?: string | null
  children: OrgNode[]
}

@Component({
  selector: 'app-user-org-page',
  standalone: true,
  imports: [NgIf, NgFor, NgTemplateOutlet, ButtonModule],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">Users</div>
          <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Organization Structure</div>
        </div>
        <button pButton type="button" class="p-button-text p-button-sm" icon="pi pi-arrow-left" label="Users" (click)="router.navigateByUrl('/app/users')"></button>
      </div>
    </div>

    <div class="mt-4 app-card px-4 py-4" *ngIf="roots().length; else emptyTpl">
      <ng-container *ngFor="let n of roots()">
        <ng-container *ngTemplateOutlet="nodeTpl; context: { $implicit: n, level: 0 }"></ng-container>
      </ng-container>
    </div>

    <ng-template #emptyTpl>
      <div class="mt-4 app-card px-4 py-6 text-sm text-slate-600 dark:text-slate-300">No users to display.</div>
    </ng-template>

    <ng-template #nodeTpl let-node let-level="level">
      <div class="py-2" [style.padding-left.px]="level * 18">
        <div class="inline-flex items-center gap-3 rounded-lg border border-slate-200/70 dark:border-slate-700/60 bg-white/60 dark:bg-slate-900/30 px-3 py-2">
          <div class="h-8 w-8 rounded-md bg-ink-600 text-white dark:bg-ink-300 dark:text-slate-900 grid place-items-center text-xs font-semibold">
            {{ (node.name || 'U').slice(0, 1).toUpperCase() }}
          </div>
          <div class="min-w-0">
            <div class="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{{ node.name }}</div>
            <div class="text-xs text-slate-500 dark:text-slate-400 truncate">
              {{ node.designation || '—' }} · {{ node.email }}
            </div>
          </div>
        </div>
      </div>

      <div *ngIf="node.children?.length" class="border-l border-slate-200/70 dark:border-slate-700/60 ml-4">
        <ng-container *ngFor="let c of node.children">
          <ng-container *ngTemplateOutlet="nodeTpl; context: { $implicit: c, level: level + 1 }"></ng-container>
        </ng-container>
      </div>
    </ng-template>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserOrgPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)

  readonly roots = signal<OrgNode[]>([])

  constructor() {
    this.http
      .get<{ roots: OrgNode[] }>('/api/v1/users/org')
      .pipe(takeUntilDestroyed())
      .subscribe((res) => this.roots.set(res.roots ?? []))
  }
}

