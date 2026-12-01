import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core'
import { NgIf } from '@angular/common'
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms'
import { Router } from '@angular/router'
import { InputTextModule } from 'primeng/inputtext'
import { PasswordModule } from 'primeng/password'
import { AuthStore } from '../../core/auth/auth.store'

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [NgIf, ReactiveFormsModule, InputTextModule, PasswordModule],
  styles: [`
    :host { display: block; height: 100vh; }

    .login-root {
      display: grid;
      grid-template-columns: 1fr 1fr;
      height: 100vh;
      overflow: hidden;
    }
    @media (max-width: 768px) {
      .login-root { grid-template-columns: 1fr; }
      .brand-panel { display: none; }
    }

    /* ── Brand Panel ── */
    .brand-panel {
      background: linear-gradient(145deg, #0a0f1e 0%, #0d1f3c 40%, #0a3558 80%, #0e4d7a 100%);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 3rem;
      position: relative;
      overflow: hidden;
    }
    .brand-panel::before {
      content: '';
      position: absolute;
      width: 600px; height: 600px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(56,189,248,0.12) 0%, transparent 70%);
      top: -150px; right: -200px;
      pointer-events: none;
    }
    .brand-panel::after {
      content: '';
      position: absolute;
      width: 400px; height: 400px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(99,102,241,0.1) 0%, transparent 70%);
      bottom: -100px; left: -100px;
      pointer-events: none;
    }
    .brand-logo { display: flex; align-items: center; gap: 0.75rem; }
    .brand-logo-box {
      width: 2.5rem; height: 2.5rem;
      border-radius: 0.6rem;
      background: rgba(255,255,255,0.1);
      border: 1px solid rgba(255,255,255,0.2);
      display: grid; place-items: center;
      font-weight: 800; font-size: 0.85rem;
      color: white; letter-spacing: 0.05em;
    }
    .brand-logo-text { color: rgba(255,255,255,0.9); font-size: 0.95rem; font-weight: 600; }

    .brand-hero { position: relative; z-index: 1; }
    .brand-hero-tag {
      display: inline-flex; align-items: center; gap: 0.4rem;
      background: rgba(56,189,248,0.15);
      border: 1px solid rgba(56,189,248,0.3);
      border-radius: 9999px;
      padding: 0.3rem 0.9rem;
      font-size: 0.72rem; font-weight: 600;
      color: #7dd3fc; letter-spacing: 0.06em;
      text-transform: uppercase;
      margin-bottom: 1.25rem;
    }
    .brand-hero h1 {
      font-size: 2.4rem; font-weight: 800;
      color: white; line-height: 1.15;
      letter-spacing: -0.02em;
      margin: 0 0 1rem;
    }
    .brand-hero p {
      font-size: 0.95rem; color: rgba(255,255,255,0.55);
      line-height: 1.7; margin: 0; max-width: 340px;
    }
    .brand-features { display: flex; flex-direction: column; gap: 0.85rem; position: relative; z-index: 1; }
    .brand-feature {
      display: flex; align-items: center; gap: 0.75rem;
      color: rgba(255,255,255,0.7); font-size: 0.82rem;
    }
    .brand-feature-dot {
      width: 1.75rem; height: 1.75rem; border-radius: 50%;
      background: rgba(56,189,248,0.15);
      border: 1px solid rgba(56,189,248,0.25);
      display: grid; place-items: center; flex-shrink: 0;
    }
    .brand-feature-dot .pi { font-size: 0.7rem; color: #38bdf8; }

    /* ── Form Panel ── */
    .form-panel {
      background: #f8fafc;
      display: flex; align-items: center; justify-content: center;
      padding: 2.5rem; position: relative;
    }
    .form-panel::before {
      content: '';
      position: absolute; inset: 0;
      background-image: radial-gradient(circle, rgba(148,163,184,0.15) 1px, transparent 1px);
      background-size: 28px 28px;
      pointer-events: none;
    }
    .form-card {
      position: relative; z-index: 1;
      width: 100%; max-width: 400px;
      background: white;
      border-radius: 1.25rem;
      border: 1px solid rgba(15,23,42,0.07);
      box-shadow: 0 4px 40px rgba(15,23,42,0.08), 0 1px 3px rgba(15,23,42,0.04);
      padding: 2.5rem 2.25rem;
    }
    .form-eyebrow {
      font-size: 0.7rem; font-weight: 700;
      letter-spacing: 0.14em; text-transform: uppercase;
      color: #0ea5e9; margin-bottom: 0.5rem;
    }
    .form-title {
      font-size: 1.65rem; font-weight: 800;
      color: #0f172a; letter-spacing: -0.02em;
      margin: 0 0 0.4rem;
    }
    .form-subtitle { font-size: 0.82rem; color: #64748b; margin: 0 0 2rem; }

    .form-field { margin-bottom: 1.15rem; }
    .form-label {
      display: block; font-size: 0.78rem;
      font-weight: 600; color: #374151; margin-bottom: 0.45rem;
    }
    .input-wrap { position: relative; }
    .field-icon {
      position: absolute; left: 0.85rem; top: 50%;
      transform: translateY(-50%);
      color: #94a3b8; font-size: 0.8rem;
      pointer-events: none; z-index: 2;
    }
    .input-wrap ::ng-deep input.p-inputtext {
      width: 100%;
      padding-left: 2.5rem !important;
      height: 2.8rem;
      border-radius: 0.65rem;
      border: 1.5px solid #e2e8f0;
      font-size: 0.875rem;
      background: #f8fafc;
      transition: border-color 150ms ease, box-shadow 150ms ease, background 150ms ease;
    }
    .input-wrap ::ng-deep input.p-inputtext:focus {
      border-color: #0ea5e9;
      box-shadow: 0 0 0 3px rgba(14,165,233,0.12);
      background: white;
      outline: none;
    }
    .input-wrap.pw ::ng-deep .p-password { width: 100%; display: block; }
    .input-wrap.pw ::ng-deep .p-password-input {
      width: 100%;
      padding-left: 2.5rem !important;
      height: 2.8rem;
      border-radius: 0.65rem;
      border: 1.5px solid #e2e8f0;
      font-size: 0.875rem;
      background: #f8fafc;
      transition: border-color 150ms ease, box-shadow 150ms ease, background 150ms ease;
    }
    .input-wrap.pw ::ng-deep .p-password-input:focus {
      border-color: #0ea5e9;
      box-shadow: 0 0 0 3px rgba(14,165,233,0.12);
      background: white; outline: none;
    }
    .error-box {
      display: flex; align-items: center; gap: 0.6rem;
      background: #fef2f2; border: 1px solid #fecaca;
      border-radius: 0.6rem; padding: 0.65rem 0.9rem;
      font-size: 0.82rem; color: #dc2626; margin-bottom: 1.15rem;
    }
    .submit-btn {
      width: 100%; height: 2.85rem;
      border-radius: 0.65rem;
      background: linear-gradient(135deg, #0284c7 0%, #0ea5e9 100%);
      border: 0; color: white;
      font-size: 0.875rem; font-weight: 700;
      cursor: pointer; letter-spacing: 0.03em;
      transition: opacity 160ms ease, transform 120ms ease, box-shadow 160ms ease;
      box-shadow: 0 4px 14px rgba(14,165,233,0.35);
      display: flex; align-items: center; justify-content: center; gap: 0.5rem;
    }
    .submit-btn:hover:not(:disabled) {
      opacity: 0.92; transform: translateY(-1px);
      box-shadow: 0 6px 20px rgba(14,165,233,0.4);
    }
    .submit-btn:active:not(:disabled) { transform: translateY(0); }
    .submit-btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .form-footer {
      margin-top: 1.5rem; padding-top: 1.25rem;
      border-top: 1px solid #f1f5f9;
      display: flex; align-items: center; gap: 0.5rem;
      font-size: 0.72rem; color: #94a3b8;
    }
    .form-footer .pi { color: #10b981; font-size: 0.7rem; }
  `],
  template: `
    <div class="login-root">

      <!-- Left brand panel -->
      <div class="brand-panel">
        <div class="brand-logo">
          <div class="brand-logo-box">CA</div>
          <span class="brand-logo-text">CA Firm ERP</span>
        </div>

        <div class="brand-hero">
          <div class="brand-hero-tag">
            <span class="pi pi-verified"></span> Practice Suite
          </div>
          <h1>Run your CA firm<br/>smarter.</h1>
          <p>An all-in-one ERP built for Chartered Accountant firms — tasks, billing, clients, compliance, and more unified in one platform.</p>
        </div>

        <div class="brand-features">
          <div class="brand-feature">
            <div class="brand-feature-dot"><span class="pi pi-th-large"></span></div>
            Taskboard &amp; team scheduling
          </div>
          <div class="brand-feature">
            <div class="brand-feature-dot"><span class="pi pi-wallet"></span></div>
            Billing, receipts &amp; collections
          </div>
          <div class="brand-feature">
            <div class="brand-feature-dot"><span class="pi pi-id-card"></span></div>
            DSC management &amp; compliance
          </div>
          <div class="brand-feature">
            <div class="brand-feature-dot"><span class="pi pi-chart-bar"></span></div>
            Real-time insights &amp; reports
          </div>
        </div>
      </div>

      <!-- Right form panel -->
      <div class="form-panel">
        <div class="form-card">
          <div class="form-eyebrow">Welcome back</div>
          <h2 class="form-title">Sign in to your account</h2>
          <p class="form-subtitle">Enter your firm credentials to continue.</p>

          <form [formGroup]="form" (ngSubmit)="submit()">
            <!-- Email -->
            <div class="form-field">
              <label class="form-label">Email address</label>
              <div class="input-wrap">
                <span class="field-icon pi pi-envelope"></span>
                <input pInputText formControlName="email" placeholder="name@yourfirm.com" />
              </div>
            </div>

            <!-- Password -->
            <div class="form-field">
              <label class="form-label">Password</label>
              <div class="input-wrap pw">
                <span class="field-icon pi pi-lock"></span>
                <p-password formControlName="password" [feedback]="false" [toggleMask]="true" placeholder="••••••••••"></p-password>
              </div>
            </div>

            <!-- Error -->
            <div class="error-box" *ngIf="error()">
              <span class="pi pi-exclamation-circle"></span>
              {{ error() }}
            </div>

            <!-- Submit -->
            <button class="submit-btn" type="submit" [disabled]="form.invalid || loading()">
              <span class="pi pi-spin pi-spinner" *ngIf="loading()"></span>
              <span class="pi pi-sign-in" *ngIf="!loading()"></span>
              {{ loading() ? 'Signing in…' : 'Sign in' }}
            </button>
          </form>

          <div class="form-footer">
            <span class="pi pi-shield-check"></span>
            Secured with encrypted sessions. Use HTTPS in production.
          </div>
        </div>
      </div>

    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPageComponent {
  private readonly fb = inject(FormBuilder)
  private readonly auth = inject(AuthStore)
  private readonly router = inject(Router)

  readonly loading = signal(false)
  readonly error = signal<string | null>(null)

  readonly form = this.fb.group({
    email: ['admin@demo.local', [Validators.required, Validators.email]],
    password: ['Admin@12345', [Validators.required]],
  })

  async submit() {
    if (this.form.invalid || this.loading()) return
    this.loading.set(true)
    this.error.set(null)
    try {
      const v = this.form.getRawValue()
      await this.auth.login({ email: v.email!, password: v.password! })
      const next = this.auth.user()?.defaultLandingPath || '/app/dashboard'
      await this.router.navigateByUrl(next)
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Login failed')
    } finally {
      this.loading.set(false)
    }
  }
}
