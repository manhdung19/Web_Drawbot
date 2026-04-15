# Sketch Capture Web App

This package contains everything needed to run the Sketch Capture web application.

## Setup

1. **Install Dependencies**:
   It is recommended to use a Conda environment:
   ```bash
   conda env create -f environment.yml
   conda activate sketching-image
   ```
   Or using pip:
   ```bash
   pip install -r requirements.txt
   pip install flask flask-cors
   ```

2. **Model**:
   Ensure `v3/model.onnx` is present (included in this package).

## Running the App

Start the Flask server:
```bash
python app.py
```

Open your browser to: `http://localhost:5000`

## Features
- Live camera capture with 300x300 region selection.
- Image upload with interactive drag-to-crop.
- High-quality AI sketch conversion using ONNX model.
