"""
api.py - Flask API for STT Pipeline
Provides endpoints for IT team to retrieve remarks from processed JSON results.

"""

import os
import json
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from pathlib import Path

# ── Import from main.py ──────────────────────────────────────────────────────

try:
    from main import OUTPUT_FOLDER, WATCH_FOLDER
except ImportError:
    OUTPUT_FOLDER = "result"
    WATCH_FOLDER = "recordings"
    
    
# ── Flask App ─────────────────────────────────────────────────────────────────
app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# ── API Endpoints ────────────────────────────────────────────────────────────

# For Testing
@app.route('/api/result/<filename>', methods=['GET'])
def get_result(filename):
    # 1. Build the full path
    # 2. Check if file exists
    # 3. Read JSON file
    # 4a. Check if Remarks exists
    # 4b. Check if Call outcome exists
    # 6. Extract Data
    # 7. Check if Remarks is not empty
    # 8. Return success
    
     # ── Step 1: Build the full file path ──────────────────────────────────
    json_filename = f"{filename}.json"
    file_path = Path(OUTPUT_FOLDER) / json_filename

    # ── Step 2: Check if file exists ──────────────────────────────────────
    if not file_path.exists():
        return jsonify({
            "status": "error",
            "message": f"File not found: {json_filename}"
        }), 404

    # ── Step 3: Read and parse JSON ──────────────────────────────────────
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except json.JSONDecodeError as e:
        return jsonify({
            "status": "error",
            "message": f"Invalid Format: {str(e)}"
        }), 400
    except Exception as e:
        return jsonify({
            "status": "error",
            "message": f"Internal Server Error: {str(e)}"
        }), 500

    # ── Step 4a: Check if "remarks" field exists ──────────────────────────
    if "remarks" not in data:
        return jsonify({
            "status": "error",
            "message": "No Remarks found in file"
        }), 400

    # ── Step 4b: Check if "call_outcome" field exists ─────────────────────
    if "call_outcome" not in data:
        return jsonify({
            "status": "error",
            "message": "Call Outcome not found in file"
        }), 400

    # ── Step 6: Extract Data ──────────────────────────────────────────────
    remarks = data.get("remarks")
    call_outcome = data.get("call_outcome")
    status = data.get("status")
    full_line = data.get("full_line")

    # ── Step 7: Check if Remarks is empty ──────────────────────────────────
    if not remarks:
        message = f"No call occurred (status: {status})" if remarks is None else "Remarks is empty"

        return jsonify({
            "status": "error",
            "message": message,
            "remarks": remarks,
            "call_status": status,
            "call_outcome": call_outcome
        }), 400

    # ── Step 8: Return Success ─────────────────────────────────────────────
    return jsonify({
        "status": "success",
        "call_status": status,
        "remarks": remarks,
        "full_line": full_line,
        "call_outcome": call_outcome
    }), 200

  
@app.route('/api/result', methods = ['GET'])
def list_results():
    
    try:
        result_files = []
        for file_path in Path(OUTPUT_FOLDER).glob("*_result.json"):
            
            result_files.append(file_path.stem.replace("_result",""))
        
        return jsonify({
            "status": "success",
            "count": len(result_files),
            "files": sorted(result_files)
        }),200

    except Exception as e:
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

@app.route('/api/health', methods = ['GET'])
def health_check():
    return jsonify({
        "status": "healthy",
        "service": "STT Pipeline API",
        "version": "1.0.0",
        "results_folder": OUTPUT_FOLDER
    }), 200

@app.route('/api/result/<filename>', methods = ['GET'])
def get_full_result(filename):
    json_filename = f"{filename}.json"
    file_path = Path(OUTPUT_FOLDER) / json_filename
    
    if not file_path.exists():
        return jsonify({
            "status": "error",
            "message": f"File not found: {json_filename}"
        }), 404
        
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            data = json.load(f)
            
        return jsonify({
            "status": "success",
            "data": data
        }), 200
    
    except json.JSONDecodeError as e:
        return jsonify({
            "status": "error",
            "message":f"Invalid JSON Format:{str(e)}"
        }), 400
        
    except Exception as e:
        return jsonify({
            "status": "error",
            "message": f"Internal server error: {str(e)}"
        }), 500
        
@app.route('/api/debug/file/<filename>', methods=['GET'])
def debug_file(filename):
    """
    Debugs endpoint to check if a file exists and its contents.
    Returns file information and first 500 characters for debugging.
    """
    json_filename = f"{filename}.json"
    file_path = Path(OUTPUT_FOLDER) / json_filename
    
    if not file_path.exists():
        return jsonify({
            "status": "error",
            "message": f"File not found: {json_filename}",
            "path": str(file_path),
            "exists": False
        }), 404
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        
        return jsonify({
            "status": "success",
            "file": json_filename,
            "path": str(file_path),
            "exists": True,
            "size_bytes": file_path.stat().st_size,
            "fields": list(data.keys()) if isinstance(data, dict) else [],
            "preview": str(data)[:500] + "..." if len(str(data)) > 500 else str(data)
        }), 200
        
    except Exception as e:
        return jsonify({
            "status": "error",
            "message": str(e)
        }),500
        
# ── Error Handlers ─────────────────────        

@app.errorhandler(404)
def not_found(error):
    return jsonify({
        "status": "error",
        "message": "Endpoint not found"
    }), 404
    
@app.errorhandler(500)
def internal_service_error(error):
    return jsonify({
        "status": "error",
        "message": "Internal Service Error"
    }), 500

# ── Main ─────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    
    Path(OUTPUT_FOLDER).mkdir(parents=True, exist_ok=True)
    
    print("=" * 60)
    print("🚀 STT PIPELINE API")
    print("=" * 60)
    print(f"📁 Results folder: {OUTPUT_FOLDER}")
    print(f"📁 Watch folder: {WATCH_FOLDER}")
    print()
    print("📋 Available Endpoints:")
    print("   GET /api/test-json-result/<filename>  - Get remarks + call_outcome")
    print("   GET /api/results                      - List all available results")
    print("   GET /api/results/<filename>          - Get full JSON data")
    print("   GET /api/health                      - Health check")
    print("   GET /api/debug/file/<filename>       - Debug file info")
    print()
    print("💡 Example usage:")
    print(f"   curl http://localhost:5000/api/test-json-result/20260623-3003-0285484700-EQBCS")
    print(f"   curl http://localhost:5000/api/results")
    print("=" * 60)
    print()
    
    app.run(host="0.0.0.0", port=5000, debug=True)