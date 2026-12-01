import { NgClass, NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { InputTextModule } from 'primeng/inputtext'
import { AuthStore } from '../../core/auth/auth.store'

@Component({
  selector: 'app-profile-edit-page',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, FormsModule, ButtonModule, InputTextModule],
  styles: [`
    .edit-card {
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      overflow: hidden;
    }
    .dark .edit-card {
      background: #1e293b;
      border-color: #334155;
    }

    .form-section {
      margin-bottom: 2rem;
    }
    .section-title {
      font-size: 1rem;
      font-weight: 700;
      color: #0f4c75;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 1.5rem;
      padding-bottom: 0.5rem;
      border-bottom: 1px solid #f1f5f9;
    }
    .dark .section-title {
      color: #3282b8;
      border-color: #334155;
    }

    .field-group {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }
    .field-label {
      font-size: 0.75rem;
      font-weight: 600;
      color: #64748b;
    }
  `],
  template: `
    <div class="p-6 min-h-screen bg-slate-50 dark:bg-slate-950 font-sans">
      
      <!-- Header -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-3">
           <i class="pi pi-user-edit text-2xl text-slate-700 dark:text-slate-200"></i>
           <h1 class="text-2xl font-bold text-slate-800 dark:text-white">Edit Profile</h1>
        </div>
        <button pButton type="button" class="p-button-text p-button-sm" icon="pi pi-arrow-left" label="Back to Profile" (click)="router.navigateByUrl('/app/profile-settings')"></button>
      </div>

      <div class="max-w-4xl mx-auto">
         <div class="edit-card p-8 shadow-sm">
            
            <!-- Personal Details -->
            <section class="form-section">
               <h3 class="section-title">Personal Details</h3>
               <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div class="field-group">
                     <label class="field-label">Full Name</label>
                     <input pInputText [(ngModel)]="form.name" placeholder="Full Name" />
                  </div>
                  <div class="field-group">
                     <label class="field-label">Email (Read-only)</label>
                     <input pInputText [(ngModel)]="form.email" [disabled]="true" class="bg-slate-50 opacity-70" />
                  </div>
                  <div class="field-group">
                     <label class="field-label">Organization Email</label>
                     <input pInputText [(ngModel)]="form.orgEmail" placeholder="Organization Email" />
                  </div>
                  <div class="field-group">
                     <label class="field-label">Contact No.</label>
                     <input pInputText [(ngModel)]="form.phone" placeholder="Contact No." maxlength="10" (keypress)="validatePhone($event)" />
                  </div>
                  <div class="field-group">
                     <label class="field-label">Designation</label>
                     <input pInputText [(ngModel)]="form.designation" placeholder="Designation" />
                  </div>
               </div>
            </section>

            <!-- Communication Details -->
            <section class="form-section">
               <h3 class="section-title">Communication Details</h3>
               <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div class="field-group md:col-span-2">
                     <label class="field-label">Address</label>
                     <input pInputText [(ngModel)]="form.address" placeholder="Residential Address" />
                  </div>
                  <div class="field-group">
                     <label class="field-label">City</label>
                     <input pInputText [(ngModel)]="form.city" placeholder="City" />
                  </div>
                  <div class="field-group">
                     <label class="field-label">State</label>
                     <input pInputText [(ngModel)]="form.state" placeholder="State" />
                  </div>
                  <div class="field-group">
                     <label class="field-label">Pincode</label>
                     <input pInputText [(ngModel)]="form.pincode" placeholder="Pincode" />
                  </div>
               </div>
            </section>

            <!-- Social Media -->
            <section class="form-section">
               <h3 class="section-title">Social Media</h3>
               <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div class="field-group">
                     <label class="field-label">Facebook</label>
                     <div class="p-inputgroup">
                        <span class="p-inputgroup-addon"><i class="pi pi-facebook"></i></span>
                        <input pInputText [(ngModel)]="form.facebook" placeholder="Facebook Profile URL" />
                     </div>
                  </div>
                  <div class="field-group">
                     <label class="field-label">Twitter</label>
                     <div class="p-inputgroup">
                        <span class="p-inputgroup-addon"><i class="pi pi-twitter"></i></span>
                        <input pInputText [(ngModel)]="form.twitter" placeholder="Twitter Profile URL" />
                     </div>
                  </div>
                  <div class="field-group">
                     <label class="field-label">LinkedIn</label>
                     <div class="p-inputgroup">
                        <span class="p-inputgroup-addon"><i class="pi pi-linkedin"></i></span>
                        <input pInputText [(ngModel)]="form.linkedin" placeholder="LinkedIn Profile URL" />
                     </div>
                  </div>
                  <div class="field-group">
                     <label class="field-label">YouTube</label>
                     <div class="p-inputgroup">
                        <span class="p-inputgroup-addon"><i class="pi pi-youtube"></i></span>
                        <input pInputText [(ngModel)]="form.youtube" placeholder="YouTube Channel URL" />
                     </div>
                  </div>
               </div>
            </section>

            <!-- Actions -->
            <div class="mt-10 pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
               <div *ngIf="error()" class="mr-auto text-sm text-rose-600 font-medium">{{ error() }}</div>
               <div *ngIf="saved()" class="mr-auto text-sm text-emerald-600 font-medium flex items-center gap-2">
                  <i class="pi pi-check-circle"></i> Profile updated successfully
               </div>
               
               <button pButton type="button" class="p-button-text p-button-secondary" label="Cancel" (click)="router.navigateByUrl('/app/profile-settings')" [disabled]="loading()"></button>
               <button pButton type="button" class="p-button-success px-8" label="Save Changes" icon="pi pi-save" (click)="save()" [loading]="loading()"></button>
            </div>

         </div>
      </div>

    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileEditPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  readonly auth = inject(AuthStore)
  private readonly destroyRef = inject(DestroyRef)

  readonly loading = signal(false)
  readonly saved = signal(false)
  readonly error = signal<string | null>(null)

  form = {
    name: '',
    email: '',
    orgEmail: '',
    phone: '',
    designation: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    facebook: '',
    twitter: '',
    linkedin: '',
    youtube: '',
  }

  constructor() {
    this.load()
  }

  load() {
    const user = this.auth.user()
    if (!user) return

    this.loading.set(true)
    this.http.get<any>(`/api/v1/users/${user.userId}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.form = {
            name: res.name || '',
            email: res.email || '',
            orgEmail: res.orgEmail || '',
            phone: res.phone || '',
            designation: res.designation || '',
            address: res.address || '',
            city: res.city || '',
            state: res.state || '',
            pincode: res.pincode || '',
            facebook: res.facebook || '',
            twitter: res.twitter || '',
            linkedin: res.linkedin || '',
            youtube: res.youtube || '',
          }
          this.loading.set(false)
        },
        error: () => this.loading.set(false)
      })
  }

  save() {
    const user = this.auth.user()
    if (!user) return

    this.loading.set(true)
    this.error.set(null)
    this.saved.set(false)

    this.http.patch(`/api/v1/users/${user.userId}`, this.form)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: any) => {
          this.auth.updateUser({
             name: res.name,
             phone: res.phone,
             designation: res.designation,
          })
          this.saved.set(true)
          this.loading.set(false)
          setTimeout(() => this.router.navigateByUrl('/app/profile-settings'), 1500)
        },
        error: (err) => {
          this.error.set(err.error?.message || 'Failed to save profile')
          this.loading.set(false)
        }
      })
  }

  validatePhone(event: KeyboardEvent) {
    const charCode = event.which ? event.which : event.keyCode
    if (charCode > 31 && (charCode < 48 || charCode > 57)) {
      event.preventDefault()
    }
  }
}
