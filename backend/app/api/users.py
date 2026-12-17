from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.core.security import get_current_user, RoleChecker
from app.models.database import User, AuditLog, Notification
from app.schemas.pydantic_models import UserResponse, UserUpdate, NotificationResponse, AuditLogResponse

router = APIRouter(prefix="/users", tags=["users"])

@router.get("", response_model=List[UserResponse])
def get_users(db: Session = Depends(get_db), current_user: User = Depends(RoleChecker(["admin"]))):
    return db.query(User).order_by(User.id.desc()).all()

@router.put("/{user_id}/status", response_model=UserResponse)
def update_user_status(
    user_id: int,
    status_update: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["admin"]))
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    if status_update.status:
        if status_update.status not in ["active", "suspended"]:
            raise HTTPException(status_code=400, detail="Invalid status value")
        user.status = status_update.status
        
    if status_update.role:
        if status_update.role not in ["student", "faculty", "coordinator", "admin"]:
            raise HTTPException(status_code=400, detail="Invalid role value")
        user.role = status_update.role
        
    db.commit()
    db.refresh(user)
    
    # Audit log check
    audit = AuditLog(
        user_id=current_user.id,
        action=f"UPDATE_USER_STATUS_TO_{user.status.upper()}",
        target_table="users",
        target_id=user.id
    )
    db.add(audit)
    db.commit()
    
    return user

@router.get("/notifications", response_model=List[NotificationResponse])
def get_my_notifications(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(Notification).filter(Notification.user_id == current_user.id).order_by(Notification.created_at.desc()).all()

@router.put("/notifications/{notif_id}/read", response_model=dict)
def mark_notification_read(notif_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    notif = db.query(Notification).filter(Notification.id == notif_id, Notification.user_id == current_user.id).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    notif.is_read = True
    db.commit()
    return {"detail": "Notification marked as read"}

@router.get("/audit-logs", response_model=List[AuditLogResponse])
def get_audit_logs(db: Session = Depends(get_db), current_user: User = Depends(RoleChecker(["admin"]))):
    return db.query(AuditLog).order_by(AuditLog.timestamp.desc()).all()
