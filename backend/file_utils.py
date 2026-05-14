
import io
import os
import pandas as pd
from docx import Document
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet

def convert_docx_to_pdf(docx_bytes):
    """
    Converts a DOCX file (bytes) to a simple PDF (bytes) using python-docx and reportlab.
    Note: This is a best-effort conversion to extract text. Complex formatting will be lost.
    """
    try:
        document = Document(io.BytesIO(docx_bytes))
        pdf_buffer = io.BytesIO()
        c = canvas.Canvas(pdf_buffer, pagesize=letter)
        width, height = letter
        
        y_position = height - 40
        x_margin = 40
        line_height = 14
        
        c.setFont("Helvetica", 12)
        
        for para in document.paragraphs:
            text = para.text
            if not text:
                continue
                
            # Simple text wrapping
            words = text.split()
            line = ""
            for word in words:
                test_line = line + word + " "
                if c.stringWidth(test_line, "Helvetica", 12) < (width - 2 * x_margin):
                    line = test_line
                else:
                    c.drawString(x_margin, y_position, line)
                    y_position -= line_height
                    line = word + " "
                    
                    if y_position < 40:
                        c.showPage()
                        y_position = height - 40
                        c.setFont("Helvetica", 12)
            
            # Draw remaining line
            if line:
                c.drawString(x_margin, y_position, line)
                y_position -= line_height * 1.5 # Extra space between paragraphs
                
                if y_position < 40:
                    c.showPage()
                    y_position = height - 40
                    c.setFont("Helvetica", 12)

        c.save()
        pdf_buffer.seek(0)
        return pdf_buffer
    except Exception as e:
        raise RuntimeError(f"Error converting DOCX to PDF: {str(e)}")

def convert_xlsx_to_pdf(xlsx_bytes):
    """
    Converts an XLSX file (bytes) to a simple PDF (bytes) using pandas and reportlab.
    Converts the first sheet to a table.
    """
    try:
        # Read Excel file
        df = pd.read_excel(io.BytesIO(xlsx_bytes))
        
        # Replace NaN with empty string
        df = df.fillna('')
        
        # Convert all data to string to ensure compatibility
        data = [df.columns.values.tolist()] + df.values.tolist()
        data = [[str(cell)[:50] for cell in row] for row in data] # Truncate long cells for safety

        pdf_buffer = io.BytesIO()
        doc = SimpleDocTemplate(pdf_buffer, pagesize=letter)
        elements = []
        
        # Create Table
        # Auto-calculate col widths or just share equally
        # For simplicity, let's use a basic table style
        t = Table(data)
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
            ('GRID', (0, 0), (-1, -1), 1, colors.black)
        ]))
        
        elements.append(t)
        doc.build(elements)
        
        pdf_buffer.seek(0)
        return pdf_buffer
        
    except Exception as e:
        raise RuntimeError(f"Error converting XLSX to PDF: {str(e)}")
