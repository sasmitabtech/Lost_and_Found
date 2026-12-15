from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import timedelta, datetime, timezone
import hashlib
import secrets
import smtplib
from email.message import EmailMessage

from app.core.database import get_db
from app.core.security import get_password_hash, verify_password, create_access_token, get_current_user
from app.models.database import User, AuditLog, EmailVerification, PasswordReset
from app.schemas.pydantic_models import (
    UserCreate, UserResponse, TokenResponse, LoginRequest,
    VerifyEmailRequest, ForgotPasswordRequest, ResetPasswordRequest,
)
from app.core.config import settings

router = APIRouter(prefix="/auth", tags=["auth"])

login_attempts: dict[str, list[datetime]] = {}


def is_authorised_domain(email: str) -> bool:
    domain = email.rsplit("@", 1)[-1].lower()
    configured = {
        item.strip().lower()
        for item in settings.ALLOWED_EMAIL_DOMAINS.split(",")
        if item.strip()
    }
    return domain in configured


def otp_hash(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def send_email(to: str, subject: str, body: str) -> None:
    if not settings.SMTP_HOST:
        return
    message = EmailMessage()
    message["From"] = settings.SMTP_FROM
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)
    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as smtp:
        if settings.SMTP_USER:
            smtp.starttls()
            smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        smtp.send_message(message)

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    email = str(user_in.email).lower()
    if not is_authorised_domain(email):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Use an approved CHRIST University email domain.",
        )

    # Check if user already exists
    existing_user = db.query(User).filter(User.email == email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email already exists."
        )
    
    # Hash password and create user
    hashed_password = get_password_hash(user_in.password)
    db_user = User(
        email=email,
        hashed_password=hashed_password,
        full_name=user_in.full_name,
        role="student",
        status="active"
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    # Create audit log
    audit = AuditLog(user_id=db_user.id, action="REGISTER", target_table="users", target_id=db_user.id)
    db.add(audit)
    db.commit()
    db.refresh(db_user)

    otp = f"{secrets.randbelow(1000000):06d}"
    verification = EmailVerification(
        user_id=db_user.id,
        otp_hash=otp_hash(otp),
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=10),
    )
    db.add(verification)
    db.commit()
    send_email(
        email,
        "CampusFind email verification",
        f"Your CampusFind verification OTP is {otp}. It expires in 10 minutes.",
    )
    
    return db_user

@router.post("/login", response_model=TokenResponse)
def login(login_data: LoginRequest, db: Session = Depends(get_db)):
    email = str(login_data.email).lower()
    now = datetime.now(timezone.utc)
    attempts = [
        attempted_at
        for attempted_at in login_attempts.get(email, [])
        if now - attempted_at < timedelta(minutes=15)
    ]
    if len(attempts) >= 5:
        raise HTTPException(status_code=429, detail="Too many login attempts. Try again later.")

    attempts.append(now)
    login_attempts[email] = attempts

    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect email or password"
        )
    
    if user.status == "suspended":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been suspended by an administrator."
        )
    
    pending_verification = db.query(EmailVerification).filter(
        EmailVerification.user_id == user.id,
        EmailVerification.used == False,
    ).first()
    if pending_verification:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Verify your college email before signing in.",
        )

    # Create access token
    access_token = create_access_token(data={"sub": user.email})

    # Create audit log
    audit = AuditLog(user_id=user.id, action="LOGIN", target_table="users", target_id=user.id)
    db.add(audit)
    db.commit()

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

# Endpoint for standard OAuth2 form login (Swagger UI compatibility)
@router.post("/oauth2-login", response_model=dict)
def oauth2_login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect email or password"
        )
    
    if user.status == "suspended":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been suspended by an administrator."
        )
        
    access_token = create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/verify-email")
def verify_email(payload: VerifyEmailRequest, db: Session = Depends(get_db)):
    email = str(payload.email).lower()
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=404, detail="Account not found")

    verification = db.query(EmailVerification).filter(
        EmailVerification.user_id == user.id,
        EmailVerification.used == False,
    ).order_by(EmailVerification.created_at.desc()).first()
    if not verification:
        raise HTTPException(status_code=400, detail="No active verification request")
    if verification.expires_at.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Verification OTP has expired")
    if verification.attempts >= 5:
        raise HTTPException(status_code=429, detail="Too many OTP attempts")
    if verification.otp_hash != otp_hash(payload.otp):
        verification.attempts += 1
        db.commit()
        raise HTTPException(status_code=400, detail="Invalid verification OTP")

    verification.used = True
    db.add(AuditLog(user_id=user.id, action="VERIFY_EMAIL", target_table="users", target_id=user.id))
    db.commit()
    return {"detail": "College email verified successfully"}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    email = str(payload.email).lower()
    user = db.query(User).filter(User.email == email).first()
    if user:
        token = secrets.token_urlsafe(32)
        reset = PasswordReset(
            user_id=user.id,
            token_hash=otp_hash(token),
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=30),
        )
        db.add(reset)
        db.commit()
        send_email(email, "CampusFind password reset", f"Reset token: {token}")
    return {"detail": "If the account exists, password reset instructions have been sent"}


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    reset = db.query(PasswordReset).filter(
        PasswordReset.token_hash == otp_hash(payload.token),
        PasswordReset.used == False,
    ).first()
    if not reset:
        raise HTTPException(status_code=400, detail="Invalid or used reset token")
    if reset.expires_at.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Reset token has expired")

    user = db.query(User).filter(User.id == reset.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Account not found")
    user.hashed_password = get_password_hash(payload.new_password)
    reset.used = True
    db.add(AuditLog(user_id=user.id, action="RESET_PASSWORD", target_table="users", target_id=user.id))
    db.commit()
    return {"detail": "Password reset successfully"}
