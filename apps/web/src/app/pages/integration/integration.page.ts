import { ChangeDetectionStrategy, Component } from '@angular/core'
import { CommonModule } from '@angular/common'
import { ButtonModule } from 'primeng/button'
import { TooltipModule } from 'primeng/tooltip'

@Component({
  selector: 'app-integration-page',
  standalone: true,
  imports: [CommonModule, ButtonModule, TooltipModule],
  styles: [`
    .integration-wrapper {
      min-height: 100vh;
      background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
      padding: 1.5rem;
    }
    .dark .integration-wrapper {
      background: linear-gradient(135deg, #0b0f19 0%, #020617 100%);
    }

    .header-section {
      margin-bottom: 2rem;
    }

    .integration-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 1.25rem;
    }

    .integration-card {
      background: rgba(255, 255, 255, 0.7);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(15, 23, 42, 0.06);
      border-radius: 1rem;
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
      position: relative;
      overflow: hidden;
    }
    .dark .integration-card {
      background: rgba(30, 41, 59, 0.4);
      border-color: rgba(241, 245, 249, 0.08);
    }

    .integration-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 12px 24px -8px rgba(0,0,0,0.08);
      border-color: var(--accent-color);
    }

    .logo-container {
      height: 40px;
      display: flex;
      align-items: center;
      margin-bottom: 1rem;
    }

    .logo-text {
      font-size: 1.1rem;
      font-weight: 800;
      letter-spacing: -0.01em;
    }

    .description {
      font-size: 0.8rem;
      line-height: 1.5;
      color: #64748b;
      margin-bottom: 1.5rem;
      flex-grow: 1;
      text-align: left;
    }
    .dark .description {
      color: #94a3b8;
    }

    .connect-btn {
      width: 100%;
      border-radius: 0.6rem !important;
      padding: 0.5rem !important;
      font-weight: 700 !important;
      font-size: 0.75rem !important;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .api-key-box {
      font-family: monospace;
      font-size: 10px;
      padding: 0.25rem 0.5rem;
      background: #f1f5f9;
      border-radius: 4px;
      color: #475569;
      margin-bottom: 1rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .dark .api-key-box { background: #1e293b; color: #94a3b8; }

    .card-dropbox { --accent-color: #0061ff; }
    .card-onedrive { --accent-color: #0078d4; }
    .card-gdrive { --accent-color: #34a853; }
    .card-razorpay { --accent-color: #3395ff; }
    .card-paypal { --accent-color: #003087; }
    .card-tally { --accent-color: #f44336; }
    .card-leads { --accent-color: #8b5cf6; }
    .card-webform { --accent-color: #10b981; }

    .status-badge {
      position: absolute;
      top: 0.75rem;
      right: 0.75rem;
      font-size: 9px;
      font-weight: 700;
      padding: 0.2rem 0.5rem;
      border-radius: 2rem;
      background: rgba(15, 23, 42, 0.04);
      color: #94a3b8;
    }

    .logo-dropbox { color: #0061ff; }
    .logo-onedrive { color: #0078d4; }
    .logo-gdrive { color: #34a853; }
    .logo-razorpay { color: #3395ff; }
    .logo-paypal { color: #003087; }
    .logo-tally { color: #f44336; }
    .logo-leads { color: #8b5cf6; }
    .logo-webform { color: #10b981; }
  `],
  template: `
    <div class="integration-wrapper">
      <div class="header-section">
        <div class="flex items-center gap-2 text-blue-500 font-bold text-[10px] uppercase tracking-widest mb-1">
          <span class="h-1 w-6 bg-blue-500 rounded-full"></span>
          Ecosystem
        </div>
        <h1 class="text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-1">
          App Integrations
        </h1>
        <p class="text-slate-500 dark:text-slate-400 text-sm">
          Connect your favorite cloud services directly to ERPCA.
        </p>
      </div>

      <div class="integration-grid">
        <!-- Dropbox -->
        <div class="integration-card card-dropbox">
          <span class="status-badge">Storage</span>
          <div class="logo-container">
            <div class="logo-text logo-dropbox flex items-center gap-2">
              <i class="pi pi-box"></i> Dropbox
            </div>
          </div>
          <p class="description">Link your DROPBOX account for document storage.</p>
          <button pButton label="Connect" class="connect-btn p-button-primary" icon="pi pi-link"></button>
        </div>

        <!-- OneDrive -->
        <div class="integration-card card-onedrive">
          <span class="status-badge">Storage</span>
          <div class="logo-container">
            <div class="logo-text logo-onedrive flex items-center gap-2">
              <i class="pi pi-cloud"></i> OneDrive
            </div>
          </div>
          <p class="description">Connect your Microsoft ONEDRIVE account securely.</p>
          <button pButton label="Connect" class="connect-btn p-button-info" icon="pi pi-link"></button>
        </div>

        <!-- Google Drive -->
        <div class="integration-card card-gdrive">
          <span class="status-badge">Storage</span>
          <div class="logo-container">
            <div class="logo-text logo-gdrive flex items-center gap-2">
              <i class="pi pi-google"></i> Google Drive
            </div>
          </div>
          <p class="description">Link your Google Drive account to sync ecosystem files.</p>
          <button pButton label="Connect" class="connect-btn p-button-success" icon="pi pi-link"></button>
        </div>

        <!-- Razorpay -->
        <div class="integration-card card-razorpay">
          <span class="status-badge">Payments</span>
          <div class="logo-container">
            <div class="logo-text logo-razorpay">Razorpay</div>
          </div>
          <p class="description">Collect payments online with automated invoicing.</p>
          <button pButton label="Connect" class="connect-btn p-button-info p-button-outlined" icon="pi pi-credit-card"></button>
        </div>

        <!-- PayPal -->
        <div class="integration-card card-paypal">
          <span class="status-badge">Payments</span>
          <div class="logo-container">
            <div class="logo-text logo-paypal flex items-center gap-2">
              <i class="pi pi-paypal"></i> PayPal
            </div>
          </div>
          <p class="description">Enable international payments and fast settlements.</p>
          <button pButton label="Connect" class="connect-btn p-button-primary p-button-outlined" icon="pi pi-credit-card"></button>
        </div>

        <!-- Tally -->
        <div class="integration-card card-tally">
          <span class="status-badge">Accounting</span>
          <div class="logo-container">
            <div class="logo-text logo-tally">Tally .ERP 9</div>
          </div>
          <p class="description">Sync billing and receipts directly with TALLY.</p>
          <button pButton label="How to Install" class="connect-btn p-button-danger" icon="pi pi-cog"></button>
        </div>

        <!-- Lead Management -->
        <div class="integration-card card-leads">
          <span class="status-badge">Marketing</span>
          <div class="logo-container">
            <div class="logo-text logo-leads flex items-center gap-2">
              <i class="pi pi-users"></i> Lead Management
            </div>
          </div>
          <p class="description">Connect leads from website, campaigns, and social media.</p>
          <div class="api-key-box">
            <span>API Key: <b>OTgz</b></span>
            <i class="pi pi-copy cursor-pointer hover:text-indigo-500"></i>
          </div>
          <button pButton label="API Collection" class="connect-btn p-button-help p-button-outlined" icon="pi pi-code"></button>
        </div>

        <!-- Web-form -->
        <div class="integration-card card-webform">
          <span class="status-badge">Utilities</span>
          <div class="logo-container">
            <div class="logo-text logo-webform flex items-center gap-2">
              <i class="pi pi-external-link"></i> Web-form
            </div>
          </div>
          <p class="description">Embed ERPCA login form directly into your website.</p>
          <button pButton label="Connect" class="connect-btn p-button-success p-button-outlined" icon="pi pi-link"></button>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IntegrationPageComponent {}
