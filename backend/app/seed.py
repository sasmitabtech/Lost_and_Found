import datetime
from app.core.database import SessionLocal, Base, engine
from app.core.security import get_password_hash
from app.models.database import User, Category, Building, Item, Claim, Notification

def seed_db():
    db = SessionLocal()
    
    # 1. Seed Categories
    standard_categories = [
        {"name": "Electronics", "slug": "electronics"},
        {"name": "Laptop", "slug": "laptop"},
        {"name": "Phone", "slug": "phone"},
        {"name": "Wallet", "slug": "wallet"},
        {"name": "ID Card", "slug": "id-card"},
        {"name": "Keys", "slug": "keys"},
        {"name": "Watch", "slug": "watch"},
        {"name": "Jewelry", "slug": "jewelry"},
        {"name": "Bag", "slug": "bag"},
        {"name": "Books", "slug": "books"},
        {"name": "Water Bottle", "slug": "water-bottle"},
        {"name": "Clothing", "slug": "clothing"},
        {"name": "Accessories", "slug": "accessories"},
        {"name": "Documents", "slug": "documents"},
        {"name": "Others", "slug": "others"}
    ]
    
    for cat in standard_categories:
        existing = db.query(Category).filter(Category.slug == cat["slug"]).first()
        if not existing:
            db.add(Category(name=cat["name"], slug=cat["slug"]))
            
    # 2. Seed Buildings
    campus_buildings = [
        {"name": "Library Atrium", "code": "LIB"},
        {"name": "Engineering Hall", "code": "ENG"},
        {"name": "Science Center", "code": "SCI"},
        {"name": "Student Union", "code": "STU"},
        {"name": "Gymnasium", "code": "GYM"},
        {"name": "Arts Pavilion", "code": "ART"},
        {"name": "Campus Center", "code": "CAM"}
    ]
    
    for bld in campus_buildings:
        existing = db.query(Building).filter(Building.code == bld["code"]).first()
        if not existing:
            db.add(Building(name=bld["name"], code=bld["code"]))
            
    db.commit()
    
    # Fetch some objects to link
    cat_electronics = db.query(Category).filter(Category.slug == "electronics").first()
    cat_keys = db.query(Category).filter(Category.slug == "keys").first()
    build_lib = db.query(Building).filter(Building.code == "LIB").first()
    build_eng = db.query(Building).filter(Building.code == "ENG").first()
    
    # 3. Seed Users
    # Admin
    admin_user = db.query(User).filter(User.email == "admin@example.edu").first()
    if not admin_user:
        admin_user = User(
            email="admin@example.edu",
            hashed_password=get_password_hash("adminpass"),
            full_name="Campus Admin Team",
            role="admin",
            status="active"
        )
        db.add(admin_user)
        
    # Coordinator
    coord_user = db.query(User).filter(User.email == "coord@example.edu").first()
    if not coord_user:
        coord_user = User(
            email="coord@example.edu",
            hashed_password=get_password_hash("coordpass"),
            full_name="Sarah Desk Coordinator",
            role="coordinator",
            status="active"
        )
        db.add(coord_user)
        
    # Students
    student1 = db.query(User).filter(User.email == "student1@example.edu").first()
    if not student1:
        student1 = User(
            email="student1@example.edu",
            hashed_password=get_password_hash("studentpass"),
            full_name="Alex Finder",
            role="student",
            status="active"
        )
        db.add(student1)
        
    student2 = db.query(User).filter(User.email == "student2@example.edu").first()
    if not student2:
        student2 = User(
            email="student2@example.edu",
            hashed_password=get_password_hash("studentpass"),
            full_name="Jamie Seeker",
            role="student",
            status="active"
        )
        db.add(student2)
        
    db.commit()
    db.refresh(student1)
    db.refresh(student2)
    db.refresh(coord_user)

    # 4. Seed Items (if none exist)
    item_count = db.query(Item).count()
    if item_count == 0:
        # Lost Item reported by Student 2 (Jamie)
        lost_item = Item(
            title="Sony WH-1000XM4 Headphones",
            description="Black over-ear headphones with a small scratch on the left ear cup. Left in a grey hard case.",
            category_id=cat_electronics.id,
            status="lost",
            building_id=build_lib.id,
            location_details="Quiet study zone, 3rd floor desk 12",
            event_date=datetime.date(2026, 6, 20),
            color="Black",
            brand="Sony",
            unique_identifiers="Scratch on left ear cup",
            photo_url=None,
            reward=20.0,
            contact_preference="email",
            reporter_id=student2.id
        )
        db.add(lost_item)
        
        # Found Item reported by Student 1 (Alex)
        found_item = Item(
            title="Dorm Keys with NASA Keychain",
            description="Three silver keys attached to a blue NASA lanyard and a small USB flash drive.",
            category_id=cat_keys.id,
            status="available",
            building_id=build_eng.id,
            location_details="Floor 1 hallway near the vending machine",
            event_date=datetime.date(2026, 6, 22),
            color="Blue",
            brand="NASA Lanyard",
            unique_identifiers="NASA keychain and USB drive",
            photo_url=None,
            storage_location="Locker #104, Campus Security",
            reporter_id=student1.id
        )
        db.add(found_item)
        db.commit()
        db.refresh(found_item)
        
        # 5. Seed Claim (Student 2 claims the NASA Keys)
        claim = Claim(
            item_id=found_item.id,
            claimer_id=student2.id,
            description="I lost my dorm keys around floor 1 of engineering Hall last Tuesday. They have my NASA keychain.",
            unique_features="A 32GB Kingston metal USB stick is attached next to the keys.",
            what_was_inside="Dorm key, mailbox key, locker key, NASA strap, Kingston USB",
            lost_date=datetime.date(2026, 6, 22),
            lost_location="Engineering Hall",
            status="pending",
            contact_number="555-0192"
        )
        db.add(claim)
        
        # Update found item status
        found_item.status = "claim_submitted"
        
        # Notifications
        db.add(Notification(
            user_id=coord_user.id,
            title="New Item Claim Submitted",
            message=f"Student {student2.full_name} submitted a claim for '{found_item.title}'."
        ))
        
        db.commit()

    db.close()
    print("Database seeding completed successfully!")

if __name__ == "__main__":
    # Ensure tables are created first
    Base.metadata.create_all(bind=engine)
    seed_db()
