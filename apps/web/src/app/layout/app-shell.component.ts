import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core'
import { Router, RouterOutlet } from '@angular/router'
import { FormsModule } from '@angular/forms'
import { NgFor, NgIf } from '@angular/common'
import { MenuItem } from 'primeng/api'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { MenuModule } from 'primeng/menu'
import { PanelMenuModule } from 'primeng/panelmenu'
// SplitButtonModule removed – using p-menu overlay instead
import { DialogModule } from 'primeng/dialog'
import { AuthStore } from '../core/auth/auth.store'
import { ThemeService } from '../core/theme/theme.service'
import { TimeTrackerService } from '../core/time-tracker/time-tracker.service'

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    FormsModule,
    NgIf,
    NgFor,
    ButtonModule,
    DropdownModule,
    InputTextModule,

    MenuModule,
    PanelMenuModule,
    DialogModule,
  ],
  styles: [`
    .sidebar {
      width: 230px;
      transition: width 240ms cubic-bezier(0.4, 0, 0.2, 1);
      overflow-x: hidden;
      overflow-y: auto;
      flex-shrink: 0;
    }
    .sidebar.collapsed {
      width: 64px;
    }
    .sidebar-inner {
      width: 230px;
    }
    /* Collapsed: icon-only nav items */
    .sidebar.collapsed .nav-label {
      opacity: 0;
      pointer-events: none;
      width: 0;
      overflow: hidden;
      transition: opacity 160ms ease, width 200ms ease;
    }
    .sidebar .nav-label {
      opacity: 1;
      transition: opacity 180ms ease 60ms;
    }
    .sidebar.collapsed .nav-chevron {
      display: none;
    }
    /* Nav item base */
    .nav-item {
      display: flex;
      align-items: center;
      gap: 0.7rem;
      padding: 0.48rem 0.6rem;
      border-radius: 0.55rem;
      cursor: pointer;
      white-space: nowrap;
      color: #475569;
      font-size: 0.82rem;
      font-weight: 500;
      text-decoration: none;
      background: transparent;
      border: 0;
      width: 100%;
      position: relative;
      transition: background 140ms ease, color 140ms ease;
    }
    .nav-item:hover {
      background: rgba(148,163,184,0.12);
      color: #0f172a;
    }
    .nav-item.active {
      background: rgba(16,185,129,0.13);
      color: #065f46;
      font-weight: 600;
    }
    .nav-item.active .nav-icon-wrap {
      background: rgba(16,185,129,0.18) !important;
      color: #059669 !important;
    }
    .dark .nav-item { color: #94a3b8; }
    .dark .nav-item:hover { background: rgba(30,41,59,0.5); color: #e2e8f0; }
    .dark .nav-item.active { background: rgba(16,185,129,0.16); color: #6ee7b7; }
    .dark .nav-item.active .nav-icon-wrap { background: rgba(16,185,129,0.2) !important; color: #34d399 !important; }
    /* Icon badge wrapper */
    .nav-icon-wrap {
      display: grid;
      place-items: center;
      width: 1.85rem;
      height: 1.85rem;
      border-radius: 0.45rem;
      flex-shrink: 0;
      font-size: 0.85rem;
      transition: background 140ms ease, color 140ms ease;
    }
    /* Section colour variants */
    .nav-icon-wrap.c-blue   { background: rgba(59,130,246,0.1);  color: #2563eb; }
    .nav-icon-wrap.c-violet { background: rgba(139,92,246,0.1);  color: #7c3aed; }
    .nav-icon-wrap.c-amber  { background: rgba(245,158,11,0.1);  color: #d97706; }
    .nav-icon-wrap.c-rose   { background: rgba(244,63,94,0.1);   color: #e11d48; }
    .nav-icon-wrap.c-teal   { background: rgba(20,184,166,0.1);  color: #0d9488; }
    .nav-icon-wrap.c-slate  { background: rgba(100,116,139,0.1); color: #475569; }
    .dark .nav-icon-wrap.c-blue   { background: rgba(59,130,246,0.15);  color: #93c5fd; }
    .dark .nav-icon-wrap.c-violet { background: rgba(139,92,246,0.15);  color: #c4b5fd; }
    .dark .nav-icon-wrap.c-amber  { background: rgba(245,158,11,0.15);  color: #fcd34d; }
    .dark .nav-icon-wrap.c-rose   { background: rgba(244,63,94,0.15);   color: #fda4af; }
    .dark .nav-icon-wrap.c-teal   { background: rgba(20,184,166,0.15);  color: #5eead4; }
    .dark .nav-icon-wrap.c-slate  { background: rgba(100,116,139,0.15); color: #94a3b8; }
    /* Nav text */
    .nav-icon { font-size: 0.85rem; }
    /* Tooltip for collapsed state */
    .sidebar.collapsed .nav-item:hover::after {
      content: attr(data-label);
      position: absolute;
      left: 56px;
      top: 50%;
      transform: translateY(-50%);
      background: #1e293b;
      color: #f1f5f9;
      font-size: 0.78rem;
      font-weight: 500;
      padding: 0.3rem 0.65rem;
      border-radius: 0.45rem;
      white-space: nowrap;
      z-index: 200;
      pointer-events: none;
      box-shadow: 0 4px 16px rgba(0,0,0,0.2);
    }
    /* Toggle button */
    .sidebar-toggle {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 2rem;
      width: 2rem;
      border-radius: 0.5rem;
      border: 1px solid var(--surface-border);
      background: rgba(255,255,255,0.6);
      color: #475569;
      cursor: pointer;
      transition: background 150ms ease, transform 240ms ease;
      flex-shrink: 0;
    }
    .sidebar-toggle:hover {
      background: rgba(255,255,255,0.9);
    }
    .dark .sidebar-toggle {
      background: rgba(15,23,42,0.4);
      color: #94a3b8;
    }
    .dark .sidebar-toggle:hover {
      background: rgba(15,23,42,0.7);
    }
    /* Flyout panel for collapsed sidebar submenus */
    .sidebar-flyout {
      position: fixed;
      left: 68px;
      z-index: 1000;
      background: white;
      border: 1px solid rgba(15,23,42,0.09);
      border-radius: 0.6rem;
      box-shadow: 0 8px 28px rgba(0,0,0,0.13);
      padding: 0.4rem;
      min-width: 190px;
      animation: flyoutIn 140ms ease;
    }
    .dark .sidebar-flyout {
      background: #1e293b;
      border-color: rgba(148,163,184,0.14);
      box-shadow: 0 8px 28px rgba(0,0,0,0.4);
    }
    @keyframes flyoutIn {
      from { opacity: 0; transform: translateX(-6px); }
      to   { opacity: 1; transform: translateX(0); }
    }
    .flyout-title {
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #94a3b8;
      padding: 0.3rem 0.5rem 0.5rem;
    }
    /* Custom thin scrollbar */
    .custom-scrollbar::-webkit-scrollbar {
      width: 4px;
      height: 4px;
    }
    .custom-scrollbar::-webkit-scrollbar-track {
      background: transparent;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb {
      background: rgba(148, 163, 184, 0.3);
      border-radius: 4px;
    }
    .custom-scrollbar:hover::-webkit-scrollbar-thumb {
      background: rgba(148, 163, 184, 0.6);
    }
    .dark .custom-scrollbar::-webkit-scrollbar-thumb {
      background: rgba(100, 116, 139, 0.4);
    }
    .dark .custom-scrollbar:hover::-webkit-scrollbar-thumb {
      background: rgba(100, 116, 139, 0.7);
    }

    /* Sub-items */
    .nav-item-group { position: relative; }
    .nav-sub {
      overflow: hidden;
      max-height: 0;
      transition: max-height 240ms ease;
      margin-left: 1.35rem;
      border-left: 2px solid rgba(148,163,184,0.25);
      padding-left: 0.65rem;
      margin-bottom: 0.1rem;
    }
    .nav-sub.open { max-height: 500px; }
    .sidebar.collapsed .nav-sub { display: none; }

    .nav-sub-item {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.36rem 0.55rem;
      border-radius: 0.45rem;
      cursor: pointer;
      color: #64748b;
      font-size: 0.79rem;
      font-weight: 400;
      background: transparent;
      border: 0;
      width: 100%;
      transition: background 130ms ease, color 130ms ease;
      text-align: left;
    }
    .nav-sub-item:hover { background: rgba(148,163,184,0.11); color: #0f172a; }
    .nav-sub-item.active { color: #059669; font-weight: 600; background: rgba(16,185,129,0.08); }
    .dark .nav-sub-item { color: #94a3b8; }
    .dark .nav-sub-item:hover { background: rgba(30,41,59,0.4); color: #e2e8f0; }
    .dark .nav-sub-item.active { color: #34d399; background: rgba(16,185,129,0.12); }
    .dark .nav-sub { border-left-color: rgba(100,116,139,0.25); }
    /* Section label */
    .nav-section-title {
      font-size: 0.63rem;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #94a3b8;
      padding: 1rem 0.6rem 0.3rem;
      white-space: nowrap;
      overflow: hidden;
    }
    .sidebar.collapsed .nav-section-title { opacity: 0; height: 0; padding: 0; }
    /* Divider between sections */
    .nav-divider {
      height: 1px;
      background: rgba(148,163,184,0.18);
      margin: 0.4rem 0.6rem;
    }
    .sidebar.collapsed .nav-divider { margin: 0.4rem 0.25rem; }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateX(-6px); }
      to   { opacity: 1; transform: translateX(0); }
    }
  `],
  template: `
    <div class="h-screen flex flex-col overflow-hidden">

      <!-- Collapsed sidebar flyout panel (fixed-position, never clipped) -->
      <div
        *ngIf="sidebarCollapsed() && flyout() && flyout()!.item.children?.length"
        class="sidebar-flyout"
        [style.top.px]="flyout()!.top"
        (mouseenter)="flyoutHovered = true"
        (mouseleave)="hideFlyout()"
      >
        <div class="flyout-title">{{ flyout()!.item.label }}</div>
        <button
          *ngFor="let child of flyout()!.item.children"
          class="nav-sub-item"
          [class.active]="isActive(child.route)"
          (click)="navTo(child.route); hideFlyout()"
        >
          <span class="pi pi-circle-fill" style="font-size:0.3rem;opacity:0.5"></span>
          {{ child.label }}
        </button>
      </div>
      <header class="app-topbar app-card px-4 py-2.5 grid grid-cols-[1fr_auto_1fr] items-center gap-4 shrink-0">
        <div class="flex items-center gap-3 min-w-0 justify-self-start">
          <div
            class="h-9 w-9 rounded-lg border border-slate-200/60 dark:border-slate-700/60 bg-white/70 dark:bg-slate-900/50 grid place-items-center"
          >
            <span class="app-mono text-xs text-ink-700 dark:text-ink-200">CA</span>
          </div>
          <div class="min-w-0 overflow-hidden" *ngIf="!sidebarCollapsed()" style="animation: fadeIn 180ms ease">
            <div class="text-[11px] uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Practice Suite</div>
            <div class="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100 truncate">CA Firm ERP</div>
          </div>

          <!-- Sidebar toggle button — after logo & text -->
          <button
            class="sidebar-toggle"
            (click)="toggleSidebar()"
            [title]="sidebarCollapsed() ? 'Expand sidebar' : 'Collapse sidebar'"
          >
            <span class="pi" [class]="sidebarCollapsed() ? 'pi-bars' : 'pi-align-left'" style="font-size:0.9rem"></span>
          </button>
        </div>

        <div class="flex items-center gap-3 min-w-0 justify-self-center">
          <button
            pButton
            type="button"
            class="p-button-danger p-button-sm"
            [label]="'TIME TRACKER (' + timerLabel() + ')'"
            icon="pi pi-stopwatch"
            (click)="router.navigateByUrl('/app/time-tracker')"
          ></button>

          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-bolt" label="Quick switch" (click)="showQuickSwitch = true"></button>

          <button
            pButton
            type="button"
            class="p-button-sm p-button-secondary"
            label="Leads"
            icon="pi pi-send"
            (click)="router.navigateByUrl('/app/leads')"
          ></button>

          <button
            pButton
            type="button"
            class="p-button-success p-button-sm"
            label="+ ADD"
            iconPos="right"
            icon="pi pi-chevron-down"
            (click)="addMenuRef.toggle($event)"
          ></button>
          <p-menu #addMenuRef [popup]="true" [model]="addMenu()" appendTo="body"></p-menu>
        </div>

        <div class="flex items-center gap-2 shrink-0 justify-self-end">
          <p-dropdown
            [options]="sessionOptions"
            [(ngModel)]="session"
            optionLabel="label"
            optionValue="value"
            appendTo="body"
            styleClass="app-topbar-dd w-[160px]"
            (onChange)="onSessionChange($event.value)"
          ></p-dropdown>

          <button type="button" class="app-icon-btn" (click)="router.navigateByUrl('/app/dashboard')">
            <span class="pi pi-home"></span>
          </button>

          <button type="button" class="app-icon-btn relative">
            <span class="pi pi-bell"></span>
            <span
              class="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full text-[10px] leading-4 text-white bg-rose-600"
              *ngIf="notificationsCount() > 0"
            >
              {{ notificationsCount() }}
            </span>
          </button>

          <button type="button" class="app-user-pill" (click)="userMenu.toggle($event)">
            <span class="app-avatar">{{ userInitial() }}</span>
            <span class="hidden lg:block text-sm font-medium text-slate-700 dark:text-slate-200 max-w-[140px] truncate">{{
              userName()
            }}</span>
            <span class="pi pi-angle-down text-xs text-slate-500 dark:text-slate-400"></span>
          </button>
          <p-menu #userMenu [popup]="true" [model]="userMenuItems()" appendTo="body" styleClass="app-user-menu">
            <ng-template pTemplate="start">
              <div class="px-3 py-3 flex items-start gap-3">
                <div class="h-11 w-11 rounded-full border-2 border-sky-400 bg-sky-100 text-sky-900 grid place-items-center text-lg font-semibold">
                  {{ userInitial() }}
                </div>
                <div class="min-w-0">
                  <div class="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">{{ userName() }}</div>
                  <div class="text-xs text-slate-500 dark:text-slate-400 truncate">{{ userEmail() }}</div>
                  <button type="button" class="mt-1 text-sm text-blue-700 dark:text-blue-300 hover:underline" (click)="goProfile()">
                    Profile Setting
                  </button>
                </div>
              </div>
              <div class="border-t border-slate-200/70 dark:border-slate-700/60"></div>
            </ng-template>
          </p-menu>
        </div>
      </header>

      <p-dialog [(visible)]="showQuickSwitch" [modal]="true" [closable]="true" [draggable]="false" [resizable]="false" [style]="{ width: '760px' }">
        <ng-template pTemplate="header">
          <div class="flex items-center gap-2">
            <span class="pi pi-bolt text-slate-600"></span>
            <div class="text-lg font-semibold text-slate-900 dark:text-slate-100">Quick Switch</div>
          </div>
        </ng-template>

        <div class="px-1">
          <input pInputText class="w-full" placeholder="Jump to menu..." [(ngModel)]="quickSwitchQuery" />
          <div class="mt-3 max-h-[420px] overflow-y-auto pr-2">
            <button
              type="button"
              class="w-full text-left px-2 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900/30"
              *ngFor="let item of filteredQuickSwitchItems()"
              (click)="goQuickSwitch(item.value)"
            >
              <div class="flex items-start gap-3">
                <span class="mt-1 h-2 w-2 rounded-full bg-emerald-500"></span>
                <div class="min-w-0">
                  <div class="text-sm font-semibold text-slate-900 dark:text-slate-100">{{ item.label }}</div>
                  <div class="text-xs text-slate-500 dark:text-slate-400">{{ item.description }}</div>
                </div>
              </div>
            </button>
          </div>
        </div>

        <ng-template pTemplate="footer">
          <button pButton type="button" class="p-button-sm p-button-secondary" label="OK" (click)="showQuickSwitch = false"></button>
        </ng-template>
      </p-dialog>

      <div class="flex flex-1 overflow-hidden">
        <!-- Collapsible Sidebar -->
        <aside
          class="sidebar app-card rounded-none border-0 border-r py-3 custom-scrollbar flex-shrink-0"
          [class.collapsed]="sidebarCollapsed()"
          style="border-color: var(--surface-border); background: transparent;"
        >
          <div class="sidebar-inner px-2 pb-4">

            <ng-container *ngFor="let section of navSections(); let si = index">
              <!-- Section divider (not on first section) -->
              <div class="nav-divider" *ngIf="si > 0"></div>

              <!-- Section label -->
              <div class="nav-section-title">{{ section.title }}</div>

              <ng-container *ngFor="let item of section.items">
                <!-- Parent item with children -->
                <ng-container *ngIf="item.children && item.children.length; else leafItem">
                  <div class="nav-item-group"
                    (mouseenter)="showFlyout($event, item)"
                    (mouseleave)="onGroupLeave()"
                  >
                    <button
                      class="nav-item"
                      [class.active]="isGroupActive(item)"
                      [attr.data-label]="item.label"
                      (click)="sidebarCollapsed() ? null : toggleNavGroup(item.label)"
                    >
                      <span class="nav-icon-wrap" [class]="item.color">
                        <span class="nav-icon pi" [class]="item.iconClass"></span>
                      </span>
                      <span class="nav-label flex-1 text-left">{{ item.label }}</span>
                      <span class="nav-chevron pi text-xs"
                        [class]="openGroups().has(item.label) ? 'pi-chevron-down' : 'pi-chevron-right'"
                        style="opacity:0.4; font-size:0.65rem"
                      ></span>
                    </button>
                    <div class="nav-sub" [class.open]="openGroups().has(item.label)">
                      <button
                        *ngFor="let child of item.children"
                        class="nav-sub-item"
                        [class.active]="isActive(child.route)"
                        (click)="navTo(child.route)"
                      >
                        <span class="pi pi-circle-fill" style="font-size:0.3rem;opacity:0.5"></span>
                        {{ child.label }}
                      </button>
                    </div>
                  </div>
                </ng-container>

                <!-- Leaf item -->
                <ng-template #leafItem>
                  <button
                    class="nav-item"
                    [class.active]="isActive(item.route)"
                    [attr.data-label]="item.label"
                    (click)="navTo(item.route)"
                  >
                    <span class="nav-icon-wrap" [class]="item.color">
                      <span class="nav-icon pi" [class]="item.iconClass"></span>
                    </span>
                    <span class="nav-label">{{ item.label }}</span>
                  </button>
                </ng-template>
              </ng-container>
            </ng-container>

          </div>
        </aside>

        <main class="flex-1 overflow-hidden">
          <div class="h-full flex flex-col px-6 py-5">
            <div class="flex-1 overflow-y-auto app-scrollbar-hide">
              <router-outlet></router-outlet>
            </div>
          </div>
        </main>
      </div>

      <div class="app-fab" *ngIf="fabActions().length">
        <button
          type="button"
          class="app-fab-mini"
          *ngFor="let a of fabActions(); let i = index"
          [class.app-fab-mini--show]="fabOpen()"
          [style.transform]="'translateY(' + (fabOpen() ? 0 : 12) + 'px)'"
          [style.opacity]="fabOpen() ? 1 : 0"
          [style.pointerEvents]="fabOpen() ? 'auto' : 'none'"
          (click)="onFabAction(a.route)"
          [title]="a.label"
        >
          <span class="pi" [class]="a.icon"></span>
        </button>

        <button type="button" class="app-fab-main" (click)="fabOpen.set(!fabOpen())" title="Add">
          <span class="pi" [class]="fabOpen() ? 'pi-times' : 'pi-plus'"></span>
        </button>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppShellComponent {
  readonly auth = inject(AuthStore)
  readonly theme = inject(ThemeService)
  readonly router = inject(Router)
  private readonly timeTracker = inject(TimeTrackerService)

  readonly userName = computed(() => this.auth.user()?.name ?? '—')
  readonly userEmail = computed(() => this.auth.user()?.email ?? '')
  readonly userInitial = computed(() => {
    const name = this.userName().trim()
    if (!name || name === '—') return 'U'
    return name.slice(0, 1).toUpperCase()
  })

  readonly notificationsCount = signal(0)

  showQuickSwitch = false
  quickSwitchQuery = ''

  readonly fabOpen = signal(false)

  // ── Sidebar collapse ─────────────────────────────────────────────────────
  readonly sidebarCollapsed = signal<boolean>(
    localStorage.getItem('ca_crm.sidebar_collapsed.v1') === 'true'
  )

  toggleSidebar() {
    const next = !this.sidebarCollapsed()
    this.sidebarCollapsed.set(next)
    localStorage.setItem('ca_crm.sidebar_collapsed.v1', String(next))
  }

  // Open nav groups (parent items with children)
  readonly openGroups = signal<Set<string>>(new Set())

  toggleNavGroup(label: string) {
    const s = new Set(this.openGroups())
    if (s.has(label)) s.delete(label)
    else s.add(label)
    this.openGroups.set(s)
  }

  navTo(route: string | undefined) {
    if (route) this.router.navigateByUrl(route)
  }

  // ── Collapsed sidebar flyout ──────────────────────────────────────────────
  readonly flyout = signal<{ item: any; top: number } | null>(null)
  flyoutHovered = false
  private _flyoutTimer: any = null

  showFlyout(event: MouseEvent, item: any) {
    if (!this.sidebarCollapsed()) return
    clearTimeout(this._flyoutTimer)
    this.flyoutHovered = false
    const el = event.currentTarget as HTMLElement
    const rect = el.getBoundingClientRect()
    this.flyout.set({ item, top: rect.top })
  }

  onGroupLeave() {
    this._flyoutTimer = setTimeout(() => {
      if (!this.flyoutHovered) this.flyout.set(null)
    }, 120)
  }

  hideFlyout() {
    this.flyoutHovered = false
    clearTimeout(this._flyoutTimer)
    this._flyoutTimer = setTimeout(() => this.flyout.set(null), 80)
  }

  // ── Organized nav sections ────────────────────────────────────────────────
  isActive(route: string | undefined): boolean {
    if (!route) return false
    return this.router.url === route || this.router.url.startsWith(route + '/')
  }

  isGroupActive(item: any): boolean {
    return (item.children ?? []).some((c: any) => this.isActive(c.route))
  }

  readonly navSections = computed(() => {
    const show = (perms: string[]) => this.hasAny(perms)
    const sections: Array<{ title: string; items: any[] }> = []

    // ── Overview ──
    const overview: any[] = []
    if (show(['dashboard.read']))
      overview.push({ label: 'Dashboard',          iconClass: 'pi-chart-bar',   color: 'c-blue',   route: '/app/dashboard' })
    if (show(['dashboard.read']))
      overview.push({ label: 'Actionable Insights', iconClass: 'pi-bolt',        color: 'c-violet', route: '/app/insights' })
    if (show(['setup.admin']))
      overview.push({ label: 'Users',               iconClass: 'pi-users',       color: 'c-blue',   route: '/app/users' })
    if (show(['clients.read']))
      overview.push({ label: 'Customers',           iconClass: 'pi-building',    color: 'c-teal',   route: '/app/customers' })
    if (overview.length) sections.push({ title: 'Overview', items: overview })

    // ── Work ──
    const work: any[] = []
    if (show(['workflow.read']))
      work.push({ label: 'Workflow',     iconClass: 'pi-sitemap',     color: 'c-violet', route: '/app/workflow' })
    if (show(['tasks.read']))
      work.push({
        label: 'Taskboard', iconClass: 'pi-th-large', color: 'c-blue', children: [
          { label: 'Bird Eye View',    route: '/app/taskboard/bird-eye-view' },
          { label: 'List View',        route: '/app/taskboard/list-view' },
          { label: 'Create Schedule',  route: '/app/taskboard/create-schedule' },
          { label: 'Team Schedule',    route: '/app/taskboard/team-schedule' },
          { label: 'My Schedule',      route: '/app/taskboard/my-schedule' },
        ]
      })
    if (show(['tasks.read']))
      work.push({ label: 'Attendance',   iconClass: 'pi-calendar',    color: 'c-teal',   route: '/app/attendance' })
    if (show(['tasks.read']))
      work.push({ label: 'Day Sheet',    iconClass: 'pi-list',        color: 'c-blue',   route: '/app/daysheet' })
    if (show(['tasks.read', 'dashboard.read']))
      work.push({ label: 'Review Board', iconClass: 'pi-check-circle', color: 'c-violet', route: '/app/review-board' })
    if (show(['tasks.read']))
      work.push({ label: 'Reports',      iconClass: 'pi-file-export', color: 'c-slate',  route: '/app/reports' })
    if (show(['setup.admin']))
      work.push({
        label: 'Registers', iconClass: 'pi-folder-open', color: 'c-teal', children: [
          { label: 'Inward Register',  route: '/app/inward-register' },
          { label: 'Outward Register', route: '/app/outward-register' },
        ]
      })
    if (work.length) sections.push({ title: 'Work', items: work })

    // ── Finance ──
    const finance: any[] = []
    if (show(['billing.read']))
      finance.push({
        label: 'Billing & Receipts', iconClass: 'pi-wallet', color: 'c-amber', children: [
          { label: 'New Ad-hoc',          route: '/app/billing/new-ad-hoc' },
          { label: 'New Bill (Structured)', route: '/app/billing/new-bill-structured' },
          { label: 'Register',            route: '/app/billing/register' },
          { label: 'Receipts',            route: '/app/billing/receipts' },
          { label: 'Credit Notes',        route: '/app/billing/credit-notes' },
          { label: 'Debit Notes',         route: '/app/billing/debit-notes' },
        ]
      })
    if (show(['tasks.read']))
      finance.push({
        label: 'Expenses', iconClass: 'pi-credit-card', color: 'c-rose', children: [
          { label: 'Expense Book',     route: '/app/expenses/book' },
          { label: 'My Vouchers',      route: '/app/expenses/my-vouchers' },
          { label: 'Voucher Register', route: '/app/expenses/voucher-register' },
        ]
      })
    if (finance.length) sections.push({ title: 'Finance', items: finance })

    // ── Utilities ──
    const utilities: any[] = []
    if (show(['tasks.read']))
      utilities.push({
        label: 'Utilities', iconClass: 'pi-th-large', color: 'c-indigo', children: [
          { label: 'DSC Register',          route: '/app/dsc-register' },
          { label: 'Send Reminder(s)',      route: '/app/send-reminders' },
          { label: 'Bill Reminder(s)',      route: '/app/bill-reminders' },
          { label: 'Leave(s) Register',     route: '/app/leave-register' },
          { label: 'Inward / Outward',      route: '/app/inward-register' },
          { label: 'Document Repository',   route: '/app/document-repository' },
          { label: 'Password Repository',   route: '/app/password-repository' },
        ]
      })
    if (utilities.length) sections.push({ title: 'Utilities', items: utilities })

    // ── Admin ──
    const admin: any[] = []
    if (show(['setup.admin']))
      admin.push({
        label: 'Import', iconClass: 'pi-upload', color: 'c-slate', children: [
          { label: 'Users',            route: '/app/import/users' },
          { label: 'Customers',        route: '/app/import/customers' },
          { label: 'Customer Groups',  route: '/app/import/customer-groups' },
          { label: 'Checklists',       route: '/app/import/checklists' },
          { label: 'Tasks',            route: '/app/import/tasks' },
          { label: 'Bills',            route: '/app/import/bills' },
          { label: 'DSC Data',         route: '/app/import/dsc-data' },
        ]
      })
    if (show(['setup.admin']))
      admin.push({
        label: 'Setup', iconClass: 'pi-cog', color: 'c-slate', children: [
          { label: 'Departments',    route: '/app/setup/departments' },
          { label: 'Roles',          route: '/app/setup/roles' },
          { label: 'Work Category',  route: '/app/setup/work-category' },
          { label: 'Team',           route: '/app/setup/team' },
          { label: 'Inward Location',route: '/app/setup/inward-location' },
        ]
      })
    if (admin.length) sections.push({ title: 'Admin', items: admin })

    return sections
  })

  readonly permissionSet = computed(() => new Set(this.auth.user()?.permissions ?? []))

  hasAny(keys: string[]) {
    const perms = this.permissionSet()
    if (perms.has('setup.admin')) return true
    return keys.some((k) => perms.has(k))
  }

  readonly quickSwitchOptions = computed(() => {
    const base = [
      { label: 'My Dashboard', value: '/app/dashboard', description: 'Get the latest work updates at your dashboard.', perms: ['dashboard.read'] },
      { label: 'Change Password', value: '/app/change-password', description: 'Make your account secure by changing the password.', perms: ['tasks.read'] },
      { label: 'Update Profile', value: '/app/profile-settings', description: 'Keep your personal information updated by updating your profile.', perms: ['tasks.read'] },
      { label: 'My To-Do', value: '/app/my-todo', description: 'Track your personal day-to-day tasks.', perms: ['tasks.read'] },
      { label: 'Mark Team Attendance', value: '/app/attendance', description: 'Maintain your team attendance by marking their IN / OUT time.', perms: ['tasks.read'] },
      { label: 'Review Board', value: '/app/review-board', description: 'Review tasks submitted for review.', perms: ['tasks.read'] },
      { label: 'Manage Users', value: '/app/users', description: 'Add / edit / delete / deactivate users.', perms: ['setup.admin'] },
      { label: 'Manage Inward Locations', value: '/app/setup/inward-location', description: 'Maintain file locations for inward data in your organization.', perms: ['setup.admin'] },
      { label: 'Reports', value: '/app/reports', description: 'Open reports dashboard.', perms: ['tasks.read'] },
    ]
    return base.filter((x) => this.hasAny(x.perms))
  })

  filteredQuickSwitchItems() {
    const q = this.quickSwitchQuery.trim().toLowerCase()
    const items = this.quickSwitchOptions()
    if (!q) return items
    return items.filter((x) => `${x.label} ${x.description}`.toLowerCase().includes(q))
  }

  readonly addActions: Array<{ label: string; route: string; perms: string[]; icon: string }> = [
    { label: 'New Task', route: '/app/tasks/new', perms: ['tasks.write'], icon: 'pi-check-square' },
    { label: 'New Customer', route: '/app/customers/new', perms: ['clients.write'], icon: 'pi-building' },
    { label: 'New User', route: '/app/users/new', perms: ['setup.admin'], icon: 'pi-user-plus' },
    { label: 'New Bill (Adhoc)', route: '/app/billing/new-ad-hoc', perms: ['billing.write'], icon: 'pi-file-edit' },
    { label: 'New Bill (Structured)', route: '/app/billing/new-bill-structured', perms: ['billing.write'], icon: 'pi-file' },
    { label: 'New DSC', route: '/app/new-dsc', perms: ['setup.admin'], icon: 'pi-id-card' },
    { label: 'New Inward', route: '/app/new-inward', perms: ['setup.admin'], icon: 'pi-download' },
    { label: 'New Outward', route: '/app/new-outward', perms: ['setup.admin'], icon: 'pi-upload' },
    { label: 'New Expense', route: '/app/expenses', perms: ['tasks.write'], icon: 'pi-credit-card' },
    { label: 'New Client Work Reminder', route: '/app/client-work-reminder', perms: ['tasks.write'], icon: 'pi-bell' },
  ]

  readonly addMenu = computed<MenuItem[]>(() =>
    this.addActions
      .filter((x) => this.hasAny(x.perms))
      .map((x) => ({ label: x.label, icon: `pi ${x.icon}`, command: () => this.router.navigateByUrl(x.route) })),
  )

  readonly fabActions = computed(() =>
    this.addActions
      .filter((x) => this.hasAny(x.perms))
      .slice(0, 3)
      .map((x) => ({ label: x.label, route: x.route, icon: x.icon })),
  )

  readonly sidebarMenu = computed<MenuItem[]>(() => {
    const items: Array<any> = [
      { label: 'Dashboard', icon: 'pi pi-chart-bar', routerLink: '/app/dashboard', perms: ['dashboard.read'] },
      { label: 'Actionable Insights', icon: 'pi pi-bolt', routerLink: '/app/insights', perms: ['dashboard.read'] },
      { label: 'Users', icon: 'pi pi-users', routerLink: '/app/users', perms: ['setup.admin'] },
      { label: 'Customers', icon: 'pi pi-building', routerLink: '/app/customers', perms: ['clients.read'] },
      { label: 'Workflow', icon: 'pi pi-sitemap', routerLink: '/app/workflow', perms: ['workflow.read'] },
      {
        label: 'Taskboard',
        icon: 'pi pi-th-large',
        perms: ['tasks.read'],
        items: [
          { label: 'Bird eye view', routerLink: '/app/taskboard/bird-eye-view', perms: ['tasks.read'] },
          { label: 'List view', routerLink: '/app/taskboard/list-view', perms: ['tasks.read'] },
          { label: 'Create schedule', routerLink: '/app/taskboard/create-schedule', perms: ['tasks.read'] },
          { label: 'Team Schedule', routerLink: '/app/taskboard/team-schedule', perms: ['tasks.read'] },
          { label: 'My schedule', routerLink: '/app/taskboard/my-schedule', perms: ['tasks.read'] },
        ],
      },
      { label: 'Attendance', icon: 'pi pi-calendar', routerLink: '/app/attendance', perms: ['tasks.read'] },
      { label: 'Day Sheet', icon: 'pi pi-list', routerLink: '/app/daysheet', perms: ['tasks.read'] },
      { label: 'Review Board', icon: 'pi pi-check-circle', routerLink: '/app/review-board', perms: ['tasks.read', 'dashboard.read'] },
      {
        label: 'Billing & Receipt(s)',
        icon: 'pi pi-wallet',
        perms: ['billing.read'],
        items: [
          { label: 'New Ad-hoc', routerLink: '/app/billing/new-ad-hoc', perms: ['billing.write'] },
          { label: 'New Bill (structured)', routerLink: '/app/billing/new-bill-structured', perms: ['billing.write'] },
          { label: 'Register', routerLink: '/app/billing/register', perms: ['billing.read'] },
          { label: 'Receipt(s)', routerLink: '/app/billing/receipts', perms: ['billing.read'] },
          { label: 'Credit notes', routerLink: '/app/billing/credit-notes', perms: ['billing.write'] },
          { label: 'Debit notes', routerLink: '/app/billing/debit-notes', perms: ['billing.write'] },
        ],
      },
      {
        label: 'Expenses',
        icon: 'pi pi-credit-card',
        perms: ['tasks.read'],
        items: [
          { label: 'Expense Book', routerLink: '/app/expenses/book', perms: ['tasks.read'] },
          { label: 'My Voucher(s)', routerLink: '/app/expenses/my-vouchers', perms: ['tasks.read'] },
          { label: 'Voucher Register', routerLink: '/app/expenses/voucher-register', perms: ['tasks.read'] },
        ],
      },
      {
        label: 'Utilities',
        icon: 'pi pi-th-large',
        perms: ['tasks.read'],
        items: [
          { label: 'DSC Register', routerLink: '/app/dsc-register', perms: ['tasks.read'] },
          { label: 'Send Reminder(s)', routerLink: '/app/send-reminders', perms: ['tasks.read'] },
          { label: 'Bill Reminder(s)', routerLink: '/app/bill-reminders', perms: ['tasks.read'] },
          { label: 'Leave(s) Register', routerLink: '/app/leave-register', perms: ['tasks.read'] },
          { label: 'Inward / Outward', routerLink: '/app/inward-register', perms: ['tasks.read'] },
          { label: 'Document Repository', routerLink: '/app/document-repository', perms: ['tasks.read'] },
          { label: 'Password Repository', routerLink: '/app/password-repository', perms: ['tasks.read'] },
        ],
      },
      { label: 'Reports', icon: 'pi pi-file', routerLink: '/app/reports', perms: ['tasks.read'] },
      {
        label: 'Import',
        icon: 'pi pi-upload',
        perms: ['setup.admin'],
        items: [
          { label: 'User(s)', routerLink: '/app/import/users', perms: ['setup.admin'] },
          { label: 'Customer(s)', routerLink: '/app/import/customers', perms: ['setup.admin'] },
          { label: 'Customer Group(s)', routerLink: '/app/customers/groups', perms: ['clients.read'] },
          { label: 'Checklist(s)', routerLink: '/app/import/checklists', perms: ['setup.admin'] },
          { label: 'Task(s)', routerLink: '/app/import/tasks', perms: ['setup.admin'] },
          { label: 'Bill(s)', routerLink: '/app/import/bills', perms: ['setup.admin'] },
          { label: 'DSC data', routerLink: '/app/import/dsc-data', perms: ['setup.admin'] },
        ],
      },
      {
        label: 'Setup',
        icon: 'pi pi-cog',
        perms: ['setup.admin'],
        items: [
          { label: 'Departments', routerLink: '/app/setup/departments', perms: ['setup.admin'] },
          { label: 'Roles', routerLink: '/app/setup/roles', perms: ['setup.admin'] },
          { label: 'Work category', routerLink: '/app/setup/work-category', perms: ['setup.admin'] },
          { label: 'Team', routerLink: '/app/setup/team', perms: ['setup.admin'] },
          { label: 'Inward location', routerLink: '/app/setup/inward-location', perms: ['setup.admin'] },
        ],
      },
    ]

    const filter = (arr: any[]): MenuItem[] =>
      arr
        .filter((x) => this.hasAny(x.perms ?? []))
        .map((x) => {
          const next: any = { ...x }
          delete next.perms
          if (next.items) {
            next.items = filter(next.items)
            if (!next.items.length) return null
          }
          return next
        })
        .filter(Boolean)

    return filter(items)
  })

  readonly userMenuItems = computed<MenuItem[]>(() => {
    const isAdmin = this.hasAny(['setup.admin'])
    const items: MenuItem[] = []

    if (isAdmin) {
      items.push({
        label: 'System Config',
        icon: 'pi pi-cog',
        command: () => this.router.navigateByUrl('/app/setup/account-settings'),
      })
      items.push({ label: 'Integration', icon: 'pi pi-cloud', command: () => this.router.navigateByUrl('/app/integration') })
    }

    items.push({ label: "What's New", icon: 'pi pi-bell', command: () => this.router.navigateByUrl('/app/whats-new') })

    if (isAdmin) {
      items.push({ label: 'Refer & Earn', icon: 'pi pi-dollar', command: () => this.router.navigateByUrl('/app/refer-earn') })
    }

    items.push({ separator: true })
    items.push({ label: 'Log out', icon: 'pi pi-sign-out', command: () => this.auth.logout() })

    return items
  })

  onFabAction(route: string) {
    this.fabOpen.set(false)
    this.router.navigateByUrl(route)
  }

  readonly sessionOptions = this.buildSessionOptions()
  session = this.loadSession()

  readonly timerLabel = this.timeTracker.timerLabel

  goQuickSwitch(value: string) {
    if (!value) return
    this.showQuickSwitch = false
    this.quickSwitchQuery = ''
    this.router.navigateByUrl(value)
  }

  onAddDefault() {
    this.router.navigateByUrl('/app/workflow')
  }

  onSessionChange(value: string) {
    this.session = value
    localStorage.setItem('ca_crm.session_year.v1', value)
  }

  goProfile() {
    this.router.navigateByUrl('/app/profile-settings')
  }

  private buildSessionOptions() {
    const today = new Date()
    const year = today.getFullYear()
    const fyStart = today.getMonth() >= 3 ? year : year - 1
    const options = []
    for (let i = -1; i <= 1; i += 1) {
      const s = fyStart + i
      options.push({ label: `${s} - ${s + 1}`, value: `${s}-${s + 1}` })
    }
    return options
  }

  private loadSession() {
    const saved = localStorage.getItem('ca_crm.session_year.v1')
    if (saved) return saved
    const today = new Date()
    const year = today.getFullYear()
    const fyStart = today.getMonth() >= 3 ? year : year - 1
    return `${fyStart}-${fyStart + 1}`
  }
}
