from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.core.security import get_current_user, RoleChecker
from app.models.database import Claim, Item, User, AuditLog, Notification
from app.schemas.pydantic_models import ClaimCreate, ClaimResponse, ClaimUpdate

router = APIRouter(prefix="/claims", tags=["claims"])

@router.post("", response_model=ClaimResponse, status_code=status.HTTP_201_CREATED)
def create_claim(claim_in: ClaimCreate, item_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Verify the item exists and is available
    item = db.query(Item).filter(Item.id == item_id, Item.is_deleted == False).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
        
    if item.status == "returned":
        raise HTTPException(status_code=400, detail="Item has already been returned to its owner")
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
    
    # Update item status to indicate a claim is submitted/pending verification
    item.status = "claim_submitted"
    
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
    # Coordinators and Admins can see all claims, Students only see their own claims
    if current_user.role in ["coordinator", "admin"]:
        query = db.query(Claim)
        if status:
            query = query.filter(Claim.status == status)
    else:
        query = db.query(Claim).filter(Claim.claimer_id == current_user.id)
        if status:
            query = query.filter(Claim.status == status)
            
    return query.order_by(Claim.created_at.desc()).all()

@router.get("/{claim_id}", response_model=ClaimResponse)
def read_claim(claim_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    claim = db.query(Claim).filter(Claim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
        
    # Check authorization
    if claim.claimer_id != current_user.id and current_user.role not in ["coordinator", "admin"]:
        raise HTTPException(status_code=403, detail="Not authorized to view this claim")
        
    return claim

@router.put("/{claim_id}", response_model=ClaimResponse)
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
        if new_status == "approved" and item.status == "approved":
            raise HTTPException(status_code=409, detail="This item already has an approved claim")

        claim.status = new_status

        # Modify corresponding item status and notify the claimant student
        if new_status == "approved":
            item.status = "approved"

            # Reject all other pending claims for this item
            other_claims = db.query(Claim).filter(
                Claim.item_id == item.id,
                Claim.id != claim.id,
                Claim.status == "pending"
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
            pending_count = db.query(Claim).filter(
                Claim.item_id == item.id,
                Claim.id != claim.id,
                Claim.status == "pending"
            ).count()

            if pending_count > 0:
                item.status = "claim_submitted"
            else:
                item.status = "available" if item.photo_url else "found"

            notif = Notification(
                user_id=claim.claimer_id,
                title="Claim Rejected",
                message=f"Your claim for '{item.title}' was rejected. Reason: {claim_update.rejection_reason or 'No details provided.'}"
            )
            db.add(notif)

        elif new_status == "more_info":
            # Item remains in claim_submitted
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
    
    return claim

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
