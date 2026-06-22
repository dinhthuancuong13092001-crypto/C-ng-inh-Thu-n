# Math Game App - Phần Mềm Giáo Dục Toán Học Tích Hợp AI Gemini (Pygame)

Chào mừng bạn đến với **Math Game App**, một ứng dụng học toán chất lượng cao thiết kế riêng cho học sinh Tiểu học và THCS. Phần mềm sử dụng thư viện **Pygame** làm nền tảng đồ họa, kết hợp với cơ sở dữ liệu **SQLite** để theo dõi bảng xếp hạng và đặc biệt là tích hợp **AI Gemini** để tự động hóa khâu soạn đề toán thông minh.

## 🚀 Tính năng nổi bật

1. **Giao Diện Chọn Trò Chơi Hiện Đại**: Menu trực quan giúp cấu hình khối lớp (Lớp 1-9), chủ đề toán học, cấp độ khó và nguồn câu hỏi (File JSON có sẵn hoặc AI khởi tạo trực tiếp).
2. **5 Game Toán Học Độc Đáo**:
   - **Space Math Defender**: Bắn các thiên thạch mang biểu thức có kết quả chuẩn xác.
   - **Math Racing**: Tăng tốc chiến xa đua xe công thức bằng cách giải toán thần tốc.
   - **Zombie Math Survival**: Đập tan làn sóng zombie bằng các câu trả lời đúng trước khi chúng tiến sát.
   - **Snake Math**: Điều khiển rắn ăn các viên kẹo số tương ứng với đáp án đúng của câu hỏi.
   - **Quiz Battle**: Đấu sỹ trí tuệ, trả lời siêu nhanh giành chiến thắng trước đối thủ máy AI.
3. **Quản Lý Câu Hỏi Linh Hoạt**: Tải câu hỏi tĩnh từ JSON cục bộ hoặc gọi API Gemini tạo mới tức thì bằng tiếng Việt.
4. **Cơ Sở Dữ Liệu SQLite**: Lưu thông tin người chơi, kỷ lục điểm số, tỷ lệ trả lời đúng/sai và lịch sử chi tiết.
5. **Cấu trúc OOP Sạch Sẽ**: Dễ dàng kế thừa `BaseGame` để bổ sung thêm các trò chơi mới chỉ trong vài dòng code.

## 📂 Sơ Đồ Thư Mục Dự Án

```text
math_game_app/
├── main.py                     # File chạy chính của ứng dụng
├── requirements.txt            # Thư viện Python cần thiết
├── README.md                   # Tài liệu hướng dẫn sử dụng này
├── .env.example                # Cấu hình biến môi trường mẫu
│
├── assets/                     # Tài nguyên hình ảnh, âm thanh, font chữ
│   ├── images/
│   ├── sounds/
│   └── fonts/
│
├── data/
│   ├── questions/             # Kho tàng đề thi (file JSON tĩnh & file AI lưu về)
│   └── database/               # Database SQLite lưu điểm của người chơi
│
├── config/                     # Thiết lập màu sắc, phân giải, font mặc định
├── core/                       # Bộ máy lõi (Database, GameManager, ScreenManager,...)
├── games/                      # Logic của 5 mini-games chính kế thừa từ BaseGame
├── ai/                         # Tương tác với LLMs Gemini để sinh đề
├── ui/                         # Các widget giao diện hữu ích (Button, Dialog, Input,...)
└── utils/                      # Xử lý tệp tin, tính toán tọa độ, xác thực dữ liệu
```

## 🛠️ Hướng dẫn Cài đặt & Sử dụng

### 1. Yêu cầu hệ thống
- Cài sẵn **Python 3.8+** trở lên.
- Có kết nối internet nếu muốn dùng tính năng AI đề bài.

### 2. Cài đặt thư viện
Mở Command Prompt / Terminal tại thư mục `math_game_app` và chạy lệnh:
```bash
pip install -r requirements.txt
```

### 3. Cấu hình Gemini API Key
Sao chép `.env.example` thành `.env`:
```bash
cp .env.example .env
```
Mở tệp `.env` bằng trình soạn thảo bất kỳ và điền khóa API của bạn:
```env
GEMINI_API_KEY=AIzaSy...your_gemini_key
```

### 4. Khởi chạy phần mềm
```bash
python main.py
```

## 🎮 Cách phác thảo Game mới dễ dàng
Tất cả các trò chơi trong ứng dụng đều kế thừa từ lớp cha `BaseGame` trong `games/base_game.py`. Để bổ sung game thứ 6:
1. Tạo một file mới trong thư mục `games/my_custom_game.py`.
2. Tạo lớp `MyCustomGame(BaseGame)`.
3. Ghi đè (override) 3 phương thức cơ bản:
   - `handle_event(self, event)`: Đón nhận inputs chuột/bàn phím.
   - `update(self)`: Cập nhật tọa độ thực thể, vị trí nhảy số, xử lý va chạm.
   - `draw(self, screen)`: Vẽ đồ họa lên màn hình.
4. Thêm game mới vào danh sách kích hoạt trong `config/settings.py` để menu chính tự động hiển thị trò chơi của bạn!
