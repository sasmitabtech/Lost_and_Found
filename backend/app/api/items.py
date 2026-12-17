from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional
import os
from datetime import date, datetime
import secrets
from pathlib import Path

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.database import Item, User, Category, Building, AuditLog, Notification
from app.schemas.pydantic_models import ItemCreate, ItemResponse, ItemUpdate, PublicItemResponse, ItemMatchResponse
from app.core.config import settings

router = APIRouter(prefix="/items", tags=["items"])
MAX_PHOTO_SIZE = 5 * 1024 * 1024
IMAGE_SIGNATURES = {
    "image/jpeg": (".jpg", lambda data: data.startswith(b"\xff\xd8\xff")),
    "image/png": (".png", lambda data: data.startswith(b"\x89PNG\r\n\x1a\n")),
    "image/webp": (".webp", lambda data: len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP"),
}

@router.post("", response_model=ItemResponse, status_code=status.HTTP_201_CREATED)
def create_item(item_in: ItemCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Validate category and building
    category = db.query(Category).filter(Category.id == item_in.category_id).first()
    if not category:
        raise HTTPException(status_code=400, detail="Invalid Category ID")
        
    building = db.query(Building).filter(Building.id == item_in.building_id).first()
    if not building:
        raise HTTPException(status_code=400, detail="Invalid Building ID")

    db_item = Item(
        title=item_in.title,
        description=item_in.description,
        category_id=item_in.category_id,
        status="pending_review",
        building_id=item_in.building_id,
        location_details=item_in.location_details,
        event_date=item_in.event_date,
        event_time=item_in.event_time,
        color=item_in.color,
        brand=item_in.brand,
        unique_identifiers=item_in.unique_identifiers,
        photo_url=item_in.photo_url,
        reward=item_in.reward,
        contact_preference=item_in.contact_preference,
        storage_location=item_in.storage_location,
        reporter_id=current_user.id,
        is_deleted=False
    )
    db.add(db_item)
    db.commit()
    db.refresh(db_item)

    # Audit logging check
    audit = AuditLog(user_id=current_user.id, action=f"CREATE_ITEM_{db_item.status.upper()}", target_table="items", target_id=db_item.id)
    db.add(audit)
    
    # Notify coordinators if a new item is submitted
    coordinators = db.query(User).filter(User.role == "coordinator").all()
    for coord in coordinators:
        notif = Notification(
            user_id=coord.id,
            title=f"New {db_item.status.capitalize()} Item Reported",
            message=f"A new item '{db_item.title}' was reported as {db_item.status} at {building.name}."
        )
        db.add(notif)
        
    db.commit()
    return db_item

@router.get("/mine", response_model=List[ItemResponse])
def read_my_items(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(Item).filter(
        Item.reporter_id == current_user.id,
        Item.is_deleted == False,
    ).order_by(Item.created_at.desc()).all()


@router.get("", response_model=List[PublicItemResponse])
def read_items(
    q: Optional[str] = Query(None, description="Search query in title or description"),
    status: Optional[str] = Query(None, description="Filter by status (lost, found, available, claimed, returned)"),
    category_id: Optional[int] = Query(None, description="Filter by category"),
    building_id: Optional[int] = Query(None, description="Filter by building"),
    sort: str = Query("newest", pattern="^(newest|oldest)$"),
    limit: int = Query(60, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    query = db.query(Item).filter(
        Item.is_deleted == False,
        Item.status.notin_(["pending_review", "rejected"]),
    )
    
    if q:
        query = query.filter(
            or_(
                Item.title.ilike(f"%{q}%"),
                Item.description.ilike(f"%{q}%"),
                Item.brand.ilike(f"%{q}%"),
                Item.color.ilike(f"%{q}%")
            )
        )
    if status:
        query = query.filter(Item.status == status)
    if category_id:
        query = query.filter(Item.category_id == category_id)
    if building_id:
        query = query.filter(Item.building_id == building_id)
    ordering = Item.created_at.asc() if sort == "oldest" else Item.created_at.desc()
    return query.order_by(ordering).offset(offset).limit(limit).all()

@router.post("/upload", response_model=dict)
def upload_file(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in ["student", "faculty", "coordinator", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized to upload item photographs")

    content = file.file.read(MAX_PHOTO_SIZE + 1)
    if len(content) > MAX_PHOTO_SIZE:
        raise HTTPException(status_code=400, detail="Photograph exceeds the 5 MB size limit")

    detected_type = next(
        (content_type for content_type, (_, matches) in IMAGE_SIGNATURES.items() if matches(content)),
        None,
    )
    if detected_type is None or file.content_type != detected_type:
        raise HTTPException(status_code=400, detail="Only valid JPEG, PNG and WebP photographs are allowed")

    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    extension = IMAGE_SIGNATURES[detected_type][0]
    file_name = f"{secrets.token_hex(16)}{extension}"
    file_path = os.path.join(settings.UPLOAD_DIR, file_name)

    with open(file_path, "wb") as buffer:
        buffer.write(content)
        
    # Return path relative to server root
    return {"photo_url": f"/static/uploads/{file_name}"}

@router.get("/{item_id}", response_model=PublicItemResponse)
def read_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(Item).filter(
        Item.id == item_id,
        Item.is_deleted == False,
        Item.status.notin_(["pending_review", "rejected"]),
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item

@router.put("/{item_id}", response_model=ItemResponse)
def update_item(
    item_id: int, 
    item_update: ItemUpdate, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    item = db.query(Item).filter(Item.id == item_id, Item.is_deleted == False).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
        
    # Only reporter, coordinator, or admin can update
    if item.reporter_id != current_user.id and current_user.role not in ["coordinator", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized to update this item")
        
    update_data = item_update.model_dump(exclude_unset=True)
    if current_user.role in ["student", "faculty"] and {
        "status", "is_deleted", "storage_location"
    }.intersection(update_data):
        raise HTTPException(status_code=403, detail="Only staff can change moderation and collection fields")

    for field, value in update_data.items():
        setattr(item, field, value)
        
    db.commit()
    db.refresh(item)
    
    # Audit log entry check
    audit = AuditLog(user_id=current_user.id, action="UPDATE_ITEM", target_table="items", target_id=item.id)
    db.add(audit)
    db.commit()
    
    return item

@router.delete("/{item_id}", response_model=dict)
def delete_item(item_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    item = db.query(Item).filter(Item.id == item_id, Item.is_deleted == False).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
        
    # Only reporter, coordinator, or admin can delete
    if item.reporter_id != current_user.id and current_user.role not in ["coordinator", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized to delete this item")
        
    item.is_deleted = True
    
    # Audit log entry check
    audit = AuditLog(user_id=current_user.id, action="DELETE_ITEM", target_table="items", target_id=item.id)
    db.add(audit)
    db.commit()
    
    return {"detail": "Item successfully deleted"}

# AI-Assisted matching algorithm
@router.get("/{item_id}/matches", response_model=List[ItemMatchResponse])
def get_item_matches(item_id: int, db: Session = Depends(get_db)):
    item = db.query(Item).filter(
        Item.id == item_id,
        Item.is_deleted == False,
        Item.status.notin_(["pending_review", "rejected"]),
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
        
    # If the item is lost, search for matches in found/available items.
    # If the item is found, search for matches in lost items.
    target_status = ["found", "available"] if item.status == "lost" else ["lost"]
    
    candidates = db.query(Item).filter(
        Item.id != item_id,
        Item.is_deleted == False,
        Item.status.notin_(["pending_review", "rejected"]),
        Item.status.in_(target_status)
    ).all()
    
    matches = []
    for candidate in candidates:
        score = 0
        matching_reasons = []
        
        # 1. Category check (+25 points)
        if candidate.category_id == item.category_id:
            score += 25
            matching_reasons.append("Same category")
            
        # 2. Building check (+20 points)
        if candidate.building_id == item.building_id:
            score += 20
            matching_reasons.append("Same building location")
            
        # 3. Color check (+15 points)
        if candidate.color and item.color:
            if candidate.color.lower().strip() == item.color.lower().strip():
                score += 15
                matching_reasons.append("Matching color")
                
        # 4. Brand check (+15 points)
        if candidate.brand and item.brand:
            if candidate.brand.lower().strip() in item.brand.lower().strip() or item.brand.lower().strip() in candidate.brand.lower().strip():
                score += 15
                matching_reasons.append("Similar brand name")
                
        # 5. Title text matching check (up to +15 points)
        item_words = set(w.lower() for w in item.title.split() if len(w) > 2)
        cand_words = set(w.lower() for w in candidate.title.split() if len(w) > 2)
        common_words = item_words.intersection(cand_words)
        if common_words:
            word_score = min(15, len(common_words) * 5)
            score += word_score
            matching_reasons.append(f"Matching title keywords ({', '.join(common_words)})")
            
        # 6. Description text matching check (up to +10 points)
        desc_words_item = set(w.lower() for w in item.description.split() if len(w) > 3)
        desc_words_cand = set(w.lower() for w in candidate.description.split() if len(w) > 3)
        common_desc = desc_words_item.intersection(desc_words_cand)
        if common_desc:
            desc_score = min(10, len(common_desc) * 2)
            score += desc_score
            matching_reasons.append("Description similarity")
            
        if score > 20:
            matches.append({
                "item": candidate,
                "score": score,
                "reasons": matching_reasons
            })
            
    # Sort matches by score descending
    matches.sort(key=lambda x: x["score"], reverse=True)
    return matches
