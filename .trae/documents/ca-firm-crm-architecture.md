## 1. Architecture Design

```mermaid
flowchart TB
  U["Browser (CA Firm Users)"] --> FE["Frontend: Angular 18 + PrimeNG + Tailwind + Signals"]
  FE --> APIGW["API Layer: NestJS REST + WebSocket Gateway"]
  APIGW --> MODS["Modular Monolith: Domain Modules + Shared Kernel"]
  MODS --> DB["PostgreSQL (Multi-tenant data)"]
  MODS --> OBJ["Object Storage (S3-compatible) - Optional"]
  MODS --> MAIL["SMTP Provider - Optional"]

  subgraph MODS["NestJS Modular Monolith"]
    AUTH["Auth + Session"]
    TEN["Tenancy + Context"]
    IAM["Users + RBAC"]
    CRM["Clients + Contacts + Tags"]
    MATRIX["Work Matrix + Templates"]
    FLOW["Workflow + Tasks + Review Board"]
    TIME["Time Tracking + Timesheet"]
    BILL["Billing + Receipts + Outstanding"]
    OPS["Attendance + Expenses + Day Sheet"]
    RPT["Reports + Analytics"]
    IMP["Imports + Utilities"]
    NOTIF["Notifications + Reminders"]
    AUD["Audit Trail + Activity Log"]
  end
```

## 2. Technology Description
- Frontend: Angular@18+ (standalone APIs), PrimeNG, Tailwind CSS, Angular Signals, RxJS, Angular Router, Reactive Forms, Angular CDK, NgRx (only for cross-cutting app state like auth/session + global filters), ApexCharts or Chart.js
- Backend: NestJS@latest, TypeScript, modular monolith architecture, CQRS selectively (tasks, billing, audit), WebSocket for real-time notifications, validation pipes, guards, interceptors, exception filters, structured logging middleware
- Database: PostgreSQL@16+, Prisma ORM, migrations + seeders, indexing strategy, transactional consistency
- Infra: Docker, Docker Compose, Nginx (TLS termination + reverse proxy), environment-based configuration, production-ready logging (JSON)

## 3. Multi-Tenancy & Isolation Model
### 3.1 Recommended Model (Shared DB + Shared Schema)
- Every tenant-scoped table includes `tenantId` and is indexed with the primary access pattern.
- Backend enforces tenant scope at the data access layer:
  - Tenant context resolved from JWT + request headers (for SaaS admin APIs) and injected into request-scoped context.
  - Prisma middleware ensures `tenantId` is always applied to queries/mutations.
- Optional hardening for high-assurance deployments:
  - PostgreSQL Row Level Security (RLS) policies with `SET app.tenant_id = '...'` per connection.

### 3.2 Growth Path (Enterprise Isolation)
- Dedicated database per tenant for large firms or compliance requirements.
- Code remains unchanged by routing tenant connections via a connection resolver.

## 4. Backend Module Boundaries (NestJS)
### 4.1 Shared Kernel
- `ConfigModule`: environment config, schema validation
- `LoggerModule`: request correlation ID, structured logs, redaction
- `DatabaseModule`: Prisma client, transaction helpers
- `AuthModule`: password policy, session/JWT, refresh tokens, optional MFA hooks
- `TenancyModule`: tenant resolution, tenant-scoped guards, request context
- `AuditModule`: append-only audit events, entity activity timeline

### 4.2 Domain Modules (examples)
- `ClientsModule`: clients, groups, tags, contacts, documents metadata
- `WorkMatrixModule`: matrix entries, templates, bulk updates, rule evaluation hooks
- `TasksModule`: task lifecycle, recurrence, SLA rules, dependencies, checklists, attachments, comments
- `ReviewModule`: maker-checker actions, rework loops, approval policies
- `TimeModule`: timer sessions, manual time logs, timesheet summaries, approval window
- `BillingModule`: invoices, line items, numbering series, receipts, allocations, adjustments, outstanding register
- `ReportsModule`: query-optimized read models, cached aggregates, exports
- `ImportsModule`: upload, mapping, validation preview, background import job
- `NotificationsModule`: event-driven in-app notifications, websocket pushes, email adapters

