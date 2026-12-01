## 1. Product Overview
A multi-tenant CRM + practice management system for Chartered Accountancy firms to run recurring compliance workflows, track time, bill/collect, and provide management visibility with auditability.
Designed as an enterprise SaaS product: secure-by-default, configurable workflows, strong RBAC, immutable audit logs, and scalable modular architecture.

## 2. Core Features

### 2.1 User Roles
| Role | Provisioning Method | Core Permissions |
|------|----------------------|------------------|
| SaaS Super Admin | Internal | Tenant provisioning, global ops controls, platform health (no tenant data access by default) |
| Tenant Owner / Partner Admin | Invite | Tenant setup, master data, RBAC, full visibility, approvals, sensitive billing actions |
| Partner | Invite | Portfolio visibility, approvals, dashboards, selective administration |
| Manager / Team Lead | Invite | Task assignment, review board, reporting for team, limited master data |
| Executive / Article / Staff | Invite | Work execution, task updates, time logs, attachments |
| Accounts / Billing | Invite | Invoicing, receipts, outstanding follow-ups, billing reports |
| Viewer / Auditor | Invite | Read-only across allowed modules + audit log access |

### 2.2 Feature Modules (Must-Have)
1. **Dashboard**: KPI tiles, due/overdue lists, quick operational widgets
2. **Client Management**: clients, groups, tags, contacts, status lifecycle
3. **Work Matrix**: service applicability matrix per client with templates + bulk actions
4. **Task Workflow**: task creation (matrix + ad-hoc), recurrence, checklists, dependencies, SLA/overdue
5. **Review Board**: maker-checker approval, rework loops, comments, attachments
6. **Time Tracker**: timer + manual entry, timesheet, approvals (optional), utilization reporting
7. **Billing + Receipts**: invoices, receipts allocation, TDS/waiver/credit/debit, outstanding register
8. **Core Reports**: productivity, overdue/aging, billing vs collection, client/service status
9. **RBAC + Setup**: roles, permissions, organization hierarchy, master data
10. **Imports**: clients/users/matrix/templates/opening outstanding/tasks (as approved)

### 2.3 Operational Enhancements
1. **Attendance**: daily marking, leaves (optional), monthly summaries
2. **Expenses**: capture, attach bill image, reimbursable flags, optional linkage to client/task
3. **Day Sheet**: daily operational summary (tasks/time/bills/receipts)
4. **Advanced Analytics**: revenue analysis and deeper operational metrics
5. **Reminder Automations**: outstanding reminders + overdue task nudges + escalation logs
6. **Bulk Utilities**: mass reassignment, matrix bulk updates, master cleanup, exports

### 2.4 Page Details (MVP)
| Page Name | Module Name | Feature Description |
|-----------|-------------|---------------------|
| Auth | Login, Forgot Password, MFA (optional) | Tenant-aware sign-in, session controls, password policy enforcement |
| Dashboard | KPI tiles | Active/Overdue/Closed tasks, customers count, hours logged, billing/outstanding summary |
| Dashboard | Due widgets | “Due today/tomorrow/month”, “Closed today/week/month”, “Hours today/week/month” |
| Global | Quick Switch | Switch company/branch/FY context and persist user preference |
| Clients | Client list | Data-dense table, global search, advanced filters, quick actions |
| Clients | Client detail | Contacts, identifiers (PAN/GSTIN/CIN), tags/groups, documents, timeline |
| Work Matrix | Matrix grid | Service columns, periodicity, owner/department, due-date logic, templates |
| Tasks | Task list | Advanced filters (client/service/period/assignee/status/due), bulk actions |
| Taskboard | Kanban board | Drag-drop between states (permissioned), WIP limits (optional) |
| Task detail | Execution | Checklists, attachments, comments, status transitions, audit view |
| Review Board | Approvals | Maker-checker queue, rework loop, final approval to close |
| Time Tracker | Timer | Start/stop timer on tasks, manual entry, billable tag |
| Timesheet | Weekly view | Summaries by day/client/service, edit window controls, export |
| Billing | Invoice list | Numbering by company/FY, statuses, linked tasks/services |
| Billing | Invoice detail | Line items, taxes (configurable), internal notes, attachments |
| Receipts | Receipt entry | Allocation to invoices (partial/full), TDS capture, adjustments |
| Outstanding | Register | Balance calc: bill - receipts - TDS - waiver +/- credit/debit; last reminder log |
| Reports | Core reports | Task aging, productivity, billing vs collection, matrix status snapshots |
| Imports | Import center | CSV/XLSX mapping, validation preview, error reporting, audit for imports |
| Setup | Masters | Service catalog, departments, groups, workflows, SLA rules, billing methods |
| Setup | RBAC | Roles, permissions, data-scope policies, IP restrictions (optional) |
| Audit | Audit logs | Immutable logs with actor, time, entity, before/after summaries |

