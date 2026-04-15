import cv2
import numpy as np
import onnxruntime as ort
import argparse
import os

def process_image_raw(input_path, output_path, model_path="v3/model.onnx"):
    # 1. Load Image
    img = cv2.imread(input_path)
    if img is None:
        print(f"Error: Could not load image {input_path}")
        return

    # 2. Preprocess (BGR to RGB and Normalize 0-1)
    # The web version uses the original size, so we'll do the same
    img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    h, w = img_rgb.shape[:2]
    
    # Normalize to 0-1 and flip to (1, 3, H, W)
    img_norm = img_rgb.astype(np.float32) / 255.0
    img_tensor = np.transpose(img_norm, (2, 0, 1))  # CHW format
    img_tensor = np.expand_dims(img_tensor, axis=0)  # Add batch dimension

    # 3. Load Model and Run Inference
    if not os.path.exists(model_path):
        print(f"Error: Model file not found at {model_path}")
        return

    print(f"Loading model: {model_path}...")
    session = ort.InferenceSession(model_path, providers=['CPUExecutionProvider'])
    
    input_name = session.get_inputs()[0].name
    print("Running AI inference (this matches index.html logic)...")
    outputs = session.run(None, {input_name: img_tensor})
    
    # 4. Post-process Output
    # The output is (1, 1, H, W) with values 0-1
    output_data = outputs[0]
    output_data = np.squeeze(output_data) # Remove extra dimensions -> (H, W)
    
    # Clip and convert back to 0-255 grayscale
    output_data = np.clip(output_data, 0, 1)
    sketch_image = (output_data * 255).astype(np.uint8)

    # 5. Save Result
    cv2.imwrite(output_path, sketch_image)
    print(f"Successfully saved raw sketch to: {output_path}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Raw AI Sketch Converter (Matches index.html)")
    parser.add_argument("input", help="Input image path")
    parser.add_argument("-o", "--output", help="Output image path (PNG/JPG)")
    args = parser.parse_args()

    output = args.output if args.output else "sketch_raw_output.png"
    process_image_raw(args.input, output)
