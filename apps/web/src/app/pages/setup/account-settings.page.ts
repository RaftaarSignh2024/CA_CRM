import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core'
import { CommonModule } from '@angular/common'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { ButtonModule } from 'primeng/button'
import { InputTextModule } from 'primeng/inputtext'
import { DropdownModule } from 'primeng/dropdown'
import { InputSwitchModule } from 'primeng/inputswitch'
import { CheckboxModule } from 'primeng/checkbox'
import { CalendarModule } from 'primeng/calendar'
import { DialogModule } from 'primeng/dialog'
import { TooltipModule } from 'primeng/tooltip'
import { RadioButtonModule } from 'primeng/radiobutton'

@Component({
  selector: 'app-account-settings',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ButtonModule,
    InputTextModule,
    DropdownModule,
    InputSwitchModule,
    CheckboxModule,
    CalendarModule,
    DialogModule,
    TooltipModule,
    RadioButtonModule
  ],
  styles: [`
    :host {
      --primary: #0f172a;
      --accent: #3b82f6;
      --accent-soft: rgba(59, 130, 246, 0.08);
      --surface: #ffffff;
      --border: rgba(15, 23, 42, 0.08);
    }
    .dark :host {
      --primary: #f1f5f9;
      --accent: #60a5fa;
      --accent-soft: rgba(96, 165, 250, 0.12);
      --surface: #0f172a;
      --border: rgba(241, 245, 249, 0.1);
    }

    .settings-wrapper {
      min-height: 100vh;
      background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
      padding-bottom: 3rem;
    }
    .dark .settings-wrapper {
      background: linear-gradient(135deg, #0b0f19 0%, #020617 100%);
    }

    .glass-panel {
      background: rgba(255, 255, 255, 0.7);
      backdrop-filter: blur(12px);
      border: 1px solid var(--border);
      border-radius: 1.25rem;
      box-shadow: 0 4px 20px -4px rgba(0,0,0,0.05);
    }
    .dark .glass-panel {
      background: rgba(30, 41, 59, 0.4);
    }

    .sidebar-item {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.85rem 1rem;
      margin: 0.25rem 0.75rem;
      border-radius: 0.75rem;
      font-size: 0.82rem;
      font-weight: 500;
      color: #64748b;
      cursor: pointer;
      transition: all 0.24s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .sidebar-item:hover {
      background: var(--accent-soft);
      color: var(--accent);
      transform: translateX(4px);
    }
    .sidebar-item.active {
      background: var(--accent);
      color: white;
      box-shadow: 0 10px 15px -3px rgba(59, 130, 246, 0.25);
    }
    .dark .sidebar-item.active {
      box-shadow: 0 10px 15px -3px rgba(96, 165, 250, 0.2);
    }

    .section-header {
      padding-bottom: 1.5rem;
      margin-bottom: 2rem;
      border-bottom: 1px dashed var(--border);
    }

    .control-label {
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
      border-radius: 0.75rem !important;
      border-color: var(--border) !important;
      padding: 0.6rem 1rem !important;
      font-size: 0.875rem !important;
      background: var(--surface) !important;
      transition: all 0.2s;
    }
    .premium-input:focus {
      border-color: var(--accent) !important;
      box-shadow: 0 0 0 4px var(--accent-soft) !important;
    }

    .quick-setting-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 0.85rem;
      padding: 0.75rem;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      cursor: pointer;
      transition: all 0.2s;
      margin-bottom: 0.75rem;
    }
    .quick-setting-card:hover {
      border-color: var(--accent);
      background: var(--accent-soft);
      transform: translateY(-2px);
    }
    .quick-setting-icon {
      height: 2.25rem;
      width: 2.25rem;
      border-radius: 0.5rem;
      display: grid;
      place-items: center;
      background: #f1f5f9;
      color: #475569;
      font-size: 0.9rem;
    }
    .dark .quick-setting-icon { background: #1e293b; color: #94a3b8; }

    ::ng-deep .p-calendar .p-inputtext {
      border-radius: 0.75rem !important;
      border-color: var(--border) !important;
      padding: 0.6rem 1rem !important;
    }
    
    .grid-form {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 1.5rem;
    }

    .day-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.4rem 0.85rem;
      border-radius: 2rem;
      background: #f1f5f9;
      border: 1px solid transparent;
      cursor: pointer;
      transition: all 0.2s;
    }
    .dark .day-pill { background: #1e293b; }
    .day-pill.selected {
      background: var(--accent-soft);
      border-color: var(--accent);
      color: var(--accent);
    }

    .save-btn {
      background: var(--accent) !important;
      border: none !important;
      padding: 0.75rem 2rem !important;
      border-radius: 0.85rem !important;
      font-weight: 600 !important;
      box-shadow: 0 10px 15px -3px rgba(59, 130, 246, 0.3) !important;
    }
  `],
  template: `
    <div class="settings-wrapper p-6">
      <!-- Premium Header -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div class="flex items-center gap-2 text-blue-500 font-bold text-xs uppercase tracking-widest mb-1">
            <span class="h-1 w-8 bg-blue-500 rounded-full"></span>
            System Configuration
          </div>
          <h1 class="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Account Settings</h1>
        </div>

        <div class="flex items-center gap-3">
          <div class="glass-panel px-4 py-2 flex items-center gap-3">
            <p-checkbox [(ngModel)]="makeDefault" [binary]="true" inputId="makeDefault"></p-checkbox>
            <label for="makeDefault" class="text-xs font-semibold text-slate-500 cursor-pointer">Set as Landing Page</label>
          </div>
          <button pButton icon="pi pi-question-circle" label="Documentation" class="p-button-outlined p-button-secondary p-button-sm rounded-xl" (click)="learnVisible = true"></button>
        </div>
      </div>

      <div class="grid grid-cols-12 gap-8">
        <!-- Sidebar Navigation -->
        <div class="col-span-12 lg:col-span-3">
          <div class="glass-panel py-4 sticky top-6">
            <div class="px-6 mb-4">
              <div class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Configuration Modules</div>
            </div>
            <div *ngFor="let tab of tabs" 
                 class="sidebar-item" 
                 [class.active]="activeTab === tab.id"
                 (click)="activeTab = tab.id">
              <i class="pi" [class]="getTabIcon(tab.id)"></i>
              <span>{{ tab.label }}</span>
            </div>
          </div>
        </div>

        <!-- Main Content Area -->
        <div class="col-span-12 lg:col-span-6">
          <div class="glass-panel p-8 min-h-[600px]">
            <div *ngIf="activeTab === 'basic'" class="animate-fade-in">
              <div class="section-header">
                <h2 class="text-xl font-bold text-slate-800 dark:text-white">Core Operational Hours</h2>
                <p class="text-sm text-slate-500 mt-1">Define the standard working schedule for your organization.</p>
              </div>

              <div class="space-y-8">
                <!-- IP Access & Timezone -->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label class="control-label">IP Restricted Access</label>
                    <div class="flex gap-4 p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-800">
                      <div class="flex items-center gap-2">
                        <p-radioButton name="ipAccess" value="yes" [(ngModel)]="basic.enableIpAccess" inputId="ipYes"></p-radioButton>
                        <label for="ipYes" class="text-sm font-medium">Enabled</label>
                      </div>
                      <div class="flex items-center gap-2">
                        <p-radioButton name="ipAccess" value="no" [(ngModel)]="basic.enableIpAccess" inputId="ipNo"></p-radioButton>
                        <label for="ipNo" class="text-sm font-medium">Disabled</label>
                      </div>
                    </div>
                  </div>
                  <div>
                    <label class="control-label">Organization Timezone</label>
                    <p-dropdown [options]="timezones" [(ngModel)]="basic.timezone" styleClass="w-full premium-input" appendTo="body"></p-dropdown>
                  </div>
                </div>

                <!-- Shift Timings -->
                <div>
                  <label class="control-label mb-3">Organization Shift Timings</label>
                  <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div class="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                      <div class="text-[10px] font-bold text-indigo-500 uppercase mb-2">Shift Start</div>
                      <p-calendar [(ngModel)]="basic.loginTime" [timeOnly]="true" hourFormat="12" styleClass="w-full" appendTo="body"></p-calendar>
                    </div>
                    <div class="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                      <div class="text-[10px] font-bold text-rose-500 uppercase mb-2">Shift End</div>
                      <p-calendar [(ngModel)]="basic.logoutTime" [timeOnly]="true" hourFormat="12" styleClass="w-full" appendTo="body"></p-calendar>
                    </div>
                    <div class="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                      <div class="text-[10px] font-bold text-emerald-500 uppercase mb-2">Total Hours</div>
                      <input pInputText type="text" [(ngModel)]="basic.workingHrs" class="premium-input text-center font-bold" />
                    </div>
                  </div>
                </div>

                <!-- Break Details -->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div class="p-5 bg-blue-50/50 dark:bg-blue-900/10 rounded-2xl border border-blue-100 dark:border-blue-900/20">
                    <div class="flex items-center gap-2 mb-4">
                      <div class="h-8 w-8 rounded-lg bg-blue-500 text-white grid place-items-center"><i class="pi pi-sun"></i></div>
                      <span class="font-bold text-slate-800 dark:text-blue-100">First Half</span>
                    </div>
                    <div class="flex items-center gap-2">
                      <p-calendar [(ngModel)]="basic.firstHalfStart" [timeOnly]="true" hourFormat="12" styleClass="w-full" appendTo="body"></p-calendar>
                      <span class="text-slate-400">to</span>
                      <p-calendar [(ngModel)]="basic.firstHalfEnd" [timeOnly]="true" hourFormat="12" styleClass="w-full" appendTo="body"></p-calendar>
                    </div>
                  </div>
                  <div class="p-5 bg-amber-50/50 dark:bg-amber-900/10 rounded-2xl border border-amber-100 dark:border-amber-900/20">
                    <div class="flex items-center gap-2 mb-4">
                      <div class="h-8 w-8 rounded-lg bg-amber-500 text-white grid place-items-center"><i class="pi pi-coffee"></i></div>
                      <span class="font-bold text-slate-800 dark:text-amber-100">Lunch Break</span>
                    </div>
                    <div class="flex items-center gap-2">
                      <p-calendar [(ngModel)]="basic.lunchStart" [timeOnly]="true" hourFormat="12" styleClass="w-full" appendTo="body"></p-calendar>
                      <span class="text-slate-400">to</span>
                      <p-calendar [(ngModel)]="basic.lunchEnd" [timeOnly]="true" hourFormat="12" styleClass="w-full" appendTo="body"></p-calendar>
                    </div>
                  </div>
                </div>

                <!-- Non Working Days -->
                <div>
                  <label class="control-label mb-3">Non-Working Days (Weekends)</label>
                  <div class="flex flex-wrap gap-2">
                    <div *ngFor="let day of days" 
                         class="day-pill" 
                         [class.selected]="basic.nonWorkingDays.includes(day)"
                         (click)="toggleDay(day)">
                      <i class="pi" [class]="basic.nonWorkingDays.includes(day) ? 'pi-check-circle' : 'pi-circle'"></i>
                      {{ day }}
                    </div>
                  </div>
                </div>

                <!-- SAC/HSN -->
                <div>
                  <label class="control-label">Default SAC/HSN Codes</label>
                  <div class="relative">
                    <i class="pi pi-tags absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                    <input pInputText type="text" [(ngModel)]="basic.hsnCode" class="premium-input pl-11" placeholder="e.g. 9982, 9961" />
                  </div>
                </div>

                <!-- Save Action -->
                <div class="pt-6 flex justify-end">
                  <button pButton label="Save Changes" icon="pi pi-check" class="save-btn"></button>
                </div>
              </div>
            </div>

            <div *ngIf="activeTab !== 'basic'" class="flex flex-col items-center justify-center py-32 text-center">
               <div class="h-20 w-20 rounded-full bg-slate-50 dark:bg-slate-900 grid place-items-center mb-6">
                 <i class="pi pi-cog text-4xl text-slate-200 dark:text-slate-700 animate-spin-slow"></i>
               </div>
               <h3 class="text-lg font-bold text-slate-800 dark:text-white">Module Under Development</h3>
               <p class="text-sm text-slate-500 max-w-xs mt-2">Configuration for <strong>{{ getActiveTabLabel() }}</strong> is being refined for your experience.</p>
               <button pButton label="Back to Basic" class="p-button-text p-button-sm mt-4" (click)="activeTab = 'basic'"></button>
            </div>
          </div>
        </div>

        <!-- Right Side: Advanced Settings Panel -->
        <div class="col-span-12 lg:col-span-3">
          <div class="space-y-6">
            <div class="glass-panel p-6">
              <div class="flex items-center justify-between mb-6">
                <h3 class="font-bold text-slate-800 dark:text-white">Quick Access</h3>
                <span class="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              </div>
              
              <div class="space-y-1">
                <div *ngFor="let other of otherSettings; let i = index" class="quick-setting-card">
                  <div class="quick-setting-icon">
                    <i class="pi" [class]="getOtherIcon(i)"></i>
                  </div>
                  <div class="flex-1">
                    <div class="text-[13px] font-bold text-slate-700 dark:text-slate-200">{{ other }}</div>
                    <div class="text-[10px] text-slate-400">Configure parameters</div>
                  </div>
                  <i class="pi pi-angle-right text-slate-300 text-xs"></i>
                </div>
              </div>
              
              <button pButton label="Add Custom Field" icon="pi pi-plus" class="w-full p-button-outlined p-button-sm rounded-xl mt-6"></button>
            </div>

            <!-- Pro Tip Card -->
            <div class="bg-indigo-600 rounded-3xl p-6 text-white shadow-xl shadow-indigo-500/20 relative overflow-hidden">
               <div class="absolute -right-4 -bottom-4 opacity-10 transform rotate-12">
                 <i class="pi pi-bolt text-9xl"></i>
               </div>
               <div class="relative z-10">
                 <div class="text-xs font-bold uppercase tracking-widest opacity-80 mb-2">Pro Tip</div>
                 <p class="text-sm font-medium leading-relaxed">
                   Set your "Non-Working Days" accurately to automate leave balance deductions.
                 </p>
                 <button class="mt-4 text-xs font-bold underline">Learn More</button>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <!-- Learn Dialog -->
    <p-dialog [(visible)]="learnVisible" [modal]="true" header="Help & Documentation" [style]="{width: '50vw'}">
      <div class="p-4">
        <h3 class="font-bold mb-2">Account Settings Overview</h3>
        <p class="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Configure your firm's global operational parameters here. These settings affect all users and modules.
          Make sure to set accurate working hours and time zones to ensure proper time tracking and reporting.
        </p>
      </div>
    </p-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountSettingsPageComponent {
  readonly router = inject(Router)
  
  makeDefault = false
  learnVisible = false
  activeTab = 'basic'

  tabs = [
    { id: 'basic', label: 'Basic Settings' },
    { id: 'task', label: 'Task Settings' },
    { id: 'notification', label: 'Notification Settings' },
    { id: 'working_hrs', label: 'Users working hrs config' },
    { id: 'leave', label: 'Leave Settings' },
    { id: 'sms', label: 'SMS Config' },
    { id: 'user_group', label: 'User Group Settings' },
    { id: 'daysheet', label: 'Daysheet Settings' },
    { id: 'billing', label: 'Billing Settings' },
  ]

  basic = {
    enableIpAccess: 'no',
    loginTime: new Date(2024, 0, 1, 9, 0),
    logoutTime: new Date(2024, 0, 1, 18, 0),
    workingHrs: '9.00',
    firstHalfStart: new Date(2024, 0, 1, 9, 0),
    firstHalfEnd: new Date(2024, 0, 1, 13, 0),
    lunchStart: new Date(2024, 0, 1, 13, 0),
    lunchEnd: new Date(2024, 0, 1, 14, 0),
    secondHalfStart: new Date(2024, 0, 1, 14, 0),
    secondHalfEnd: new Date(2024, 0, 1, 18, 0),
    nonWorkingDays: ['Friday'],
    hsnCode: '9982,9961',
    timezone: 'Asia/Kolkata',
    attendanceRequired: []
  }

  days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  
  timezones = [
    { label: 'Asia/Kolkata', value: 'Asia/Kolkata' },
    { label: 'UTC', value: 'UTC' },
    { label: 'America/New_York', value: 'America/New_York' }
  ]

  roles = [
    'partner',
    'account manager',
    'Account Executive',
    'Sr. Account Executive',
    'Account Officer',
    'Sr. Account Officer',
    'HR',
    'Executive - Operation'
  ]

  otherSettings = [
    'Task Status',
    'Non Billable Task',
    'Carry Forward Task(s)',
    'Access Matrix',
    'Task Priority',
    'Customer Mobile App Config.',
    'Custom Field',
    'FY Setup'
  ]

  getActiveTabLabel() {
    return this.tabs.find((t) => t.id === this.activeTab)?.label
  }

  getTabIcon(id: string) {
    const icons: Record<string, string> = {
      basic: 'pi-home',
      task: 'pi-list',
      notification: 'pi-bell',
      working_hrs: 'pi-clock',
      leave: 'pi-calendar-minus',
      sms: 'pi-comment',
      user_group: 'pi-users',
      daysheet: 'pi-file-edit',
      billing: 'pi-wallet',
    }
    return icons[id] || 'pi-circle'
  }

  getOtherIcon(index: number) {
    const icons = ['pi-info-circle', 'pi-ban', 'pi-forward', 'pi-key', 'pi-flag', 'pi-mobile', 'pi-plus-circle', 'pi-calendar-plus']
    return icons[index % icons.length]
  }

  toggleDay(day: string) {
    if (this.basic.nonWorkingDays.includes(day)) {
      this.basic.nonWorkingDays = this.basic.nonWorkingDays.filter((d) => d !== day)
    } else {
      this.basic.nonWorkingDays = [...this.basic.nonWorkingDays, day]
    }
  }
}
