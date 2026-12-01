import { NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { TaskboardLearnDialogComponent } from './taskboard-learn-dialog.component'

type UserPick = { id: string; name: string }
type ClientPick = { id: string; legalName: string }
type ServicePick = { id: string; name: string }

type RowModel = {
  resourceId: string | null
  clientId: string | null
  serviceId: string | null
  activity: string
  instruction: string
  fromDate: string
  toDate: string
}

@Component({
  selector: 'app-create-schedule-page',
  standalone: true,
  imports: [NgIf, NgFor, FormsModule, ButtonModule, DropdownModule, InputTextModule, TaskboardLearnDialogComponent],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-start justify-between gap-4">
        <div class="min-w-0">
          <div class="text-xs text-slate-500 dark:text-slate-400">Task · Create Schedule</div>
          <div class="mt-1 flex items-center gap-2">
            <span class="pi pi-calendar-plus text-slate-500 dark:text-slate-400"></span>
            <div class="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Add Schedule</div>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <label class="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input type="checkbox" [(ngModel)]="makeDefault" />
            <span>Make this page default</span>
          </label>
          <button pButton type="button" class="p-button-sm p-button-danger" icon="pi pi-graduation-cap" label="Learn" (click)="learnVisible = true"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-4 py-3">
      <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Create New Schedule</div>
      <div class="mt-3 border-t border-slate-200/70 dark:border-slate-700/60"></div>

      <div class="mt-3 overflow-x-auto rounded-xl border border-slate-200/70 dark:border-slate-700/60">
        <table class="min-w-[1080px] w-full text-sm">
          <thead>
            <tr class="bg-slate-50 dark:bg-slate-900/40">
              <th class="px-3 py-3 font-semibold text-slate-700 dark:text-slate-200 w-[180px]">Resource</th>
              <th class="px-3 py-3 font-semibold text-slate-700 dark:text-slate-200 w-[220px]">Customer</th>
              <th class="px-3 py-3 font-semibold text-slate-700 dark:text-slate-200 w-[200px]">Task</th>
              <th class="px-3 py-3 font-semibold text-slate-700 dark:text-slate-200 w-[320px]">Activities</th>
              <th class="px-3 py-3 font-semibold text-slate-700 dark:text-slate-200 w-[220px]">Instructions (if any)</th>
              <th class="px-3 py-3 font-semibold text-slate-700 dark:text-slate-200 w-[140px]">From Date</th>
              <th class="px-3 py-3 font-semibold text-slate-700 dark:text-slate-200 w-[140px]">To date</th>
              <th class="px-3 py-3 font-semibold text-slate-700 dark:text-slate-200 w-[70px]"></th>
            </tr>
          </thead>

          <tbody>
            <tr *ngFor="let r of rows(); let i = index" class="border-t border-slate-200/70 dark:border-slate-700/60">
              <td class="px-3 py-2">
                <p-dropdown
                  styleClass="w-full"
                  [options]="resourceOptions()"
                  [(ngModel)]="r.resourceId"
                  optionLabel="label"
                  optionValue="value"
                  appendTo="body"
                  placeholder="Choose Resource..."
                ></p-dropdown>
              </td>

              <td class="px-3 py-2">
                <p-dropdown
                  styleClass="w-full"
                  [options]="clientOptions()"
                  [(ngModel)]="r.clientId"
                  optionLabel="label"
                  optionValue="value"
                  appendTo="body"
                  placeholder="Choose customer..."
                  [filter]="true"
                  filterBy="label"
                ></p-dropdown>
              </td>

              <td class="px-3 py-2">
                <p-dropdown
                  styleClass="w-full"
                  [options]="taskOptions()"
                  [(ngModel)]="r.serviceId"
                  optionLabel="label"
                  optionValue="value"
                  appendTo="body"
                  placeholder="Choose Task..."
                  [filter]="true"
                  filterBy="label"
                ></p-dropdown>
              </td>

              <td class="px-3 py-2">
                <input pInputText class="w-full" [(ngModel)]="r.activity" placeholder="Choose Activity..." />
              </td>

              <td class="px-3 py-2">
                <input pInputText class="w-full" [(ngModel)]="r.instruction" placeholder="Instruction" />
              </td>

              <td class="px-3 py-2">
                <input class="w-full h-9 rounded-lg border border-slate-200/70 dark:border-slate-700/60 bg-white/70 dark:bg-slate-900/40 px-3 text-sm" type="date" [(ngModel)]="r.fromDate" />
              </td>

              <td class="px-3 py-2">
                <input class="w-full h-9 rounded-lg border border-slate-200/70 dark:border-slate-700/60 bg-white/70 dark:bg-slate-900/40 px-3 text-sm" type="date" [(ngModel)]="r.toDate" />
              </td>

              <td class="px-2 py-2">
                <div class="flex items-center justify-end gap-2">
                  <button
                    pButton
                    type="button"
                    class="app-action-icon app-action-icon--edit"
                    icon="pi pi-plus"
                    title="Add row"
                    (click)="addRowAfter(i)"
                  ></button>
                  <button
                    pButton
                    type="button"
                    class="app-action-icon app-action-icon--delete"
                    icon="pi pi-minus"
                    title="Remove row"
                    (click)="removeRow(i)"
                    [disabled]="rows().length === 1"
                  ></button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="mt-4 flex items-center gap-2">
        <button pButton type="button" class="p-button-sm p-button-success" label="Save & Create Schedule" (click)="save()" [disabled]="saving()"></button>
        <button pButton type="button" class="p-button-sm p-button-secondary" label="Cancel" (click)="router.navigateByUrl('/app/taskboard')"></button>
      </div>

      <div *ngIf="error()" class="mt-3 text-sm text-red-700 dark:text-red-300">{{ error() }}</div>
      <div *ngIf="savedMsg()" class="mt-3 text-sm text-emerald-700 dark:text-emerald-300">{{ savedMsg() }}</div>
    </div>

    <app-taskboard-learn-dialog [(visible)]="learnVisible"></app-taskboard-learn-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateSchedulePageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  makeDefault = false
  learnVisible = false

  readonly users = signal<UserPick[]>([])
  readonly clients = signal<ClientPick[]>([])
  readonly services = signal<ServicePick[]>([])

  readonly rows = signal<RowModel[]>([
    { resourceId: null, clientId: null, serviceId: null, activity: '', instruction: '', fromDate: '', toDate: '' },
  ])

  readonly saving = signal(false)
  readonly error = signal<string | null>(null)
  readonly savedMsg = signal<string | null>(null)

  constructor() {
    this.http
      .get<{ items: UserPick[] }>('/api/v1/users/pick', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.users.set(res.items ?? []))

    this.http
      .get<{ items: ClientPick[] }>('/api/v1/clients', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res: any) => this.clients.set((res.items ?? []).map((c: any) => ({ id: c.id, legalName: c.legalName }))))

    this.http
      .get<{ items: ServicePick[] }>('/api/v1/catalog/services', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.services.set(res.items ?? []))
  }

  resourceOptions() {
    return [{ label: 'Choose Resource...', value: null as any }, ...this.users().map((u) => ({ label: u.name, value: u.id }))]
  }

  clientOptions() {
    return [{ label: 'Choose customer...', value: null as any }, ...this.clients().map((c) => ({ label: c.legalName, value: c.id }))]
  }

  taskOptions() {
    return [{ label: 'Choose Task...', value: null as any }, ...this.services().map((s) => ({ label: s.name, value: s.id }))]
  }

  addRowAfter(i: number) {
    const list = this.rows().slice()
    list.splice(i + 1, 0, { resourceId: null, clientId: null, serviceId: null, activity: '', instruction: '', fromDate: '', toDate: '' })
    this.rows.set(list)
  }

  removeRow(i: number) {
    const list = this.rows().slice()
    if (list.length <= 1) return
    list.splice(i, 1)
    this.rows.set(list)
  }

  save() {
    this.error.set(null)
    this.savedMsg.set(null)
    const list = this.rows()
    const firstInvalid = list.findIndex((r) => !r.resourceId || !r.clientId || !r.serviceId)
    if (firstInvalid >= 0) {
      this.error.set('Please select Resource, Customer and Task for all rows.')
      return
    }
    this.saving.set(true)
    setTimeout(() => {
      this.saving.set(false)
      this.savedMsg.set('Schedule saved.')
      setTimeout(() => this.router.navigateByUrl('/app/taskboard/team-schedule'), 800)
    }, 400)
  }
}

