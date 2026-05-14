import os
import io
import base64
import json
from fastapi import APIRouter, File, UploadFile, Form, HTTPException
from typing import List
import pytesseract
from PIL import Image

router = APIRouter()

@router.post("/ocr/preview")
@router.post("/api/ocr/preview")
async def ocr_preview(file: UploadFile = File(...)):
    try:
        from pdf2image import convert_from_bytes
        from pdf2image.exceptions import PDFInfoNotInstalledError
        from file_utils import convert_docx_to_pdf, convert_xlsx_to_pdf
    except ImportError:
        pass
    
    try:
        content = await file.read()
        filename = file.filename.lower()
        output_images = []
        
        RAW_POPPLER_PATH = os.getenv('POPPLER_PATH')
        POPPLER_PATH = RAW_POPPLER_PATH if RAW_POPPLER_PATH and os.path.exists(RAW_POPPLER_PATH) else None
        
        if filename.endswith('.pdf'):
            convert_kwargs = {'last_page': 20, 'fmt': 'jpeg'} 
            if POPPLER_PATH:
                convert_kwargs['poppler_path'] = POPPLER_PATH
            images = convert_from_bytes(content, **convert_kwargs)
            output_images = images
        elif filename.endswith(('.png', '.jpg', '.jpeg', '.bmp', '.tiff', '.tif')):
            img = Image.open(io.BytesIO(content))
            if img.mode != 'RGB':
                img = img.convert('RGB')
            output_images = [img]
        elif filename.endswith(('.docx', '.doc')):
            pdf_buffer = convert_docx_to_pdf(content)
            convert_kwargs = {'last_page': 20, 'fmt': 'jpeg'} 
            if POPPLER_PATH:
                convert_kwargs['poppler_path'] = POPPLER_PATH
            images = convert_from_bytes(pdf_buffer.read(), **convert_kwargs)
            output_images = images
        elif filename.endswith(('.xlsx', '.xls')):
            pdf_buffer = convert_xlsx_to_pdf(content)
            convert_kwargs = {'last_page': 20, 'fmt': 'jpeg'} 
            if POPPLER_PATH:
                convert_kwargs['poppler_path'] = POPPLER_PATH
            images = convert_from_bytes(pdf_buffer.read(), **convert_kwargs)
            output_images = images
        else:
             raise HTTPException(status_code=400, detail="Unsupported file type. Use PDF, Images, Word, or Excel.")

        pages_data = []
        for i, img in enumerate(output_images):
            buffered = io.BytesIO()
            img.save(buffered, format="JPEG", quality=85)
            img_str = base64.b64encode(buffered.getvalue()).decode("utf-8")
            
            pages_data.append({
                "page_number": i + 1,
                "image_data": f"data:image/jpeg;base64,{img_str}",
                "width": img.width,
                "height": img.height
            })
            
        return {"pages": pages_data}
        
    except Exception as e:
        print(f"OCR Preview Error: {e}")
        if "poppler" in str(e).lower():
             raise HTTPException(status_code=500, detail="Server Error: Poppler is not installed or not in PATH.")
        raise HTTPException(status_code=500, detail=str(e))

# --- OCR ENGINE INITIALIZATION ---
ocr_engine = None
def get_ocr_engine():
    global ocr_engine
    if ocr_engine is None:
        import os
        os.environ["FLAGS_enable_pir_in_executor"] = "0"
        os.environ["FLAGS_enable_pir_api"] = "0"
        from paddleocr import PaddleOCR
        # Loading PP-OCRv4 mapping into memory natively
        ocr_engine = PaddleOCR(use_angle_cls=False, lang='en', enable_mkldnn=False)
    return ocr_engine

