import { NgIf, NgFor, NgClass, DatePipe } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, computed, effect } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { InputTextModule } from 'primeng/inputtext'
import { TableModule } from 'primeng/table'
import { TagModule } from 'primeng/tag'
import { TooltipModule } from 'primeng/tooltip'

type PasswordRow = {
  id: string
  accountName: string
  category: 'PORTAL' | 'SOFTWARE' | 'BANK' | 'SOCIAL' | 'OTHER'
  username: string
  passwordMasked: boolean
  lastUpdated: string
}

@Component({
  selector: 'app-password-repository-page',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, FormsModule, ButtonModule, InputTextModule, TableModule, TagModule, TooltipModule, DatePipe],
  template: `
    <div class="app-card px-4 py-3 mb-4 flex justify-between items-center">
      <div class="text-xl font-bold tracking-tight text-slate-800 flex items-center gap-2">
        <span class="pi pi-lock text-blue-600"></span> Password Repository
      </div>
      <button pButton type="button" class="p-button-sm p-button-outlined p-button-info" icon="pi pi-download" label="Export All"></button>
    </div>

    <div class="grid grid-cols-12 gap-6 h-[calc(100vh-220px)]">
      <!-- Left Panel: Client List -->
      <div class="col-span-3 app-card flex flex-col overflow-hidden">
        <div class="p-4 border-b border-slate-100 flex flex-col gap-3">
          <div class="text-sm font-bold text-slate-500 uppercase tracking-wider">Client ({{ clients().length }})</div>
          <div class="p-input-icon-left w-full">
            <i class="pi pi-search text-slate-400"></i>
            <input pInputText type="text" class="p-inputtext-sm w-full" placeholder="Search Customer..." [(ngModel)]="clientSearchQ" />
          </div>
        </div>
        <div class="flex-1 overflow-y-auto p-2">
           <div *ngIf="filteredClients().length === 0" class="p-8 text-center text-slate-400 italic text-xs">
              No Records Found!!
           </div>
           <div 
             *ngFor="let c of filteredClients()" 
             (click)="selectedClient.set(c)"
             class="p-3 rounded-md cursor-pointer transition-colors mb-1"
             [class.bg-blue-50]="selectedClient()?.id === c.id"
             [class.text-blue-700]="selectedClient()?.id === c.id"
             [class.font-bold]="selectedClient()?.id === c.id"
             [class.hover:bg-slate-50]="selectedClient()?.id !== c.id"
           >
             <div class="text-sm uppercase tracking-tight">{{ c.name }}</div>
           </div>
        </div>
      </div>

      <!-- Right Panel: Password Repository -->
      <div class="col-span-9 app-card flex flex-col overflow-hidden">
        <div class="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div class="text-sm font-bold text-blue-600 uppercase tracking-widest italic">
             {{ selectedClient()?.name || 'Client' }}'s password repository
          </div>
          <button pButton type="button" class="p-button-text p-button-sm p-button-info font-bold" icon="pi pi-plus" label="Add New" [disabled]="!selectedClient()"></button>
        </div>
        
        <div class="flex-1 overflow-y-auto p-6">
           <div *ngIf="!selectedClient()" class="h-full flex flex-col items-center justify-center text-slate-400 gap-3">
              <span class="pi pi-arrow-left text-4xl opacity-20"></span>
              <span class="text-sm italic">Select a client from the left panel to view passwords</span>
           </div>

           <div *ngIf="selectedClient() && filteredItems().length === 0" class="h-full flex flex-col items-center justify-center text-slate-400 gap-3">
              <span class="pi pi-search text-4xl opacity-20"></span>
              <span class="text-sm italic">No password(s) repository found!</span>
           </div>

           <div *ngIf="selectedClient() && filteredItems().length > 0">
             <p-table [value]="filteredItems()" styleClass="p-datatable-sm" [rowHover]="true">
               <ng-template pTemplate="header">
                 <tr>
                   <th style="width: 50px">#</th>
                   <th>Account Name</th>
                   <th>Username</th>
                   <th>Password</th>
                   <th class="text-right">Action</th>
                 </tr>
               </ng-template>
               <ng-template pTemplate="body" let-row let-i="rowIndex">
                 <tr class="border-b border-slate-100">
                   <td class="text-xs text-slate-400">{{ i + 1 }}</td>
                   <td><span class="text-sm font-bold text-slate-700 uppercase">{{ row.accountName }}</span></td>
                   <td><span class="text-xs font-mono text-slate-500">{{ row.username }}</span></td>
                   <td>
                     <div class="flex items-center gap-2">
                       <span class="font-mono text-xs tracking-widest text-slate-400">{{ row.passwordMasked ? '••••••••' : 'Pa$$w0rd' }}</span>
                       <i 
                         [class]="row.passwordMasked ? 'pi pi-eye' : 'pi pi-eye-slash'" 
                         class="text-[10px] cursor-pointer text-slate-300 hover:text-blue-500" 
                         (click)="row.passwordMasked = !row.passwordMasked"
                       ></i>
                     </div>
                   </td>
                   <td class="text-right">
                     <button pButton icon="pi pi-pencil" class="p-button-text p-button-sm p-button-secondary"></button>
                   </td>
                 </tr>
               </ng-template>
             </p-table>
           </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host ::ng-deep .p-datatable .p-datatable-thead > tr > th {
      background: #f8fafc;
      color: #64748b;
      font-size: 0.75rem;
      text-transform: uppercase;
      font-weight: 700;
      border-bottom: 2px solid #e2e8f0;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PasswordRepositoryPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  readonly items = signal<PasswordRow[]>([])
  readonly clients = signal<{id: string, name: string}[]>([])
  readonly selectedClient = signal<{id: string, name: string} | null>(null)
  readonly loading = signal(false)
  
  clientSearchQ = ''

  readonly filteredClients = computed(() => {
    const q = this.clientSearchQ.toLowerCase()
    if (!q) return this.clients()
    return this.clients().filter(x => x.name.toLowerCase().includes(q))
  })

  readonly filteredItems = computed(() => {
    // In a real app, this would filter by selectedClient.id
    if (!this.selectedClient()) return []
    return this.items()
  })

  constructor() {
    this.reload()
  }

  getCatSeverity(cat: string) {
    if (cat === 'PORTAL') return 'info'
    if (cat === 'SOFTWARE') return 'success'
    if (cat === 'BANK') return 'warning'
    if (cat === 'SOCIAL') return 'danger'
    return 'secondary'
  }

  reload() {
    this.loading.set(true)
    // Fetch clients first
    this.http.get<any[]>('/api/v1/clients')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (clients) => {
          this.clients.set(clients.map(c => ({ id: c.id, name: c.legalName })))
          this.loading.set(false)
        },
        error: () => this.loading.set(false)
      })

    // Fetch items when client is selected
    effect(() => {
      const client = this.selectedClient()
      if (client) {
        this.loading.set(true)
        this.http.get<any[]>(`/api/v1/credentials?clientId=${client.id}`)
          .subscribe({
            next: (data) => {
              this.items.set(data.map(x => ({
                id: x.id,
                accountName: x.label,
                category: x.category,
                username: x.username,
                passwordMasked: true,
                lastUpdated: x.updatedAt
              })))
              this.loading.set(false)
            },
            error: () => this.loading.set(false)
          })
      }
    }, { allowSignalWrites: true })
  }
}
