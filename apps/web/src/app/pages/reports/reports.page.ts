import { NgFor, NgClass } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, inject } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { ButtonModule } from 'primeng/button'
import { CheckboxModule } from 'primeng/checkbox'

type ReportItem = {
  label: string
  route: string
  icon: string
  iconBg: string
  iconColor: string
}

type ReportSection = { title: string; items: ReportItem[] }

@Component({
  selector: 'app-reports-page',
  standalone: true,
  imports: [NgFor, NgClass, FormsModule, ButtonModule, CheckboxModule],
  styles: [`
    :host {
      display: block;
      min-height: 100vh;
      background-color: #ffffff;
    }
  `],
  template: `
    <div class="px-6 py-4 font-sans text-slate-800 bg-white min-h-screen">
      
      <!-- Header Row (Like Screenshot) -->
      <div class="flex items-center justify-between border-b border-slate-200 pb-3 mb-6">
        <div class="flex items-center gap-2 text-blue-900">
          <i class="pi pi-list text-xl"></i>
          <h1 class="text-xl font-semibold">Reports</h1>
        </div>
        
        <div class="flex items-center gap-6 text-sm text-slate-600">
          <div class="flex items-center gap-2">
            <p-checkbox [binary]="true" inputId="defaultPage"></p-checkbox>
            <label for="defaultPage" class="cursor-pointer">Make this page default</label>
          </div>
          <button class="px-4 py-1.5 bg-[#f66d5b] hover:bg-[#e05b4a] text-white rounded shadow-sm flex items-center gap-2 font-medium transition-colors">
            <i class="pi pi-graduation-cap"></i> Learn
          </button>
        </div>
      </div>

      <!-- Sections -->
      <div class="flex flex-col gap-2">
         <div *ngFor="let section of sections" class="mb-4">
            
            <!-- Category Header -->
            <h2 class="text-lg text-slate-700 font-normal border-b border-slate-200 pb-2 mb-6">
               {{ section.title }}
            </h2>
            
            <!-- Grid of Icons -->
            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-y-10 gap-x-6 px-4">
               
               <div *ngFor="let item of section.items" 
                    class="flex flex-col items-center text-center cursor-pointer group"
                    (click)="router.navigateByUrl(item.route)">
                  
                  <!-- Icon Circle -->
                  <div class="w-14 h-14 rounded-full flex items-center justify-center mb-3 shadow-sm group-hover:shadow-md transition-shadow"
                       [ngClass]="item.iconBg">
                     <i class="pi text-2xl" [ngClass]="[item.icon, item.iconColor]"></i>
                  </div>
                  
                  <!-- Label -->
                  <span class="text-[13px] text-slate-800 group-hover:text-blue-600 transition-colors leading-tight px-2">
                     {{ item.label }}
                  </span>
               </div>

            </div>

         </div>
      </div>

    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsPageComponent {
  readonly router = inject(Router)

  readonly sections: ReportSection[] = [
    {
      title: 'Task Reports',
      items: [
        { label: 'Consolidated Task Report', icon: 'pi-file', iconBg: 'bg-amber-100', iconColor: 'text-amber-600', route: '/app/reports/consolidated-task-report' },
        { label: 'Task Status Tracker', icon: 'pi-check-square', iconBg: 'bg-teal-100', iconColor: 'text-teal-600', route: '/app/reports/task-status-tracker' },
        { label: 'MIS', icon: 'pi-chart-bar', iconBg: 'bg-orange-100', iconColor: 'text-orange-600', route: '/app/reports/mis' },
      ],
    },
    {
      title: 'Daysheet Reports',
      items: [
        { label: 'Daysheet Tracker', icon: 'pi-calendar-plus', iconBg: 'bg-blue-100', iconColor: 'text-blue-600', route: '/app/reports/daysheet-tracker' },
        { label: 'Daysheet Summary', icon: 'pi-book', iconBg: 'bg-sky-100', iconColor: 'text-sky-600', route: '/app/reports/daysheet-summary' },
        { label: 'Daysheet', icon: 'pi-calendar', iconBg: 'bg-indigo-100', iconColor: 'text-indigo-600', route: '/app/reports/daysheet' },
        { label: 'Attendance Register', icon: 'pi-id-card', iconBg: 'bg-purple-100', iconColor: 'text-purple-600', route: '/app/reports/attendance-register' },
        { label: 'Productive Hours Report', icon: 'pi-clock', iconBg: 'bg-emerald-100', iconColor: 'text-emerald-600', route: '/app/reports/productive-hours' },
        { label: 'Daysheet Vs Attendance Analysis', icon: 'pi-verified', iconBg: 'bg-blue-50', iconColor: 'text-blue-500', route: '/app/reports/daysheet-vs-attendance' },
        { label: 'Attendance Summary', icon: 'pi-users', iconBg: 'bg-indigo-50', iconColor: 'text-indigo-500', route: '/app/reports/attendance-summary' },
      ],
    },
    {
      title: 'Customer Reports',
      items: [
        { label: 'Customer Directory', icon: 'pi-user', iconBg: 'bg-rose-100', iconColor: 'text-rose-600', route: '/app/reports/customer-details' },
        { label: 'Account Summary', icon: 'pi-wallet', iconBg: 'bg-emerald-100', iconColor: 'text-emerald-600', route: '/app/reports/customer-account-summary' },
        { label: 'Groupwise Summary', icon: 'pi-objects-column', iconBg: 'bg-blue-100', iconColor: 'text-blue-600', route: '/app/reports/customer-groupwise-account-summary' },
        { label: 'Service Distribution', icon: 'pi-box', iconBg: 'bg-fuchsia-100', iconColor: 'text-fuchsia-600', route: '/app/reports/customer-service-report' },
        { label: 'Payment Outstanding', icon: 'pi-money-bill', iconBg: 'bg-red-100', iconColor: 'text-red-600', route: '/app/reports/payment-outstanding' },
      ],
    },
    {
      title: 'Financials & Invoicing',
      items: [
        { label: 'Invoice Summary', icon: 'pi-file-pdf', iconBg: 'bg-slate-100', iconColor: 'text-slate-600', route: '/app/reports/invoice-summary' },
        { label: 'Invoice Detailed', icon: 'pi-list', iconBg: 'bg-slate-100', iconColor: 'text-slate-600', route: '/app/reports/invoice-detailed' },
        { label: 'Receipt Register', icon: 'pi-credit-card', iconBg: 'bg-slate-100', iconColor: 'text-slate-600', route: '/app/reports/receipt-report' },
      ],
    },
    {
      title: 'Cost & Resource Analysis',
      items: [
        { label: 'Monthly Costing', icon: 'pi-dollar', iconBg: 'bg-green-100', iconColor: 'text-green-600', route: '/app/reports/monthly-cost' },
        { label: 'Client Cost Analysis', icon: 'pi-chart-pie', iconBg: 'bg-blue-100', iconColor: 'text-blue-600', route: '/app/reports/customer-cost-analysis' },
        { label: 'Team Costing', icon: 'pi-users', iconBg: 'bg-orange-100', iconColor: 'text-orange-600', route: '/app/reports/user-cost-analysis' },
      ],
    },
    {
      title: 'Performance & HR',
      items: [
        { label: 'Employee Efficiency', icon: 'pi-bolt', iconBg: 'bg-yellow-100', iconColor: 'text-yellow-600', route: '/app/reports/employee-performance' },
        { label: 'Resource Load', icon: 'pi-sliders-h', iconBg: 'bg-slate-100', iconColor: 'text-slate-600', route: '/app/reports/resource-utilization' },
        { label: 'Login Logs', icon: 'pi-shield', iconBg: 'bg-red-100', iconColor: 'text-red-600', route: '/app/reports/login-report' },
        { label: 'Employee Master', icon: 'pi-users', iconBg: 'bg-blue-100', iconColor: 'text-blue-600', route: '/app/reports/employee-master' },
      ],
    },
    {
      title: 'Practice Customization',
      items: [
        { label: 'Custom Report', icon: 'pi-cog', iconBg: 'bg-slate-200', iconColor: 'text-slate-700', route: '/app/reports/custom-report' },
      ]
    }
  ]
}
