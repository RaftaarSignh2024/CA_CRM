import { ChangeDetectionStrategy, Component } from '@angular/core'
import { CommonModule } from '@angular/common'
import { TableModule } from 'primeng/table'
import { TagModule } from 'primeng/tag'

type UpdateRow = {
  version: string
  description: string[]
  releasedOn: string
  impact: 'Low' | 'Medium' | 'High'
  status: string
}

@Component({
  selector: 'app-whats-new-page',
  standalone: true,
  imports: [CommonModule, TableModule, TagModule],
  styles: [`
    .updates-wrapper {
      min-height: 100vh;
      background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
      padding: 2rem;
    }
    .dark .updates-wrapper {
      background: linear-gradient(135deg, #0b0f19 0%, #020617 100%);
    }

    .glass-panel {
      background: rgba(255, 255, 255, 0.7);
      backdrop-filter: blur(12px);
      border: 1px solid rgba(15, 23, 42, 0.08);
      border-radius: 1.5rem;
      overflow: hidden;
      box-shadow: 0 4px 20px -4px rgba(0,0,0,0.05);
    }
    .dark .glass-panel {
      background: rgba(30, 41, 59, 0.4);
      border-color: rgba(241, 245, 249, 0.1);
    }

    ::ng-deep .p-datatable .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #64748b !important;
      font-size: 0.75rem !important;
      font-weight: 700 !important;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 1.25rem 1.5rem !important;
      border-bottom: 1px solid rgba(15, 23, 42, 0.05) !important;
    }
    .dark ::ng-deep .p-datatable .p-datatable-thead > tr > th {
      background: #111827 !important;
      color: #94a3b8 !important;
      border-color: rgba(241, 245, 249, 0.05) !important;
    }

    ::ng-deep .p-datatable .p-datatable-tbody > tr {
      background: transparent !important;
      transition: all 0.2s;
    }
    ::ng-deep .p-datatable .p-datatable-tbody > tr:hover {
      background: rgba(59, 130, 246, 0.02) !important;
    }

    .version-tag {
      font-family: monospace;
      font-weight: 700;
      color: #3b82f6;
      background: rgba(59, 130, 246, 0.1);
      padding: 0.25rem 0.6rem;
      border-radius: 0.5rem;
      font-size: 0.85rem;
    }

    .desc-item {
      position: relative;
      padding-left: 1.25rem;
      margin-bottom: 0.5rem;
      font-size: 0.9rem;
      color: #475569;
    }
    .dark .desc-item { color: #cbd5e1; }
    .desc-item::before {
      content: '';
      position: absolute;
      left: 0;
      top: 0.6rem;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #3b82f6;
      opacity: 0.6;
    }

    .impact-badge {
      font-weight: 700 !important;
      font-size: 10px !important;
      padding: 0.2rem 0.6rem !important;
      border-radius: 2rem !important;
    }
  `],
  template: `
    <div class="updates-wrapper">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div class="flex items-center gap-2 text-indigo-500 font-bold text-xs uppercase tracking-widest mb-1">
            <span class="h-1 w-8 bg-indigo-500 rounded-full"></span>
            Release Notes
          </div>
          <h1 class="text-3xl font-black text-slate-900 dark:text-white tracking-tight">ERPCA Updates</h1>
          <p class="text-slate-500 dark:text-slate-400 mt-1">Stay up to date with the latest features and improvements.</p>
        </div>
      </div>

      <div class="glass-panel">
        <p-table [value]="updates" styleClass="p-datatable-lg">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 10%">Version</th>
              <th style="width: 50%">Update Description</th>
              <th style="width: 15%">Released On</th>
              <th style="width: 10%">Impact</th>
              <th style="width: 15%">Status</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-update>
            <tr>
              <td><span class="version-tag">{{ update.version }}</span></td>
              <td>
                <div class="py-2">
                  <div *ngFor="let item of update.description" class="desc-item">
                    {{ item }}
                  </div>
                </div>
              </td>
              <td class="text-sm font-medium text-slate-600 dark:text-slate-400">
                {{ update.releasedOn }}
              </td>
              <td>
                <p-tag [value]="update.impact" [severity]="getImpactSeverity(update.impact)" styleClass="impact-badge"></p-tag>
              </td>
              <td>
                <div class="flex items-center gap-2 text-emerald-500 font-bold text-xs">
                  <i class="pi pi-check-circle"></i>
                  {{ update.status }}
                </div>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WhatsNewPageComponent {
  updates: UpdateRow[] = [
    {
      version: '24.0.0',
      description: ['Half Day Leave', 'Resource can now apply for half day leave', 'Attendance Summary Report'],
      releasedOn: '09 July 2024',
      impact: 'Medium',
      status: 'Auto enabled',
    },
    {
      version: '23.0.0',
      description: ['Daysheet Vs Attendance Analysis'],
      releasedOn: '02 July 2024',
      impact: 'Medium',
      status: 'Auto enabled',
    },
    {
      version: '22.0.0',
      description: [
        'Customer update existing remove service options',
        'Bank details in billing module',
        'Resolved bugs in billing module',
        'Resolved minor bugs',
      ],
      releasedOn: '15 Jun 2024',
      impact: 'Medium',
      status: 'Auto enabled',
    },
    {
      version: '21.0.0',
      description: ['Expense Type - Added expenses Type as Government and Non Government'],
      releasedOn: '23 May 2024',
      impact: 'Medium',
      status: 'Auto enabled',
    },
    {
      version: '20.0.0',
      description: [
        'Place of supply and type of Supply - Added two fields as Type Of Supply and Place Of Supply in Create new Bill Ad-hoc and Structured bill',
      ],
      releasedOn: '03 Apr 2024',
      impact: 'Medium',
      status: 'Auto enabled',
    },
    {
      version: '19.0.0',
      description: ['Attendance required, Time zone, Currency'],
      releasedOn: '15 March 2024',
      impact: 'Medium',
      status: 'Auto enabled',
    },
    {
      version: '18.0.0',
      description: ['Bulk DSC delete', 'User can delete DSC record in bulk'],
      releasedOn: '10 Feb 2024',
      impact: 'Medium',
      status: 'Auto enabled',
    },
  ]

  getImpactSeverity(impact: string): 'success' | 'info' | 'warning' | 'danger' {
    if (impact === 'High') return 'danger'
    if (impact === 'Medium') return 'info'
    return 'success'
  }
}
