# Production Deployment Instructions

Follow these steps to deploy the CampusFind Lost and Found Portal to production.

---

## 1. Database Setup (PostgreSQL)

Deploy a PostgreSQL database instance using a cloud provider (e.g., Render PostgreSQL, AWS RDS, or Supabase).
1. Obtain the external connection string (e.g., `postgresql://db_user:db_password@db_host:5432/db_name`).
2. Provide this database URL to the backend environment variables as `DATABASE_URL`.

---

## 2. Backend Deployment (FastAPI on Render)

1. Sign in to [Render](https://render.com/) and create a new **Web Service**.
2. Connect your Git repository.
3. Configure the following service settings:
   - **Environment**: `Python`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `python -m uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Add the following **Environment Variables**:
   - `DATABASE_URL`: Your production PostgreSQL URL.
   - `SECRET_KEY`: A secure random secret string for signing JWT tokens.
   - `ACCESS_TOKEN_EXPIRE_MINUTES`: Expiration time for authentication tokens (e.g., `10080` for 7 days).
   - `CLOUDINARY_CLOUD_NAME`: (Optional) Cloudinary cloud configuration.
   - `CLOUDINARY_API_KEY`: (Optional) Cloudinary API key.
   - `CLOUDINARY_API_SECRET`: (Optional) Cloudinary API secret.

---

## 3. Frontend Deployment (React + Vite on Vercel)

1. Sign in to [Vercel](https://vercel.com/) and import the project.
2. Select the `frontend` folder as the root directory of the project.
3. Configure the framework preset as **Vite**.
4. Configure the build settings:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`
5. In `frontend/src/services/api.ts`, update `API_BASE_URL` to point to your live Render backend URL (e.g., `https://your-backend.onrender.com/api`).
6. Deploy the project. Vercel will build and serve your static asset routes.
