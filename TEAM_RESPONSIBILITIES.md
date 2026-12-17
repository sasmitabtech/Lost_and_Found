# CampusFind Team Responsibilities and Progress

**Project:** CHRIST University Lost and Found Portal  
**Progress reviewed:** 17 December 2026
**Status:** Student-developed prototype; not approved for production deployment.

This document records the team assignments and an implementation snapshot based on the repository at the review date. “Implemented” means there is working code evidence in the current project; it does not mean production-ready or fully tested.

## 1. Rachel — Backend and Database Integration

### Responsibilities
- Design the database schemas.
- Implement authentication and role-based access for Admin, Student, and Faculty.
- Develop backend APIs and connect frontend modules.
- Implement item status updates and data management.
- Integrate modules and coordinate final testing.

### Deliverables
- Database schemas
- Authentication APIs
- Backend/frontend integration
- Final working application

### Current progress: Partially implemented

- SQLAlchemy database models, FastAPI APIs, authentication, and API client integration exist.
- The current implementation uses SQLite for local development and supports PostgreSQL configuration.
- **Stack difference:** the repository uses Python/FastAPI/SQLAlchemy, not the assigned Node.js/Express/MongoDB stack.
- Student, Faculty, Coordinator, and Admin roles are supported. Public registration creates Student accounts; an Admin can assign Faculty or Coordinator access.
- Item and claim APIs exist, but the complete workflows and final integration testing remain incomplete.

### Remaining work

- Confirm whether to keep the repository's FastAPI/SQLAlchemy stack or migrate to the originally assigned Node.js/Express/MongoDB stack before extending the backend.
- Complete the database migration history and define a repeatable production migration process.
- Finish backend/frontend integration for the outstanding collection and charity workflows with the responsible team members.
- Review authentication, session/CSRF protections, account provisioning, and deployment configuration before any real-world use.
- Expand backend/API tests and coordinate end-to-end integration testing.

## 2. Sasmita — Student and Faculty Module

### Responsibilities
- Develop the student/faculty dashboard.
- Implement lost-item reporting.
- Develop found-item browsing and search.
- Implement item descriptions and detail pages.
- Enable claims with proof-of-ownership upload.
- Display claim status and collection details.

### Deliverables
- Student/faculty interface
- Claim submission module

### Current progress: Implemented for Student and Faculty member flows

- Student and Faculty accounts share an authenticated dashboard with personal report/claim counts, recent activity, and a dedicated “My Reports” view that includes reports pending review.
- Members can withdraw their own pending reports from “My Reports”; this is covered by a backend API test.
- Lost/found reporting, item-photo upload, category/building/status/keyword filtering, public item details, and heuristic matching are connected to the backend.
- Claim submission supports ownership explanations and up to five private JPEG, PNG, WebP, or PDF evidence files (5 MB each). Downloads are restricted to the claimant and authorized reviewers.
- “My Claims” shows claim status, rejection feedback, a status-stepper view, evidence downloads/additional uploads, and the collection location when an approved claim has one.
- Browsing responses omit private verification fields and exact locations. Claim review uses a separate staff-authorized API.
- Faculty uses the same member UI and claim/report permissions as Student; an Admin assigns Faculty roles. There is no separate faculty-specific screen or self-service Faculty signup.
- The app does not schedule collection appointments. If no approved collection location is recorded, the UI says so rather than inventing collection instructions. The status stepper reflects current status; it is not an event-history audit timeline.

### Remaining work

- Coordinate with Ashle on collection scheduling; the member UI currently shows a collection location when one is recorded, but does not show or manage appointments.
- Confirm with the team whether Faculty needs a distinct screen or permissions; currently Faculty uses the Student member flows.
- Work with Ann on end-to-end and responsive-device testing of reporting, browsing, claims, evidence uploads, and status display.
- Add a historical claim-status timeline only if the team requires an audit history in the member interface; the current stepper shows the present status, not past events.

