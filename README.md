<<<<<<< HEAD
# Guardian: Campus Lost & Found SaaS Portal

A production-ready full-stack SaaS application for managing university Lost & Found workflows.

## Technology Stack

- **Backend**: Python FastAPI, SQLAlchemy ORM, SQLite database (ready for PostgreSQL), Pydantic schemas, JWT security, and ReportLab PDF generators.
- **Frontend**: React + Vite, TypeScript, Tailwind CSS v4, Lucide Icons, and Recharts analytics.

## Folder Directory Structure

```
├── backend/
│   ├── app/
│   │   ├── api/            # API Route definitions
│   │   ├── core/           # Security, config and database connection configurations
│   │   ├── models/         # SQLAlchemy schemas
│   │   ├── schemas/        # Pydantic validation structures
│   │   ├── main.py         # Application root & bootstrapping
│   │   └── seed.py         # Seed database runner
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── services/       # API axios utilities
│   │   ├── App.tsx         # Portals, routers, dashboards and actions
│   │   ├── index.css       # Core Tailwind layout
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
├── ER_DIAGRAM.md
├── API_DOCUMENTATION.md
└── README.md
```

---

## Installation & Getting Started

### ⚡ Easy Quick Start (Windows)

Simply double-click the [start.bat](file:///d:/Downloads/6-20260613T164137Z-3-001/6/start.bat) file in the root directory, or run it from the command prompt:
```cmd
start.bat
```
This script will automatically:
- Verify your Python and Node.js installations.
- Set up a Python virtual environment (`.venv`) and install backend dependencies.
- Seed the SQLite database (`lostfound.db`) if it doesn't exist.
- Install frontend Node dependencies.
- Launch the backend API (port 8000) and frontend React server (port 5173) in separate, monitored command windows.
- Open the application in your default browser.

---

### Manual Setup

### 1. Run the Backend API

Make sure Python (3.10+) is installed. Navigate to the `backend` folder:
```bash
cd backend
```

Install requirements:
```bash
pip install -r requirements.txt
```

Initialize files and seed test data:
```bash
python -m app.seed
```

Start the local development server:
```bash
uvicorn app.main:app --reload --port 8000
```
- The backend API runs at `http://localhost:8000`.
- Swagger docs will be interactive at `http://localhost:8000/docs`.

---

### 2. Run the Frontend React Application

Navigate to the `frontend` folder:
```bash
cd frontend
```

Install Node dependencies:
```bash
npm install
```

Start the Vite development web server:
```bash
npm run dev
```
- The frontend will be served at `http://localhost:5173`.

---

## Test Accounts

The following profiles have been pre-seeded for testing:
- **Admin**: `admin@example.edu` / Password: `adminpass`
- **Coordinator**: `coord@example.edu` / Password: `coordpass`
- **Student**: `student1@example.edu` / Password: `studentpass`
- **Student 2**: `student2@example.edu` / Password: `studentpass`
=======
# Lost_and_Found
>>>>>>> 8ab0aac9ed896f8f08a6e8fe78bf597e08a12b35
