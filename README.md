# CampusFind

CampusFind is a full-stack Lost and Found portal designed for CHRIST University. It provides role-based reporting, public approved listings, ownership claims, administrative moderation, notifications, analytics, and audit trails.

> The application is a development implementation and requires institutional security review, SMTP configuration, database migration, and deployment hardening before real university use.

## Technology stack

### Frontend
- React 19
- Vite and TypeScript
- Tailwind CSS
- React Router
- Axios
- Lucide React
- Recharts

### Backend
- Python 3.11+
- FastAPI
- SQLAlchemy
- Pydantic
- Argon2/bcrypt password verification
- PyJWT
- ReportLab
- Scikit-learn
- Pytest

### Infrastructure
- SQLite for local development
- PostgreSQL for production
- Docker and Docker Compose
- Mailpit for local SMTP testing

## Architecture

```text
Browser
  |
  | HTTPS / JSON
  v
React SPA (Vite)
  |  /api routes
  v
FastAPI Application
  |-- API routers
  |   |-- auth
  |   |-- items
  |   |-- claims
  |   |-- users
  |   |-- analytics
  |   |-- reports
  |   `-- metadata
  |
  |-- core
  |   |-- settings
  |   |-- database session
  |   `-- authentication/RBAC
  |
  |-- models / Pydantic schemas
  v
SQLite (local) or PostgreSQL (production)
```

The frontend is a single-page application. FastAPI owns validation, role checks, database transactions, uploads, matching, notifications, and audit logging. Public item endpoints expose only approved listing fields; claim evidence and administrative operations require authentication and backend authorization.

See [ER_DIAGRAM.md](ER_DIAGRAM.md), [API_DOCUMENTATION.md](API_DOCUMENTATION.md), [DEPLOYMENT.md](DEPLOYMENT.md), and [TASKS.md](TASKS.md).

## Project structure

```text
CampusFind/
├── backend/
│   ├── app/
│   │   ├── api/          # FastAPI route modules
│   │   ├── core/         # Settings, security, and database
│   │   ├── models/       # SQLAlchemy entities
│   │   ├── schemas/      # Pydantic request/response models
│   │   ├── main.py       # Application assembly
│   │   └── seed.py       # Fictional development data
│   ├── tests/            # Pytest API tests
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── services/     # Axios API services
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   └── package.json
├── Dockerfile
├── docker-compose.yml
├── start.bat
└── documentation files
```

Generated environments, database files, build output, caches, uploads, and dependency directories are excluded by [.gitignore](.gitignore).

## Local setup on Windows

### Option 1: Docker Compose

```powershell
docker compose up --build
```

Services:
- Frontend: http://localhost:5173
- Backend: http://localhost:8000
- Swagger: http://localhost:8000/docs
- Mailpit: http://localhost:8025
- PostgreSQL: `localhost:5432`

### Option 2: Native startup

Double-click `start.bat`, or run:

```powershell
cd backend
python -m venv .venv
.\\.venv\\Scripts\\python.exe -m pip install -r requirements.txt
.\\.venv\\Scripts\\python.exe -m app.seed
.\\.venv\\Scripts\\python.exe -m uvicorn app.main:app --reload --port 8000
```

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

## Development accounts

Fictional data is created by `python -m app.seed`:

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@example.edu` | `adminpass` |
| Coordinator | `coord@example.edu` | `coordpass` |
| Student | `student1@example.edu` | `studentpass` |
| Student | `student2@example.edu` | `studentpass` |

Student accounts must use an approved university domain. Faculty accounts are assigned to existing accounts by an administrator; Faculty self-registration is not enabled. Administrator accounts must be provisioned directly in the database or through an institutional setup process, never through public registration.

Members can view their own pending reports and claim status. Claim evidence is stored outside the public static directory, with downloads limited to the claimant and authorized reviewers. Collection location is displayed after approval when an administrator has recorded one; appointment scheduling is not implemented.

## Environment variables

Copy `backend/.env.example` to `backend/.env` and configure:

| Variable | Purpose |
|---|---|
| `SECRET_KEY` | JWT signing secret; use a high-entropy production value |
| `DATABASE_URL` | SQLite or PostgreSQL connection URL |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access-token lifetime |
| `ALLOWED_EMAIL_DOMAINS` | Exact comma-separated approved domains |
| `SMTP_HOST` | SMTP server hostname |
| `SMTP_PORT` | SMTP server port |
| `SMTP_USER` | SMTP username |
| `SMTP_PASSWORD` | SMTP password |
| `SMTP_FROM` | Sender name and address |
| `CLOUDINARY_*` | Optional Cloudinary configuration |
| `CLAIM_EVIDENCE_DIR` | Private local storage directory for claim proof (not served as static files) |

## Tests

Backend:

```powershell
cd backend
.\\.venv\\Scripts\\python.exe -m pip install -r requirements.txt
.\\.venv\\Scripts\\python.exe -m pytest -q
```

Frontend:

```powershell
cd frontend
npm install
npm run build
npm run lint
```

## Security and deployment limitations

Before real deployment:
- Run Alembic migrations instead of relying on `create_all`.
- Replace SQLite only where appropriate.
- Configure production CORS and HTTPS cookies.
- Configure SMTP and OTP delivery.
- Add server-side sessions and CSRF protection.
- Configure durable private evidence storage and retention for production.
- Complete collection-code, QR, and handover workflows.
- Complete test coverage and security review.
