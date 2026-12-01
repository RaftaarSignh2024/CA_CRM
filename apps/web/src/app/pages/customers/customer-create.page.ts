import { NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { CheckboxModule } from 'primeng/checkbox'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { MultiSelectModule } from 'primeng/multiselect'
import { firstValueFrom } from 'rxjs'
import { CustomerLearnDialogComponent } from './customer-learn-dialog.component'

type GroupPick = { id: string; name: string }
type UserPick = { id: string; name: string }
type ServicePick = { id: string; name: string }

const countryStates: Record<string, string[]> = {
  India: [
    'Andaman and Nicobar Islands',
    'Andhra Pradesh',
    'Arunachal Pradesh',
    'Assam',
    'Bihar',
    'Chandigarh',
    'Chhattisgarh',
    'Dadra and Nagar Haveli and Daman and Diu',
    'Delhi',
    'Goa',
    'Gujarat',
    'Haryana',
    'Himachal Pradesh',
    'Jammu and Kashmir',
    'Jharkhand',
    'Karnataka',
    'Kerala',
    'Ladakh',
    'Lakshadweep',
    'Madhya Pradesh',
    'Maharashtra',
    'Manipur',
    'Meghalaya',
    'Mizoram',
    'Nagaland',
    'Odisha',
    'Puducherry',
    'Punjab',
    'Rajasthan',
    'Sikkim',
    'Tamil Nadu',
    'Telangana',
    'Tripura',
    'Uttar Pradesh',
    'Uttarakhand',
    'West Bengal',
  ],
}

const stateCities: Record<string, string[]> = {
  'Andaman and Nicobar Islands': ['Port Blair'],
  'Andhra Pradesh': ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Tirupati'],
  'Arunachal Pradesh': ['Itanagar'],
  Assam: ['Guwahati', 'Dibrugarh', 'Silchar'],
  Bihar: ['Patna', 'Gaya', 'Bhagalpur'],
  Chandigarh: ['Chandigarh'],
  Chhattisgarh: ['Raipur', 'Bilaspur'],
  'Dadra and Nagar Haveli and Daman and Diu': ['Daman', 'Silvassa'],
  Delhi: ['New Delhi', 'Delhi'],
  Goa: ['Panaji', 'Margao'],
  Gujarat: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot'],
  Haryana: ['Gurugram', 'Faridabad', 'Panipat'],
  'Himachal Pradesh': ['Shimla', 'Dharamshala'],
  'Jammu and Kashmir': ['Srinagar', 'Jammu'],
  Jharkhand: ['Ranchi', 'Jamshedpur', 'Dhanbad'],
  Karnataka: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi'],
  Kerala: ['Thiruvananthapuram', 'Kochi', 'Kozhikode'],
  Ladakh: ['Leh', 'Kargil'],
  Lakshadweep: ['Kavaratti'],
  'Madhya Pradesh': ['Bhopal', 'Indore', 'Jabalpur'],
  Maharashtra: ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane', 'Aurangabad'],
  Manipur: ['Imphal'],
  Meghalaya: ['Shillong'],
  Mizoram: ['Aizawl'],
  Nagaland: ['Kohima', 'Dimapur'],
  Odisha: ['Bhubaneswar', 'Cuttack', 'Rourkela'],
  Puducherry: ['Puducherry'],
  Punjab: ['Ludhiana', 'Amritsar', 'Jalandhar', 'Chandigarh'],
  Rajasthan: ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota'],
  Sikkim: ['Gangtok'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli'],
  Telangana: ['Hyderabad', 'Warangal'],
  Tripura: ['Agartala'],
  'Uttar Pradesh': ['Lucknow', 'Kanpur', 'Noida', 'Ghaziabad', 'Varanasi', 'Agra'],
  Uttarakhand: ['Dehradun', 'Haridwar'],
  'West Bengal': ['Kolkata', 'Siliguri', 'Durgapur'],
}

@Component({
  selector: 'app-customer-create-page',
  standalone: true,
  imports: [NgIf, FormsModule, ButtonModule, CheckboxModule, DropdownModule, InputTextModule, MultiSelectModule, CustomerLearnDialogComponent],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div class="min-w-0">
          <div class="text-xs text-slate-500 dark:text-slate-400">Customer · Add Customer</div>
          <div class="mt-1 flex items-center gap-2">
            <span class="pi pi-users text-slate-500 dark:text-slate-400"></span>
            <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Customer</div>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-building" label="Customer" (click)="router.navigateByUrl('/app/customers')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-users" label="Customer Group" (click)="router.navigateByUrl('/app/customers/groups')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-download" label="Import" (click)="router.navigateByUrl('/app/import/customers')"></button>
          <button
            pButton
            type="button"
            class="p-button-sm p-button-secondary"
            icon="pi pi-table"
            label="Customer Index"
            (click)="router.navigateByUrl('/app/customers/index')"
          ></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-th-large" label="Customer Matrix" (click)="router.navigateByUrl('/app/matrix')"></button>
          <button pButton type="button" class="p-button-sm p-button-danger" icon="pi pi-graduation-cap" label="Learn" (click)="learnVisible = true"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-4 py-3">
      <div class="inline-flex items-center gap-2 rounded-xl border bg-white/60 dark:bg-slate-900/40 px-4 py-2" style="border-color: var(--surface-border)">
        <span class="pi pi-id-card text-slate-500 dark:text-slate-400"></span>
        <div class="text-sm font-semibold text-slate-900 dark:text-slate-100">Customer Profile</div>
      </div>

      <div class="mt-4 grid grid-cols-12 gap-4">
        <div class="col-span-12 lg:col-span-7">
          <div class="rounded-xl border border-slate-200/70 dark:border-slate-700/60 px-4 py-4">
            <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Customer Details</div>
            <div class="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Enter the details of customer profile. These informations will be further available to task(s) and billing section.
            </div>
            <div class="mt-4 grid grid-cols-12 gap-3 items-end">
              <div class="col-span-12 md:col-span-6">
                <div class="text-xs text-slate-500 dark:text-slate-400">Group *</div>
                <p-dropdown
                  class="block mt-1"
                  styleClass="w-full"
                  [options]="groups()"
                  [(ngModel)]="groupId"
                  optionLabel="name"
                  optionValue="id"
                  placeholder="Select Customer Group"
                  appendTo="body"
                ></p-dropdown>
              </div>

              <div class="col-span-12 md:col-span-6">
                <div class="text-xs text-slate-500 dark:text-slate-400">Branch *</div>
                <input pInputText class="w-full mt-1" [(ngModel)]="branch" placeholder="Select Branch" />
              </div>

              <div class="col-span-12">
                <div class="text-xs text-slate-500 dark:text-slate-400">Name of Business *</div>
                <input pInputText class="w-full mt-1" [(ngModel)]="legalName" />
                <div class="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Enter the Name of business of customer. for Non-business category you need to enter name of contact person.
                </div>
              </div>

              <div class="col-span-12 md:col-span-6">
                <div class="text-xs text-slate-500 dark:text-slate-400">Customer Code</div>
                <input pInputText class="w-full mt-1" [(ngModel)]="customerCode" />
                <div *ngIf="lastCustomerCode()" class="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Last Customer Code: {{ lastCustomerCode() }}
                </div>
              </div>

              <div class="col-span-12 md:col-span-6">
                <div class="text-xs text-slate-500 dark:text-slate-400">Business PAN No</div>
                <input pInputText class="w-full mt-1" [(ngModel)]="pan" />
              </div>

              <div class="col-span-12">
                <div class="text-xs text-slate-500 dark:text-slate-400">Constitution</div>
                <input pInputText class="w-full mt-1" [(ngModel)]="constitution" placeholder="Private Limited Company, Individual, LLP, Proprietor, Trust, etc" />
              </div>

              <div class="col-span-12">
                <div class="text-xs text-slate-500 dark:text-slate-400">Address</div>
                <textarea
                  class="w-full mt-1 rounded-lg border border-slate-200/70 dark:border-slate-700/60 bg-white/60 dark:bg-slate-900/30 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 min-h-[110px]"
                  [(ngModel)]="address"
                ></textarea>
              </div>

              <div class="col-span-12 md:col-span-3">
                <div class="text-xs text-slate-500 dark:text-slate-400">Country</div>
                <p-dropdown
                  class="block mt-1"
                  styleClass="w-full"
                  [options]="countryOptions"
                  [(ngModel)]="country"
                  optionLabel="label"
                  optionValue="value"
                  appendTo="body"
                  (ngModelChange)="onCountryChanged()"
                ></p-dropdown>
              </div>
              <div class="col-span-12 md:col-span-3">
                <div class="text-xs text-slate-500 dark:text-slate-400">State</div>
                <p-dropdown
                  class="block mt-1"
                  styleClass="w-full"
                  [options]="stateOptions()"
                  [(ngModel)]="state"
                  optionLabel="label"
                  optionValue="value"
                  appendTo="body"
                  [disabled]="!stateOptions().length"
                  placeholder="Select State"
                  (ngModelChange)="onStateChanged()"
                ></p-dropdown>
              </div>
              <div class="col-span-12 md:col-span-3">
                <div class="text-xs text-slate-500 dark:text-slate-400">City</div>
                <p-dropdown
                  class="block mt-1"
                  styleClass="w-full"
                  [options]="cityOptions()"
                  [(ngModel)]="city"
                  optionLabel="label"
                  optionValue="value"
                  appendTo="body"
                  [disabled]="!cityOptions().length"
                  placeholder="Select City"
                ></p-dropdown>
              </div>
              <div class="col-span-12 md:col-span-3">
                <div class="text-xs text-slate-500 dark:text-slate-400">Zip code</div>
                <input pInputText class="w-full mt-1" [(ngModel)]="zipCode" />
              </div>

              <div class="col-span-12 md:col-span-6">
                <div class="text-xs text-slate-500 dark:text-slate-400">Contact No.</div>
                <input pInputText class="w-full mt-1" [(ngModel)]="contactNo" maxlength="10" (keypress)="validatePhone($event)" />
              </div>
            </div>
          </div>

          <div class="mt-4 rounded-xl border border-slate-200/70 dark:border-slate-700/60 px-4 py-4">
            <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Additional Information</div>
            <div class="mt-1 text-sm text-slate-500 dark:text-slate-400">Here you can keep record of client's additional information for your record.</div>
            <div class="mt-4 grid grid-cols-12 gap-3">
              <div class="col-span-12 md:col-span-6">
                <input pInputText class="w-full" [(ngModel)]="llpin" placeholder="ENTER LLPIN NO" />
              </div>
              <div class="col-span-12 md:col-span-6">
                <input pInputText class="w-full" [(ngModel)]="cin" placeholder="ENTER CIN NO" />
              </div>
              <div class="col-span-12 md:col-span-6">
                <input pInputText class="w-full" [(ngModel)]="din" placeholder="ENTER DIN NO" />
              </div>
              <div class="col-span-12 md:col-span-6">
                <input pInputText class="w-full" [(ngModel)]="additionalContactNo" placeholder="Additional Contact No." maxlength="10" (keypress)="validatePhone($event)" />
              </div>
              <div class="col-span-12">
                <input pInputText class="w-full" [(ngModel)]="secondaryEmail" placeholder="Secondary Email ID" />
              </div>
            </div>
          </div>
        </div>

        <div class="col-span-12 lg:col-span-5">
          <div class="rounded-xl border border-slate-200/70 dark:border-slate-700/60 px-4 py-4">
            <div class="text-base font-semibold text-slate-900 dark:text-slate-100">GST Details</div>
            <div class="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Enter GST Information for record. Also please note, this information may be printed on your bill to this customer.
            </div>

            <div class="mt-4 grid grid-cols-12 gap-3">
              <div class="col-span-12">
                <div class="text-xs text-slate-500 dark:text-slate-400">Destination Address</div>
                <textarea
                  class="w-full mt-1 rounded-lg border border-slate-200/70 dark:border-slate-700/60 bg-white/60 dark:bg-slate-900/30 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 min-h-[110px]"
                  [(ngModel)]="destinationAddress"
                ></textarea>
              </div>
              <div class="col-span-12 md:col-span-6">
                <div class="text-xs text-slate-500 dark:text-slate-400">GST No.</div>
                <input pInputText class="w-full mt-1" [(ngModel)]="gstin" />
              </div>
              <div class="col-span-12 md:col-span-6">
                <div class="text-xs text-slate-500 dark:text-slate-400">GST State Code</div>
                <input pInputText class="w-full mt-1" [(ngModel)]="gstStateCode" />
              </div>
            </div>
          </div>

          <div class="mt-4 rounded-xl border border-slate-200/70 dark:border-slate-700/60 px-4 py-4">
            <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Contact Person (Client) information</div>
            <div class="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Enter the details of primary contact person / owner of this client profile. All work and bills related communication email / SMS will be sent to this person.
            </div>

            <div class="mt-4 grid grid-cols-12 gap-3 items-end">
              <div class="col-span-12 md:col-span-6">
                <div class="text-xs text-slate-500 dark:text-slate-400">First Name *</div>
                <input pInputText class="w-full mt-1" [(ngModel)]="contactFirstName" />
              </div>
              <div class="col-span-12 md:col-span-6">
                <div class="text-xs text-slate-500 dark:text-slate-400">Last Name</div>
                <input pInputText class="w-full mt-1" [(ngModel)]="contactLastName" />
              </div>
              <div class="col-span-12">
                <div class="text-xs text-slate-500 dark:text-slate-400">E-Mail *</div>
                <input pInputText class="w-full mt-1" [(ngModel)]="contactEmail" />
              </div>
              <div class="col-span-12">
                <div class="text-xs text-slate-500 dark:text-slate-400">Mobile *</div>
                <input pInputText class="w-full mt-1" [(ngModel)]="contactMobile" maxlength="10" (keypress)="validatePhone($event)" />
              </div>
              <div class="col-span-12">
                <div class="text-xs text-slate-500 dark:text-slate-400">PAN No</div>
                <input pInputText class="w-full mt-1" [(ngModel)]="contactPan" />
              </div>

              <div class="col-span-12 mt-1 space-y-2">
                <label class="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                  <p-checkbox [(ngModel)]="profileEnabled" [binary]="true"></p-checkbox>
                  <span>Enable profile</span>
                </label>
                <label class="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                  <p-checkbox [(ngModel)]="portalEnabled" [binary]="true"></p-checkbox>
                  <span>Enable customer Portal / Mobile app access</span>
                </label>
              </div>
            </div>
          </div>

          <div class="mt-4 rounded-xl border border-slate-200/70 dark:border-slate-700/60 px-4 py-4">
            <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Account Manager</div>
            <div class="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Assign a dedicated account manager who will look after all task(s) of corresponding client.
            </div>
            <div class="mt-4">
              <div class="text-xs text-slate-500 dark:text-slate-400">Account Manager</div>
              <p-dropdown
                class="block mt-1"
                styleClass="w-full"
                [options]="users()"
                [(ngModel)]="accountManagerId"
                optionLabel="name"
                optionValue="id"
                placeholder="Select Manager"
                [filter]="true"
                filterBy="name"
                appendTo="body"
              ></p-dropdown>
            </div>
          </div>

          <div class="mt-4 rounded-xl border border-slate-200/70 dark:border-slate-700/60 px-4 py-4">
            <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Assign Workcategories (Assignment/Tasks)</div>
            <div class="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Select recurring task(s) which needs to be created automatically. Following dropdown contains the list of workcategory(s) which has due dates defined in your workflow.
            </div>
            <div class="mt-4">
              <p-multiSelect
                class="block mt-1"
                styleClass="w-full"
                [options]="services()"
                [(ngModel)]="serviceIds"
                optionLabel="name"
                optionValue="id"
                defaultLabel="Choose Workcategory"
                appendTo="body"
                display="chip"
              ></p-multiSelect>
            </div>

            <div class="mt-4 flex items-center justify-end gap-2">
              <button pButton type="button" class="p-button-sm" label="Submit" (click)="submit()" [disabled]="saving()"></button>
              <button pButton type="button" class="p-button-sm p-button-secondary" label="Cancel" (click)="router.navigateByUrl('/app/customers')"></button>
            </div>

            <div *ngIf="error()" class="mt-3 text-sm text-red-700 dark:text-red-300">{{ error() }}</div>
          </div>
        </div>
      </div>
    </div>

    <app-customer-learn-dialog [(visible)]="learnVisible"></app-customer-learn-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerCreatePageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  readonly groups = signal<GroupPick[]>([])
  readonly users = signal<UserPick[]>([])
  readonly services = signal<ServicePick[]>([])
  readonly lastCustomerCode = signal<string | null>(null)

  readonly countryOptions = Object.keys(countryStates).map((c) => ({ label: c, value: c }))
  readonly stateOptions = signal<Array<{ label: string; value: string }>>([])
  readonly cityOptions = signal<Array<{ label: string; value: string }>>([])

  learnVisible = false

  groupId: string | null = null
  branch = ''
  legalName = ''
  customerCode = ''
  pan = ''
  constitution = ''
  address = ''
  country = 'India'
  state = ''
  city = ''
  zipCode = ''
  contactNo = ''

  destinationAddress = ''
  gstin = ''
  gstStateCode = ''
  cin = ''

  llpin = ''
  din = ''
  additionalContactNo = ''
  secondaryEmail = ''

  contactFirstName = ''
  contactLastName = ''
  contactEmail = ''
  contactMobile = ''
  contactPan = ''
  profileEnabled = true
  portalEnabled = false

  accountManagerId: string | null = null
  serviceIds: string[] = []

  readonly saving = signal(false)
  readonly error = signal<string | null>(null)

  constructor() {
    this.http
      .get<{ items: GroupPick[] }>('/api/v1/clients/groups')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        const items = res.items ?? []
        this.groups.set(items)
        if (!this.groupId && items.length) this.groupId = items[0].id
      })

    this.http
      .get<{ last: string | null }>('/api/v1/clients/customer-code/last')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.lastCustomerCode.set(res.last ?? null))

    this.http
      .get<{ items: UserPick[] }>('/api/v1/users/pick', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.users.set(res.items ?? []))

    this.http
      .get<{ items: ServicePick[] }>('/api/v1/catalog/services', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.services.set(res.items ?? []))

    this.onCountryChanged()
  }

  private msg(e: any, fallback: string) {
    const m = e?.error?.message
    if (typeof m === 'string') return m
    if (Array.isArray(m)) return m.join(', ')
    return fallback
  }

  submit() {
    this.error.set(null)
    if (!this.groupId) {
      this.error.set('Group is required')
      return
    }
    if (!this.branch.trim()) {
      this.error.set('Branch is required')
      return
    }
    if (!this.legalName.trim()) {
      this.error.set('Name of Business is required')
      return
    }
    if (!this.contactFirstName.trim() || !this.contactEmail.trim() || !this.contactMobile.trim()) {
      this.error.set('Primary contact First Name, E-Mail and Mobile are required')
      return
    }

    this.saving.set(true)

    this.http
      .post<any>('/api/v1/clients', {
        groupId: this.groupId,
        branch: this.branch.trim(),
        legalName: this.legalName.trim(),
        customerCode: this.customerCode.trim() || undefined,
        pan: this.pan.trim() || undefined,
        constitution: this.constitution.trim() || undefined,
        address: this.address.trim() || undefined,
        country: this.country.trim() || undefined,
        state: this.state.trim() || undefined,
        city: this.city.trim() || undefined,
        zipCode: this.zipCode.trim() || undefined,
        contactNo: this.contactNo.trim() || undefined,
        destinationAddress: this.destinationAddress.trim() || undefined,
        gstin: this.gstin.trim() || undefined,
        gstStateCode: this.gstStateCode.trim() || undefined,
        cin: this.cin.trim() || undefined,
        llpin: this.llpin.trim() || undefined,
        din: this.din.trim() || undefined,
        additionalContactNo: this.additionalContactNo.trim() || undefined,
        secondaryEmail: this.secondaryEmail.trim() || undefined,
        accountManagerId: this.accountManagerId || undefined,
        profileEnabled: this.profileEnabled,
        portalEnabled: this.portalEnabled,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (client) => {
          const clientId = String(client?.id ?? '')
          const contactName = `${this.contactFirstName} ${this.contactLastName}`.trim()
          const tasks: Array<Promise<any>> = []

          if (clientId) {
            tasks.push(
              firstValueFrom(
                this.http.post(`/api/v1/clients/${clientId}/contacts`, {
                  name: contactName,
                  email: this.contactEmail.trim(),
                  phone: this.contactMobile.trim(),
                  pan: this.contactPan.trim() || undefined,
                  role: 'Primary',
                }),
              ),
            )

            if (this.serviceIds.length) {
              tasks.push(
                firstValueFrom(
                  this.http.post('/api/v1/matrix/bulk', {
                    entries: this.serviceIds.map((serviceId) => ({ clientId, serviceId, isActive: true })),
                  }),
                ),
              )
            }
          }

          Promise.allSettled(tasks).finally(() => {
            this.saving.set(false)
            this.router.navigateByUrl('/app/customers')
          })
        },
        error: (e) => {
          this.error.set(this.msg(e, 'Failed to create customer'))
          this.saving.set(false)
        },
      })
  }

  noop() {}

  onCountryChanged() {
    const states = countryStates[this.country] ?? []
    this.stateOptions.set(states.map((s) => ({ label: s, value: s })))
    this.state = ''
    this.city = ''
    this.cityOptions.set([])
  }

  onStateChanged() {
    const cities = stateCities[this.state] ?? []
    this.cityOptions.set(cities.map((c) => ({ label: c, value: c })))
    this.city = ''
  }

  validatePhone(event: KeyboardEvent) {
    const charCode = event.which ? event.which : event.keyCode
    if (charCode > 31 && (charCode < 48 || charCode > 57)) {
      event.preventDefault()
    }
  }
}
