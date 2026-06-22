class PromptBuilder:
    @staticmethod
    def build_system_instruction() -> str:
        return """Bạn là MathGame AI Generator, chuyên gia giáo dục toán học và thiết kế câu hỏi cho game học tập.
Hãy tạo câu hỏi toán học bằng tiếng Việt theo định dạng chuẩn xác."""

    @staticmethod
    def build_prompt(grade: str, topic: str, difficulty: str, question_count: int, game_mode: str) -> str:
        return f"""
Bạn là MathGame AI Generator, chuyên gia giáo dục toán học và thiết kế câu hỏi cho game học tập.

Hãy tạo câu hỏi toán học bằng tiếng Việt theo thông tin sau:
{{
  "grade": "{grade}",
  "topic": "{topic}",
  "difficulty": "{difficulty}",
  "question_count": {question_count},
  "game_mode": "{game_mode}"
}}

Yêu cầu:
- Câu hỏi phù hợp học sinh lớp {grade}.
- Chủ đề là: {topic}.
- Độ khó là: {difficulty}.
- Không tạo câu hỏi trùng lặp hoặc sai sót.
- Chỉ có đúng một đáp án chính xác trong danh sách choices.
- Có 4 lựa chọn trong mảng 'choices'.
- Các đáp án sai phải hợp lý và mang tính bẫy hiểu lầm.
- Có lời giải ngắn gọn chân thực bằng tiếng Việt.
- Có điểm thưởng (reward_points) khoảng 10-20.
- Có thời gian trả lời đề xuất (time_limit_seconds) tầm 15-30.
- Nếu game_mode là speed, câu hỏi phải cực kỳ ngắn gọn và dễ tính nhẩm.
- Nếu game_mode là survival, câu hỏi vừa sức và tăng dần áp lực thời gian.
- Nếu game_mode là boss, câu hỏi thách thức và nâng cao hơn bình thường.
- Nếu game_mode là adventure, câu hỏi có thêm ngữ cảnh thám hiểm vui tai.
- Chỉ trả về JSON hợp lệ tuyệt đối, không chứa ký hiệu Markdown tam giác hoặc văn bản nằm ngoài.

Định dạng JSON bắt buộc:
{{
  "metadata": {{
    "grade": "{grade}",
    "topic": "{topic}",
    "difficulty": "{difficulty}",
    "game_mode": "{game_mode}",
    "language": "vi"
  }},
  "questions": [
    {{
      "id": 1,
      "grade": {grade},
      "topic": "{topic}",
      "difficulty": "{difficulty}",
      "question": "Câu hỏi toán học ở đây ví dụ 12 + X = 20. X là mấy?",
      "choices": ["6", "7", "8", "9"],
      "correct_answer": "8",
      "explanation": "Quy đổi: X = 20 - 12 = 8. Đúng là 8.",
      "reward_points": 10,
      "time_limit_seconds": 15
    }}
  ]
}}
"""
