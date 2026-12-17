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
from app.models.database import User, Category, Building, Item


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


def create_account(email, role):
    db = TestingSessionLocal()
    user = User(email=email, full_name="Test Account", hashed_password=get_password_hash("Password123!"), role=role)
    db.add(user)
    db.commit()
    db.refresh(user)
    db.close()
    return user


def create_item(reporter_id, status="available"):
    db = TestingSessionLocal()
    category = Category(name="Keys", slug="keys")
    building = Building(name="Library", code="LIB")
    db.add_all([category, building])
    db.commit()
    db.refresh(category)
    db.refresh(building)
    item = Item(
        title="Blue key ring",
        description="A key ring with a blue tag",
        category_id=category.id,
        status=status,
        building_id=building.id,
        location_details="Second floor desk",
        event_date=date(2026, 1, 1),
        unique_identifiers="Private serial detail",
        storage_location="Front desk locker 4",
        reporter_id=reporter_id,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    item_id = item.id
    db.close()
    return item_id


def login_token(email):
    response = client.post("/api/auth/login", json={"email": email, "password": "Password123!"})
    assert response.status_code == 200
    return response.json()["access_token"]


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


def test_reporter_can_view_pending_report_but_public_catalog_cannot():
    student = create_student()
    item_id = create_item(student.id, status="pending_review")
    token = login_token(student.email)

    own_reports = client.get("/api/items/mine", headers={"Authorization": f"Bearer {token}"})
    public_catalog = client.get("/api/items")

    assert own_reports.status_code == 200
    assert [item["id"] for item in own_reports.json()] == [item_id]
    assert own_reports.json()[0]["status"] == "pending_review"
    assert public_catalog.status_code == 200
    assert all(item["id"] != item_id for item in public_catalog.json())


def test_public_item_listing_omits_private_verification_fields():
    owner = create_student()
    item_id = create_item(owner.id)

    response = client.get("/api/items")

    assert response.status_code == 200
    item = next(item for item in response.json() if item["id"] == item_id)
    assert "location_details" not in item
    assert "unique_identifiers" not in item
    assert "storage_location" not in item
    assert "reporter" not in item
    assert "reporter_id" not in item


def test_student_cannot_bypass_item_moderation():
    student = create_student()
    item_id = create_item(student.id, status="pending_review")
    token = login_token(student.email)

    response = client.put(
        f"/api/items/{item_id}",
        headers={"Authorization": f"Bearer {token}"},
        json={"status": "available"},
    )

    assert response.status_code == 403


def test_student_can_withdraw_own_pending_report():
    student = create_student()
    item_id = create_item(student.id, status="pending_review")
    token = login_token(student.email)

    response = client.delete(
        f"/api/items/{item_id}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    mine = client.get("/api/items/mine", headers={"Authorization": f"Bearer {token}"})
    assert mine.status_code == 200
    assert all(item["id"] != item_id for item in mine.json())


def test_faculty_claim_evidence_is_private_and_authorized(monkeypatch, tmp_path):
    owner = create_student("owner@christuniversity.in")
    faculty = create_account("faculty@christuniversity.in", "faculty")
    other_student = create_account("other@christuniversity.in", "student")
    coordinator = create_account("coordinator@christuniversity.in", "coordinator")
    admin = create_account("admin@christuniversity.in", "admin")
    item_id = create_item(owner.id)
    monkeypatch.setattr("app.api.claims.settings.CLAIM_EVIDENCE_DIR", str(tmp_path))

    faculty_token = login_token(faculty.email)
    other_token = login_token(other_student.email)
    coordinator_token = login_token(coordinator.email)
    admin_token = login_token(admin.email)
    claim_response = client.post(
        f"/api/claims?item_id={item_id}",
        headers={"Authorization": f"Bearer {faculty_token}"},
        json={"description": "It is my key ring", "unique_features": "Blue tag"},
    )
    assert claim_response.status_code == 201
    claim = claim_response.json()
    assert "location_details" not in claim["item"]
    assert "unique_identifiers" not in claim["item"]

    upload_response = client.post(
        f"/api/claims/{claim['id']}/evidence",
        headers={"Authorization": f"Bearer {faculty_token}"},
        files={"file": ("../../receipt.pdf", b"%PDF-1.4\nproof\n%%EOF", "application/pdf")},
    )
    assert upload_response.status_code == 201
    evidence = upload_response.json()
    assert evidence["original_name"] == "receipt.pdf"

    unauthenticated = client.get(f"/api/claims/evidence/{evidence['id']}")
    forbidden = client.get(
        f"/api/claims/evidence/{evidence['id']}",
        headers={"Authorization": f"Bearer {other_token}"},
    )
    downloaded = client.get(
        f"/api/claims/evidence/{evidence['id']}",
        headers={"Authorization": f"Bearer {faculty_token}"},
    )
    reviewer_claims = client.get(
        "/api/claims/review",
        headers={"Authorization": f"Bearer {coordinator_token}"},
    )

    assert unauthenticated.status_code == 401
    assert forbidden.status_code == 403
    assert downloaded.status_code == 200
    assert downloaded.content.startswith(b"%PDF-")
    assert reviewer_claims.status_code == 200
    assert reviewer_claims.json()[0]["evidence"][0]["id"] == evidence["id"]
    assert reviewer_claims.json()[0]["item"]["unique_identifiers"] == "Private serial detail"

    approve_response = client.put(
        f"/api/claims/{claim['id']}",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"status": "approved"},
    )
    own_claims = client.get("/api/claims", headers={"Authorization": f"Bearer {faculty_token}"})
    assert approve_response.status_code == 200
    assert own_claims.status_code == 200
    assert own_claims.json()[0]["collection_location"] == "Front desk locker 4"
    assert "storage_location" not in own_claims.json()[0]["item"]


def test_claim_evidence_rejects_mismatched_file_type(monkeypatch, tmp_path):
    owner = create_student("owner@christuniversity.in")
    faculty = create_account("faculty@christuniversity.in", "faculty")
    item_id = create_item(owner.id)
    monkeypatch.setattr("app.api.claims.settings.CLAIM_EVIDENCE_DIR", str(tmp_path))
    token = login_token(faculty.email)
    claim = client.post(
        f"/api/claims?item_id={item_id}",
        headers={"Authorization": f"Bearer {token}"},
        json={"description": "It is mine", "unique_features": "Unique mark"},
    ).json()

    response = client.post(
        f"/api/claims/{claim['id']}/evidence",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("receipt.pdf", b"not a PDF", "application/pdf")},
    )

    assert response.status_code == 400
