# CampusFind Implementation Checklist

## Phase 1 - Project setup and database
- [x] PostgreSQL/Docker deployment configuration
- [ ] Complete normalised schema and migration history
- [ ] Preserve seed data and remove merge-conflict artifacts
- [ ] ER diagram and architecture documentation

## Phase 2 - Authentication and user management
- [x] College-domain registration validation
- [x] OTP email verification backend
- [ ] Password reset/change workflows
- [ ] Suspended-account enforcement
- [ ] Secure session and CSRF controls
- [x] Prevent public admin registration

## Phase 3 - Student dashboard and item reporting
- [x] Existing responsive dashboard
- [ ] Lost/found report forms
- [ ] Report edit/withdraw/recovery workflows
- [ ] Photograph validation and private-detail handling

## Phase 4 - Search and item browsing
- [x] Approved-listing-only public browse filtering
- [ ] Search, filters, sorting and pagination
- [ ] Public item details
- [ ] Similar-items matching

## Phase 5 - Admin dashboard and moderation
- [ ] Pending report queue
- [ ] Report approve/reject/redact workflow
- [ ] Student management and audit logs
- [ ] Live database analytics

## Phase 6 - Ownership claims
- [ ] Structured claim evidence submission
- [ ] Duplicate and conflicting-claim protection
- [ ] Verification centre
- [ ] Claim status history and decisions

## Phase 7 - Collection and handover
- [ ] Collection code and QR generation
- [ ] Expiry and reservation handling
- [ ] Handover receipt and recovery status

## Phase 8 - Notifications and matching
- [ ] In-app/email notifications
- [ ] TF-IDF/cosine/weighted matching
- [ ] Message centre

## Phase 9 - Analytics and exports
- [ ] Live charts
- [ ] CSV/PDF exports
- [ ] Data-retention settings

## Phase 10 - Testing and documentation
- [ ] Backend unit/API tests
- [ ] Frontend production build
- [ ] Playwright end-to-end tests
- [ ] Windows and deployment instructions
