from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Dict

from app.core.database import get_db
from app.core.security import get_current_user, RoleChecker
from app.models.database import User, Item, Claim, Category, Building
from app.schemas.pydantic_models import DashboardStats, ChartDataPoint

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/public-stats")
def get_public_stats(db: Session = Depends(get_db)):
    lost_items = db.query(Item).filter(
        Item.status == "lost",
        Item.is_deleted == False,
    ).count()
    found_items = db.query(Item).filter(
        Item.status.in_(["found", "available"]),
        Item.is_deleted == False,
    ).count()
    recovered_items = db.query(Item).filter(
        Item.status == "returned",
        Item.is_deleted == False,
    ).count()
    active_listings = db.query(Item).filter(
        Item.status.in_(["lost", "found", "available"]),
        Item.is_deleted == False,
    ).count()
    return {
        "lost_items": lost_items,
        "found_items": found_items,
        "recovered_items": recovered_items,
        "active_listings": active_listings,
    }

@router.get("/stats", response_model=DashboardStats)
def get_stats(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Standard statistics
    lost_items = db.query(Item).filter(Item.status == "lost", Item.is_deleted == False).count()
    found_items = db.query(Item).filter(Item.status == "found", Item.is_deleted == False).count()
    claim_requests = db.query(Claim).count()
    items_returned = db.query(Item).filter(Item.status == "returned", Item.is_deleted == False).count()
    
    pending_claims = db.query(Claim).filter(Claim.status == "pending").count()
    approved_claims = db.query(Claim).filter(Claim.status == "approved").count()
    rejected_claims = db.query(Claim).filter(Claim.status == "rejected").count()

    stats = {
        "lost_items": lost_items,
        "found_items": found_items,
        "claim_requests": claim_requests,
        "items_returned": items_returned,
        "pending_claims": pending_claims,
        "approved_claims": approved_claims,
        "rejected_claims": rejected_claims
    }

    # Only include user stats if admin
    if current_user.role == "admin":
        stats["total_users"] = db.query(User).count()
        stats["active_students"] = db.query(User).filter(User.role == "student", User.status == "active").count()
        stats["coordinators"] = db.query(User).filter(User.role == "coordinator").count()
        
    return stats


@router.get("/my-stats")
def get_my_stats(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    reports = db.query(Item).filter(
        Item.reporter_id == current_user.id,
        Item.is_deleted == False,
    )
    claims = db.query(Claim).filter(Claim.claimer_id == current_user.id)
    return {
        "my_reports": reports.count(),
        "my_claims": claims.count(),
        "pending_claims": claims.filter(Claim.status.in_(["pending", "under_review", "more_info"])).count(),
        "items_returned": claims.join(Item, Claim.item_id == Item.id).filter(Item.status == "returned").count(),
    }

@router.get("/charts/category", response_model=List[ChartDataPoint])
def get_category_chart(db: Session = Depends(get_db)):
    results = db.query(
        Category.name, 
        func.count(Item.id)
    ).join(Item, Item.category_id == Category.id)\
     .filter(Item.is_deleted == False)\
     .group_by(Category.name).all()
     
    return [ChartDataPoint(name=r[0], value=float(r[1])) for r in results]

@router.get("/charts/building", response_model=List[ChartDataPoint])
def get_building_chart(db: Session = Depends(get_db)):
    results = db.query(
        Building.code, 
        func.count(Item.id)
    ).join(Item, Item.building_id == Building.id)\
     .filter(Item.is_deleted == False)\
     .group_by(Building.code).all()
     
    return [ChartDataPoint(name=r[0], value=float(r[1])) for r in results]

@router.get("/charts/monthly-reports", response_model=List[ChartDataPoint])
def get_monthly_reports(db: Session = Depends(get_db)):
    # For SQLite, group by strftime, for other databases adjust or use standard sqlite formatting.
    # We will make it sqlite compatible since that is our local dev stack, and write it in a clean way.
    results = db.query(
        func.strftime("%Y-%m", Item.created_at).label("month"),
        func.count(Item.id)
    ).filter(Item.is_deleted == False)\
     .group_by("month")\
     .order_by("month")\
     .limit(6).all()
     
    # Convert month format like "2026-06" to name like "Jun 2026"
    months_map = {
        "01": "Jan", "02": "Feb", "03": "Mar", "04": "Apr", "05": "May", "06": "Jun",
        "07": "Jul", "08": "Aug", "09": "Sep", "10": "Oct", "11": "Nov", "12": "Dec"
    }
    
    chart_data = []
    for r in results:
        if not r[0]:
            continue
        parts = r[0].split("-")
        if len(parts) == 2:
            label = f"{months_map.get(parts[1], parts[1])} {parts[0]}"
            chart_data.append(ChartDataPoint(name=label, value=float(r[1])))
            
    # Default placeholder data if database has no items yet
    if not chart_data:
        chart_data = [
            ChartDataPoint(name="Jan 2026", value=0),
            ChartDataPoint(name="Feb 2026", value=0),
            ChartDataPoint(name="Mar 2026", value=0)
        ]
        
    return chart_data

@router.get("/charts/claim-success", response_model=List[ChartDataPoint])
def get_claim_success_rate(db: Session = Depends(get_db)):
    total = db.query(Claim).count()
    if total == 0:
        return [
            ChartDataPoint(name="Approved", value=0),
            ChartDataPoint(name="Rejected", value=0),
            ChartDataPoint(name="Pending", value=0)
        ]
        
    approved = db.query(Claim).filter(Claim.status == "approved").count()
    rejected = db.query(Claim).filter(Claim.status == "rejected").count()
    pending = db.query(Claim).filter(Claim.status == "pending").count()
    
    return [
        ChartDataPoint(name="Approved", value=approved),
        ChartDataPoint(name="Rejected", value=rejected),
        ChartDataPoint(name="Pending", value=pending)
    ]
