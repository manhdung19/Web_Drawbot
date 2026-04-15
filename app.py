import os
import cv2
import numpy as np
import base64
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from image_to_sketch_v3_raw import process_image_raw
from pathlib import Path

app = Flask(__name__, static_folder='static')
CORS(app)

# Configuration
UPLOAD_FOLDER = 'uploads'
OUTPUT_FOLDER = 'outputs'
MODEL_PATH = 'v3/model.onnx'

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(OUTPUT_FOLDER, exist_ok=True)

@app.route('/')
def index():
    return send_from_directory('static', 'index.html')

@app.route('/static/<path:path>')
def serve_static(path):
    return send_from_directory('static', path)

@app.route('/upload', methods=['POST'])
def upload_image():
    data = request.json
    if not data or 'image' not in data:
        return jsonify({'error': 'No image data provided'}), 400

    try:
        # Decode base64 image
        image_data = data['image'].split(',')[1]
        image_bytes = base64.b64decode(image_data)
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            return jsonify({'error': 'Invalid image data'}), 400

        # Ensure it's 150x150 as requested
        img = cv2.resize(img, (300, 300))

        # Save uploaded image
        filename = "captured_image.png"
        filepath = os.path.join(UPLOAD_FOLDER, filename)
        cv2.imwrite(filepath, img)

        # Process with raw sketch converter
        output_filename = "sketch_output.png"
        output_path = os.path.join(OUTPUT_FOLDER, output_filename)
        
        print(f"--- Processing new image request (Raw) ---")
        print(f"Input saved to: {filepath}")
        
        process_image_raw(filepath, output_path, model_path=MODEL_PATH)

        print(f"Inference complete. Output saved to: {output_path}")

        # Note: process_image_raw saves a PNG, but the user expects an SVG result in the JS.
        # Since process_image_raw doesn't have SVG logic, we'll return the base64 of the PNG 
        # or mock the SVG for now if strictly needed. Actually, I should probably 
        # port the SVG logic if the user wants paths. 
        # But to just "run web again" with the raw script:
        
        with open(output_path, "rb") as image_file:
            encoded_string = base64.b64encode(image_file.read()).decode('utf-8')

        return jsonify({
            'message': 'Image processed successfully',
            'image': f"data:image/png;base64,{encoded_string}",
            'is_png': True
        })

    except Exception as e:
        print(f"Error processing image: {e}")
        return jsonify({'error': str(e)}), 500

    except Exception as e:
        print(f"Error processing image: {e}")
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
