import { DatePipe, NgClass, NgFor, NgIf, DecimalPipe } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DialogModule } from 'primeng/dialog'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { TabViewModule } from 'primeng/tabview'
import { TagModule } from 'primeng/tag'
import { CustomerLearnDialogComponent } from './customer-learn-dialog.component'

type ClientRow = {
  id: string
  legalName: string
  tradeName?: string | null
  pan?: string | null
  gstin?: string | null
  status: string
}

type ClientDetail = {
  id: string
  legalName: string
  tradeName?: string | null
  pan?: string | null
  gstin?: string | null
  cin?: string | null
  status: string
  priority?: string | null
  industry?: string | null
  createdAt: string
  updatedAt: string
  group?: { id: string; name: string } | null
  contacts: Array<{ id: string; name: string; email?: string | null; phone?: string | null; role?: string | null }>
  tags: Array<{ tag: { id: string; name: string } }>
}

@Component({
  selector: 'app-customers-page',
  standalone: true,
  imports: [
    NgIf,
    NgFor,
    NgClass,
    DatePipe,
    DecimalPipe,
    FormsModule,
    ButtonModule,
    DialogModule,
    DropdownModule,
    InputTextModule,
    TabViewModule,
    TagModule,
    CustomerLearnDialogComponent,
  ],
  styles: [`
    .customer-container {
      background: #f8fafc;
      min-height: calc(100vh - 64px);
    }
    .dark .customer-container {
      background: #0f172a;
    }

    .glass-card {
      background: rgba(255, 255, 255, 0.8);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(226, 232, 240, 0.8);
      border-radius: 12px;
      box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.05);
    }
    .dark .glass-card {
      background: rgba(30, 41, 59, 0.5);
      border-color: rgba(51, 65, 85, 0.5);
    }

    .index-sidebar {
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 1rem 0.5rem;
    }
    .dark .index-sidebar {
      background: #1e293b;
      border-color: #334155;
    }

    .index-btn {
      width: 100%;
      height: 28px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 700;
      color: #64748b;
      border-radius: 6px;
      transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      cursor: pointer;
    }
    .index-btn:hover {
      background: #f1f5f9;
      color: #0f172a;
    }
    .index-btn.active {
      background: #0f4c75;
      color: white;
      box-shadow: 0 4px 12px rgba(15, 76, 117, 0.2);
    }
    .dark .index-btn:hover { background: #334155; color: white; }
    .dark .index-btn.active { background: #3282b8; box-shadow: 0 4px 12px rgba(50, 130, 184, 0.3); }

    .directory-list {
      height: calc(100vh - 280px);
      overflow-y: auto;
      scrollbar-width: thin;
    }
    
    .customer-item {
      position: relative;
      padding: 1rem 1.25rem;
      border-bottom: 1px solid #f1f5f9;
      transition: all 0.2s ease;
    }
    .customer-item:hover {
      background: #f8fafc;
    }
    .customer-item.active {
      background: #f0f9ff;
    }
    .customer-item.active::after {
      content: '';
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 4px;
      background: #3b82f6;
    }
    .dark .customer-item { border-color: #1e293b; }
    .dark .customer-item:hover { background: #1e293b; }
    .dark .customer-item.active { background: #1e293b; }

    .detail-section-title {
      font-size: 0.7rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #64748b;
      margin-bottom: 0.5rem;
    }

    .detail-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 1.5rem;
    }

    .detail-value {
      font-size: 0.925rem;
      font-weight: 600;
      color: #1e293b;
    }
    .dark .detail-value { color: #f1f5f9; }

    ::ng-deep .custom-tabs .p-tabview-nav {
      background: #f8fafc !important;
      padding: 0 1.5rem !important;
      border-bottom: 1px solid #e2e8f0 !important;
    }
    ::ng-deep .dark .custom-tabs .p-tabview-nav {
      background: #0f172a !important;
      border-color: #334155 !important;
    }

    ::ng-deep .custom-tabs .p-tabview-nav li .p-tabview-nav-link {
      background: transparent !important;
      border: none !important;
      padding: 1.25rem 1rem !important;
      font-size: 0.8rem !important;
      font-weight: 700 !important;
      text-transform: uppercase;
      letter-spacing: 0.025em;
      color: #94a3b8 !important;
      transition: all 0.3s ease !important;
      box-shadow: none !important;
    }
    ::ng-deep .custom-tabs .p-tabview-nav li.p-highlight .p-tabview-nav-link {
      color: #0f4c75 !important;
      border-bottom: 2px solid #0f4c75 !important;
    }
    ::ng-deep .dark .custom-tabs .p-tabview-nav li.p-highlight .p-tabview-nav-link {
      color: #3282b8 !important;
      border-color: #3282b8 !important;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .animate-fade-in {
      animation: fadeIn 0.4s ease-out forwards;
    }
  `],
  template: `
    <div class="customer-container p-6">
      <!-- Top Action Bar -->
      <div class="glass-card px-6 py-4 flex flex-col lg:flex-row items-center justify-between gap-6 mb-8">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-200 dark:shadow-none">
            <i class="pi pi-users text-xl text-white"></i>
          </div>
          <div>
            <h1 class="text-2xl font-black text-slate-800 dark:text-white leading-tight">Customer Database</h1>
            <p class="text-xs font-medium text-slate-500 uppercase tracking-widest">Manage and track firm clients</p>
          </div>
        </div>
        
        <div class="flex flex-wrap items-center justify-end gap-3">
          <button pButton icon="pi pi-plus" label="New Customer" class="p-button-success p-button-raised px-6" (click)="router.navigateByUrl('/app/customers/new')"></button>
          
          <div class="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl gap-1">
             <button pButton icon="pi pi-users" class="p-button-text p-button-sm p-button-secondary" label="Group" (click)="router.navigateByUrl('/app/customers/groups')"></button>
             <button pButton icon="pi pi-download" class="p-button-text p-button-sm p-button-secondary" label="Import" (click)="router.navigateByUrl('/app/import/customers')"></button>
             <button pButton icon="pi pi-table" class="p-button-text p-button-sm p-button-secondary" label="Index" (click)="router.navigateByUrl('/app/customers/index')"></button>
             <button pButton icon="pi pi-th-large" class="p-button-text p-button-sm p-button-secondary" label="Matrix" (click)="router.navigateByUrl('/app/matrix')"></button>
          </div>

          <button pButton icon="pi pi-info-circle" label="Learn" class="p-button-danger px-6" (click)="learnVisible = true"></button>
        </div>
      </div>

      <div class="grid grid-cols-12 gap-8">
        <!-- Vertical Alphabet Index -->
        <div class="col-span-12 lg:col-span-1">
          <div class="index-sidebar shadow-sm">
             <div class="flex flex-col gap-1.5">
                <button type="button" class="index-btn" [class.active]="startsWith() === 'ALL'" (click)='setStartsWith("ALL")'>ALL</button>
                <div class="h-px bg-slate-100 dark:bg-slate-800 my-2 mx-2"></div>
                <button type="button" class="index-btn" *ngFor="let c of letters" [class.active]="startsWith() === c" (click)="setStartsWith(c)">{{ c }}</button>
             </div>
          </div>
        </div>

        <!-- Master List: Directory -->
        <div class="col-span-12 lg:col-span-3">
          <div class="glass-card flex flex-col h-full overflow-hidden">
             <div class="p-6 border-b border-slate-100 dark:border-slate-800">
                <div class="flex items-center justify-between mb-4">
                   <h2 class="text-xs font-black text-slate-400 uppercase tracking-widest">Directory</h2>
                   <span class="text-[10px] bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-slate-500 font-bold">{{ clients().length }} Total</span>
                </div>
                <div class="relative group">
                   <i class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-blue-500 transition-colors"></i>
                   <input pInputText class="w-full pl-10 bg-slate-50/50 dark:bg-slate-900/50 border-none rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20" 
                          [(ngModel)]="q" placeholder="Search customer..." (keydown.enter)="onSearch()" />
                </div>
             </div>
             
             <div class="directory-list flex-1">
                <div *ngIf="listLoading()" class="flex flex-col items-center justify-center py-20 animate-pulse">
                   <i class="pi pi-spin pi-spinner text-blue-500 mb-2"></i>
                   <span class="text-xs text-slate-400 font-bold uppercase tracking-wider">Loading...</span>
                </div>

                <div *ngFor="let row of clients()" 
                     class="customer-item group cursor-pointer"
                     [class.active]="selectedId() === row.id"
                     (click)="select(row.id)">
                   <div class="flex items-center gap-3">
                      <div class="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-black text-slate-400 group-hover:bg-blue-600 group-hover:text-white transition-all">
                         {{ row.legalName.charAt(0) }}
                      </div>
                      <div class="flex-1 min-w-0">
                         <div class="text-sm font-bold text-slate-800 dark:text-slate-100 truncate tracking-tight">{{ row.legalName }}</div>
                         <div class="text-[10px] font-medium text-slate-400 truncate uppercase mt-0.5">{{ row.tradeName || 'No Trade Name' }}</div>
                      </div>
                      <i class="pi pi-chevron-right text-[10px] text-slate-300 group-hover:translate-x-1 transition-transform"></i>
                   </div>
                </div>

                <div *ngIf="!listLoading() && !clients().length" class="flex flex-col items-center justify-center py-20">
                   <i class="pi pi-folder-open text-3xl text-slate-100 dark:text-slate-800 mb-4"></i>
                   <span class="text-xs text-slate-400 font-bold uppercase tracking-widest">No matching results</span>
                </div>
             </div>
          </div>
        </div>

        <!-- Detail Pane: Profile -->
        <div class="col-span-12 lg:col-span-8">
          <div class="glass-card min-h-[700px] flex flex-col overflow-hidden">
             
             <!-- Profile Header -->
             <div class="relative p-8 bg-gradient-to-br from-slate-50 to-white dark:from-slate-900 dark:to-slate-950 border-b border-slate-100 dark:border-slate-800">
                <div class="absolute top-0 right-0 p-8 opacity-[0.03] dark:opacity-[0.1]">
                   <i class="pi pi-users text-9xl"></i>
                </div>
                
                <div class="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
                   <div class="flex items-center gap-6">
                      <div class="w-20 h-20 rounded-3xl bg-blue-600 shadow-xl shadow-blue-500/20 flex items-center justify-center text-3xl text-white font-black">
                         {{ selected()?.legalName?.charAt(0) || '?' }}
                      </div>
                      <div>
                         <div class="flex items-center gap-3 mb-1">
                            <h2 class="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{{ selected()?.legalName || 'Select Customer' }}</h2>
                            <p-tag *ngIf="selected()" [value]="selected()?.status" [severity]="selected()?.status === 'ACTIVE' ? 'success' : 'warning'" rounded="true"></p-tag>
                         </div>
                         <div class="flex items-center gap-4 text-xs font-bold text-slate-400 uppercase tracking-widest">
                            <span class="flex items-center gap-1.5"><i class="pi pi-id-card"></i> {{ selected()?.pan || 'PAN PENDING' }}</span>
                            <span class="w-1.5 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800"></span>
                            <span class="flex items-center gap-1.5"><i class="pi pi-map-marker"></i> {{ selected()?.industry || 'General Industry' }}</span>
                         </div>
                      </div>
                   </div>
                   
                   <div class="flex items-center gap-2" *ngIf="selected()">
                      <button pButton icon="pi pi-pencil" label="Edit" class="p-button-outlined p-button-sm"></button>
                      <button pButton icon="pi pi-ellipsis-v" class="p-button-text p-button-secondary"></button>
                   </div>
                </div>
             </div>

             <!-- Content Tabs -->
             <div class="flex-1 flex flex-col" *ngIf="selected() as s; else noSelection">
                <p-tabView styleClass="custom-tabs flex-1">
                  <p-tabPanel header="Profile Summary">
                    <div class="p-8 animate-fade-in">
                       <div class="grid grid-cols-1 md:grid-cols-2 gap-12">
                          <section>
                             <h3 class="detail-section-title">Registration Details</h3>
                             <div class="detail-grid mt-4">
                                <div>
                                   <div class="detail-section-title opacity-60">Legal Name</div>
                                   <div class="detail-value">{{ s.legalName }}</div>
                                </div>
                                <div>
                                   <div class="detail-section-title opacity-60">Trade Name</div>
                                   <div class="detail-value">{{ s.tradeName || '—' }}</div>
                                </div>
                                <div>
                                   <div class="detail-section-title opacity-60">PAN Number</div>
                                   <div class="detail-value font-mono">{{ s.pan || '—' }}</div>
                                </div>
                                <div>
                                   <div class="detail-section-title opacity-60">GSTIN</div>
                                   <div class="detail-value font-mono">{{ s.gstin || '—' }}</div>
                                </div>
                             </div>
                          </section>

                          <section>
                             <h3 class="detail-section-title">Organization Info</h3>
                             <div class="detail-grid mt-4">
                                <div>
                                   <div class="detail-section-title opacity-60">Industry Type</div>
                                   <div class="detail-value">{{ s.industry || 'General' }}</div>
                                </div>
                                <div>
                                   <div class="detail-section-title opacity-60">Client Group</div>
                                   <div class="detail-value text-blue-600">{{ s.group?.name || 'Individual / Standalone' }}</div>
                                </div>
                                <div>
                                   <div class="detail-section-title opacity-60">Status</div>
                                   <div class="mt-1">
                                      <span class="px-3 py-1 bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-100 dark:border-emerald-500/20">
                                         {{ s.status }}
                                      </span>
                                   </div>
                                </div>
                                <div>
                                   <div class="detail-section-title opacity-60">Last Updated</div>
                                   <div class="detail-value">{{ s.updatedAt | date:'mediumDate' }}</div>
                                </div>
                             </div>
                          </section>
                       </div>

                       <div class="mt-12">
                          <h3 class="detail-section-title">System Tags</h3>
                          <div class="flex flex-wrap gap-2 mt-4">
                             <div *ngFor="let t of s.tags" class="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700">
                                # {{ t.tag.name }}
                             </div>
                             <div *ngIf="!s.tags.length" class="text-xs text-slate-400 italic">No tags assigned to this client.</div>
                          </div>
                       </div>
                    </div>
                  </p-tabPanel>

                  <p-tabPanel header="Recent Tasks">
                    <div class="flex flex-col items-center justify-center py-24 text-center">
                       <div class="w-16 h-16 rounded-full bg-slate-50 dark:bg-slate-900 flex items-center justify-center mb-6">
                          <i class="pi pi-check-square text-2xl text-slate-200"></i>
                       </div>
                       <h3 class="text-sm font-black text-slate-400 uppercase tracking-widest mb-1">No Active Tasks</h3>
                       <p class="text-xs text-slate-400">All work for this client is currently up to date.</p>
                    </div>
                  </p-tabPanel>

                  <p-tabPanel header="Contacts">
                    <div class="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                       <div *ngFor="let c of s.contacts" class="group p-6 glass-card hover:border-blue-200 dark:hover:border-blue-900 transition-all">
                          <div class="flex items-start justify-between">
                             <div class="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 font-black group-hover:bg-blue-600 group-hover:text-white transition-all">
                                {{ c.name.charAt(0) }}
                             </div>
                             <button pButton icon="pi pi-phone" class="p-button-text p-button-sm p-button-secondary"></button>
                          </div>
                          <div class="mt-4">
                             <div class="text-sm font-black text-slate-800 dark:text-white tracking-tight">{{ c.name }}</div>
                             <div class="text-[10px] font-bold text-blue-500 uppercase tracking-widest mt-0.5">{{ c.role || 'Primary Contact' }}</div>
                          </div>
                          <div class="mt-6 space-y-2 border-t border-slate-50 dark:border-slate-800 pt-4">
                             <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
                                <i class="pi pi-envelope text-[10px]"></i> {{ c.email || '—' }}
                             </div>
                             <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
                                <i class="pi pi-phone text-[10px]"></i> {{ c.phone || '—' }}
                             </div>
                          </div>
                       </div>
                       <div *ngIf="!s.contacts.length" class="col-span-full py-20 text-center flex flex-col items-center">
                          <i class="pi pi-id-card text-4xl text-slate-100 mb-4"></i>
                          <span class="text-xs text-slate-400 font-bold uppercase tracking-widest">No contacts found</span>
                       </div>
                    </div>
                  </p-tabPanel>
                  
                  <p-tabPanel header="Account Health">
                     <div class="p-8 flex items-center justify-center h-full min-h-[300px]">
                        <div class="text-center">
                           <i class="pi pi-heart text-4xl text-rose-100 mb-4"></i>
                           <p class="text-xs text-slate-400 font-bold uppercase tracking-widest">Analytics Integration Pending</p>
                        </div>
                     </div>
                  </p-tabPanel>
                </p-tabView>
             </div>

             <ng-template #noSelection>
                <div class="flex-1 flex flex-col items-center justify-center p-20 text-center animate-fade-in" *ngIf="!detailLoading()">
                   <div class="w-24 h-24 rounded-[2rem] bg-slate-50 dark:bg-slate-900 flex items-center justify-center mb-8">
                      <i class="pi pi-user text-4xl text-slate-200"></i>
                   </div>
                   <h3 class="text-lg font-black text-slate-800 dark:text-white tracking-tight mb-2">Customer Profile Viewer</h3>
                   <p class="text-sm text-slate-400 max-w-xs mx-auto leading-relaxed">Please select a customer from the directory to access their full registration details and history.</p>
                </div>
                
                <div class="flex-1 flex flex-col items-center justify-center p-20" *ngIf="detailLoading()">
                   <i class="pi pi-spin pi-spinner text-4xl text-blue-500 mb-4"></i>
                   <span class="text-xs text-slate-400 font-black uppercase tracking-widest">Retrieving Profile...</span>
                </div>
             </ng-template>
          </div>
        </div>
      </div>
    </div>

    <app-customer-learn-dialog [(visible)]="learnVisible"></app-customer-learn-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomersPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  readonly letters = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i))
  readonly startsWith = signal('ALL')
  q = ''

  readonly clients = signal<ClientRow[]>([])
  readonly listLoading = signal(false)

  readonly selectedId = signal<string | null>(null)
  readonly selected = signal<ClientDetail | null>(null)
  readonly detailLoading = signal(false)
  readonly detailError = signal<string | null>(null)

  learnVisible = false

  constructor() {
    this.reloadList()
  }

  private msg(e: any, fallback: string) {
    const m = e?.error?.message
    if (typeof m === 'string') return m
    if (Array.isArray(m)) return String(m[0] ?? fallback)
    return fallback
  }

  setStartsWith(v: string) {
    this.startsWith.set(v)
    this.reloadList()
  }

  onSearch() {
    this.reloadList()
  }

  reloadList() {
    this.listLoading.set(true)
    this.http
      .get<{ items: ClientRow[] }>('/api/v1/clients', {
        params: {
          q: this.q.trim() || '',
          startsWith: this.startsWith() === 'ALL' ? '' : this.startsWith(),
          page: '1',
          pageSize: '200',
        },
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          const items = (res.items ?? []) as ClientRow[]
          this.clients.set(items)
          this.listLoading.set(false)
          if (items.length && !this.selectedId()) this.select(items[0].id)
          if (!items.length) {
            this.selectedId.set(null)
            this.selected.set(null)
          }
        },
        error: (e) => {
          this.clients.set([])
          this.listLoading.set(false)
          this.detailError.set(this.msg(e, 'Failed to load customers'))
        },
      })
  }

  select(id: string) {
    if (this.selectedId() === id) return
    this.selectedId.set(id)
    this.detailError.set(null)
    this.detailLoading.set(true)
    this.http
      .get<ClientDetail>(`/api/v1/clients/${id}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.selected.set(res)
          this.detailLoading.set(false)
        },
        error: (e) => {
          this.selected.set(null)
          this.detailLoading.set(false)
          this.detailError.set(this.msg(e, 'Failed to load customer profile'))
        },
      })
  }

  noop() {}
}
