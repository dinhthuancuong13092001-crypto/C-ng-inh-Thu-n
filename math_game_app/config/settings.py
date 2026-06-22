import os
from pathlib import PATH

# Base Path
BASE_DIR = pathlib.Path(__file__).resolve().parent.parent

# Display Config
SCREEN_WIDTH = 1024
SCREEN_HEIGHT = 768
FPS = 60
APP_TITLE = "Math Game Studio - Hệ Thống Trò Chơi Toán Học AI"

# Colors (Nord Palette & High Contrast Soft Colors)
COLOR_BG = (46, 52, 64)       # Dark slate
COLOR_SIDEBAR = (36, 41, 51)  # Darker gray
COLOR_CARD = (59, 66, 82)     # Medium gray
COLOR_TEXT_PRIMARY = (236, 239, 244) # Near white
COLOR_TEXT_MUTED = (216, 222, 233)   # Soft silver
COLOR_ACCENT = (136, 192, 208)       # Soft cyan
COLOR_SUCCESS = (163, 190, 140)      # Soft green
COLOR_WARNING = (235, 203, 139)      # Soft yellow
COLOR_DANGER = (191, 97, 106)        # Soft red
COLOR_BUTTON_HOVER = (76, 86, 106)  # Light gray
COLOR_WHITE = (255, 255, 255)
COLOR_BLACK = (0, 0, 0)

# Grade Options
GRADES = ["3", "4", "5", "6", "7", "8", "9"]

# Hardcoded Topics for offline selection
TOPICS = {
    "3": ["Cộng trừ trong phạm vi 1000", "Bảng nhân 2 đến 9", "Hình học trực quan"],
    "4": ["Phép nhân và phép chia", "Tính chất số học", "Phân số đơn giản"],
    "5": ["Số thập phân", "Hình tròn - Hình tam giác", "Toán chuyển động đều"],
    "6": ["Số nguyên", "Phân số học", "Số thập phân & Tỷ số phần trăm"],
    "7": ["Số hữu tỉ", "Đại lượng tỷ lệ thuận nghịch", "Biểu thức đại số"],
    "8": ["Đa thức", "Định lý Pythagore", "Phương trình bậc nhất"],
    "9": ["Căn bậc hai", "Hệ phương trình bậc nhất hai ẩn", "Hàm số bậc hai"]
}

DIFFICULTIES = ["easy", "medium", "hard"]

GAME_MODES = ["normal", "speed", "survival", "boss"]

QUESTION_SOURCES = ["File JSON gốc", "AI Gemini"]

# Database path
DB_PATH = os.path.join(BASE_DIR, "data", "database", "game.db")
QUESTIONS_DIR = os.path.join(BASE_DIR, "data", "questions")
