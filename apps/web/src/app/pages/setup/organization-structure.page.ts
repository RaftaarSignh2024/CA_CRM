import { NgStyle } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, OnInit } from '@angular/core'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { OrganizationChartModule } from 'primeng/organizationchart'
import { TreeNode } from 'primeng/api'

@Component({
  selector: 'app-organization-structure-page',
  standalone: true,
  imports: [NgStyle, ButtonModule, OrganizationChartModule],
  styles: [`
    .org-container {
      background: #f1f5f9;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    .dark .org-container {
      background: #0f172a;
    }

    .stat-card {
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      padding: 0.75rem 1rem;
      display: flex;
      align-items: center;
      gap: 1rem;
      min-width: 220px;
    }
    .dark .stat-card {
      background: #1e293b;
      border-color: #334155;
    }

    .stat-icon {
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 4px;
      color: white;
      font-size: 1.25rem;
    }

     .canvas-wrapper {
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      flex: 1;
      overflow: auto;
      position: relative;
      margin-top: 2rem;
      /* Hide scrollbar */
      scrollbar-width: none; /* Firefox */
      -ms-overflow-style: none; /* IE and Edge */
    }
    .canvas-wrapper::-webkit-scrollbar {
      display: none; /* Chrome, Safari and Opera */
    }
    .dark .canvas-wrapper {
      background: #0f172a;
      border-color: #334155;
    }

    .zoom-controls {
      position: absolute;
      top: 1rem;
      right: 1rem;
      z-index: 10;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .chart-content {
      transform-origin: top center;
      padding: 3rem;
      transition: transform 0.2s ease-out;
      min-width: fit-content;
    }

    ::ng-deep .p-organizationchart-node-content {
      background: white !important;
      border: 1px solid #cbd5e1 !important;
      padding: 0 !important;
      border-radius: 4px !important;
      overflow: hidden;
      min-width: 180px;
      box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
    }
    ::ng-deep .dark .p-organizationchart-node-content {
      background: #1e293b !important;
      border-color: #334155 !important;
    }

    .node-header {
      background: #f8fafc;
      padding: 0.5rem;
      text-align: center;
      border-bottom: 1px solid #e2e8f0;
      font-weight: 800;
      font-size: 10px;
      color: #0f4c75;
      text-transform: uppercase;
    }
    .dark .node-header {
      background: #0f172a;
      border-color: #334155;
      color: #3282b8;
    }

    .node-body {
      padding: 0.75rem;
      text-align: center;
    }
    .node-name {
      font-weight: 700;
      font-size: 11px;
      color: #1e293b;
      margin-bottom: 0.25rem;
    }
    .dark .node-name { color: #f1f5f9; }

    .node-desc {
       font-size: 9px;
       color: #64748b;
    }

    .node-footer {
       background: #f8fafc;
       padding: 0.25rem;
       text-align: center;
       border-top: 1px solid #e2e8f0;
       font-size: 8px;
       color: #3b82f6;
       cursor: pointer;
    }
    .dark .node-footer {
       background: #0f172a;
       border-color: #334155;
    }
  `],
  template: `
    <div class="org-container p-6">
      <!-- Breadcrumbs -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/users')">Users</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Organization Structure</span>
        </div>
         <div class="flex items-center gap-2">
            <button pButton icon="pi pi-users" label="Users" class="p-button-sm p-button-secondary p-button-outlined" (click)="router.navigateByUrl('/app/users')"></button>
            <button pButton icon="pi pi-download" label="Import Users" class="p-button-sm p-button-secondary p-button-outlined" (click)="router.navigateByUrl('/app/users/import')"></button>
            <button pButton icon="pi pi-plus" label="New User" class="p-button-sm p-button-secondary p-button-outlined" (click)="router.navigateByUrl('/app/users/new')"></button>
            <button pButton icon="pi pi-graduation-cap" label="Learn" class="p-button-sm p-button-danger"></button>
         </div>
      </div>

      <!-- Stats Cards (Matches Image) -->
      <div class="flex flex-wrap gap-4 mb-8">
         <div class="stat-card flex-1">
            <div class="stat-icon bg-emerald-500"><i class="pi pi-check-square"></i></div>
            <div class="flex-1">
               <span class="text-xs font-bold text-emerald-600 uppercase">Active Users</span>
               <div class="text-lg font-bold text-slate-700 dark:text-white">{{ stats().activeUsers }}</div>
            </div>
         </div>
         <div class="stat-card flex-1">
            <div class="stat-icon bg-sky-500"><i class="pi pi-exclamation-triangle"></i></div>
            <div class="flex-1">
               <span class="text-xs font-bold text-sky-600 uppercase">Users with no tasks</span>
               <div class="text-lg font-bold text-slate-700 dark:text-white">{{ stats().noTaskCount }}</div>
            </div>
         </div>
         <div class="stat-card flex-1">
            <div class="stat-icon bg-orange-500"><i class="pi pi-power-off"></i></div>
            <div class="flex-1">
               <span class="text-xs font-bold text-orange-600 uppercase">Users on-leave</span>
               <div class="text-lg font-bold text-slate-700 dark:text-white">{{ stats().onLeave }}</div>
            </div>
         </div>
         <div class="stat-card flex-1">
            <div class="stat-icon bg-red-500"><i class="pi pi-ban"></i></div>
            <div class="flex-1">
               <span class="text-xs font-bold text-red-600 uppercase">Profile disabled</span>
               <div class="text-lg font-bold text-slate-700 dark:text-white">{{ stats().disabled }}</div>
            </div>
         </div>
      </div>

      <h1 class="text-sm font-bold text-slate-500 uppercase tracking-tight mb-4">Organization Structure</h1>

      <!-- Canvas Wrapper -->
      <div class="canvas-wrapper shadow-inner">
        <!-- Zoom Controls -->
        <div class="zoom-controls">
           <button pButton icon="pi pi-plus" class="p-button-sm p-button-secondary p-button-outlined bg-white" (click)="zoomIn()"></button>
           <button pButton icon="pi pi-minus" class="p-button-sm p-button-secondary p-button-outlined bg-white" (click)="zoomOut()"></button>
           <button pButton icon="pi pi-refresh" class="p-button-sm p-button-secondary p-button-outlined bg-white" (click)="resetZoom()"></button>
        </div>

        <!-- Scrollable Chart Content -->
        <div class="chart-content" [ngStyle]="{'transform': 'scale(' + zoomLevel() + ')'}">
           <p-organizationChart [value]="tree()" selectionMode="single">
              <ng-template let-node pTemplate="default">
                 <div class="node-header">{{ node.data.name }}</div>
                 <div class="node-body">
                    <div class="node-name">{{ node.data.name }}</div>
                    <div class="node-desc">{{ node.data.designation }}</div>
                 </div>
                 <div class="node-footer">Show Details</div>
              </ng-template>
           </p-organizationChart>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrganizationStructurePageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  readonly stats = signal({ activeUsers: 0, noTaskCount: 0, onLeave: 0, disabled: 0 })
  readonly tree = signal<TreeNode[]>([])
  readonly zoomLevel = signal(1.0)
  readonly loading = signal(false)

  ngOnInit() {
    this.loadData()
  }

  loadData() {
    this.loading.set(true)
    this.http.get<any>('/api/v1/insights/org-structure')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.stats.set(res.stats)
          this.tree.set(res.tree)
          this.loading.set(false)
        },
        error: () => this.loading.set(false)
      })
  }

  zoomIn() {
    if (this.zoomLevel() < 2.0) {
      this.zoomLevel.update(v => v + 0.1)
    }
  }

  zoomOut() {
    if (this.zoomLevel() > 0.3) {
      this.zoomLevel.update(v => v - 0.1)
    }
  }

  resetZoom() {
    this.zoomLevel.set(1.0)
  }
}
