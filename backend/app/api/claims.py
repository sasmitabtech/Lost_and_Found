from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List, Optional
from pathlib import Path
import os
import secrets

from app.core.database import get_db
from app.core.security import get_current_user, RoleChecker
from app.models.database import Claim, ClaimEvidence, Item, User, AuditLog, Notification
from app.schemas.pydantic_models import ClaimCreate, ClaimResponse, ClaimReviewResponse, ClaimEvidenceResponse, ClaimUpdate
from app.core.config import settings

router = APIRouter(prefix="/claims", tags=["claims"])
MAX_EVIDENCE_FILE_SIZE = 5 * 1024 * 1024
MAX_EVIDENCE_FILES_PER_CLAIM = 5
EVIDENCE_TYPES = {
    "image/jpeg": (".jpg", lambda data: data.startswith(b"\xff\xd8\xff")),
    "image/png": (".png", lambda data: data.startswith(b"\x89PNG\r\n\x1a\n")),
    "image/webp": (".webp", lambda data: len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP"),
    "application/pdf": (".pdf", lambda data: data.startswith(b"%PDF-")),
}

@router.post("", response_model=ClaimResponse, status_code=status.HTTP_201_CREATED)
def create_claim(claim_in: ClaimCreate, item_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role not in ["student", "faculty"]:
        raise HTTPException(status_code=403, detail="Only students and faculty can submit ownership claims")

    # Verify the item exists and is available
    item = db.query(Item).filter(Item.id == item_id, Item.is_deleted == False).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    if item.status not in ["found", "available"]:
        raise HTTPException(status_code=400, detail="Only found items can be claimed")
    if item.reporter_id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot claim an item that you reported")
        
    # Check if this user already has a pending claim for this item
    existing = db.query(Claim).filter(
        Claim.item_id == item_id,
        Claim.claimer_id == current_user.id,
        Claim.status.in_(["pending", "under_review", "more_info"])
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="You already have a pending claim for this item")

    # Create the claim
    db_claim = Claim(
        item_id=item_id,
        claimer_id=current_user.id,
        description=claim_in.description,
        unique_features=claim_in.unique_features,
        what_was_inside=claim_in.what_was_inside,
        lost_date=claim_in.lost_date,
        lost_location=claim_in.lost_location,
        proof_url=claim_in.proof_url,
        contact_number=claim_in.contact_number,
        status="pending"
    )
    db.add(db_claim)
    
    db.flush()

    # Save audit log
    audit = AuditLog(user_id=current_user.id, action="SUBMIT_CLAIM", target_table="claims", target_id=None)
    db.add(audit)
    
    # Create notification for coordinators
    coordinators = db.query(User).filter(User.role == "coordinator").all()
    for coord in coordinators:
        notif = Notification(
            user_id=coord.id,
            title="New Item Claim Submitted",
            message=f"Student {current_user.full_name} submitted a claim for '{item.title}'."
        )
        db.add(notif)
        
    db.commit()
    db.refresh(db_claim)
    return db_claim

@router.get("", response_model=List[ClaimResponse])
def read_claims(
    status: Optional[str] = Query(None, description="Filter by claim status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["student", "faculty"]:
        raise HTTPException(status_code=403, detail="Use the claims review view to access claim records")
    query = db.query(Claim).filter(Claim.claimer_id == current_user.id)
    if status:
        query = query.filter(Claim.status == status)
    claims = query.order_by(Claim.created_at.desc()).all()
    return [
        ClaimResponse.model_validate(claim).model_copy(update={
            "collection_location": claim.item.storage_location if claim.status == "approved" else None
        })
        for claim in claims
    ]

@router.get("/review", response_model=List[ClaimReviewResponse])
def review_claims(
    status: Optional[str] = Query(None, description="Filter by claim status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["coordinator", "admin"])),
):
    query = db.query(Claim)
    if status:
        query = query.filter(Claim.status == status)
    return query.order_by(Claim.created_at.desc()).all()

@router.get("/{claim_id}", response_model=ClaimResponse)
def read_claim(claim_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
        
    if claim.claimer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this claim")
    return ClaimResponse.model_validate(claim).model_copy(update={
        "collection_location": claim.item.storage_location if claim.status == "approved" else None
    })

@router.post("/{claim_id}/evidence", response_model=ClaimEvidenceResponse, status_code=status.HTTP_201_CREATED)
def upload_claim_evidence(
    claim_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    if claim.claimer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the claimant can upload ownership evidence")
    if claim.status not in ["pending", "more_info"]:
        raise HTTPException(status_code=400, detail="Evidence can only be uploaded to an open claim")
    if len(claim.evidence) >= MAX_EVIDENCE_FILES_PER_CLAIM:
        raise HTTPException(status_code=400, detail="A claim can have at most five evidence files")

    content = file.file.read(MAX_EVIDENCE_FILE_SIZE + 1)
    if not content:
        raise HTTPException(status_code=400, detail="The evidence file is empty")
    if len(content) > MAX_EVIDENCE_FILE_SIZE:
        raise HTTPException(status_code=400, detail="Evidence file exceeds the 5 MB size limit")

    detected_type = next(
        (content_type for content_type, (_, matches) in EVIDENCE_TYPES.items() if matches(content)),
        None,
    )
    if detected_type is None or file.content_type != detected_type:
        raise HTTPException(status_code=400, detail="Evidence must be a valid JPEG, PNG, WebP or PDF file")

    original_name = Path((file.filename or "evidence").replace("\\", "/")).name[:255]
    storage_key = f"{secrets.token_hex(24)}{EVIDENCE_TYPES[detected_type][0]}"
    evidence_directory = Path(settings.CLAIM_EVIDENCE_DIR)
    evidence_directory.mkdir(parents=True, exist_ok=True)
    evidence_path = evidence_directory / storage_key
    with evidence_path.open("xb") as evidence_file:
        evidence_file.write(content)

    evidence = ClaimEvidence(
        claim_id=claim.id,
        original_name=original_name or "evidence",
        storage_key=storage_key,
        content_type=detected_type,
        file_size=len(content),
    )
    db.add(evidence)
    db.commit()
    db.refresh(evidence)
    return evidence

@router.get("/evidence/{evidence_id}")
def download_claim_evidence(
    evidence_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    evidence = db.query(ClaimEvidence).filter(ClaimEvidence.id == evidence_id).first()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence file not found")
    if evidence.claim.claimer_id != current_user.id and current_user.role not in ["coordinator", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized to access this evidence file")

    evidence_path = Path(settings.CLAIM_EVIDENCE_DIR) / evidence.storage_key
    if not evidence_path.is_file():
        raise HTTPException(status_code=404, detail="Evidence file is no longer available")
    return FileResponse(
        evidence_path,
        media_type=evidence.content_type,
        filename=evidence.original_name,
        content_disposition_type="attachment",
        headers={"X-Content-Type-Options": "nosniff"},
    )

@router.put("/{claim_id}", response_model=ClaimReviewResponse)
def update_claim_status(
    claim_id: int,
    claim_update: ClaimUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    claim = db.query(Claim).filter(Claim.id == claim_id).with_for_update().first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    item = db.query(Item).filter(Item.id == claim.item_id).first()

    # Only coordinators and admins can take actions on claims; enforce here
    if current_user.role not in ["coordinator", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized to modify claims")

    if claim_update.status:
        new_status = claim_update.status.lower()
        if new_status not in ["approved", "rejected", "more_info"]:
            raise HTTPException(status_code=400, detail="Invalid claim status")

        # Only administrators can approve claims
        if new_status == "approved" and current_user.role != "admin":
            raise HTTPException(status_code=403, detail="Only administrators can approve claims")
        if new_status == "approved" and item.status in ["approved", "returned"]:
            raise HTTPException(status_code=409, detail="This item already has an approved claim")

        claim.status = new_status

        # Modify corresponding item status and notify the claimant student
        if new_status == "approved":
            item.status = "approved"

            # Reject all other pending claims for this item
            other_claims = db.query(Claim).filter(
                Claim.item_id == item.id,
                Claim.id != claim.id,
                Claim.status.in_(["pending", "under_review", "more_info"])
            ).all()
            for oc in other_claims:
                oc.status = "rejected"
                oc.rejection_reason = "Another claim was approved for this item."
                notif = Notification(
                    user_id=oc.claimer_id,
                    title="Claim Rejected",
                    message=f"Your claim for '{item.title}' was rejected because another claim was approved."
                )
                db.add(notif)

            notif = Notification(
                user_id=claim.claimer_id,
                title="Claim Approved!",
                message=f"Your claim for '{item.title}' has been approved. Please coordinate with the front desk for pick up."
            )
            db.add(notif)

        elif new_status == "rejected":
            claim.rejection_reason = claim_update.rejection_reason

            # Check if there are other pending claims before reverting item status
            notif = Notification(
                user_id=claim.claimer_id,
                title="Claim Rejected",
                message=f"Your claim for '{item.title}' was rejected. Reason: {claim_update.rejection_reason or 'No details provided.'}"
            )
            db.add(notif)

        elif new_status == "more_info":
            notif = Notification(
                user_id=claim.claimer_id,
                title="Claim Updates Required",
                message=f"The coordinator has requested more information for your claim on '{item.title}'."
            )
            db.add(notif)
            
    db.commit()
    db.refresh(claim)
    
    # Audit log entry check
    audit = AuditLog(
        user_id=current_user.id, 
        action=f"CLAIM_{claim.status.upper()}", 
        target_table="claims", 
        target_id=claim.id
    )
    db.add(audit)
    db.commit()
    
    return ClaimReviewResponse.model_validate(claim).model_copy(update={
        "collection_location": item.storage_location if claim.status == "approved" else None
    })

# Additional action: Mark item returned to owner
@router.post("/{claim_id}/return", response_model=dict)
def mark_item_returned(
    claim_id: int, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(RoleChecker(["coordinator", "admin"]))
):
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
        
    if claim.status != "approved":
        raise HTTPException(status_code=400, detail="Cannot return item. Claim must be approved first.")
        
    item = db.query(Item).filter(Item.id == claim.item_id).first()
    item.status = "returned"
    
    # Send notification to claimant
    notif = Notification(
        user_id=claim.claimer_id,
        title="Item Returned Successfully",
        message=f"Your claim for '{item.title}' is completed. The item has been marked as returned."
    )
    db.add(notif)
    
    # Audit logging check
    audit = AuditLog(
        user_id=current_user.id,
        action="ITEM_RETURNED",
        target_table="items",
        target_id=item.id
    )
    db.add(audit)
    db.commit()
    
    return {"detail": "Item marked as returned, claim closed."}
