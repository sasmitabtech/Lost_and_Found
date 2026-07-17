from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from io import BytesIO
import datetime

from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

from app.core.database import get_db
from app.core.security import get_current_user, RoleChecker
from app.models.database import User, Item, Claim, Category, Building

router = APIRouter(prefix="/reports", tags=["reports"])

@router.get("/pdf", dependencies=[Depends(RoleChecker(["coordinator", "admin"]))])
def generate_pdf_report(db: Session = Depends(get_db)):
    # Fetch some metrics
    total_lost = db.query(Item).filter(Item.status == "lost", Item.is_deleted == False).count()
    total_found = db.query(Item).filter(Item.status == "found", Item.is_deleted == False).count()
    total_returned = db.query(Item).filter(Item.status == "returned", Item.is_deleted == False).count()
    total_claims = db.query(Claim).count()
    
    # Recent items returned
    returned_items = db.query(Item).filter(Item.status == "returned", Item.is_deleted == False).limit(5).all()
    
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=30,
        leftMargin=30,
        topMargin=30,
        bottomMargin=30
    )
    
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        name="TitleStyle",
        parent=styles["Heading1"],
        fontSize=24,
        leading=28,
        textColor=colors.HexColor("#312e81"), # Indigo-900
        spaceAfter=15
    )
    
    subtitle_style = ParagraphStyle(
        name="SubtitleStyle",
        parent=styles["Normal"],
        fontSize=10,
        leading=12,
        textColor=colors.HexColor("#4b5563"), # Gray-600
        spaceAfter=25
    )
    
    heading_style = ParagraphStyle(
        name="HeadingStyle",
        parent=styles["Heading2"],
        fontSize=14,
        leading=18,
        textColor=colors.HexColor("#1e1b4b"), # Indigo-950
        spaceBefore=15,
        spaceAfter=10
    )

    story = []
    
    # Header
    story.append(Paragraph("University Lost & Found Portal", title_style))
    story.append(Paragraph(f"Generated on: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')} - Confidential Administrator Report", subtitle_style))
    story.append(Spacer(1, 10))
    
    # Summary Metrics Table
    story.append(Paragraph("System Statistics Overview", heading_style))
    metric_data = [
        ["Metric Description", "Count"],
        ["Total Reported Lost Items", str(total_lost)],
        ["Total Reported Found Items", str(total_found)],
        ["Total Items Returned to Owners", str(total_returned)],
        ["Total Claim Submissions", str(total_claims)]
    ]
    
    metric_table = Table(metric_data, colWidths=[300, 100])
    metric_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#4f46e5")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
        ('TOPPADDING', (0, 0), (-1, 0), 8),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.HexColor("#f9fafb"), colors.white]),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e5e7eb")),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('PADDING', (0, 0), (-1, -1), 6),
    ]))
    
    story.append(metric_table)
    story.append(Spacer(1, 20))
    
    # Recent Returns Table
    story.append(Paragraph("Recent Item Returns Audit", heading_style))
    
    if returned_items:
        return_data = [["ID", "Title", "Category", "Date Lost/Found", "Claimer ID"]]
        for item in returned_items:
            # Get approved claimer if available
            claim = db.query(Claim).filter(Claim.item_id == item.id, Claim.status == "approved").first()
            claimer_str = f"User #{claim.claimer_id}" if claim else "N/A"
            return_data.append([
                str(item.id),
                item.title[:30],
                item.category.name,
                item.event_date.strftime("%Y-%m-%d"),
                claimer_str
            ])
            
        return_table = Table(return_data, colWidths=[40, 160, 100, 100, 100])
        return_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#312e81")),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
            ('TOPPADDING', (0, 0), (-1, 0), 8),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.HexColor("#f3f4f6"), colors.white]),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e5e7eb")),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
            ('PADDING', (0, 0), (-1, -1), 5),
        ]))
        story.append(return_table)
    else:
        story.append(Paragraph("No items have been successfully returned yet.", styles["Normal"]))
        
    doc.build(story)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=lost_found_report.pdf"}
    )
