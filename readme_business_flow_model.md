# Sơ đồ Business Flow qua Model

Mục tiêu: mô tả luồng nghiệp vụ từ người dùng đến kết quả sketch, chỉ ở mức tổng quan và nhấn mạnh vai trò model.

## Sơ đồ tổng quan

```mermaid
flowchart LR
    A[Người dùng] --> B[Web UI\nCamera hoặc Upload ảnh]
    B --> C[Tiền xử lý ảnh\nCrop 300x300 + chuẩn hóa]
    C --> D[Model ONNX\nv3/model.onnx]
    D --> E[Hậu xử lý\nTạo ảnh sketch grayscale]
    E --> F[Trả kết quả về Web\nHiển thị + Download]
```

## Ý nghĩa business của từng bước

1. Người dùng cung cấp ảnh:
- Chụp trực tiếp từ camera hoặc tải ảnh lên.

2. Hệ thống chuẩn hóa đầu vào:
- Cắt đúng vùng quan tâm và chuẩn hóa dữ liệu ảnh để model xử lý ổn định.

3. Ảnh đi qua model AI:
- Model nhận ảnh màu và chuyển thành ảnh nét vẽ (line-art/sketch).

4. Trả kết quả cho người dùng:
- Kết quả hiện tại trả về dạng ảnh PNG sketch để xem và tải xuống.

## Model và thuật toán (mức business)

- Model sử dụng: v3/model.onnx
- Nhóm thuật toán: Deep Learning cho bài toán Image-to-Line-Art
- Làm gì: biến ảnh thật (RGB) thành ảnh sketch 1 kênh (grayscale) để tạo đầu ra “nét vẽ” phục vụ quy trình vẽ robot.

## Tóm tắt 1 dòng

Ảnh đầu vào -> tiền xử lý -> model line-art -> ảnh sketch đầu ra -> người dùng tải kết quả.
