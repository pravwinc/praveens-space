import pandas as pd
import io
import re
import zipfile
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from jinja2 import Environment, BaseLoader, DebugUndefined
from weasyprint import HTML
from typing import Optional, List
from pydantic import BaseModel

from database import get_db
from models import DocumentTemplate

router = APIRouter(prefix="/documents", tags=["Document Generator"])

class TemplateCreate(BaseModel):
    name: str
    description: Optional[str] = None
    content_html: str

class TemplateResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    content_html: str

    class Config:
        orm_mode = True

def extract_gsheet_export_url(gsheet_url: str) -> str:
    """Converts a standard Google Sheets URL into a direct CSV export URL."""
    match = re.search(r'/d/([a-zA-Z0-9-_]+)', gsheet_url)
    if not match:
         raise HTTPException(status_code=400, detail="Invalid Google Sheets URL")
    sheet_id = match.group(1)
    return f"https://docs.google.com/spreadsheets/d/{sheet_id}/export?format=csv"

@router.post("/templates", response_model=TemplateResponse)
def create_template(template: TemplateCreate, db: Session = Depends(get_db)):
    db_template = DocumentTemplate(**template.dict())
    db.add(db_template)
    db.commit()
    db.refresh(db_template)
    return db_template

@router.get("/templates", response_model=List[TemplateResponse])
def get_templates(db: Session = Depends(get_db)):
    return db.query(DocumentTemplate).all()

@router.get("/templates/{template_id}", response_model=TemplateResponse)
def get_template(template_id: int, db: Session = Depends(get_db)):
    template = db.query(DocumentTemplate).filter(DocumentTemplate.id == template_id).first()
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return template

@router.put("/templates/{template_id}", response_model=TemplateResponse)
def update_template(template_id: int, template_data: TemplateCreate, db: Session = Depends(get_db)):
    template = db.query(DocumentTemplate).filter(DocumentTemplate.id == template_id).first()
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    
    template.name = template_data.name
    template.description = template_data.description
    template.content_html = template_data.content_html
    
    db.commit()
    db.refresh(template)
    return template

@router.delete("/templates/{template_id}")
def delete_template(template_id: int, db: Session = Depends(get_db)):
    template = db.query(DocumentTemplate).filter(DocumentTemplate.id == template_id).first()
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    db.delete(template)
    db.commit()
    return {"message": "Template deleted successfully"}


@router.post("/generate")
async def generate_documents_from_data(
    template_id: int = Form(...),
    file: Optional[UploadFile] = File(None),
    google_sheet_url: Optional[str] = Form(None),
    db: Session = Depends(get_db)
):
    # 1. Fetch Template
    template = db.query(DocumentTemplate).filter(DocumentTemplate.id == template_id).first()
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")

    # 2. Ingest Data universally into a Pandas DataFrame
    try:
        if file:
            contents = await file.read()
            ext = file.filename.split('.')[-1].lower()
            
            if ext == 'csv':
                df = pd.read_csv(io.BytesIO(contents))
            elif ext in ['xls', 'xlsx']:
                df = pd.read_excel(io.BytesIO(contents))
            elif ext == 'json':
                df = pd.read_json(io.BytesIO(contents))
            else:
                raise HTTPException(status_code=400, detail="Unsupported file format. Please upload CSV, Excel, or JSON.")
        elif google_sheet_url:
            csv_url = extract_gsheet_export_url(google_sheet_url)
            df = pd.read_csv(csv_url)
        else:
            raise HTTPException(status_code=400, detail="Provide a file or Google Sheet URL")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading data: {str(e)}")

    # Clean DataFrame (handle NaNs)
    df = df.fillna("")
    records = df.to_dict(orient="records")

    if not records:
        raise HTTPException(status_code=400, detail="No data found in the provided source.")

    # 3. Setup Jinja2 Engine
    env = Environment(loader=BaseLoader(), undefined=DebugUndefined)
    jinja_template = env.from_string(template.content_html)

    # 4. Generate Output PDFs
    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zip_file:
        for index, row_data in enumerate(records):
            try:
                # Render HTML
                rendered_html = jinja_template.render(**row_data)
                
                # Convert HTML to PDF using WeasyPrint
                # Add basic styling to ensure it looks reasonable if no styles exist in template
                css_style = """
                body { font-family: sans-serif; line-height: 1.6; color: #333; }
                table { border-collapse: collapse; width: 100%; margin: 1.5em 0; background-color: #fff; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
                table, th, td { border: 1px solid #e0e0e0; }
                th, td { padding: 12px 15px; text-align: left; }
                th { background-color: #f8f9fa; font-weight: bold; color: #444; border-bottom: 2px solid #ddd; }
                tr:nth-child(even) { background-color: #fcfcfc; }
                blockquote { border-left: 4px solid #005b9f; padding-left: 15px; color: #555; font-style: italic; background: #f4f6f8; padding: 10px 15px; margin: 1.5em 0; border-radius: 0 4px 4px 0; }
                img { max-width: 100%; height: auto; display: block; margin: 1em auto; }
                pre, code { background: #f4f4f4; padding: 2px 5px; border-radius: 4px; font-family: monospace; }
                hr { border: 0; border-top: 1px solid #eee; margin: 2em 0; }
                h1, h2, h3 { color: #1a237e; margin-top: 1.5em; margin-bottom: 0.5em; }
                h1 { text-align: center; }
                """
                html_with_styles = f"<html><head><style>{css_style}</style></head><body>{rendered_html}</body></html>"
                pdf_bytes = HTML(string=html_with_styles).write_pdf()
                
                # Create a filename. Try to use a 'Name' or 'Title' column if it exists, otherwise use index
                filename_base = row_data.get('Name', row_data.get('Title', row_data.get('name', f"document_{index+1}")))
                # Sanitize filename
                filename = "".join([c for c in str(filename_base) if c.isalpha() or c.isdigit() or c==' ']).rstrip()
                filename = f"{filename}_{index+1}.pdf" if not filename else f"{filename}.pdf"

                # Add to ZIP
                zip_file.writestr(filename, pdf_bytes)
            except Exception as e:
                print(f"Error generating document {index+1}: {e}")
                # Optional: Create an error text file in the zip for failed rows
                zip_file.writestr(f"error_row_{index+1}.txt", str(e))

    zip_buffer.seek(0)
    
    # Return as streaming response
    return StreamingResponse(
        zip_buffer,
        media_type="application/zip",
        headers={
            "Content-Disposition": f"attachment; filename=generated_documents_{template.name.replace(' ', '_')}.zip"
        }
    )
