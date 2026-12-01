import { Component, ChangeDetectionStrategy, signal, computed, inject, DestroyRef } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { NgIf, NgFor, NgClass } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { DialogModule } from 'primeng/dialog'
import { ButtonModule } from 'primeng/button'

type UserPick = { id: string; name: string }

@Component({
  selector: 'app-team-page',
  standalone: true,
  imports: [FormsModule, NgIf, NgFor, NgClass, DialogModule, ButtonModule],
  styles: [`
    .page-hdr { display:flex; align-items:center; justify-content:space-between; margin-bottom:1.5rem; }
    .page-title { font-size:1.4rem; font-weight:700; color:#1e293b; display:flex; align-items:center; gap:0.5rem; }
    
    .default-chk { display:flex; align-items:center; gap:0.4rem; font-size:0.75rem; color:#64748b; cursor:pointer; }
    
    .main-grid { display:grid; grid-template-columns:1fr 1fr; gap:2.5rem; align-items:flex-start; }
    
    .sec-title { font-size:1.1rem; font-weight:600; color:#475569; display:flex; align-items:center; gap:0.4rem; padding-bottom:0.5rem; border-bottom:1px solid #94a3b8; margin-bottom:1.5rem; }
    
    .about-txt { font-size:0.85rem; color:#475569; line-height:1.6; margin-bottom:2rem; }
    
    .btn-row { display:flex; gap:1rem; }
    
    .btn-create { padding:0 1.2rem; height:2.2rem; border-radius:0.4rem; background:white; border:1px solid #16a34a; color:#16a34a; font-size:0.85rem; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:0.4rem; transition:all 0.2s; }
    .btn-create:hover { background:#f0fdf4; }
    
    .btn-home { padding:0 1.2rem; height:2.2rem; border-radius:0.4rem; background:white; border:1px solid #f59e0b; color:#f59e0b; font-size:0.85rem; font-weight:600; cursor:pointer; display:flex; align-items:center; transition:all 0.2s; }
    .btn-home:hover { background:#fffbeb; }

    .tbl-ctrls { display:flex; align-items:center; justify-content:space-between; font-size:0.8rem; color:#475569; margin-bottom:1rem; }
    .entries-sel select { border:1px solid #cbd5e1; border-radius:0.3rem; padding:0.2rem 0.4rem; outline:none; }
    .search-inp { border:1px solid #cbd5e1; border-radius:0.3rem; padding:0.3rem 0.6rem; width:180px; outline:none; }
    
    .empty-box { border:1px solid #e2e8f0; padding:1.5rem; text-align:center; color:#64748b; font-size:0.8rem; background:white; margin-bottom:1rem; }
    
    .pag-bar { display:flex; align-items:center; justify-content:space-between; font-size:0.78rem; color:#64748b; }
    .pag-btns { display:flex; gap:0.2rem; }
    .pag-btn { padding:0.35rem 0.8rem; border:1px solid #e2e8f0; background:white; color:#64748b; font-size:0.75rem; cursor:pointer; }
    .pag-btn:first-child { border-radius:0.3rem 0 0 0.3rem; }
    .pag-btn:last-child { border-radius:0 0.3rem 0.3rem 0; }
    .pag-btn:disabled { opacity:0.5; cursor:not-allowed; }

    /* Create Form Styles */
    .create-hdr { font-size:1rem; color:#475569; margin-bottom:1.5rem; border-bottom:1px solid #e2e8f0; padding-bottom:0.75rem; }
    .steps-bar { display:grid; grid-template-columns:repeat(4, 1fr); gap:0.5rem; margin-bottom:1.5rem; }
    .step-box { background:#fff; border:1px solid #cbd5e1; padding:0.6rem; color:#64748b; font-size:0.85rem; font-weight:600; display:flex; align-items:center; }
    .step-box.active { background:#475569; color:white; border-color:#475569; }
    
    .form-box { border:1px solid #cbd5e1; border-radius:0.4rem; background:white; overflow:hidden; }
    .form-hdr { background:#e2e8f0; padding:0.6rem 1rem; font-size:0.9rem; font-weight:700; color:#334155; }
    .form-body { padding:1.5rem; }
    .form-row { display:grid; grid-template-columns:140px 1fr; align-items:center; margin-bottom:1.2rem; }
    .form-lbl { text-align:right; padding-right:1rem; font-size:0.85rem; font-weight:600; color:#475569; }
    .req { color:#ef4444; margin-left:2px; }
    .form-inp { width:100%; max-width:400px; border:1px solid #cbd5e1; border-radius:0.3rem; padding:0.4rem 0.6rem; font-size:0.85rem; outline:none; }
    .form-inp:focus { border-color:#0ea5e9; box-shadow:0 0 0 2px rgba(14,165,233,0.1); }
    
    .photo-info { font-size:0.7rem; color:#94a3b8; margin-top:0.4rem; line-height:1.4; }

    .form-footer { background:#f8fafc; border-top:1px solid #cbd5e1; padding:0.75rem 1rem; display:flex; justify-content:center; gap:0.5rem; }
    .btn-f-prev { padding:0.4rem 1.2rem; border-radius:0.3rem; background:#cbd5e1; border:0; color:#475569; font-weight:700; font-size:0.85rem; cursor:pointer; }
    .btn-f-next { padding:0.4rem 1.2rem; border-radius:0.3rem; background:#334155; border:0; color:white; font-weight:700; font-size:0.85rem; cursor:pointer; }
    .btn-f-finish { padding:0.4rem 1.2rem; border-radius:0.3rem; background:#334155; border:0; color:white; font-weight:700; font-size:0.85rem; cursor:pointer; }
  `],
  template: `
    <!-- Header -->
    <div class="page-hdr" style="align-items:flex-start">
      <div style="padding-top:0.4rem">
        <div style="font-size:0.75rem;color:#0ea5e9;margin-bottom:0.2rem">
          Manage <span style="color:#64748b">» Team</span>
        </div>
        <div class="page-title">
          <span class="pi pi-user" style="color:#1e3a8a;font-size:1.2rem"></span> Manage Team
        </div>
      </div>
      <div style="display:flex; align-items:center; gap:0.5rem; padding-top:0.4rem">
        <label class="default-chk">
          <input type="checkbox" [(ngModel)]="makeDefault" /> Make this page default
        </label>
      </div>
    </div>

    <div class="main-grid">
      <!-- Left side (About or Form) -->
      <div>
        <ng-container *ngIf="!showCreate()">
          <div class="sec-title">
            About <span class="pi pi-info-circle" style="font-size:0.9rem; color:#38bdf8"></span>
          </div>
          <div class="about-txt">
            ERPCA helps you and your colleagues communicate and stay on task, so to maximize productivity you can create your teams here.
          </div>
          <div class="btn-row">
            <button class="btn-create" type="button" (click)="showCreate.set(true)">
              <span class="pi pi-plus-circle"></span> Create New Team
            </button>
            <button class="btn-home" type="button" (click)="router.navigateByUrl('/app/dashboard')">
              Return To Home
            </button>
          </div>
        </ng-container>

        <ng-container *ngIf="showCreate()">
          <div class="create-hdr">Create New Team Member</div>
          
          <div class="steps-bar">
            <div class="step-box" [class.active]="step() === 1">Step 1</div>
            <div class="step-box" [class.active]="step() === 2">Step 2</div>
            <div class="step-box" [class.active]="step() === 3">Step 3</div>
            <div class="step-box" [class.active]="step() === 4">Step 4</div>
          </div>

          <div class="form-box">
            <div class="form-hdr">
              <span *ngIf="step() === 1">Step 1: Team Basics</span>
              <span *ngIf="step() === 2">Step 2: Leadership</span>
              <span *ngIf="step() === 3">Step 3: Identity</span>
              <span *ngIf="step() === 4">Step 4: Review & Finish</span>
            </div>
            
            <div class="form-body">
              <!-- Step 1: Basics -->
              <div *ngIf="step() === 1">
                <div class="form-row">
                  <div class="form-lbl">Team Title<span class="req">*</span></div>
                  <input class="form-inp" [(ngModel)]="teamTitle" placeholder="Enter team name" />
                </div>
                <div class="form-row">
                  <div class="form-lbl">Team Owner<span class="req">*</span></div>
                  <select class="form-inp" [(ngModel)]="teamOwnerId">
                    <option value="">Choose</option>
                    <option *ngFor="let u of userOptions()" [value]="u.id">{{ u.name }}</option>
                  </select>
                </div>
              </div>

              <!-- Step 2: Leadership -->
              <div *ngIf="step() === 2">
                <div class="form-row">
                  <div class="form-lbl">Team Manager<span class="req">*</span></div>
                  <select class="form-inp" [(ngModel)]="teamManagerId">
                    <option value="">Choose</option>
                    <option *ngFor="let u of userOptions()" [value]="u.id">{{ u.name }}</option>
                  </select>
                </div>
                <div class="form-row">
                  <div class="form-lbl">Team Leader<span class="req">*</span></div>
                  <select class="form-inp" [(ngModel)]="teamLeaderId">
                    <option value="">Choose</option>
                    <option *ngFor="let u of userOptions()" [value]="u.id">{{ u.name }}</option>
                  </select>
                </div>
              </div>

              <!-- Step 3: Identity -->
              <div *ngIf="step() === 3">
                <div class="form-row" style="align-items:flex-start">
                  <div class="form-lbl" style="padding-top:0.4rem">Photo</div>
                  <div>
                    <input type="file" style="font-size:0.8rem" (change)="onPhotoChange($event)" />
                    <div class="photo-info">Only .jpg,.png files are allowed upto 10MB.</div>
                    <div *ngIf="photo" class="mt-2 text-xs text-emerald-600 font-semibold italic">✓ File selected: {{ photo.name }}</div>
                  </div>
                </div>
              </div>

              <!-- Step 4: Review -->
              <div *ngIf="step() === 4">
                <div class="bg-slate-50 border border-slate-200 rounded p-4 space-y-3">
                  <div class="flex justify-between border-b pb-2"><span class="font-bold text-slate-500 uppercase text-[10px]">Team Name</span> <span class="font-semibold">{{ teamTitle }}</span></div>
                  <div class="flex justify-between border-b pb-2"><span class="font-bold text-slate-500 uppercase text-[10px]">Owner</span> <span class="font-semibold">{{ getUserName(teamOwnerId) }}</span></div>
                  <div class="flex justify-between border-b pb-2"><span class="font-bold text-slate-500 uppercase text-[10px]">Manager</span> <span class="font-semibold">{{ getUserName(teamManagerId) }}</span></div>
                  <div class="flex justify-between pb-1"><span class="font-bold text-slate-500 uppercase text-[10px]">Leader</span> <span class="font-semibold">{{ getUserName(teamLeaderId) }}</span></div>
                </div>
              </div>

              <div *ngIf="stepError" class="mt-4 text-xs text-red-600 font-bold text-center">⚠ {{ stepError }}</div>
            </div>

            <div class="form-footer">
              <button class="btn-f-prev" type="button" [disabled]="step() === 1" (click)="prevStep()">Previous</button>
              <button *ngIf="step() < 4" class="btn-f-next" type="button" (click)="nextStep()">Next</button>
              <button *ngIf="step() === 4" class="btn-f-finish" type="button" (click)="saveTeam()">Finish</button>
            </div>
          </div>
          
          <div class="mt-4">
             <button class="btn-home" type="button" (click)="showCreate.set(false)">← Back to List</button>
          </div>
        </ng-container>
      </div>

      <!-- Right side (Available Team) -->
      <div>
        <div class="sec-title">Available Team</div>
        
        <div class="tbl-ctrls">
          <div class="entries-sel">
            Show
            <select [(ngModel)]="pageSize">
              <option *ngFor="let n of [10,25,50,100]" [value]="n">{{ n }}</option>
            </select>
            entries
          </div>
          <div>
            Search: <input class="search-inp" [(ngModel)]="searchQ" />
          </div>
        </div>
        
        <div *ngIf="visibleRows().length === 0" class="empty-box">
          No Records Found !!
        </div>

        <div *ngIf="visibleRows().length > 0" style="border:1px solid #e2e8f0; border-radius:0.3rem; overflow:hidden; margin-bottom:1rem;">
          <table style="width:100%; border-collapse:collapse; font-size:0.8rem; text-align:left;">
            <thead>
              <tr style="background:#f8fafc; border-bottom:1px solid #e2e8f0; color:#475569;">
                <th style="padding:0.75rem 1rem;">#</th>
                <th style="padding:0.75rem 1rem;">Team Name</th>
                <th style="padding:0.75rem 1rem;">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let row of visibleRows(); let i = index" style="border-bottom:1px solid #f1f5f9;">
                <td style="padding:0.75rem 1rem; color:#64748b;">{{ (page-1)*pageSize + i + 1 }}</td>
                <td style="padding:0.75rem 1rem; color:#1e293b; font-weight:600;">{{ row.name }}</td>
                <td style="padding:0.75rem 1rem;">
                  <span style="font-size:0.7rem; font-weight:700; padding:0.2rem 0.5rem; border-radius:1rem; background:#dcfce7; color:#166534;" *ngIf="row.isActive">ACTIVE</span>
                  <span style="font-size:0.7rem; font-weight:700; padding:0.2rem 0.5rem; border-radius:1rem; background:#fee2e2; color:#991b1b;" *ngIf="!row.isActive">INACTIVE</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        
        <div class="pag-bar">
          <div>Showing {{ showingFrom() }} to {{ showingTo() }} of {{ filteredRows().length }} entries</div>
          <div class="pag-btns">
            <button class="pag-btn" [disabled]="page===1" (click)="page=page-1">← Previous</button>
            <button class="pag-btn" [disabled]="showingTo() >= filteredRows().length" (click)="page=page+1">Next →</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Success Dialog -->
    <p-dialog [(visible)]="showSuccess" [modal]="true" [closable]="false" [style]="{width: '350px'}" styleClass="success-dialog">
       <div class="flex flex-col items-center text-center p-6">
          <div class="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-4 animate-bounce">
             <span class="pi pi-check text-emerald-600 text-3xl font-bold"></span>
          </div>
          <h2 class="text-xl font-bold text-slate-800 mb-2">Great Success!</h2>
          <p class="text-slate-600 text-sm mb-6">{{ successMsg() }}</p>
          <button pButton label="Done" class="p-button-success w-full font-bold" (click)="closeSuccess()"></button>
       </div>
    </p-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TeamPageComponent {
  private readonly http = inject(HttpClient)
  private readonly destroyRef = inject(DestroyRef)
  
  makeDefault = false
  pageSize = 50
  searchQ = ''
  page = 1
  
  // View Toggle
  readonly showCreate = signal(false)
  readonly step = signal(1)
  
    // Success Popup
    readonly showSuccess = signal(false)
    readonly successMsg = signal('')

    // Form State
  teamTitle = ''
  teamOwnerId = ''
  teamManagerId = ''
  teamLeaderId = ''
  photo: File | null = null

  readonly items = signal<any[]>([])
  readonly userOptions = signal<UserPick[]>([])
  stepError = ''
  
  readonly filteredRows = computed(() => {
    const q = this.searchQ.toLowerCase()
    let rows = this.items()
    if (q) {
      rows = rows.filter(r => r.name?.toLowerCase().includes(q))
    }
    return rows
  })

  readonly visibleRows = computed(() => {
    const start = (this.page - 1) * this.pageSize
    return this.filteredRows().slice(start, start + this.pageSize)
  })

  showingFrom() { return this.filteredRows().length === 0 ? 0 : (this.page - 1) * this.pageSize + 1 }
  showingTo() { return Math.min(this.page * this.pageSize, this.filteredRows().length) }
  
  constructor(public router: Router) {
    this.fetchData()
    this.fetchUsers()
  }

  getUserName(id: string) {
    return this.userOptions().find(u => u.id === id)?.name || '—'
  }
  
  fetchData() {
    this.http.get<{items:any[]}>('/api/v1/setup/teams', { params: { pageSize: '100' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.items.set(res.items || []),
        error: () => this.items.set([])
      })
  }

  fetchUsers() {
    this.http.get<{ items: UserPick[] }>('/api/v1/users/pick', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.userOptions.set(res.items || []))
  }

  prevStep() {
    this.stepError = ''
    if (this.step() > 1) this.step.set(this.step() - 1)
  }

  nextStep() {
    this.stepError = ''
    const s = this.step()
    
    if (s === 1) {
      if (!this.teamTitle.trim()) { this.stepError = 'Team Title is required'; return }
      if (!this.teamOwnerId) { this.stepError = 'Team Owner is required'; return }
    }
    
    if (s === 2) {
      if (!this.teamManagerId) { this.stepError = 'Team Manager is required'; return }
      if (!this.teamLeaderId) { this.stepError = 'Team Leader is required'; return }
    }

    if (s < 4) this.step.set(s + 1)
  }

  onPhotoChange(event: any) {
    const file = event.target.files[0]
    if (file) this.photo = file
  }

  saveTeam() {
    this.stepError = ''
    // Final check
    if (!this.teamTitle || !this.teamOwnerId || !this.teamManagerId || !this.teamLeaderId) {
      this.stepError = 'Missing required information. Please go back and check.'
      return
    }
    
    // Demonstration success
    this.successMsg.set('Team created successfully!')
    this.showSuccess.set(true)
    this.resetForm()
    this.showCreate.set(false)
    this.fetchData()
  }

  closeSuccess() {
    this.showSuccess.set(false)
  }

  private resetForm() {
    this.teamTitle = ''
    this.teamOwnerId = ''
    this.teamManagerId = ''
    this.teamLeaderId = ''
    this.photo = null
    this.step.set(1)
    this.stepError = ''
  }
}