## 3. Ashle — Admin Module

### Responsibilities
- Develop the admin dashboard and found-item registration.
- Support images, found location, date, and description.
- Manage pending claims and approve/reject them with reasons.
- Schedule collections and update returned-item status.

### Deliverables
- Admin dashboard
- Item and claim management interface

### Current progress: Partially implemented

- Admin account management, category/building configuration, and audit-log views exist.
- Claim review, administrator approval, rejection with a reason, additional-information requests, and marking an approved item returned exist.
- Item reporting includes a found-item option and image upload, but there is no dedicated end-to-end admin item inventory/moderation workflow.
- Collection scheduling and collection-management workflows are not implemented.

### Remaining work

- Complete the admin-side item inventory and moderation flow, including review of found-item reports and their photos, locations, dates, and descriptions.
- Implement collection appointment scheduling and management, including the collection details shown to the claimant.
- Connect claim approval and item-return updates to the collection workflow, and coordinate member-facing behavior with Sasmita.
- Add tests for admin moderation, claim decisions, and collection/return lifecycle actions.

## 4. Joshiny — Item Lifecycle and Charity Management

### Responsibilities
- Calculate item age and time unclaimed.
- Calculate six-month charity eligibility and display countdowns.
- Mark items eligible for charity.
- Record charity handovers and maintain donation history.

### Deliverables
- Item-age tracking
- Six-month eligibility workflow
- Charity management module

### Current progress: Not implemented

The repository does not currently contain item-age or six-month eligibility calculations, charity status, charity handover records, or donation history.

### Remaining work

- Define and implement item-age tracking and the six-month unclaimed eligibility rule, including how eligibility is calculated and displayed.
- Add an admin workflow to review and mark eligible items for charity.
- Record charity handovers and provide a searchable donation/transfer history.
- Coordinate item status and data-model changes with Rachel, and cover eligibility boundaries and handovers with tests.

## 5. Ann — UI/UX, Notifications, and Testing

### Responsibilities
- Define reusable visual design, navigation, login, and registration.
- Implement notifications for claim and collection events.
- Test workflows and report defects.
- Prepare screenshots and a prototype demonstration.

### Deliverables
- UI design system
- Notification module
- Testing report
- Demo preparation

### Current progress: Partially implemented

- The frontend has a shared CHRIST-inspired navy/gold design, responsive navigation, and login/registration screens.
- In-app notifications can be listed and marked read; some claim outcomes generate notifications.
- Collection scheduling notifications, an end-to-end workflow test suite, a QA report, and demo screenshots are not present.
- The backend currently has a small set of API tests; frontend build validation has been run, but broad responsive/device and Playwright workflow testing remains outstanding.

### Remaining work

- Complete and document end-to-end tests for registration/login, reporting, browsing, claim evidence, moderation, and item return.
- Test responsive layouts and key workflows across supported browsers/devices; report and track defects.
- Extend notifications to cover collection appointments and other workflow outcomes once those features are implemented.
- Prepare a QA/test summary, current screenshots, and a prototype demonstration.
- Review and address frontend lint warnings that affect maintainability, while keeping production build checks passing.

## Cross-project gaps and decisions

- Confirm whether the project should retain the current FastAPI/SQLAlchemy architecture or migrate to the assigned Node.js/Express/MongoDB architecture before adding further backend features.
- Add faculty-specific permissions/screens only if Faculty should differ from Student, and define an institutional account-provisioning process.
- Complete collection appointment scheduling/history and the charity lifecycle.
- Expand backend and frontend automated tests before describing the system as complete.
- Configure institutional credentials, data handling, privacy, and security controls before any real-world deployment.

## Related project documentation

- `README.md` — setup, architecture, development accounts, and limitations
- `TASKS.md` — phased implementation checklist
- `API_DOCUMENTATION.md` — backend API reference
- `ER_DIAGRAM.md` — current relational database model
