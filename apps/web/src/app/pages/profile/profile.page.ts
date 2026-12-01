import { NgClass, NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { ButtonModule } from 'primeng/button'
import { CheckboxModule } from 'primeng/checkbox'
import { AuthStore } from '../../core/auth/auth.store'

@Component({
  selector: 'app-profile-page',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, FormsModule, ButtonModule, CheckboxModule],
  styles: [`
    .profile-card {
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      overflow: hidden;
    }
    .dark .profile-card {
      background: #1e293b;
      border-color: #334155;
    }

    .tab-btn {
      padding: 0.75rem 1.5rem;
      font-size: 0.875rem;
      font-weight: 600;
      border-bottom: 2px solid transparent;
      transition: all 0.2s;
    }
    .tab-btn.active {
      background: #0f4c75;
      color: white;
      border-bottom-color: #0f4c75;
    }
    .dark .tab-btn.active {
      background: #3282b8;
      border-bottom-color: #3282b8;
    }

    .section-title {
      font-size: 1.125rem;
      font-weight: 600;
      color: #0f4c75;
      margin-bottom: 1.5rem;
      border-bottom: 1px solid #f1f5f9;
      padding-bottom: 0.5rem;
    }
    .dark .section-title {
      color: #3282b8;
      border-color: #334155;
    }

    .detail-row {
      display: grid;
      grid-template-columns: 200px 1fr;
      gap: 1rem;
      padding: 0.5rem 0;
      font-size: 0.875rem;
    }
    .detail-label {
      font-weight: 600;
      color: #1e293b;
      text-align: right;
    }
    .dark .detail-label {
      color: #f1f5f9;
    }
    .detail-value {
      color: #64748b;
    }
    .dark .detail-value {
      color: #94a3b8;
    }

    .stat-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.75rem 1rem;
      border-bottom: 1px solid #f1f5f9;
      font-size: 0.875rem;
      color: #1e293b;
    }
    .dark .stat-row {
      border-color: #334155;
      color: #f1f5f9;
    }
    .stat-row:last-child { border-bottom: 0; }
  `],
  template: `
    <div class="p-6 min-h-screen bg-slate-50 dark:bg-slate-950 font-sans">
      
      <!-- Header -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-3">
           <i class="pi pi-user text-2xl text-slate-700 dark:text-slate-200"></i>
           <h1 class="text-2xl font-bold text-slate-800 dark:text-white">My Profile</h1>
        </div>
        <div class="flex items-center gap-2">
           <p-checkbox [(ngModel)]="isDefault" [binary]="true" inputId="isDefault"></p-checkbox>
           <label for="isDefault" class="text-sm font-medium text-slate-600 dark:text-slate-300 cursor-pointer">Make this page default</label>
        </div>
      </div>

      <div class="grid grid-cols-12 gap-6">
        
        <!-- Left Sidebar: Profile Summary -->
        <div class="col-span-12 lg:col-span-4">
           <div class="profile-card p-6 flex flex-col items-center">
              <!-- Profile Avatar -->
              <div class="relative w-40 h-40 rounded-full border-4 border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                 <span *ngIf="!photoPath()" class="text-5xl font-bold text-slate-400 uppercase">{{ userInitial() }}</span>
                 <img *ngIf="photoPath()" [src]="photoPath()" class="w-full h-full object-cover" />
              </div>

              <!-- Name & Role -->
              <h2 class="text-2xl font-bold text-slate-800 dark:text-white mb-1">{{ userName() }}</h2>
              <span class="text-sm font-medium text-blue-600 dark:text-blue-400 uppercase tracking-widest">{{ userRole() }}</span>

              <!-- Stats List -->
              <div class="w-full mt-8 border border-slate-100 dark:border-slate-800 rounded-lg overflow-hidden bg-slate-50/50 dark:bg-slate-900/20">
                 <div class="stat-row">
                    <span class="font-medium">Customer</span>
                    <span class="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 px-2 py-0.5 rounded-full text-xs font-bold">383</span>
                 </div>
                 <div class="stat-row">
                    <span class="font-medium">Active Tasks</span>
                    <span class="font-bold">0</span>
                 </div>
                 <div class="stat-row">
                    <span class="font-medium">Tasks Completed</span>
                    <span class="font-bold">0</span>
                 </div>
                 <div class="stat-row">
                    <span class="font-medium">Overdue</span>
                    <span class="font-bold">0</span>
                 </div>
                 <div class="stat-row">
                    <span class="font-medium">Task Billed</span>
                    <span class="font-bold">0</span>
                 </div>
              </div>
           </div>
        </div>

        <!-- Right Content: Profile Details -->
        <div class="col-span-12 lg:col-span-8">
           <div class="profile-card min-h-[600px] flex flex-col">
              <!-- Tabs -->
              <div class="flex items-center border-b border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30">
                 <button class="tab-btn" [class.active]="activeTab() === 'profile'" (click)="activeTab.set('profile')">Profile</button>
                 <button class="tab-btn" [class.active]="activeTab() === 'password'" (click)="activeTab.set('password')">Change Password</button>
              </div>

              <!-- Tab Content -->
              <div class="flex-1 p-8" *ngIf="activeTab() === 'profile'">
                 <!-- Personal Details -->
                 <section class="mb-10">
                    <h3 class="section-title">Personal Details</h3>
                    <div class="flex flex-col gap-1">
                       <div class="detail-row">
                          <span class="detail-label">First Name</span>
                          <span class="detail-value">{{ firstName() }}</span>
                       </div>
                       <div class="detail-row">
                          <span class="detail-label">Last Name</span>
                          <span class="detail-value">{{ lastName() }}</span>
                       </div>
                       <div class="detail-row">
                          <span class="detail-label">Email</span>
                          <span class="detail-value">{{ userEmail() }}</span>
                       </div>
                       <div class="detail-row">
                          <span class="detail-label">Organization Email</span>
                          <span class="detail-value">—</span>
                       </div>
                       <div class="detail-row">
                          <span class="detail-label">Contact</span>
                          <span class="detail-value">{{ userPhone() }}</span>
                       </div>
                       <div class="detail-row">
                          <span class="detail-label">Contact 2</span>
                          <span class="detail-value">—</span>
                       </div>
                       <div class="detail-row">
                          <span class="detail-label">Mobile No.</span>
                          <span class="detail-value">{{ userPhone() }}</span>
                       </div>
                    </div>
                 </section>

                 <!-- Communication Details -->
                 <section class="mb-10">
                    <h3 class="section-title">Communication Details</h3>
                    <div class="flex flex-col gap-1">
                       <div class="detail-row">
                          <span class="detail-label">Address</span>
                          <span class="detail-value">{{ userDetails()?.address || '—' }}</span>
                       </div>
                       <div class="detail-row">
                          <span class="detail-label">City</span>
                          <span class="detail-value">{{ userDetails()?.city || '—' }}</span>
                       </div>
                       <div class="detail-row">
                          <span class="detail-label">State</span>
                          <span class="detail-value">{{ userDetails()?.state || '—' }}</span>
                       </div>
                       <div class="detail-row">
                          <span class="detail-label">Pincode</span>
                          <span class="detail-value">{{ userDetails()?.pincode || '—' }}</span>
                       </div>
                    </div>
                 </section>

                 <!-- Social Media -->
                 <section class="mb-6">
                    <h3 class="section-title">Social Media</h3>
                    <div class="flex flex-col gap-1">
                       <div class="detail-row">
                          <span class="detail-label">Facebook</span>
                          <span class="detail-value">{{ userDetails()?.facebook || '—' }}</span>
                       </div>
                       <div class="detail-row">
                          <span class="detail-label">Twitter</span>
                          <span class="detail-value">{{ userDetails()?.twitter || '—' }}</span>
                       </div>
                       <div class="detail-row">
                          <span class="detail-label">LinkedIn</span>
                          <span class="detail-value">{{ userDetails()?.linkedin || '—' }}</span>
                       </div>
                       <div class="detail-row">
                          <span class="detail-label">YouTube</span>
                          <span class="detail-value">{{ userDetails()?.youtube || '—' }}</span>
                       </div>
                    </div>
                 </section>

                 <!-- Edit Button -->
                 <div class="flex justify-end mt-8">
                     <button pButton icon="pi pi-pencil" label="Edit Profile" class="p-button-success p-button-outlined" (click)="router.navigateByUrl('/app/profile-settings/edit')"></button>
                 </div>
              </div>

              <!-- Password Tab -->
              <div class="flex-1 p-8" *ngIf="activeTab() === 'password'">
                 <h3 class="section-title">Change Password</h3>
                 <p class="text-sm text-slate-500 mb-6">Enter your current and new password below to update your security settings.</p>
                 <!-- Simple form for password change could go here -->
                 <div class="max-w-md flex flex-col gap-4">
                    <div class="flex flex-col gap-1">
                       <label class="text-xs font-bold text-slate-500 uppercase">Current Password</label>
                       <input type="password" class="p-2 border rounded border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
                    </div>
                    <div class="flex flex-col gap-1">
                       <label class="text-xs font-bold text-slate-500 uppercase">New Password</label>
                       <input type="password" class="p-2 border rounded border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
                    </div>
                    <div class="flex flex-col gap-1">
                       <label class="text-xs font-bold text-slate-500 uppercase">Confirm New Password</label>
                       <input type="password" class="p-2 border rounded border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
                    </div>
                    <button pButton label="Update Password" class="w-fit mt-2"></button>
                 </div>
              </div>
           </div>
        </div>

      </div>

    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  readonly auth = inject(AuthStore)

  activeTab = signal<'profile' | 'password'>('profile')
  isDefault = signal(false)
  userDetails = signal<any>(null)

  readonly userName = computed(() => this.auth.user()?.name ?? '—')
  readonly userEmail = computed(() => this.auth.user()?.email ?? '—')
  readonly userPhone = computed(() => this.auth.user()?.phone ?? '—')
  readonly userRole = computed(() => this.auth.user()?.designation || 'partner')
  readonly photoPath = computed(() => this.auth.user()?.photoPath)
  
  readonly userInitial = computed(() => {
    const name = this.userName().trim()
    if (!name || name === '—') return 'U'
    return name.slice(0, 1).toUpperCase()
  })

  readonly firstName = computed(() => {
    const parts = this.userName().split(' ')
    return parts[0] || '—'
  })

  readonly lastName = computed(() => {
    const parts = this.userName().split(' ')
    return parts.length > 1 ? parts.slice(1).join(' ') : '—'
  })

  constructor() {
    this.load()
  }

  load() {
    const user = this.auth.user()
    if (!user) return
    this.http.get(`/api/v1/users/${user.userId}`).subscribe(res => this.userDetails.set(res))
  }
}
