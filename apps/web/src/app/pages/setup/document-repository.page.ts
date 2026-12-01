import { NgIf, NgFor, NgClass, DatePipe, DecimalPipe } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, computed, effect } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { InputTextModule } from 'primeng/inputtext'
import { TableModule } from 'primeng/table'
import { TagModule } from 'primeng/tag'

type DocRow = {
  id: string
  name: string
  type: 'pdf' | 'doc' | 'xls' | 'jpg' | 'zip'
  size: number // in bytes
  uploadedBy: string
  uploadedAt: string
}

@Component({
  selector: 'app-document-repository-page',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, FormsModule, ButtonModule, InputTextModule, TableModule, TagModule, DatePipe, DecimalPipe],
  template: `
    <div class="app-card px-4 py-3 mb-4 flex justify-between items-center">
      <div class="text-xl font-bold tracking-tight text-slate-800 flex items-center gap-2">
        <span class="pi pi-folder-open text-blue-600"></span> Document Repository
      </div>
      <div class="flex items-center gap-2">
         <button pButton type="button" class="p-button-sm p-button-success" icon="pi pi-upload" label="Upload" [disabled]="!selectedClient()"></button>
         <button pButton type="button" class="p-button-sm p-button-outlined p-button-info" icon="pi pi-plus" label="New Folder" [disabled]="!selectedClient()"></button>
      </div>
    </div>

    <div class="grid grid-cols-12 gap-6 h-[calc(100vh-220px)]">
      <!-- Left Panel: Client List -->
      <div class="col-span-3 app-card flex flex-col overflow-hidden">
        <div class="p-4 border-b border-slate-100 flex flex-col gap-3">
          <div class="text-sm font-bold text-slate-500 uppercase tracking-wider">Clients ({{ clients().length }})</div>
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

      <!-- Right Panel: Documents -->
      <div class="col-span-9 app-card flex flex-col overflow-hidden relative">
        <div class="p-4 border-b border-slate-100 bg-slate-50">
          <div class="text-sm font-bold text-slate-400 uppercase tracking-widest">
             Documents <span *ngIf="selectedClient()" class="text-blue-600 italic ml-2">/ {{ selectedClient()?.name }}</span>
          </div>
        </div>
        
        <div class="flex-1 overflow-y-auto">
           <!-- Empty State with Illustration -->
           <div *ngIf="!selectedClient()" class="h-full flex flex-col items-center justify-center p-12 bg-white">
              <img src="file:///C:/Users/User/.gemini/antigravity/brain/e380d667-f0a9-40c6-a044-1812b210a7fc/filing_cabinet_illustration_1778851937007.png" 
                   class="max-w-md opacity-90 drop-shadow-2xl mb-8" alt="Filing Cabinet" />
              <div class="text-center">
                 <h3 class="text-xl font-bold text-slate-700 mb-2 tracking-tight">Select a Client to View Repository</h3>
                 <p class="text-slate-400 text-sm max-w-xs mx-auto">Access and manage all specific documents for your clients in one organized workspace.</p>
              </div>
           </div>

           <!-- Document List -->
           <div *ngIf="selectedClient()" class="p-6">
             <p-table [value]="items()" styleClass="p-datatable-sm" [rowHover]="true">
               <ng-template pTemplate="header">
                 <tr>
                   <th style="width: 50px">#</th>
                   <th>File Name</th>
                   <th>Type</th>
                   <th class="text-right">Size</th>
                   <th>Uploaded By</th>
                   <th class="text-right">Action</th>
                 </tr>
               </ng-template>
               <ng-template pTemplate="body" let-row let-i="rowIndex">
                 <tr class="border-b border-slate-100">
                   <td class="text-xs text-slate-400">{{ i + 1 }}</td>
                   <td>
                     <div class="flex items-center gap-3">
                       <span [class]="getFileIcon(row.type)" class="text-xl"></span>
                       <span class="text-sm font-semibold text-slate-700 hover:text-blue-600 cursor-pointer">{{ row.name }}</span>
                     </div>
                   </td>
                   <td><p-tag [value]="row.type" [severity]="getTypeSeverity(row.type)" styleClass="text-[9px] font-black uppercase"></p-tag></td>
                   <td class="text-right font-mono text-xs text-slate-400">{{ row.size / 1024 / 1024 | number:'1.2-2' }} MB</td>
                   <td class="text-xs font-bold text-slate-600 uppercase">{{ row.uploadedBy }}</td>
                   <td class="text-right">
                     <button pButton icon="pi pi-download" class="p-button-text p-button-sm p-button-secondary"></button>
                   </td>
                 </tr>
               </ng-template>
               <ng-template pTemplate="emptymessage">
                  <tr>
                    <td colspan="6" class="p-12 text-center text-slate-300 italic">No documents found for this client.</td>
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
export class DocumentRepositoryPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  readonly items = signal<DocRow[]>([])
  readonly clients = signal<{id: string, name: string}[]>([])
  readonly selectedClient = signal<{id: string, name: string} | null>(null)
  readonly loading = signal(false)
  
  clientSearchQ = ''

  readonly filteredClients = computed(() => {
    const q = this.clientSearchQ.toLowerCase()
    if (!q) return this.clients()
    return this.clients().filter(x => x.name.toLowerCase().includes(q))
  })

  constructor() {
    this.reload()
  }

  getFileIcon(type: string) {
    switch (type) {
      case 'pdf': return 'pi pi-file-pdf text-rose-500'
      case 'xls': return 'pi pi-file-excel text-emerald-500'
      case 'doc': return 'pi pi-file-word text-blue-500'
      case 'jpg': return 'pi pi-image text-amber-500'
      default: return 'pi pi-file text-slate-400'
    }
  }

  getTypeSeverity(type: string) {
    if (type === 'pdf') return 'danger'
    if (type === 'xls') return 'success'
    if (type === 'doc') return 'info'
    if (type === 'jpg') return 'warning'
    return 'secondary'
  }

  reload() {
    this.loading.set(true)
    this.http.get<any[]>('/api/v1/clients')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (clients) => {
          this.clients.set(clients.map(c => ({ id: c.id, name: c.legalName })))
          this.loading.set(false)
        },
        error: () => this.loading.set(false)
      })

    effect(() => {
      const client = this.selectedClient()
      if (client) {
        this.loading.set(true)
        this.http.get<any[]>(`/api/v1/documents?clientId=${client.id}`)
          .subscribe({
            next: (data) => {
              this.items.set(data.map(x => ({
                id: x.id,
                name: x.name,
                type: x.type,
                size: x.size,
                uploadedBy: x.uploadedBy?.name || 'Unknown',
                uploadedAt: x.createdAt
              })))
              this.loading.set(false)
            },
            error: () => this.loading.set(false)
          })
      }
    }, { allowSignalWrites: true })
  }
}
