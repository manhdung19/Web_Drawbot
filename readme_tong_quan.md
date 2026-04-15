# Tổng quan luồng web Sketch Capture

## 1) Mục tiêu hệ thống
Web app này nhận ảnh từ camera hoặc upload, cắt về vùng quan tâm 300x300, gửi lên backend Flask để chạy model ONNX tạo ảnh sketch (line-art dạng grayscale), sau đó trả kết quả về frontend để hiển thị và tải xuống.

## 2) Luồng xử lý tổng quan

```mermaid
flowchart TD
    A[Nguoi dung mo web] --> B[Frontend static/index.html + script.js]
    B --> C{Nguon anh}
    C -->|Camera| D[getUserMedia + ve vao canvas]
    C -->|Upload| E[Doc file + keo canh + crop]

    D --> F[Canvas 300x300 -> toDataURL base64]
    E --> F

    F --> G[POST /upload JSON image base64]
    G --> H[Flask app.py]
    H --> I[Decode base64 -> OpenCV imdecode]
    I --> J[Resize 300x300 + luu uploads/captured_image.png]
    J --> K[process_image_raw]

    K --> L[OpenCV: BGR->RGB]
    L --> M[Normalize float32 /255]
    M --> N[Transpose HWC->CHW + them batch -> 1x3xHxW]
    N --> O[ONNX Runtime InferenceSession]
    O --> P[Run model v3/model.onnx tren CPU]
    P --> Q[Output 1x1xHxW]
    Q --> R[Squeeze + clip 0..1 + scale 255 uint8]
    R --> S[Luu outputs/sketch_output.png]

    S --> T[Flask doc PNG -> base64]
    T --> U[JSON response image data:image/png;base64,...]
    U --> V[Frontend hien thi ket qua + nut download]
```

## 3) Thuật toán/kỹ thuật đang sử dụng

### 3.1 Frontend (JavaScript)
- Camera capture bằng `navigator.mediaDevices.getUserMedia`.
- Cắt vùng quan tâm trung tâm và đưa về ảnh 300x300 bằng canvas.
- Upload ảnh + kéo canh (drag) để chọn vùng crop trước khi gửi backend.
- Giao tiếp backend qua `fetch('/upload')` với payload JSON chứa ảnh base64.

### 3.2 Backend tiền xử lý/hậu xử lý (Python + OpenCV + NumPy)
- Giải mã base64 thành ảnh BGR (`cv2.imdecode`).
- Resize ảnh về 300x300 (`cv2.resize`).
- Tiền xử lý cho model:
  - Đổi kênh BGR -> RGB.
  - Chuẩn hóa pixel về [0, 1].
  - Đổi layout từ HWC sang CHW.
  - Thêm batch dimension thành tensor dạng `(1, 3, H, W)`.
- Suy luận ONNX bằng `onnxruntime` (CPUExecutionProvider).
- Hậu xử lý output:
  - Output có dạng `(1, 1, H, W)`.
  - `squeeze` về `(H, W)`.
  - `clip` về [0, 1], rồi scale sang [0,255] và ép kiểu `uint8`.
  - Lưu ảnh sketch grayscale PNG.

### 3.3 Bản chất thuật toán AI
- Đây là bài toán **image-to-line-art / sketch translation** (biến đổi ảnh sang nét vẽ line-art).
- Mạng học sâu thực hiện phép ánh xạ ảnh màu RGB -> ảnh nét xám 1 kênh.
- Trong code hiện tại, không có bước vector hóa thành đường SVG ở backend; kết quả trả về thực tế là PNG.

## 4) Model đang dùng
- File model nội bộ: `v3/model.onnx`.
- Runtime: `onnxruntime` trên CPU.
- Theo tài liệu trong `v3/README.md`, model có nguồn từ nhánh **Informative Drawings** (line-art generator) đã được chuyển sang ONNX.
- Dạng I/O model theo code hiện tại:
  - Input: `float32`, shape `(1, 3, H, W)`, giá trị chuẩn hóa [0,1].
  - Output: `float32`, shape `(1, 1, H, W)`, ảnh nét grayscale [0,1].

## 5) Thành phần chính trong project
- `static/index.html`: giao diện người dùng.
- `static/script.js`: logic camera/upload/crop/gọi API/hiển thị kết quả.
- `app.py`: API Flask và orchestration luồng xử lý.
- `image_to_sketch_v3_raw.py`: pipeline inference ONNX chi tiết.
- `v3/model.onnx`: model line-art.

## 6) Ghi chú quan trọng
- UI có nhãn "Download SVG", nhưng backend hiện trả PNG base64 (`is_png: true`).
- Trong `app.py` có comment nói về SVG, cho thấy đã cân nhắc vector hóa nhưng chưa triển khai ở phiên bản hiện tại.
