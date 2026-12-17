import os
from pydantic_settings import BaseSettings
from pydantic import ConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "University Lost & Found Portal"
    API_V1_STR: str = "/api"
    
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "super_secret_signing_key_for_development_purposes_only")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./data/lostfound.db")
    ALLOWED_EMAIL_DOMAINS: str = os.getenv(
        "ALLOWED_EMAIL_DOMAINS",
        "christuniversity.in,btech.christuniversity.in",
    )
    SMTP_HOST: str = os.getenv("SMTP_HOST", "")
    SMTP_PORT: int = int(os.getenv("SMTP_PORT", "1025"))
    SMTP_USER: str = os.getenv("SMTP_USER", "")
    SMTP_PASSWORD: str = os.getenv("SMTP_PASSWORD", "")
    SMTP_FROM: str = os.getenv("SMTP_FROM", "CampusFind <noreply@christuniversity.in>")
    
    # Cloudinary Config (Optional, falls back to local storage)
    CLOUDINARY_CLOUD_NAME: str = os.getenv("CLOUDINARY_CLOUD_NAME", "")
    CLOUDINARY_API_KEY: str = os.getenv("CLOUDINARY_API_KEY", "")
    CLOUDINARY_API_SECRET: str = os.getenv("CLOUDINARY_API_SECRET", "")
    
    # Storage upload path for local fallback
    UPLOAD_DIR: str = "static/uploads"
    CLAIM_EVIDENCE_DIR: str = "private_uploads/claim_evidence"
    
    model_config = ConfigDict(case_sensitive=True)

settings = Settings()
