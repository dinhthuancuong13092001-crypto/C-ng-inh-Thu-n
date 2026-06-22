import pygame
import random
import sys
import os
from typing import Dict, Any, List

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config.settings import SCREEN_WIDTH, SCREEN_HEIGHT, COLOR_ACCENT, COLOR_DANGER, COLOR_SUCCESS, COLOR_WARNING
from games.base_game import BaseGame

class QuizBattle(BaseGame):
    def __init__(self, screen: pygame.Surface, score_manager: Any, question_manager: Any):
        super().__init__(screen, score_manager, question_manager)
        self.rival_score = 0
        self.rival_name = "Máy Tính AI"
        self.selected_box = 0
        self.question_timer = 15.0 # seconds left
        self.rival_think_timer = random.uniform(3.0, 7.0)

    def handle_event(self, event: pygame.event.Event) -> None:
        if self.is_game_over:
            if event.type == pygame.KEYDOWN and event.key == pygame.K_ESCAPE:
                self.is_running = False
            return

        if event.type == pygame.KEYDOWN:
            if event.key == pygame.K_UP:
                self.selected_box = max(0, self.selected_box - 1)
            elif event.key == pygame.K_DOWN:
                self.selected_box = min(3, self.selected_box + 1)
            elif event.key == pygame.K_RETURN:
                self.submit_answer()
            elif event.key == pygame.K_ESCAPE:
                self.is_running = False

    def submit_answer(self) -> None:
        if not self.active_question:
            return

        choices = self.active_question.get("choices", [])
        if self.selected_box >= len(choices):
            return

        correct = self.active_question.get("correct_answer", "")
        selected = str(choices[self.selected_box])

        if selected == str(correct):
            self.score_manager.add_correct_answer(self.active_question.get("reward_points", 10))
        else:
            self.score_manager.add_wrong_answer()

        self.load_next_question()
        self.reset_timer()

    def reset_timer(self) -> None:
        self.question_timer = 15.0
        self.rival_think_timer = random.uniform(3.0, 8.0)
        self.selected_box = 0

    def update(self) -> None:
        if self.is_game_over:
            return

        # Advance absolute timers on 60 FPS
        delta = 1.0 / 60.0 # Approximate
        self.question_timer -= delta
        self.rival_think_timer -= delta

        if self.question_timer <= 0:
            # Player ran out of time
            self.score_manager.add_wrong_answer()
            self.load_next_question()
            self.reset_timer()
            return

        # Rival AI answering simulation
        if self.rival_think_timer <= 0:
            # Simulate chance of AI answers correctly based on level
            is_ai_correct = random.random() < 0.65
            if is_ai_correct:
                self.rival_score += self.active_question.get("reward_points", 10)
            
            self.load_next_question()
            self.reset_timer()

        # Ending conditions
        if self.score_manager.correct_count + self.rival_score // 10 >= 10:
            self.is_game_over = True

    def draw(self, screen: pygame.Surface) -> None:
        # Techno Cyber Arena grid background
        screen.fill((15, 23, 42))

        # HUD Border
        self.draw_hud("Đấu Sỹ Tri Thức - Quiz Battle Arena")

        # Layout dividing panels
        # Left Panel (User Status)  # Right Panel (Rival Machine Status)
        panel_y = 100
        panel_h = 160
        
        # User Deck
        pygame.draw.rect(screen, (30, 41, 59), (40, panel_y, 400, panel_h), border_radius=8)
        pygame.draw.rect(screen, COLOR_ACCENT, (40, panel_y, 400, panel_h), width=2, border_radius=8)
        u_lbl = self.font_title.render("BẠN", True, COLOR_ACCENT)
        screen.blit(u_lbl, (60, panel_y + 15))
        u_pts = self.font_math.render(f"Điểm: {self.score_manager.current_score}", True, (255, 255, 255))
        screen.blit(u_pts, (60, panel_y + 70))
        u_acc = self.font_ui.render(f"Đúng/Sai: {self.score_manager.correct_count}/{self.score_manager.wrong_count}", True, (148, 163, 184))
        screen.blit(u_acc, (60, panel_y + 115))

        # VS Deck
        vs_lbl = self.font_title.render("VS", True, (239, 68, 68))
        screen.blit(vs_lbl, (SCREEN_WIDTH // 2 - vs_lbl.get_width() // 2, panel_y + 50))

        # Timer countdown bar
        time_bar_w = 120
        time_ratio = max(0.0, self.question_timer / 15.0)
        pygame.draw.rect(screen, (31, 41, 55), (SCREEN_WIDTH // 2 - time_bar_w // 2, panel_y + 110, time_bar_w, 16), border_radius=4)
        pygame.draw.rect(screen, COLOR_WARNING, (SCREEN_WIDTH // 2 - time_bar_w // 2, panel_y + 110, int(time_bar_w * time_ratio), 16), border_radius=4)

        # Rival Deck
        pygame.draw.rect(screen, (30, 41, 59), (SCREEN_WIDTH - 440, panel_y, 400, panel_h), border_radius=8)
        pygame.draw.rect(screen, (239, 68, 68), (SCREEN_WIDTH - 440, panel_y, 400, panel_h), width=2, border_radius=8)
        r_lbl = self.font_title.render(self.rival_name, True, (239, 68, 68))
        screen.blit(r_lbl, (SCREEN_WIDTH - 420, panel_y + 15))
        r_pts = self.font_math.render(f"Điểm: {self.rival_score}", True, (255, 255, 255))
        screen.blit(r_pts, (SCREEN_WIDTH - 420, panel_y + 70))
        r_bot = self.font_ui.render("Đang suy nghĩ... 🤔", True, (148, 163, 184) if self.rival_think_timer > 1.5 else (239, 68, 68))
        screen.blit(r_bot, (SCREEN_WIDTH - 420, panel_y + 115))

        # Central Arena Question Block
        if self.active_question:
            q_panel = pygame.Rect(40, 290, SCREEN_WIDTH - 80, 80)
            pygame.draw.rect(screen, (31, 41, 55), q_panel, border_radius=6)
            pygame.draw.rect(screen, COLOR_WARNING, q_panel, width=2, border_radius=6)
            
            q_text = self.font_math.render(self.active_question.get("question", ""), True, (255, 255, 255))
            screen.blit(q_text, q_text.get_rect(center=q_panel.center))

            # Vertical Option deck
            choices = self.active_question.get("choices", [])
            choice_y = 390
            for idx, choice in enumerate(choices):
                option_r = pygame.Rect(80, choice_y, SCREEN_WIDTH - 160, 50)
                
                is_selected = (idx == self.selected_box)
                bg_col = (51, 65, 85) if is_selected else (30, 41, 59)
                border_col = COLOR_ACCENT if is_selected else (71, 85, 105)
                text_col = (255, 255, 255) if is_selected else (217, 217, 217)
                
                pygame.draw.rect(screen, bg_col, option_r, border_radius=6)
                pygame.draw.rect(screen, border_col, option_r, width=2 if is_selected else 1, border_radius=6)
                
                opt_txt = self.font_ui.render(f"[{idx+1}]   {choice}", True, text_col)
                screen.blit(opt_txt, (110, choice_y + 13))
                
                choice_y += 65

        # Controls Footer
        ins_txt = self.font_ui.render("Nhấn [LÊN] / [XUỐNG] để đổi đáp án và nhấn [ENTER] để nộp bài!", True, COLOR_ACCENT)
        screen.blit(ins_txt, (SCREEN_WIDTH // 2 - ins_txt.get_width() // 2, SCREEN_HEIGHT - 40))

        if self.is_game_over:
            self.draw_game_over()
