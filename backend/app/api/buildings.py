from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.core.security import get_current_user, RoleChecker
from app.models.database import Building, User
from app.schemas.pydantic_models import BuildingResponse, BuildingBase

router = APIRouter(prefix="/buildings", tags=["buildings"])

@router.get("", response_model=List[BuildingResponse])
def get_buildings(db: Session = Depends(get_db)):
    return db.query(Building).all()

@router.post("", response_model=BuildingResponse, status_code=status.HTTP_201_CREATED)
def create_building(
    building: BuildingBase,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["admin"]))
):
    existing = db.query(Building).filter(Building.code == building.code).first()
    if existing:
        raise HTTPException(status_code=400, detail="Building code already exists")
    db_build = Building(name=building.name, code=building.code)
    db.add(db_build)
    db.commit()
    db.refresh(db_build)
    return db_build