## 5. Cross-Cutting Patterns
### 5.1 CQRS (Selective)
- Commands for state-changing flows that require auditing, validation, and transactions:
  - Task state transitions, review approvals, invoice creation, receipt allocation, adjustments
- Queries for read-heavy endpoints:
  - Dashboard aggregates, taskboard views, outstanding register, analytics

### 5.2 Domain Events
- Internal event bus (in-process) for:
  - Task overdue, task reassignment, review requested, invoice raised, receipt allocated
- Consumers:
  - Notification fan-out (WebSocket + email), audit recording, dashboard cache invalidation

### 5.3 Auditability (Immutable)
- Store audit events as append-only records with:
  - actor, timestamp, tenantId, entityType, entityId, action, metadata, diff summary
- Critical operations require reason codes (e.g., waiver/write-off, credit/debit adjustments).

### 5.4 Soft Deletes
- Standard columns: `deletedAt`, `deletedBy`
- Default queries exclude soft-deleted records; admin can restore (permissioned).

## 6. Frontend Architecture (Angular)
### 6.1 App Structure
- `core/`: auth, guards, interceptors, tenant context, global services, websocket client
- `shared/`: reusable table, filter bar, dialogs, form controls, validators, pipes
- `features/`: dashboard, clients, matrix, tasks, review, time, billing, reports, imports, setup
- `state/`: minimal NgRx slices for auth/session + notifications; feature-local state uses signals + RxJS

### 6.2 UI System
- Reusable table system:
  - column configuration, saved views, server-side pagination/sorting/filtering, export hooks
- Reusable form system:
  - schema-driven form sections, async validators, auto-save drafts where relevant
- Reusable dialog system:
  - confirmation, side drawers, bulk edit, attachment viewer, audit trail viewer

## 7. Route Definitions (Frontend)
| Route | Purpose |
|-------|---------|
| /login | Tenant-aware sign-in |
| /app/dashboard | KPI tiles + operational widgets |
| /app/clients | Client list |
| /app/clients/:id | Client detail |
| /app/matrix | Work matrix |
| /app/tasks | Tasks list |
| /app/taskboard | Kanban / review board entry |
| /app/tasks/:id | Task detail |
| /app/time/tracker | Timer |
| /app/time/timesheet | Timesheet |
| /app/billing/invoices | Invoices |
| /app/billing/outstanding | Outstanding register |
| /app/reports | Reports + analytics |
| /app/imports | Import center |
| /app/setup | Masters + RBAC |
| /app/audit | Audit logs |

## 8. API Definitions (Backend)
### 8.1 Conventions
- REST JSON APIs, versioned: `/api/v1/...`
- Tenant context:
  - JWT includes `tenantId`, `userId`, `roles`, `scopes`
  - All tenant APIs require authenticated context; SaaS admin uses separate realm/guard
- Pagination:
  - `page`, `pageSize`, `sort`, `filters` with a predictable schema
- Idempotency:
  - For payments/receipt allocations: support `Idempotency-Key` header

### 8.2 Example Endpoints (Representative)
| Method | Route | Purpose |
|--------|-------|---------|
| POST | /api/v1/auth/login | Sign in |
| GET | /api/v1/dashboard/summary | KPIs + widgets |
| GET | /api/v1/clients | List/filter clients |
| POST | /api/v1/clients | Create client |
| GET | /api/v1/matrix | Matrix view query |
| POST | /api/v1/matrix/bulk | Bulk updates + template apply |
| GET | /api/v1/tasks | List/filter tasks |
| POST | /api/v1/tasks | Create ad-hoc task |
| POST | /api/v1/tasks/:id/transition | Status transition (command) |
| POST | /api/v1/review/:taskId/submit | Submit for review |
| POST | /api/v1/review/:taskId/approve | Approve + close |
| POST | /api/v1/time/logs | Create time log |
| POST | /api/v1/billing/invoices | Create invoice |
| POST | /api/v1/billing/receipts | Create receipt |
| POST | /api/v1/billing/receipts/:id/allocate | Allocate receipt to invoices |
| GET | /api/v1/billing/outstanding | Outstanding register view |
| POST | /api/v1/imports | Start import job |
| GET | /api/v1/audit | Query audit events |