@router.post("/ocr/extract")
@router.post("/api/ocr/extract")
async def ocr_extract(file: UploadFile = File(...)):
    try:
        content = await file.read()
        with open("debug_crop.jpg", "wb") as f:
            f.write(content)
            
        import numpy as np
        import cv2
        
        image = Image.open(io.BytesIO(content))
        if image.mode != 'RGB':
            image = image.convert('RGB')
            
        cv_img = cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)
        
        ocr = get_ocr_engine()
        result = ocr.ocr(cv_img)
        
        extracted_text = []
        if result and result[0]:
            if isinstance(result[0], dict):
                extracted_text = result[0].get('rec_texts', [])
            else:
                for line in result[0]:
                    text = line[1][0]
                    extracted_text.append(text)
                
        return {"text": "\n".join(extracted_text)}
    except Exception as e:
        print(f"OCR Extract Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# --- FUZZY SYNONYM MATRIX ---
SYNONYM_MAP = {
    "invoice number": ["invoice no", "inv no", "invoice #", "inv #", "invoice num", "invoice identifier", "invoice no."],
    "total": ["total amount", "amount due", "balance due", "grand total", "total due", "net amount"],
    "date": ["invoice date", "date of issue", "billing date", "issued on"],
    "name": ["customer name", "bill to", "sold to", "client name", "customer"],
}

@router.post("/ocr/smart-extract")
@router.post("/api/ocr/smart-extract")
async def ocr_smart_extract(
    keys: str = Form(...),
    api_key: str = Form(None),
    file: UploadFile = File(...)
):
    try:
        import difflib
        keys_list = json.loads(keys)
        content = await file.read()
        
        import numpy as np
        import cv2
        
        image = Image.open(io.BytesIO(content))
        if image.mode != 'RGB':
            image = image.convert('RGB')
        cv_img = cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)
        
        ocr = get_ocr_engine()
        result = ocr.ocr(cv_img)
        
        # Rossum-Style Smart Extraction using OpenAI if API key provided
        if api_key:
            import httpx
            all_texts = []
            if result and result[0]:
                if isinstance(result[0], dict):
                    all_texts = result[0].get('rec_texts', [])
                else:
                    for line in result[0]:
                        all_texts.append(line[1][0])
            raw_text = "\n".join(all_texts)
            
            headers = {"Authorization": f"Bearer {api_key}"}
            prompt = f"Extract the following keys from the document content: {keys_list}.\n\nDocument Text:\n{raw_text}\n\nReturn EXACTLY a JSON object mapped key to value. Only output JSON."
            payload = {
                "model": "gpt-4o-mini",
                "messages": [{"role": "user", "content": prompt}],
                "response_format": {"type": "json_object"}
            }
            try:
                async with httpx.AsyncClient() as client:
                    resp = await client.post("https://api.openai.com/v1/chat/completions", headers=headers, json=payload, timeout=30.0)
                    resp.raise_for_status()
                    data = resp.json()
                    content_json = data["choices"][0]["message"]["content"]
                    import json
                    return {"extracted": json.loads(content_json)}
            except Exception as e:
                raise HTTPException(status_code=500, detail=f"LLM API Error: {str(e)}")
        
        # Fallback to local python spatial fuzzy extraction
        boxes_data = [] 
        
        if result and result[0]:
            if isinstance(result[0], dict):
                texts = result[0].get('rec_texts', [])
                polys = result[0].get('dt_polys', [])
                for idx in range(min(len(texts), len(polys))):
                    txt = texts[idx]
                    box = polys[idx].tolist() if hasattr(polys[idx], 'tolist') else polys[idx]
                    
                    cx = sum(p[0] for p in box) / 4
                    cy = sum(p[1] for p in box) / 4
                    
                    x1 = min(p[0] for p in box)
                    x2 = max(p[0] for p in box)
                    y1 = min(p[1] for p in box)
                    y2 = max(p[1] for p in box)
                    
                    boxes_data.append({
                        'text': txt.strip(),
                        'text_lower': txt.strip().lower(),
                        'box': box,
                        'center': (cx, cy),
                        'bounds': (x1, y1, x2, y2)
                    })
            else:
                for line in result[0]:
                    box = line[0]
                    txt = line[1][0]
                    
                    cx = sum(p[0] for p in box) / 4
                    cy = sum(p[1] for p in box) / 4
                    
                    x1 = min(p[0] for p in box)
                    x2 = max(p[0] for p in box)
                    y1 = min(p[1] for p in box)
                    y2 = max(p[1] for p in box)
                    
                    boxes_data.append({
                        'text': txt.strip(),
                        'text_lower': txt.strip().lower(),
                        'box': box,
                        'center': (cx, cy),
                        'bounds': (x1, y1, x2, y2)
                    })
        
        def fuzzy_match_score(query, text):
            if query in text:
                return 1.0
            import string
            clean_txt = text.translate(str.maketrans('', '', string.punctuation))
            if query in clean_txt:
                return 0.95
            seq = difflib.SequenceMatcher(None, query, text)
            return seq.ratio()
            
        def find_value_near(key_idx, data_boxes):
            key_box = data_boxes[key_idx]
            kx1, ky1, kx2, ky2 = key_box['bounds']
            k_cy = key_box['center'][1]
            k_h = ky2 - ky1
            k_w = kx2 - kx1
            
            right_cands = []
            below_cands = []
            
            for i, cand in enumerate(data_boxes):
                if i == key_idx: continue
                cx1, cy1, cx2, cy2 = cand['bounds']
                c_cy = cand['center'][1]
                
                # Check Right
                if abs(k_cy - c_cy) < (k_h * 1.5):
                    if cx1 >= (kx1 - 10): 
                        dist = cx1 - kx2
                        if dist < 800 and dist > -100:
                            right_cands.append((dist, cand['text']))
                            
                # Check Below
                if abs(cx1 - kx1) < (k_w * 1.5) or (cx1 >= kx1 and cx2 <= kx2) or (kx1 >= cx1 and kx2 <= cx2):
                    if cy1 >= (ky1 - 10):
                        dist = cy1 - ky2
                        if dist < 300 and dist > -50:
                            below_cands.append((dist, cand['text']))
                            
            if right_cands:
                right_cands.sort(key=lambda x: x[0])
                return right_cands[0][1]
            if below_cands:
                below_cands.sort(key=lambda x: x[0])
                return below_cands[0][1]
            return None

        results = {}
        all_texts = [b['text_lower'] for b in boxes_data]

        for key in keys_list:
            key_lower = key.lower()
            
            search_terms = [key_lower]
            if key_lower in SYNONYM_MAP:
                search_terms.extend(SYNONYM_MAP[key_lower])
            else:
                for main_key, syns in SYNONYM_MAP.items():
                    if key_lower in syns:
                        search_terms.append(main_key)
                        search_terms.extend(syns)
                        break

            search_terms = list(set(search_terms))
            
            best_match_idx = -1
            best_score = 0.0
            
            for term in search_terms:
                for i, b_text in enumerate(all_texts):
                    score = fuzzy_match_score(term, b_text)
                    if score > best_score:
                        best_score = score
                        best_match_idx = i
                        
            found_val = None
            if best_score > 0.70 and best_match_idx != -1: 
                found_val = find_value_near(best_match_idx, boxes_data)
                
            results[key] = found_val
            
        return {"extracted": results}
    except Exception as e:
        print(f"Smart OCR Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Preload OCR engine dynamically to eliminate initial request timeout
import threading
def preload_ocr():
    try:
        get_ocr_engine()
    except Exception as e:
        print("Preload OCR Error:", e)

threading.Thread(target=preload_ocr, daemon=True).start()
