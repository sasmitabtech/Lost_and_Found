import os
import tempfile
from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

os.environ["DATABASE_URL"] = "sqlite:///:memory:"

from app.core.database import Base, get_db
from app.main import app
from app.core.security import get_password_hash
from app.models.database import User, Category, Building


db_file = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
db_file.close()
engine = create_engine(f"sqlite:///{db_file.name}", connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base.metadata.create_all(bind=engine)


def override_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_db
client = TestClient(app)


@pytest.fixture(autouse=True)
def clean_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


def create_student(email="student@christuniversity.in"):
    db = TestingSessionLocal()
    user = User(email=email, full_name="Test Student", hashed_password=get_password_hash("Password123!"), role="student")
    db.add(user)
    db.commit()
    db.refresh(user)
    db.close()
    return user


def test_registration_rejects_unapproved_domain():
    response = client.post("/api/auth/register", json={
        "email": "student@gmail.com",
        "full_name": "Test Student",
        "password": "Password123!",
        "role": "student",
    })
    assert response.status_code == 400


def test_registration_forces_student_role():
    response = client.post("/api/auth/register", json={
        "email": "student@btech.christuniversity.in",
        "full_name": "Test Student",
        "password": "Password123!",
        "role": "admin",
    })
    assert response.status_code == 201
    assert response.json()["role"] == "student"


def test_public_stats_are_available_without_authentication():
    response = client.get("/api/analytics/public-stats")
    assert response.status_code == 200
    assert set(response.json()) >= {
        "lost_items", "found_items", "recovered_items", "active_listings"
    }


def test_student_cannot_claim_own_report():
    db = TestingSessionLocal()
    student = User(email="student@christuniversity.in", full_name="Owner", hashed_password=get_password_hash("Password123!"), role="student")
    category = Category(name="Keys", slug="keys")
    building = Building(name="Library", code="LIB")
    db.add_all([student, category, building])
    db.commit()
    db.refresh(student)

    from app.models.database import Item
    item = Item(title="Keys", description="Test item", category_id=category.id, status="available",
                building_id=building.id, location_details="Library", event_date=date(2026, 1, 1),
                reporter_id=student.id)
    db.add(item)
    db.commit()
    item_id = item.id
    student_email = student.email
    db.close()

    login = client.post("/api/auth/login", json={"email": student_email, "password": "Password123!"})
    # Seeded-style accounts have no pending verification row, so login remains allowed.
    assert login.status_code == 200
    token = login.json()["access_token"]
    response = client.post(
        f"/api/claims?item_id={item_id}",
        headers={"Authorization": f"Bearer {token}"},
        json={"description": "These are mine", "unique_features": "Blue tag"},
    )
    assert response.status_code == 400