## 9. Server Architecture Diagram

```mermaid
flowchart LR
  C["Controller"] --> P["Pipes (Validation/Transform)"]
  P --> G["Guards (Auth/Tenant/RBAC)"]
  G --> I["Interceptors (Logging/Timeout/Response)"]
  I --> H["Command/Query Handlers"]
  H --> S["Domain Services"]
  S --> R["Repositories (Prisma)"]
  R --> D["PostgreSQL"]
  H --> E["Domain Events"]
  E --> N["Notifications (WS/Email)"]
  E --> A["Audit Append-only Store"]
```

## 10. Data Model
### 10.1 ER Diagram (High-Level)

```mermaid
erDiagram
  TENANT ||--o{ USER : "has"
  TENANT ||--o{ CLIENT : "owns"
  TENANT ||--o{ TASK : "runs"
  TENANT ||--o{ INVOICE : "issues"
  TENANT ||--o{ RECEIPT : "collects"

  CLIENT ||--o{ CLIENT_CONTACT : "has"
  CLIENT ||--o{ WORK_MATRIX_ENTRY : "applies"
  CLIENT ||--o{ TASK : "work"
  TASK ||--o{ TASK_COMMENT : "has"
  TASK ||--o{ TASK_ATTACHMENT : "has"
  TASK ||--o{ TIME_LOG : "tracks"

  INVOICE ||--o{ INVOICE_LINE : "contains"
  INVOICE ||--o{ RECEIPT_ALLOCATION : "allocated"
  RECEIPT ||--o{ RECEIPT_ALLOCATION : "allocates"

  TASK ||--o{ REVIEW_ACTION : "reviewed"
  USER ||--o{ TASK : "assigned"
  USER ||--o{ TIME_LOG : "logs"
  USER ||--o{ AUDIT_EVENT : "acts"
```

### 10.2 DDL & Indexing Strategy (Guidance)
- All primary entities include:
  - `id` (UUID), `tenantId`, `createdAt`, `createdBy`, `updatedAt`, `updatedBy`, `deletedAt`, `deletedBy`
- Indexes (representative):
  - `Client(tenantId, status, name)` + trigram index for search
  - `Task(tenantId, status, dueDate)` + `Task(tenantId, assigneeId, dueDate)`
  - `Invoice(tenantId, companyId, financialYear, invoiceNo)` unique
  - `Outstanding` is a read model (view/table) computed from invoices + allocations + adjustments

## 11. Security Controls
- Authentication: short-lived access token + refresh token rotation, device/session tracking
- Authorization: RBAC + data scopes (e.g., department-level, own-only, team-only)
- Tenant isolation: mandatory tenant guard + DB-level enforcement layer
- Input validation: DTO validation pipes, whitelist, forbidNonWhitelisted
- Output hardening: serialization to prevent leaking internal fields
- Rate limiting: per IP + per user for auth endpoints (configurable)
- Secrets management: env vars for local; production secret store compatibility (no secrets in repo)

## 12. Deployment & Operations
### 12.1 Docker Compose (baseline)
- `nginx`: reverse proxy, TLS, gzip/brotli, websocket upgrade
- `api`: NestJS service
- `web`: Angular build served by nginx (or separate container)
- `db`: PostgreSQL
- Optional: `minio` (attachments), `redis` (cache/queues if approved)

### 12.2 CI/CD (baseline)
- Lint + typecheck + test
- Build docker images
- Run migrations (safe strategy)
- Deploy with environment-specific config
