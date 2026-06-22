import pygame
import os
import sys
import random
import json
from typing import Dict, Any, List, Optional

# Align lookup path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from config.settings import (
    SCREEN_WIDTH, SCREEN_HEIGHT, APP_TITLE, FPS,
    COLOR_BG, COLOR_SIDEBAR, COLOR_CARD, COLOR_TEXT_PRIMARY, COLOR_TEXT_MUTED,
    COLOR_ACCENT, COLOR_SUCCESS, COLOR_WARNING, COLOR_DANGER, COLOR_WHITE,
    GRADES, TOPICS, DIFFICULTIES, GAME_MODES, QUESTION_SOURCES, QUESTIONS_DIR
)
from core.database import DatabaseManager
from core.question_manager import QuestionManager
from core.score_manager import ScoreManager

# Game class imports
from games.space_math_defender import SpaceMathDefender
from games.math_racing import MathRacing
from games.zombie_math_survival import ZombieMathSurvival
from games.snake_math import SnakeMath
from games.quiz_battle import QuizBattle

# GUI Widget imports
from ui.button import Button
from ui.input_box import InputBox
from ai.gemini_client import GeminiClient

class MathGameApp:
    def __init__(self):
        pygame.init()
        pygame.mixer.init()
        
        self.screen = pygame.display.set_mode((SCREEN_WIDTH, SCREEN_HEIGHT))
        pygame.display.set_caption(APP_TITLE)
        self.clock = pygame.time.Clock()
        
        # Managers
        self.db = DatabaseManager()
        self.question_manager = QuestionManager()
        self.score_manager = ScoreManager()
        
        # UI State Variables
        self.state = "MAIN_MENU" # MAIN_MENU, RANKINGS, LEVEL_SELECT
        self.selected_grade = "3"
        self.selected_topic = TOPICS["3"][0]
        self.selected_difficulty = "medium"
        self.selected_mode = "normal"
        self.question_source = "File JSON gốc"
        
        # Default name input
        self.name_input = InputBox(SCREEN_WIDTH // 2 - 120, 140, 240, 40, "Hiếu Học")
        
        # API Keys management
        self.gemini_client = GeminiClient()
        self.api_key_input = InputBox(130, 450, 540, 40, "", max_chars=80)
        
        # Fonts
        self.font_title = pygame.font.SysFont("Arial", 38, bold=True)
        self.font_subtitle = pygame.font.SysFont("Arial", 22, bold=True)
        self.font_body = pygame.font.SysFont("Arial", 18)
        self.font_mono = pygame.font.SysFont("Courier", 15)

        # Setup Buttons
        self.buttons: List[Button] = []
        self.create_buttons()

    def create_buttons(self) -> None:
        self.buttons.clear()
        
        if self.state == "MAIN_MENU":
            # Play Launchers
            y = 260
            games_payload = [
                ("1. Space Math Defender", lambda: self.launch_game("space")),
                ("2. Math Racing", lambda: self.launch_game("racing")),
                ("3. Zombie Math Survival", lambda: self.launch_game("zombie")),
                ("4. Snake Math", lambda: self.launch_game("snake")),
                ("5. Quiz Battle", lambda: self.launch_game("quiz"))
            ]
            for label, act in games_payload:
                self.buttons.append(Button(60, y, 320, 44, label, bg_color=COLOR_CARD, action=act))
                y += 60

            # Side Configurations togglers
            # Grade toggler
            self.buttons.append(Button(420, 240, 130, 36, f"Khối lớp: {self.selected_grade}", bg_color=COLOR_CARD, action=self.toggle_grade))
            
            # Difficulty toggler
            self.buttons.append(Button(420, 305, 130, 36, f"Độ khó: {self.selected_difficulty.upper()}", bg_color=COLOR_CARD, action=self.toggle_difficulty))

            # Game Mode toggler
            self.buttons.append(Button(420, 370, 130, 36, f"Chế độ: {self.selected_mode.upper()}", bg_color=COLOR_CARD, action=self.toggle_mode))

            # Source question toggler
            self.buttons.append(Button(420, 435, 130, 36, f"Nguồn: {self.question_source}", bg_color=COLOR_CARD, action=self.toggle_source))

            # Manage API Keys button
            self.buttons.append(Button(420, 500, 160, 36, "Quản lý API Keys", bg_color=(99, 74, 153), action=lambda: self.set_state("API_KEYS_MENU")))

            # Navigation buttons
            self.buttons.append(Button(60, 600, 220, 44, "Bảng Điểm Kỷ Lục", bg_color=(43, 76, 89), action=lambda: self.set_state("RANKINGS")))
            self.buttons.append(Button(300, 600, 160, 44, "Thoát Hệ Thống", bg_color=COLOR_DANGER, action=self.exit_app))

        elif self.state == "RANKINGS":
            self.buttons.append(Button(SCREEN_WIDTH // 2 - 100, 640, 200, 44, "Quay lại Menu", bg_color=COLOR_CARD, action=lambda: self.set_state("MAIN_MENU")))

        elif self.state == "API_KEYS_MENU":
            # Add Key button
            self.buttons.append(Button(700, 450, 160, 40, "Thêm API Key", bg_color=COLOR_SUCCESS, action=self.add_api_key))
            # Delete all Keys button
            self.buttons.append(Button(130, 520, 200, 40, "Xóa toàn bộ Keys", bg_color=COLOR_DANGER, action=self.clear_api_keys))
            # Back to main menu
            self.buttons.append(Button(SCREEN_WIDTH // 2 - 100, 640, 200, 44, "Quay lại Menu", bg_color=COLOR_CARD, action=lambda: self.set_state("MAIN_MENU")))

    def toggle_grade(self) -> None:
        idx = (GRADES.index(self.selected_grade) + 1) % len(GRADES)
        self.selected_grade = GRADES[idx]
        # Match topics
        self.selected_topic = TOPICS[self.selected_grade][0]
        self.create_buttons()

    def toggle_difficulty(self) -> None:
        idx = (DIFFICULTIES.index(self.selected_difficulty) + 1) % len(DIFFICULTIES)
        self.selected_difficulty = DIFFICULTIES[idx]
        self.create_buttons()

    def toggle_mode(self) -> None:
        idx = (GAME_MODES.index(self.selected_mode) + 1) % len(GAME_MODES)
        self.selected_mode = GAME_MODES[idx]
        self.create_buttons()

    def toggle_source(self) -> None:
        idx = (QUESTION_SOURCES.index(self.question_source) + 1) % len(QUESTION_SOURCES)
        self.question_source = QUESTION_SOURCES[idx]
        self.create_buttons()

    def toggle_topic(self, direction=1) -> None:
        current_topics = TOPICS[self.selected_grade]
        idx = (current_topics.index(self.selected_topic) + direction) % len(current_topics)
        self.selected_topic = current_topics[idx]

    def set_state(self, new_state: str) -> None:
        self.state = new_state
        self.create_buttons()

    def launch_game(self, game_type: str) -> None:
        # Load questions beforehand
        player = self.name_input.text.strip() or "Người chơi"
        self.score_manager.reset()
        self.score_manager.player_name = player

        # Seek dynamic math questions
        success = False
        if self.question_source == "AI Gemini":
            print(f"Loading dynamic AI questions on the fly with custom API keys...")
            try:
                from ai.ai_question_generator import AIQuestionGenerator
                generator = AIQuestionGenerator()
                generator.client.load_keys()
                if not generator.client.api_keys:
                    print("No API keys found. Please set them in Settings first.")
                else:
                    filename = generator.generate_and_save(
                        grade=self.selected_grade,
                        topic=self.selected_topic,
                        difficulty=self.selected_difficulty,
                        question_count=10,
                        game_mode=self.selected_mode
                    )
                    if filename:
                        success = self.question_manager.load_questions_from_file(filename)
                        if success:
                            print(f"AI Gemini Generation Successful: loaded {filename}")
            except Exception as e:
                print(f"AI Gemini Generation failed: {e}")

        # Fallback to local files if not using AI or AI failed
        if not success:
            success = self.question_manager.load_matching_questions(self.selected_grade, self.selected_topic)
            if not success:
                print("Failed to find localized files - falling back to default question matrix")

        # Launching game runner loop
        game = None
        if game_type == "space":
            game = SpaceMathDefender(self.screen, self.score_manager, self.question_manager)
        elif game_type == "racing":
            game = MathRacing(self.screen, self.score_manager, self.question_manager)
        elif game_type == "zombie":
            game = ZombieMathSurvival(self.screen, self.score_manager, self.question_manager)
        elif game_type == "snake":
            game = SnakeMath(self.screen, self.score_manager, self.question_manager)
        elif game_type == "quiz":
            game = QuizBattle(self.screen, self.score_manager, self.question_manager)

        if game:
            self.run_active_game(game, game_type)

    def run_active_game(self, game: Any, game_label: str) -> None:
        while game.is_running:
            for event in pygame.event.get():
                if event.type == pygame.QUIT:
                    game.is_running = False
                    self.exit_app()
                game.handle_event(event)

            game.update()
            game.draw(self.screen)
            pygame.display.flip()
            self.clock.tick(FPS)

        # Game finished, write to high scores database
        if self.score_manager.current_score > 0:
            games_readable_labels = {
                "space": "Space Math Defender",
                "racing": "Math Racing",
                "zombie": "Zombie Math Survival",
                "snake": "Snake Math",
                "quiz": "Quiz Battle Arena"
            }
            self.db.insert_score(
                self.score_manager.player_name,
                games_readable_labels.get(game_label, "Math Game"),
                int(self.selected_grade),
                self.score_manager.current_score,
                self.score_manager.correct_count,
                self.score_manager.wrong_count
            )

        # Re-set main buttons
        self.set_state("MAIN_MENU")

    def exit_app(self) -> None:
        self.db.close()
        pygame.quit()
        sys.exit()

    def run(self) -> None:
        running = True
        while running:
            # Events
            for event in pygame.event.get():
                if event.type == pygame.QUIT:
                    running = False
                    self.exit_app()
                
                # Forward to input elements
                if self.state == "MAIN_MENU":
                    self.name_input.handle_event(event)
                    
                    # Keyboard navigations for topic selections
                    if event.type == pygame.KEYDOWN:
                        if event.key == pygame.K_UP:
                            self.toggle_topic(-1)
                        elif event.key == pygame.K_DOWN:
                            self.toggle_topic(1)
                elif self.state == "API_KEYS_MENU":
                    self.api_key_input.handle_event(event)

                for btn in self.buttons:
                    btn.handle_event(event)

            # Draw Canvas
            self.draw_ui()
            pygame.display.flip()
            self.clock.tick(FPS)

    def draw_ui(self) -> None:
        self.screen.fill(COLOR_BG)
        
        # Structural card divider
        banner_rect = pygame.Rect(0, 0, SCREEN_WIDTH, 100)
        pygame.draw.rect(self.screen, COLOR_SIDEBAR, banner_rect)
        
        # Titles
        title_surf = self.font_title.render("Math Game Studio - Đấu Trường Trí Tuệ", True, COLOR_ACCENT)
        self.screen.blit(title_surf, (SCREEN_WIDTH // 2 - title_surf.get_width() // 2, 12))
        
        desc_surf = self.font_body.render("Hệ thống game hóa toán học lớp 3-9 bằng đồ họa Pygame & AI Gemini", True, COLOR_TEXT_MUTED)
        self.screen.blit(desc_surf, (SCREEN_WIDTH // 2 - desc_surf.get_width() // 2, 60))

        if self.state == "MAIN_MENU":
            # Profile Panel
            profile_card = pygame.Rect(50, 120, SCREEN_WIDTH - 100, 80)
            pygame.draw.rect(self.screen, COLOR_CARD, profile_card, border_radius=8)
            label = self.font_subtitle.render("Tên Đấu Sĩ:", True, COLOR_WHITE)
            self.screen.blit(label, (75, 148))
            
            self.name_input.draw(self.screen)

            # Draw Launcher Block
            launch_card = pygame.Rect(50, 220, 340, 360)
            pygame.draw.rect(self.screen, COLOR_SIDEBAR, launch_card, border_radius=8)
            self.screen.blit(self.font_subtitle.render("🚀 CHỌN GAME KHỞI TRANH:", True, COLOR_SUCCESS), (70, 230))

            # Left/Right control details block
            cfg_panel = pygame.Rect(410, 220, SCREEN_WIDTH - 460, 360)
            pygame.draw.rect(self.screen, COLOR_CARD, cfg_panel, border_radius=8)
            pygame.draw.rect(self.screen, COLOR_ACCENT, cfg_panel, width=1, border_radius=8)
            
            # Draw configs details
            text_x = 425
            self.screen.blit(self.font_subtitle.render("📝 CẤU HÌNH ĐỀ & GIÁO ÁN:", True, COLOR_ACCENT), (text_x + 10, 230))
            
            # Render selected topic
            y_offset = 270
            
            topic_box = pygame.Rect(text_x + 160, 220 + 20, 240, 120)
            # Draw topic text wrap
            self.screen.blit(self.font_body.render("Chủ Đề Toán Học Hiện Tại:", True, COLOR_TEXT_PRIMARY), (text_x + 160, 245))
            
            words = self.selected_topic.split()
            lines = []
            cur_line = ""
            for w in words:
                test_line = cur_line + " " + w if cur_line else w
                if self.font_body.size(test_line)[0] < 220:
                    cur_line = test_line
                else:
                    lines.append(cur_line)
                    cur_line = w
            if cur_line: lines.append(cur_line)
            
            ly = 275
            for line in lines:
                lsurf = self.font_subtitle.render(line, True, COLOR_WARNING)
                self.screen.blit(lsurf, (text_x + 160, ly))
                ly += 26

            self.screen.blit(self.font_body.render("Ấn phím [LÊN] / [XUỐNG] để chuyển đổi chủ đề nhanh", True, COLOR_TEXT_MUTED), (text_x + 10, 545))

            # Render Button collection
            for btn in self.buttons:
                btn.draw(self.screen)

        elif self.state == "RANKINGS":
            # Leaders layout
            board_rect = pygame.Rect(100, 140, SCREEN_WIDTH - 200, 480)
            pygame.draw.rect(self.screen, COLOR_CARD, board_rect, border_radius=10)
            pygame.draw.rect(self.screen, COLOR_ACCENT, board_rect, width=2, border_radius=10)
            
            title_r = self.font_subtitle.render("🏆 BẢNG VÀNG KỶ LỤC TRẬN ĐẤU - SQLITE PERSISTENCE", True, COLOR_WARNING)
            self.screen.blit(title_r, (SCREEN_WIDTH // 2 - title_r.get_width() // 2, 160))

            # Query SQL records
            scores = self.db.get_rankings(10)
            
            # Table Headers
            headers = ["Hạng", "Đấu thủ", "Trò chơi", "Khối lớp", "Điểm số", "Thời gian"]
            coords_x = [130, 200, 360, 540, 660, 780]
            
            for index, h_title in enumerate(headers):
                h_surf = self.font_body.render(h_title, True, COLOR_ACCENT)
                self.screen.blit(h_surf, (coords_x[index], 210))
                
            pygame.draw.line(self.screen, COLOR_ACCENT, (130, 235), (SCREEN_WIDTH - 130, 235), width=2)

            if not scores:
                empty_surf = self.font_subtitle.render("Chưa có lượt chơi nào lưu bảng vàng. Hãy chiến ngay!", True, COLOR_TEXT_MUTED)
                self.screen.blit(empty_surf, (SCREEN_WIDTH // 2 - empty_surf.get_width() // 2, SCREEN_HEIGHT // 2))
            else:
                row_y = 250
                for rank_idx, record in enumerate(scores):
                    col_index = rank_idx + 1
                    
                    # Highlight top 3 beautifully
                    row_color = COLOR_SUCCESS if col_index == 1 else (COLOR_WARNING if col_index <= 3 else COLOR_TEXT_PRIMARY)
                    
                    self.screen.blit(self.font_body.render(f"No.{col_index}", True, row_color), (coords_x[0], row_y))
                    self.screen.blit(self.font_body.render(str(record["player_name"]), True, row_color), (coords_x[1], row_y))
                    self.screen.blit(self.font_body.render(str(record["game_name"]), True, COLOR_TEXT_MUTED), (coords_x[2], row_y))
                    self.screen.blit(self.font_body.render(f"Lớp {record['grade']}", True, COLOR_TEXT_MUTED), (coords_x[3], row_y))
                    self.screen.blit(self.font_body.render(str(record["score"]), True, COLOR_WARNING), (coords_x[4], row_y))
                    self.screen.blit(self.font_body.render(str(record["date_played"])[:16], True, COLOR_TEXT_MUTED), (coords_x[5], row_y))
                    
                    row_y += 36

            for btn in self.buttons:
                btn.draw(self.screen)

        elif self.state == "API_KEYS_MENU":
            # State block for custom registered API keys
            board_rect = pygame.Rect(100, 140, SCREEN_WIDTH - 200, 480)
            pygame.draw.rect(self.screen, COLOR_CARD, board_rect, border_radius=10)
            pygame.draw.rect(self.screen, COLOR_ACCENT, board_rect, width=2, border_radius=10)
            
            title_r = self.font_subtitle.render("🔑 QUẢN LÝ DANH SÁCH API KEYS - OFFLINE/EXE MODE", True, COLOR_WARNING)
            self.screen.blit(title_r, (SCREEN_WIDTH // 2 - title_r.get_width() // 2, 160))

            desc_text = [
                "Để chạy game với AI mượt mà ngay cả khi đóng gói EXE hoặc không có máy chủ kết nối,",
                "hệ thống hỗ trợ lưu trữ danh sách API Keys tự xoay vòng (round-robin rotation).",
                "Các khóa sẽ được lưu trực tiếp vào tệp 'gemini_keys.txt' trong thư mục trò chơi chính."
            ]
            dy = 205
            for line in desc_text:
                desc_s = self.font_body.render(line, True, COLOR_TEXT_MUTED)
                self.screen.blit(desc_s, (130, dy))
                dy += 25

            # Current Registered Keys
            self.gemini_client.load_keys()
            active_keys = self.gemini_client.api_keys
            
            headers_s = self.font_subtitle.render(f"Danh sách hiện tại: {len(active_keys)} Key(s) đang hoạt động", True, COLOR_ACCENT)
            self.screen.blit(headers_s, (130, dy + 15))
            
            ky = dy + 45
            if not active_keys:
                no_key_s = self.font_body.render("Chưa có API Key nào được cài đặt. Hệ thống sẽ dùng mặc định hoặc báo lỗi nếu không tìm thấy key.", True, COLOR_DANGER)
                self.screen.blit(no_key_s, (130, ky))
            else:
                # Show up to 4 keys nicely with dots
                for idx, k in enumerate(active_keys[:4]):
                    short_k = k[:12] + "..." + k[-6:] if len(k) > 18 else k
                    key_surf = self.font_mono.render(f"Key #{idx+1}: {short_k}", True, COLOR_SUCCESS)
                    self.screen.blit(key_surf, (130, ky))
                    ky += 25
                if len(active_keys) > 4:
                    more_surf = self.font_body.render(f"... và {len(active_keys) - 4} keys khác nữa.", True, COLOR_TEXT_MUTED)
                    self.screen.blit(more_surf, (130, ky))

            # Input field for adding key
            label_add = self.font_body.render("Nhập hoặc Dán API Key mới:", True, COLOR_WHITE)
            self.screen.blit(label_add, (130, 420))
            self.api_key_input.draw(self.screen)

            # Draw buttons
            for btn in self.buttons:
                btn.draw(self.screen)

    def add_api_key(self) -> None:
        key_text = self.api_key_input.text.strip()
        if key_text:
            success = self.gemini_client.save_key(key_text)
            if success:
                self.api_key_input.text = ""
                # Force update of text surface
                self.api_key_input.txt_surface = self.api_key_input.font.render("", True, (236, 239, 244))
                print("Gemini API key saved to local list.")

    def clear_api_keys(self) -> None:
        self.gemini_client.clear_all_keys()
        print("All custom Gemini API keys cleared from system.")

if __name__ == "__main__":
    app_runner = MathGameApp()
    app_runner.run()
