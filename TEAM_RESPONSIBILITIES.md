# CampusFind Team Responsibilities and Progress

**Project:** CHRIST University Lost and Found Portal  
**Progress reviewed:** 16 December 2026  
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
- Student and Admin/Coordinator roles exist; a Faculty role is not implemented.
- Item and claim APIs exist, but the complete workflows and final integration testing remain incomplete.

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

### Current progress: Partially implemented

- A student dashboard, item reporting form, item browsing/search, item detail view, and claim submission/tracking UI exist in `frontend/src/App.tsx`.
- Reporting supports item photographs, and claims accept a proof URL.
- A dedicated claim evidence file-upload flow is not implemented.
- Faculty-specific screens/access, collection scheduling/details, and a complete status timeline are not implemented.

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

## Cross-project gaps and decisions

- Confirm whether the project should retain the current FastAPI/SQLAlchemy architecture or migrate to the assigned Node.js/Express/MongoDB architecture before adding further backend features.
- Define and implement Faculty permissions and account provisioning.
- Complete collection scheduling, evidence uploads, status history, and charity lifecycle requirements.
- Expand backend and frontend automated tests before describing the system as complete.
- Configure institutional credentials, data handling, privacy, and security controls before any real-world deployment.

## Related project documentation

- `README.md` — setup, architecture, development accounts, and limitations
- `TASKS.md` — phased implementation checklist
- `API_DOCUMENTATION.md` — backend API reference
- `ER_DIAGRAM.md` — current relational database model
