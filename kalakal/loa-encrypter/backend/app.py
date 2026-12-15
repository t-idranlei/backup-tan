from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from io import BytesIO
import json
from datetime import datetime
from dateutil.relativedelta import relativedelta
import os
from extractor import TextExtractor
from werkzeug.middleware.proxy_fix import ProxyFix

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

extractor = TextExtractor()

monthAtServerStart = datetime.now() # Get the current month at server startup.
dataPurgeMonth = monthAtServerStart + relativedelta(months=2)

#=========USER STORE=============

app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1);

BASE_DIR = os.path.dirname(os.path.abspath(__file__));

DATA_DIR = os.path.join(BASE_DIR, 'data');
USER_DATA_FILE = os.path.join(DATA_DIR, 'user_data.json');
# USER_DATA_FILE will be saved in /BASE_DIR/data/

os.makedirs(DATA_DIR, exist_ok=True);

def load_user_data():
    global dataPurgeMonth
    if (datetime.now() >= dataPurgeMonth):
        dataPurgeMonth = dataPurgeMonth + relativedelta(months=2);
        print(f'Data has been purged after 90-days.\n Data will be purged again on: {dataPurgeMonth}');
        return {
            'total_users': 0, 
            'users': []
            }
    if os.path.exists(USER_DATA_FILE):
        with open(USER_DATA_FILE, 'r') as f:
            return json.load(f)
    return {
        'total_users': 0, 
        'users': []
        }

def save_user_data(data):
        with open(USER_DATA_FILE, 'w') as f:
            json.dump(data, f, indent = 2)

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'service': 'LOAProtect',
        'version': '2.0.0',
        'timestamp': datetime.now().isoformat()
    })
    
@app.route('/api/extract-account', methods=['POST'])
def extract_account():
    """Extract Account Number based on LOA Type""" # New Format
    try:
        if 'pdf' not in request.files:
            return jsonify({
                'error': 'PDF File Not Found'
            }), 400
        
        pdf_file = request.files['pdf']
        pdf_bytes = pdf_file.read()
        
        text = extractor.extract_text(pdf_bytes)
        
        if not text.strip():
            return({
                'success': False,
                'error': 'No selectable text'
            }), 400
            
        loa_type, account_number = extractor.extract_account_number(text)
        
        if not loa_type:
            return jsonify({
                'success': False,
                'error': 'Incorrect LOA Type. Check format'
            }), 400
        
        if not account_number:
            return jsonify({
                'success': False,
                'error': f'Could not Extract LOA {loa_type}'
            }), 400
            
        return jsonify({
                'success': True,
                'loa_type': loa_type,
                'account_number': account_number
            })
        
    except Exception as e:
        return jsonify({
            'error': str(e)
        }),500
    


@app.route('/api/extract-account-v2', methods=['POST'])
def extract_account_v2():
    """Extract last 4 digits from PDF (no encryption)""" # OLD Function
    try:
        if 'pdf' not in request.files:
            return jsonify({'error': 'No PDF file'}), 400
        
        pdf_file = request.files['pdf']
        pdf_bytes = pdf_file.read()
        
        # Extract text
        text = extractor.extract_text(pdf_bytes)
        
        if not text.strip():
            return jsonify({
                'success': False,
                'error': 'No selectable text found in PDF. Document may be scanned.'
            }), 400
        
        # Extract last 4 digits
        account_number, last4 = extractor.extract_last4_account(text)
        
        if not last4:
            return jsonify({
                'success': False,
                'error': 'Could not extract account number. Please check PDF format.',
            }), 400
        
        return jsonify({
            'success': True,
            'last4_account': last4,
            'account_number': account_number,
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

#=========VISITOR and ENTRY COUNT=============
@app.route('/api/track-user', methods=['POST'])
def track_user():
    user_data = load_user_data()
    data = request.get_json() or {}
    
    user_data['total_users']+= 1
    user_data['users'].append({
        'id': user_data['total_users'],
        'username': data.get('username', f'User_{user_data["total_users"]}'),
        'timestamp': datetime.now().isoformat(),
        'ip': request.remote_addr
    })
    
    save_user_data(user_data)
    
    return jsonify({
        'success': True,
        'total_users': user_data['total_users'],
        'message': f'Visitor #{user_data["total_users"]}'
    })

@app.route('/api/stats/users', methods=['GET'])
def get_user_stats():
    user_data = load_user_data()

    print(f"Application running since: {monthAtServerStart}");
    print(f"Current data will be purged on: {dataPurgeMonth}");

    return jsonify({
        'running_since': monthAtServerStart,
        'purge_date': dataPurgeMonth,
        'total_users': user_data['total_users'],
        'last_10_users': user_data['users'][-10:],
        'timestamp': datetime.now().isoformat()
    })

if __name__ == '__main__':
    print("=" * 60)
    print("EquiLOA - LOA Document Processor")
    print("=" * 60)
    print("Features:")
    print("  - Extract last 4 digits of account number")
    print("  - Rename to: LOA_{last4}.pdf")
    print("  - Encrypt with birthdate password (mmddyyyy)")
    print("  - Sequential batch processing")
    print("=" * 60)
    print("Server running on: http://localhost:5000")
    print("=" * 60)
    app.run(debug=True, port=5000)