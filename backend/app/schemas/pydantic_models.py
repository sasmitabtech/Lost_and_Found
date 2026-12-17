from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import date, datetime

# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: str = "student"
    status: str = "active"

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None
    status: Optional[str] = None

class UserResponse(UserBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class VerifyEmailRequest(BaseModel):
    email: EmailStr
    otp: str

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

# Category Schemas
class CategoryBase(BaseModel):
    name: str
    slug: str

class CategoryResponse(CategoryBase):
    id: int

    class Config:
        from_attributes = True

# Building Schemas
class BuildingBase(BaseModel):
    name: str
    code: str

class BuildingResponse(BuildingBase):
    id: int

    class Config:
        from_attributes = True

# Item Schemas
class ItemBase(BaseModel):
    title: str
    description: str
    category_id: int
    status: str = "lost"  # lost, found, available, claimed, returned
    building_id: int
    location_details: str
    event_date: date
    event_time: Optional[str] = None
    color: Optional[str] = None
    brand: Optional[str] = None
    unique_identifiers: Optional[str] = None
    photo_url: Optional[str] = None
    reward: Optional[float] = None
    contact_preference: Optional[str] = None
    storage_location: Optional[str] = None

class ItemCreate(ItemBase):
    pass

class ItemUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[int] = None
    status: Optional[str] = None
    building_id: Optional[int] = None
    location_details: Optional[str] = None
    event_date: Optional[date] = None
    event_time: Optional[str] = None
    color: Optional[str] = None
    brand: Optional[str] = None
    unique_identifiers: Optional[str] = None
    photo_url: Optional[str] = None
    reward: Optional[float] = None
    contact_preference: Optional[str] = None
    storage_location: Optional[str] = None
    is_deleted: Optional[bool] = None

class ItemResponse(ItemBase):
    id: int
    reporter_id: int
    reporter: UserResponse
    category: CategoryResponse
    building: BuildingResponse
    is_deleted: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class PublicItemResponse(BaseModel):
    id: int
    title: str
    description: str
    category_id: int
    status: str
    building_id: int
    event_date: date
    event_time: Optional[str] = None
    color: Optional[str] = None
    brand: Optional[str] = None
    photo_url: Optional[str] = None
    category: CategoryResponse
    building: BuildingResponse
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ItemMatchResponse(BaseModel):
    item: PublicItemResponse
    score: int
    reasons: List[str]

# Claim Schemas
class ClaimCreate(BaseModel):
    description: str
    unique_features: str
    what_was_inside: Optional[str] = None
    lost_date: Optional[date] = None
    lost_location: Optional[str] = None
    proof_url: Optional[str] = None
    contact_number: Optional[str] = None

class ClaimUpdate(BaseModel):
    status: Optional[str] = None  # pending, approved, rejected, more_info
    rejection_reason: Optional[str] = None


class ClaimEvidenceResponse(BaseModel):
    id: int
    original_name: str
    content_type: str
    file_size: int
    created_at: datetime

    class Config:
        from_attributes = True


class ClaimResponse(BaseModel):
    id: int
    item_id: int
    claimer_id: int
    description: str
    unique_features: str
    what_was_inside: Optional[str] = None
    lost_date: Optional[date] = None
    lost_location: Optional[str] = None
    proof_url: Optional[str] = None
    status: str
    rejection_reason: Optional[str] = None
    contact_number: Optional[str] = None
    created_at: datetime
    claimer: UserResponse
    item: PublicItemResponse
    evidence: List[ClaimEvidenceResponse] = Field(default_factory=list)
    collection_location: Optional[str] = None

    class Config:
        from_attributes = True


class ClaimReviewResponse(ClaimResponse):
    item: ItemResponse

# Notification Schemas
class NotificationResponse(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True

# AuditLog Schemas
class AuditLogResponse(BaseModel):
    id: int
    user_id: Optional[int]
    action: str
    target_table: str
    target_id: Optional[int]
    timestamp: datetime
    user: Optional[UserResponse]

    class Config:
        from_attributes = True

# Analytics & Dashboard Schemas
class DashboardStats(BaseModel):
    total_users: Optional[int] = None
    active_students: Optional[int] = None
    coordinators: Optional[int] = None
    lost_items: int
    found_items: int
    claim_requests: int
    items_returned: int
    pending_claims: int
    approved_claims: int
    rejected_claims: int

class ChartDataPoint(BaseModel):
    name: str
    value: float
