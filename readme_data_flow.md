# Data Flow Diagram (DFD) - Sketch Capture

## Mục tiêu
Mô tả luồng dữ liệu đi trong hệ thống từ lúc người dùng gửi ảnh đến khi nhận kết quả sketch.

## Sơ đồ Data Flow

```mermaid
flowchart TD
    U[External Entity: Người dùng]

    P1[Process 1: Thu ảnh từ Web UI]
    P2[Process 2: Gửi API /upload]
    P3[Process 3: Backend decode + preprocess]
    P4[Process 4: Inference ONNX model]
    P5[Process 5: Postprocess + trả kết quả]

    D1[(Data Store: uploads/captured_image.png)]
    D2[(Data Store: outputs/sketch_output.png)]
    M1[(Model Store: v3/model.onnx)]

    U -->|Ảnh camera hoặc upload| P1
    P1 -->|Base64 image| P2
    P2 -->|JSON image base64| P3

    P3 -->|Ảnh input đã lưu| D1
    P3 -->|Tensor 1x3xHxW| P4

    M1 -->|Model weights| P4

    P4 -->|Output tensor 1x1xHxW| P5
    P5 -->|Sketch PNG đã lưu| D2
    P5 -->|JSON data:image/png;base64| U
```

## Giải thích ngắn

1. Người dùng cung cấp ảnh từ camera hoặc tải file lên.
2. Frontend chuyển ảnh sang base64 và gọi API upload.
3. Backend giải mã ảnh, resize/crop chuẩn đầu vào, rồi tạo tensor cho model.
4. ONNX model chạy thuật toán Deep Learning image-to-line-art để tạo nét sketch.
5. Backend hậu xử lý, lưu PNG kết quả và trả base64 về frontend để hiển thị/tải xuống.
