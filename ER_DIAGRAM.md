# Database ER Diagram

Below is the entity-relationship structure for the CampusFind Lost and Found Portal.

```mermaid
erDiagram
    users ||--o{ items : "reports"
    users ||--o{ claims : "submits"
    users ||--o{ notifications : "receives"
    users ||--o{ audit_logs : "triggers"
    categories ||--o{ items : "classifies"
    buildings ||--o{ items : "locates"
    items ||--o{ claims : "has"
    claims ||--o{ claim_evidence : "has private proof"

    users {
        int id PK
        string email UK
        string hashed_password
        string full_name
        string role "student, faculty, coordinator, admin"
        string status "active, suspended"
        datetime created_at
    }

    categories {
        int id PK
        string name UK
        string slug UK
    }

    buildings {
        int id PK
        string name UK
        string code UK
    }

    items {
        int id PK
        string title
        text description
        int category_id FK
        string status "pending_review, lost, found, available, approved, returned, rejected"
        int building_id FK
        string location_details
        date event_date
        string event_time
        string color
        string brand
        text unique_identifiers
        string photo_url
        float reward
        string contact_preference
        string storage_location
        int reporter_id FK
        boolean is_deleted
        datetime created_at
        datetime updated_at
    }

    claims {
        int id PK
        int item_id FK
        int claimer_id FK
        text description
        text unique_features
        text what_was_inside
        date lost_date
        string lost_location
        string proof_url
        string status "pending, approved, rejected, more_info"
        text rejection_reason
        string contact_number
        datetime created_at
    }

    claim_evidence {
        int id PK
        int claim_id FK
        string original_name
        string storage_key UK
        string content_type
        int file_size
        datetime created_at
    }

    notifications {
        int id PK
        int user_id FK
        string title
        text message
        boolean is_read
        datetime created_at
    }

    audit_logs {
        int id PK
        int user_id FK
        string action
        string target_table
        int target_id
        datetime timestamp
    }
```
