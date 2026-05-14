import io
from fastapi import APIRouter, File, UploadFile, Form, HTTPException
from fastapi.responses import Response
from typing import List
from PyPDF2 import PdfReader, PdfWriter
from file_utils import convert_docx_to_pdf, convert_xlsx_to_pdf

router = APIRouter()

def parse_range_groups(range_str: str, max_pages: int):
    groups = []
    if not range_str:
        return groups
        
    parts = range_str.split(',')
    for part in parts:
        part = part.strip()
        if not part: continue
        
        group = []
        if '-' in part:
            start, end = part.split('-')
            start = int(start) - 1
            end = int(end) - 1
            if start < 0 or end >= max_pages or start > end:
                raise ValueError(f"Invalid range: {part}")
            group.extend(range(start, end + 1))
        else:
            page = int(part) - 1
            if page < 0 or page >= max_pages:
                raise ValueError(f"Invalid page number: {part}")
            group.append(page)
        groups.append(group)
    return groups

@router.post("/api/pdf/split")
async def split_pdf(
    file: UploadFile = File(...),
    pages: str = Form(None) 
):
    try:
        content = await file.read()
        pdf = PdfReader(io.BytesIO(content))
        total_pages = len(pdf.pages)

        groups = parse_range_groups(pages, total_pages)
        
        if not groups:
            files_out = []
            import zipfile
            zip_buffer = io.BytesIO()
            with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zip_file:
                for i in range(total_pages):
                    writer = PdfWriter()
                    writer.add_page(pdf.pages[i])
                    out_buffer = io.BytesIO()
                    writer.write(out_buffer)
                    zip_file.writestr(f"page_{i+1}.pdf", out_buffer.getvalue())
                    
            return Response(
                content=zip_buffer.getvalue(),
                media_type="application/zip",
                headers={"Content-Disposition": f"attachment; filename=split_pages.zip"}
            )
        else:
            import zipfile
            zip_buffer = io.BytesIO()
            with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zip_file:
                for idx, group in enumerate(groups):
                    writer = PdfWriter()
                    for page_num in group:
                        writer.add_page(pdf.pages[page_num])
                        
                    out_buffer = io.BytesIO()
                    writer.write(out_buffer)
                    
                    if len(groups) == 1:
                        return Response(
                            content=out_buffer.getvalue(),
                            media_type="application/pdf",
                            headers={"Content-Disposition": f"attachment; filename=extracted_pages.pdf"}
                        )
                    
                    zip_file.writestr(f"group_{idx+1}.pdf", out_buffer.getvalue())

            return Response(
                content=zip_buffer.getvalue(),
                media_type="application/zip",
                headers={"Content-Disposition": f"attachment; filename=extracted_groups.zip"}
            )

    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/api/pdf/convert")
async def convert_to_pdf(file: UploadFile = File(...)):
    try:
        content = await file.read()
        filename = file.filename.lower()
        
        output_buffer = None
        
        if filename.endswith(('.png', '.jpg', '.jpeg', '.bmp', '.tiff', '.tif')):
            from PIL import Image
            img = Image.open(io.BytesIO(content))
            if img.mode != 'RGB':
                img = img.convert('RGB')
            output_buffer = io.BytesIO()
            img.save(output_buffer, format='PDF', resolution=100.0)
            output_buffer.seek(0)
            
        elif filename.endswith(('.docx', '.doc')):
            output_buffer = convert_docx_to_pdf(content)
            
        elif filename.endswith(('.xlsx', '.xls')):
            output_buffer = convert_xlsx_to_pdf(content)
            
        else:
             raise HTTPException(status_code=400, detail="Unsupported file format")

        if output_buffer:
            return Response(
                content=output_buffer.read(),
                media_type="application/pdf",
                headers={"Content-Disposition": f"attachment; filename=converted.pdf"}
            )

    except Exception as e:
        print(f"Convert Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/api/pdf/merge")
async def merge_pdfs(files: List[UploadFile] = File(...)):
    try:
        merger = PdfWriter()
        
        for file in files:
            content = await file.read()
            filename = file.filename.lower()
            
            if filename.endswith('.pdf'):
                merger.append(io.BytesIO(content))
            elif filename.endswith(('.png', '.jpg', '.jpeg', '.bmp', '.tiff', '.tif')):
                from PIL import Image
                img = Image.open(io.BytesIO(content))
                if img.mode != 'RGB':
                    img = img.convert('RGB')
                pdf_buffer = io.BytesIO()
                img.save(pdf_buffer, format='PDF')
                pdf_buffer.seek(0)
                merger.append(pdf_buffer)
            else:
                 raise HTTPException(status_code=400, detail=f"Unsupported file format for merging: {filename}")

        output_buffer = io.BytesIO()
        merger.write(output_buffer)
        output_buffer.seek(0)

        return Response(
            content=output_buffer.read(),
            media_type="application/pdf",
            headers={"Content-Disposition": "attachment; filename=merged.pdf"}
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
