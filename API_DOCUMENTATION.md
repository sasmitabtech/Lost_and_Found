# REST API Documentation

The backend service is powered by FastAPI and automatically exposes interactive Swagger UI documentation at:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

Below is a breakdown of the primary endpoints configured on the router.

---

## Authentication Endpoints (`/api/auth`)

### 1. Register User
- **URL**: `/api/auth/register`
- **Method**: `POST`
- **Payload**:
  ```json
  {
    "email": "student@example.edu",
    "password": "securepassword",
    "full_name": "John Doe",
    "role": "student"
  }
  ```
- **Response**: `201 Created` with User Details.

### 2. Login User
- **URL**: `/api/auth/login`
- **Method**: `POST`
- **Payload**:
  ```json
  {
    "email": "student@example.edu",
    "password": "securepassword"
  }
  ```
- **Response**: `200 OK` with JWT `access_token` and User profile.

---

## Item Endpoints (`/api/items`)

### 1. List Items (with optional parameters)
- **URL**: `/api/items`
- **Method**: `GET`
- **Query Params**:
  - `q`: Search keywords
  - `status`: Filter by item status
  - `category_id`: Filter by Category ID
  - `building_id`: Filter by Building ID
  - `sort`: `newest` (default) or `oldest`
  - `limit`: Maximum 100 results (default 60)
  - `offset`: Pagination offset
- **Access**: Returns moderated listing fields only; exact locations, reporter details, and private item identifiers are not returned.

### 2. List My Reports
- **URL**: `/api/items/mine`
- **Method**: `GET`
- **Access**: Authenticated reporter; includes reports pending review.

### 3. Create Lost/Found Report
- **URL**: `/api/items`
- **Method**: `POST`
- **Payload**: Pydantic schema matching Item details.

### 4. Heuristic Matches Recommendation
- **URL**: `/api/items/{id}/matches`
- **Method**: `GET`
- **Response**: List of candidate matching items with scoring percentages.

### 5. Upload Item Image
- **URL**: `/api/items/upload`
- **Method**: `POST`
- **Payload**: Authenticated `Multipart/form-data` image upload (JPEG, PNG, or WebP; maximum 5 MB).

---

## Claim Endpoints (`/api/claims`)

### 1. Submit Claim Application
- **URL**: `/api/claims`
- **Method**: `POST`
- **Query Params**: `item_id`
- **Payload**: Pydantic schema containing explanation of ownership and verification checklist inputs.
- **Access**: Student or Faculty account; only found/available items may be claimed.

### 2. Upload Claim Evidence
- **URL**: `/api/claims/{claim_id}/evidence`
- **Method**: `POST`
- **Payload**: Claimant-authenticated multipart file upload (JPEG, PNG, WebP, or PDF; maximum 5 MB per file and five files per claim).
- **Download**: `GET /api/claims/evidence/{evidence_id}` is limited to the claimant and Coordinator/Admin reviewers.

### 3. List My Claims / Review Claims
- `GET /api/claims` returns the authenticated member’s claims.
- `GET /api/claims/review` returns claims for authorized Coordinators/Admins.

### 4. Update Claim Status (Coordinator Action)
- **URL**: `/api/claims/{claim_id}`
- **Method**: `PUT`
- **Payload**:
  ```json
  {
    "status": "approved",
    "rejection_reason": null
  }
  ```

### 5. Complete Item Return (Coordinator Action)
- **URL**: `/api/claims/{claim_id}/return`
- **Method**: `POST`
- **Response**: Closes claim, updates item status to `returned`.

---

## User Control & Audit Trails (`/api/users`)

### 1. Suspend / Activate User (Admin Action)
- **URL**: `/api/users/{user_id}/status`
- **Method**: `PUT`

### 2. List Notifications
- **URL**: `/api/users/notifications`
- **Method**: `GET`

### 3. Read System Audit Logs (Admin Action)
- **URL**: `/api/users/audit-logs`
- **Method**: `GET`

---

## PDF Generation (`/api/reports`)

### 1. Download PDF Report
- **URL**: `/api/reports/pdf`
- **Method**: `GET`
- **Response**: Letter-size programmatic PDF file download.
