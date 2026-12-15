import pdfplumber

PDF_PATH = r"docs\basa\C01350-18_C01350-01_BASA_ONE FOOD GROUP MANAGEMENT SERVICES INC._2025_REV09021110AM_20250904033728PM.pdf"

print("Opening PDF with pdfplumber...")
with pdfplumber.open(PDF_PATH) as pdf:
    # Kunin natin yung unang 3 pages para mabilis i-test
    for page_num in range(3):
        page = pdf.pages[page_num]
        
        print(f"\n{'='*50}")
        print(f"PAGE {page_num + 1}")
        print(f"{'='*50}")
        
        # Kunin ang plain text (mas maayos kaysa pypdf)
        print("\n--- TEXT ---")
        text = page.extract_text()
        if text:
            print(text[:1000]) # Print first 1000 chars
        else:
            print("[No text found on this page]")
            
        # Kunin ang tables
        print("\n--- TABLES ---")
        tables = page.extract_tables()
        if tables:
            for t_idx, table in enumerate(tables):
                print(f"\n[Table {t_idx + 1}]")
                for row in table:
                    print(row)
        else:
            print("[No tables found on this page]")