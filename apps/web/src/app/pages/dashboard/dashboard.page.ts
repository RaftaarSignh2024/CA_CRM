import { DatePipe, NgFor, NgIf, DecimalPipe } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { ButtonModule } from 'primeng/button'
import { Tag } from 'primeng/tag'
import { Skeleton } from 'primeng/skeleton'
import { Tooltip } from 'primeng/tooltip'
import { AuthStore } from '../../core/auth/auth.store'

type DashboardSummary = {
  cards: {
    activeTasks: number
    overdueTasks: number
    closedTasks: number
    totalDsc: number
  }
  meta: {
    clientsTotal: number
  }
  due: {
    today: Array<{
      id: string
      title: string
      dueDate: string
      status: string
      feeAmount?: any
      assignee?: { id: string; name: string } | null
      client: { id: string; legalName: string }
    }>
    tomorrow: Array<{
      id: string
      title: string
      dueDate: string
      status: string
      feeAmount?: any
      assignee?: { id: string; name: string } | null
      client: { id: string; legalName: string }
    }>
  }
  quick: {
    tasksDueToday: number
    tasksDueTomorrow: number
    tasksDueThisMonth: number
    tasksClosedToday: number
    tasksClosedThisWeek: number
    tasksClosedThisMonth: number
    hrsLoggedToday: number
    hrsLoggedThisWeek: number
    hrsLoggedThisMonth: number
    newTasksToday: number
    newTasksThisWeek: number
    newTasksThisMonth: number
    newTasksWorthToday: number
    newTasksWorthThisWeek: number
    newTasksWorthThisMonth: number
    newBillsThisWeek: number
    billsDueThisWeek: number
    billsDueThisMonth: number
    collectionsToday: any
    collectionsThisWeek: any
    collectionsThisMonth: any
    businessTillDate: any
    billingTillDateIncludingTax: any
    collectionTillDate: any
    teamCostTillDate: any
    dscExpiringToday: number
    dscExpiringThisWeek: number
    dscExpiringThisMonth: number
  }
  analytics: {
    tasksByStatus: Array<{ status: string; count: number }>
    openTasksByAssignee: Array<{ assigneeId: string; assigneeName: string; count: number }>
    completedTrend: Array<{ day: string; count: number }>
  }
}

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [NgIf, NgFor, DatePipe, DecimalPipe, FormsModule, ButtonModule, Tag, Skeleton, Tooltip],
  styles: [`
    .dash-container {
      background: #f8fafc;
      min-height: 100vh;
      padding-bottom: 3rem;
    }
    .dark .dash-container {
      background: #0f172a;
    }

    /* Premium Hero Banner */
    .hero-banner {
      background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
      border-radius: 1.5rem;
      padding: 2.5rem;
      color: white;
      position: relative;
      overflow: hidden;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
    }
    .hero-banner::after {
      content: '';
      position: absolute;
      top: -50%;
      right: -10%;
      width: 400px;
      height: 400px;
      background: radial-gradient(circle, rgba(56, 189, 248, 0.1) 0%, transparent 70%);
      border-radius: 50%;
    }

    /* KPI Glass Cards */
    .kpi-card {
      background: white;
      border-radius: 1.25rem;
      padding: 1.5rem;
      border: 1px solid rgba(226, 232, 240, 0.8);
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .kpi-card:hover {
      transform: translateY(-5px);
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
    }
    .dark .kpi-card {
      background: #1e293b;
      border-color: rgba(51, 65, 85, 0.5);
    }

    .icon-box {
      width: 3.5rem;
      height: 3.5rem;
      border-radius: 1rem;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.5rem;
    }

    /* Charts & Analytics */
    .chart-container {
      background: white;
      border-radius: 1.25rem;
      padding: 1.5rem;
      border: 1px solid rgba(226, 232, 240, 0.8);
    }
    .dark .chart-container {
      background: #1e293b;
      border-color: rgba(51, 65, 85, 0.5);
    }

    .progress-ring {
      width: 120px;
      height: 120px;
      position: relative;
    }
    .progress-ring svg {
      transform: rotate(-90deg);
    }

    /* Financial Strip */
    .fin-strip {
      background: #ffffff;
      border-radius: 1rem;
      padding: 1rem 2rem;
      display: flex;
      align-items: center;
      gap: 3rem;
      border: 1px solid #e2e8f0;
      overflow-x: auto;
    }
    .dark .fin-strip {
      background: #1e293b;
      border-color: #334155;
    }

    /* Table Styling */
    .modern-table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0 0.5rem;
    }
    .modern-table tr {
      background: transparent;
      transition: all 0.2s;
    }
    .modern-table td {
      padding: 1rem;
      background: #f8fafc;
    }
    .dark .modern-table td {
      background: #0f172a;
    }
    .modern-table td:first-child { border-radius: 0.75rem 0 0 0.75rem; }
    .modern-table td:last-child { border-radius: 0 0.75rem 0.75rem 0; }
    .modern-table tr:hover td {
      background: #f1f5f9;
    }
    .dark .modern-table tr:hover td {
      background: #1e293b;
    }

    /* Glass Effect */
    .glass-effect {
      background: rgba(255, 255, 255, 0.05);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.1);
    }

    /* Status badge */
    .badge {
      display: inline-block; padding: 0.18rem 0.55rem;
      border-radius: 9999px; font-size: 0.68rem; font-weight: 600;
    }
    .badge-open     { background: rgba(59,130,246,0.12); color: #1d4ed8; }
    .badge-wip      { background: rgba(245,158,11,0.12); color: #b45309; }
    .badge-review   { background: rgba(139,92,246,0.12); color: #6d28d9; }
    .badge-closed   { background: rgba(16,185,129,0.12); color: #065f46; }
    .badge-overdue  { background: rgba(239,68,68,0.12);  color: #b91c1c; }
    .dark .badge-open   { background: rgba(59,130,246,0.2); color: #93c5fd; }
    .dark .badge-wip    { background: rgba(245,158,11,0.2); color: #fcd34d; }
    .dark .badge-review { background: rgba(139,92,246,0.2); color: #c4b5fd; }
    .dark .badge-closed { background: rgba(16,185,129,0.2); color: #6ee7b7; }
    .dark .badge-overdue{ background: rgba(239,68,68,0.2);  color: #fca5a5; }

    /* Animations */
    @keyframes slideUp {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .animate-slide-up {
      animation: slideUp 0.5s ease-out forwards;
    }
  `],
  template: `
    <div class="dash-container p-6" *ngIf="data(); else loadingTpl">
      <!-- Hero Banner -->
      <div class="hero-banner mb-8 animate-slide-up">
        <div class="flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <h1 class="text-3xl font-bold mb-2">Welcome back, {{ userName() }}! 👋</h1>
            <p class="text-slate-400 max-w-md">Here's what's happening with your practice today. You have {{ data()?.cards?.activeTasks || 0 }} active tasks to focus on.</p>
          </div>
          <div class="flex items-center gap-3">
             <button pButton icon="pi pi-plus" label="Quick Task" class="p-button-rounded p-button-info p-button-lg px-6" (click)="router.navigateByUrl('/app/tasks/new')"></button>
             <div class="glass-effect p-3 rounded-xl flex items-center gap-4">
                <div class="text-right">
                  <div class="text-[10px] uppercase tracking-wider text-slate-400">Total Clients</div>
                  <div class="text-xl font-bold">{{ data()?.meta?.clientsTotal || 0 }}</div>
                </div>
                <div class="h-8 w-[1px] bg-white/10"></div>
                <div class="text-right">
                  <div class="text-[10px] uppercase tracking-wider text-slate-400">Efficiency</div>
                  <div class="text-xl font-bold text-emerald-400">94%</div>
                </div>
             </div>
          </div>
        </div>
      </div>

      <!-- KPI Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div class="kpi-card animate-slide-up" style="animation-delay: 0.1s">
          <div class="flex items-center gap-4">
            <div class="icon-box bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
              <i class="pi pi-bars"></i>
            </div>
            <div>
              <div class="text-sm font-medium text-slate-500">Active Tasks</div>
              <div class="text-2xl font-bold">{{ data()?.cards?.activeTasks || 0 }}</div>
            </div>
          </div>
          <div class="mt-4 flex items-center gap-2 text-xs">
            <span class="text-emerald-500 font-bold"><i class="pi pi-arrow-up"></i> 12%</span>
            <span class="text-slate-400 text-[10px]">vs last month</span>
          </div>
        </div>

        <div class="kpi-card animate-slide-up" style="animation-delay: 0.2s">
          <div class="flex items-center gap-4">
            <div class="icon-box bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400">
              <i class="pi pi-clock"></i>
            </div>
            <div>
              <div class="text-sm font-medium text-slate-500">Overdue</div>
              <div class="text-2xl font-bold text-rose-600">{{ data()?.cards?.overdueTasks || 0 }}</div>
            </div>
          </div>
          <div class="mt-4 flex items-center gap-2 text-xs">
            <span class="text-rose-500 font-bold"><i class="pi pi-arrow-up"></i> 5%</span>
            <span class="text-slate-400 text-[10px]">Action required</span>
          </div>
        </div>

        <div class="kpi-card animate-slide-up" style="animation-delay: 0.3s">
          <div class="flex items-center gap-4">
            <div class="icon-box bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
              <i class="pi pi-check-circle"></i>
            </div>
            <div>
              <div class="text-sm font-medium text-slate-500">Closed</div>
              <div class="text-2xl font-bold">{{ data()?.cards?.closedTasks || 0 }}</div>
            </div>
          </div>
          <div class="mt-4 flex items-center gap-2 text-xs">
            <span class="text-emerald-500 font-bold"><i class="pi pi-check"></i> +24</span>
            <span class="text-slate-400 text-[10px]">this week</span>
          </div>
        </div>

        <div class="kpi-card animate-slide-up" style="animation-delay: 0.4s">
          <div class="flex items-center gap-4">
            <div class="icon-box bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400">
              <i class="pi pi-id-card"></i>
            </div>
            <div>
              <div class="text-sm font-medium text-slate-500">Total DSC</div>
              <div class="text-2xl font-bold">{{ data()?.cards?.totalDsc || 0 }}</div>
            </div>
          </div>
          <div class="mt-4 flex items-center gap-2 text-xs">
            <span class="text-amber-500 font-bold">4</span>
            <span class="text-slate-400 text-[10px]">expiring soon</span>
          </div>
        </div>
      </div>

      <!-- Financial Ribbon -->
      <div class="fin-strip mb-8 animate-slide-up shadow-sm scrollbar-hide">
        <div class="flex items-center gap-3 shrink-0">
          <div class="p-2 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg text-indigo-600"><i class="pi pi-wallet"></i></div>
          <div>
            <div class="text-[10px] uppercase font-bold text-slate-400">Collections (M)</div>
            <div class="text-sm font-bold">₹ {{ money(data()?.quick?.collectionsThisMonth) | number }}</div>
          </div>
        </div>
        <div class="h-8 w-[1px] bg-slate-200 dark:bg-slate-700 shrink-0"></div>
        <div class="flex items-center gap-3 shrink-0">
          <div class="p-2 bg-purple-50 dark:bg-purple-900/30 rounded-lg text-purple-600"><i class="pi pi-shopping-bag"></i></div>
          <div>
            <div class="text-[10px] uppercase font-bold text-slate-400">New Business (M)</div>
            <div class="text-sm font-bold">₹ {{ money(data()?.quick?.newTasksWorthThisMonth) | number }}</div>
          </div>
        </div>
        <div class="h-8 w-[1px] bg-slate-200 dark:bg-slate-700 shrink-0"></div>
        <div class="flex items-center gap-3 shrink-0">
          <div class="p-2 bg-amber-50 dark:bg-amber-900/30 rounded-lg text-amber-600"><i class="pi pi-file"></i></div>
          <div>
            <div class="text-[10px] uppercase font-bold text-slate-400">Billing (Y)</div>
            <div class="text-sm font-bold">₹ {{ money(data()?.quick?.billingTillDateIncludingTax) | number }}</div>
          </div>
        </div>
        <div class="h-8 w-[1px] bg-slate-200 dark:bg-slate-700 shrink-0"></div>
        <div class="flex items-center gap-3 shrink-0">
          <div class="p-2 bg-cyan-50 dark:bg-cyan-900/30 rounded-lg text-cyan-600"><i class="pi pi-chart-line"></i></div>
          <div>
            <div class="text-[10px] uppercase font-bold text-slate-400">Efficiency Index</div>
            <div class="text-sm font-bold text-emerald-500">8.4 / 10</div>
          </div>
        </div>
      </div>

      <!-- Secondary Row: Charts & Activity -->
      <div class="grid grid-cols-12 gap-8 mb-8">
        <!-- Quick Stats Grid -->
        <div class="col-span-12 lg:col-span-8">
          <div class="chart-container h-full">
            <div class="flex items-center justify-between mb-6">
              <h3 class="text-lg font-bold">Operational Insights</h3>
              <div class="text-sm text-blue-600 font-medium cursor-pointer hover:underline">Full Analytics <i class="pi pi-angle-right"></i></div>
            </div>
            
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-6">
              <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                 <div class="text-xs text-slate-500 mb-1">Due Today</div>
                 <div class="text-2xl font-bold text-blue-600">{{ data()?.quick?.tasksDueToday }}</div>
                 <div class="mt-2 text-[10px] text-slate-400">{{ data()?.quick?.tasksDueTomorrow }} due tomorrow</div>
              </div>
              <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                 <div class="text-xs text-slate-500 mb-1">Closed Today</div>
                 <div class="text-2xl font-bold text-emerald-600">{{ data()?.quick?.tasksClosedToday }}</div>
                 <div class="mt-2 text-[10px] text-slate-400">Great productivity!</div>
              </div>
              <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                 <div class="text-xs text-slate-500 mb-1">New Tasks (W)</div>
                 <div class="text-2xl font-bold text-violet-600">{{ data()?.quick?.newTasksThisWeek }}</div>
                 <div class="mt-2 text-[10px] text-slate-400">Pipeline growing</div>
              </div>
              <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                 <div class="text-xs text-slate-500 mb-1">Hrs Logged (W)</div>
                 <div class="text-2xl font-bold text-amber-600">{{ data()?.quick?.hrsLoggedThisWeek }}</div>
                 <div class="mt-2 text-[10px] text-slate-400">Team focus</div>
              </div>
            </div>

            <!-- Custom Bar Chart Visualization -->
            <div class="mt-8">
               <div class="text-sm font-semibold text-slate-500 mb-4">Task Status Distribution</div>
               <div class="flex items-end gap-2 h-40 pt-4">
                  <div *ngFor="let s of data()?.analytics?.tasksByStatus" 
                       class="flex-1 group relative" 
                       [pTooltip]="s.status + ': ' + s.count">
                    <div class="w-full bg-blue-100 dark:bg-blue-900/30 rounded-t-lg transition-all duration-500 group-hover:bg-blue-400"
                         [style.height.%]="statusWidth(s.count)">
                    </div>
                    <div class="mt-2 text-[10px] text-slate-400 truncate text-center">{{ s.status }}</div>
                  </div>
               </div>
            </div>
          </div>
        </div>

        <!-- Overdue Aging / Resource Performance -->
        <div class="col-span-12 lg:col-span-4">
          <div class="chart-container h-full flex flex-col">
            <h3 class="text-lg font-bold mb-6">Overdue Ratio</h3>
            <div class="flex-1 flex flex-col items-center justify-center p-4">
              <div class="progress-ring">
                <svg width="120" height="120">
                  <circle cx="60" cy="60" r="54" stroke="#e2e8f0" stroke-width="12" fill="transparent" />
                  <circle cx="60" cy="60" r="54" stroke="#f43f5e" stroke-width="12" fill="transparent" 
                          stroke-dasharray="339.292"
                          [style.stroke-dashoffset]="339.292 - (339.292 * overdueRatio() / 100)" />
                </svg>
                <div class="absolute inset-0 flex flex-col items-center justify-center">
                  <div class="text-2xl font-bold">{{ overdueRatio() }}%</div>
                  <div class="text-[10px] text-slate-400">Overdue</div>
                </div>
              </div>
              <p class="mt-6 text-center text-sm text-slate-500">You have {{ data()?.cards?.overdueTasks }} tasks that require immediate attention.</p>
              <button pButton label="View All Overdue" class="p-button-text p-button-sm mt-4 text-rose-500" (click)="router.navigateByUrl('/app/tasks')"></button>
            </div>
          </div>
        </div>
      </div>

      <!-- Schedule Tables -->
      <div class="grid grid-cols-12 gap-8">
        <div class="col-span-12">
           <div class="chart-container">
             <div class="flex items-center justify-between mb-6">
                <h3 class="text-lg font-bold">Schedule: Today</h3>
                <button pButton icon="pi pi-external-link" class="p-button-rounded p-button-text p-button-sm"></button>
             </div>
             
             <div class="overflow-x-auto">
                <table class="modern-table">
                  <tbody>
                    <tr *ngFor="let t of data()?.due?.today">
                      <td class="font-medium text-sm text-slate-900 dark:text-slate-100 min-w-[200px]">
                        {{ t.title }}
                        <div class="text-[10px] text-slate-400 font-normal uppercase mt-0.5">{{ t.client.legalName }}</div>
                      </td>
                      <td class="text-sm text-slate-500">{{ t.assignee?.name || 'Unassigned' }}</td>
                      <td class="text-sm">
                        <span class="badge" [class]="statusClass(t.status)">{{ t.status }}</span>
                      </td>
                      <td class="text-right font-bold text-sm">₹ {{ money(t.feeAmount) | number }}</td>
                    </tr>
                    <tr *ngIf="!data()?.due?.today?.length">
                       <td colspan="4" class="text-center py-12 text-slate-400 italic">No tasks scheduled for today.</td>
                    </tr>
                  </tbody>
                </table>
             </div>
           </div>
        </div>
      </div>
    </div>

    <ng-template #loadingTpl>
      <div class="p-6">
        <p-skeleton width="100%" height="200px" borderRadius="1.5rem" styleClass="mb-8"></p-skeleton>
        <div class="grid grid-cols-4 gap-6 mb-8">
           <p-skeleton height="100px" borderRadius="1.25rem"></p-skeleton>
           <p-skeleton height="100px" borderRadius="1.25rem"></p-skeleton>
           <p-skeleton height="100px" borderRadius="1.25rem"></p-skeleton>
           <p-skeleton height="100px" borderRadius="1.25rem"></p-skeleton>
        </div>
        <p-skeleton width="100%" height="400px" borderRadius="1.25rem"></p-skeleton>
      </div>
    </ng-template>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPageComponent {
  private readonly http = inject(HttpClient)
  private readonly auth = inject(AuthStore)
  readonly router = inject(Router)
  readonly data = signal<DashboardSummary | null>(null)
  readonly error = signal<string | null>(null)
  
  readonly userName = computed(() => this.auth.user()?.name?.split(' ')[0] ?? 'User')
  
  readonly statusMax = computed(() => Math.max(0, ...(this.data()?.analytics.tasksByStatus.map((s) => s.count) ?? [0])))
  
  readonly overdueRatio = computed(() => {
    const total = (this.data()?.cards?.activeTasks || 0) + (this.data()?.cards?.closedTasks || 0)
    if (!total) return 0
    return Math.round(((this.data()?.cards?.overdueTasks || 0) / total) * 100)
  })

  makeDefault = false

  constructor() {
    this.makeDefault = this.auth.user()?.defaultLandingPath === '/app/dashboard'
    this.http
      .get<DashboardSummary>('/api/v1/dashboard/summary')
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (res) => {
          this.data.set(res)
          this.error.set(null)
        },
        error: (e) => {
          this.error.set(typeof e?.error?.message === 'string' ? e.error.message : 'Failed to load dashboard')
          this.data.set(null)
        },
      })
  }

  statusWidth(count: number) {
    const denom = this.statusMax() || 1
    return (count / denom) * 100
  }

  money(v: any) {
    const n = typeof v === 'number' ? v : Number(v ?? 0)
    if (!Number.isFinite(n)) return 0
    return Math.round(n)
  }

  statusClass(s: string) {
    const l = s.toLowerCase()
    if (l.includes('open')) return 'badge-open'
    if (l.includes('wip')) return 'badge-wip'
    if (l.includes('review')) return 'badge-review'
    if (l.includes('closed')) return 'badge-closed'
    return 'badge-overdue'
  }

  noop() {}

  onToggleDefault() {
    const v = this.makeDefault
    const path = v ? '/app/dashboard' : null
    this.http
      .patch<{ defaultLandingPath: string | null }>('/api/v1/users/me/preferences', { defaultLandingPath: path })
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (res) => this.auth.updateUser({ defaultLandingPath: res.defaultLandingPath }),
        error: () => {
          this.makeDefault = this.auth.user()?.defaultLandingPath === '/app/dashboard'
        },
      })
  }
}