## 3. Core Process

### 3.1 Client → Work Matrix → Task Generation
- Admin defines service catalog + periodicity rules.
- Admin/Manager sets client work matrix (bulk or by template).
- System generates recurring tasks per schedule or on demand for a period.
- Tasks get assigned to owner and reviewer; due dates computed per rule.

```mermaid
flowchart TD
  A["Create/Import Client"] --> B["Configure Work Matrix"]
  B --> C["Apply Template / Bulk Updates"]
  C --> D["Generate Tasks (Recurring/On-Demand)"]
  D --> E["Assign Owner + Reviewer"]
  E --> F["Execute Work + Attach Documents"]
  F --> G["Submit for Review"]
  G --> H["Approve & Close / Send Back for Rework"]
```

### 3.2 Task Execution → Time → Billing → Collection
- User logs time via timer/manual entry.
- Billing team creates invoice (structured from tasks or ad-hoc).
- Receipts get allocated; TDS/waiver/credit/debit recorded with audit trail.
- Outstanding reminders sent with logged last sent date and channel.

```mermaid
flowchart TD
  A["Task In Progress"] --> B["Time Logged"]
  B --> C["Task Completed / Under Review"]
  C --> D["Billing Created"]
  D --> E["Receipt Collected"]
  E --> F["Outstanding Updated"]
  F --> G["Reports & Analytics"]
```

## 4. User Interface Design

### 4.1 Design Style
- Visual direction: enterprise finance-tech, compact density, high legibility, low chrome
- Themes: light + dark mode with consistent semantic tokens and WCAG-aware contrast
- Layout: desktop-first, sticky top header, left sidebar navigation, content grid with cards and data tables
- Typography: professional, crisp, tabular-friendly numeric alignment, consistent spacing scale
- Data display: data-dense tables with column management, saved views, exports
- Interactions: command palette/global search, quick actions, keyboard-friendly navigation

### 4.2 Page Design Overview
| Page Name | Module Name | UI Elements |
|-----------|-------------|-------------|
| Dashboard | KPI tiles + widgets | Compact KPI cards, trend mini-sparklines, “due today” list with quick filters |
| Clients | Table + detail | Sticky table header, column chooser, quick filters, right-side detail panel option |
| Work Matrix | Grid | Horizontal scroll with frozen client columns, bulk edit drawer, template apply dialog |
| Taskboard | Kanban | Swimlanes by status, assignee chips, due date badges, drag-drop with permission checks |
| Billing/Outstanding | Register | Dense ledger-style table, totals row, aging filters, reminder history drawer |
| Reports | Analytics | Filters bar, charts + pivot-like tables, export actions, saved report presets |

### 4.3 Responsiveness
- Desktop-first for operational efficiency
- Tablet support for reading and approvals; limited drag-drop
- Mobile support focuses on “inbox views” (due tasks, approvals, quick time log)

## 5. Non-Functional Requirements (NFRs)
- Security: tenant isolation, RBAC, strong password policy, optional IP allowlist, HTTPS-only, secure cookies
- Auditability: immutable audit logs for critical events (billing/receipt edits, approvals, role changes)
- Performance: dashboard widgets load progressively; heavy reports async with caching where appropriate
- Scalability: consistent tenant scoping across modules; partition-ready schemas; background jobs for reminders
- Data governance: retention policy, export controls, data access logging, backup/restore strategy

## 6. Open Points (Need Confirmation)
1. Tenant boundaries: single tenant per CA firm vs multi-company within a tenant (recommended: one tenant = one firm, with multiple legal entities/branches inside).
2. Financial year/assessment year rules: default FY ranges and per-tenant override requirements.
3. Task workflow states: confirm default lifecycle and whether firms can fully customize transitions.
4. Time approvals: whether timesheets require manager approval and edit-lock window.
5. Billing tax model: GST handling scope (simple percentage vs multi-rate line items) and invoice PDF requirements.
6. Reminder channels: email only in MVP vs email + WhatsApp/SMS later.
