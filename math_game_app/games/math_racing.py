import pygame
import random
import sys
import os
from typing import Dict, Any, List, Optional

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config.settings import SCREEN_WIDTH, SCREEN_HEIGHT, COLOR_ACCENT, COLOR_DANGER, COLOR_SUCCESS, COLOR_WARNING
from games.base_game import BaseGame

class MathRacing(BaseGame):
    def __init__(self, screen: pygame.Surface, score_manager: Any, question_manager: Any):
        super().__init__(screen, score_manager, question_manager)
        self.player_x = SCREEN_WIDTH // 2
        self.player_y = 600
        self.car_width = 60
        self.car_height = 100
        
        self.speed = 0.0
        self.max_speed = 150.0 # km/h
        self.distance_traveled = 0.0
        self.track_scroll = 0
        self.selected_choice_idx = 0
        self.road_bars: List[float] = [0.0, 150.0, 300.0, 450.0, 600.0]

    def handle_event(self, event: pygame.event.Event) -> None:
        if self.is_game_over:
            if event.type == pygame.KEYDOWN and event.key == pygame.K_ESCAPE:
                self.is_running = False
            return

        if event.type == pygame.KEYDOWN:
            if event.key == pygame.K_LEFT:
                self.selected_choice_idx = max(0, self.selected_choice_idx - 1)
            elif event.key == pygame.K_RIGHT:
                self.selected_choice_idx = min(3, self.selected_choice_idx + 1)
            elif event.key == pygame.K_RETURN or event.key == pygame.K_SPACE:
                self.submit_answer()
            elif event.key == pygame.K_ESCAPE:
                self.is_running = False

    def submit_answer(self) -> None:
        """Evaluates choice selection and changes speeds."""
        if not self.active_question:
            return

        choices = self.active_question.get("choices", [])
        correct = self.active_question.get("correct_answer", "")
        
        if self.selected_choice_idx < len(choices):
            selected = str(choices[self.selected_choice_idx])
            if selected == str(correct):
                # Super boost!
                self.score_manager.add_correct_answer(self.active_question.get("reward_points", 10))
                self.speed = min(self.max_speed, self.speed + 40.0)
            else:
                self.score_manager.add_wrong_answer()
                self.speed = max(0.0, self.speed - 30.0)
                
        self.load_next_question()
        self.selected_choice_idx = 0

    def update(self) -> None:
        if self.is_game_over:
            return

        # Distance simulation
        self.distance_traveled += (self.speed / 3600.0) * 10 # scale factor
        
        # Friction
        self.speed = max(10.0, self.speed - 0.2) # continuous deceleration unless accelerated

        # Scroll track lines
        self.track_scroll += int(self.speed * 0.1)
        if self.track_scroll > 150:
            self.track_scroll = 0

        # Simple game over limits
        if self.score_manager.wrong_count >= 5:
            self.is_game_over = True

    def draw(self, screen: pygame.Surface) -> None:
        # Green fields
        screen.fill((20, 83, 45))
        
        # Symmetrical gray road track
        road_width = 400
        road_left = (SCREEN_WIDTH - road_width) // 2
        pygame.draw.rect(screen, (75, 85, 99), (road_left, 60, road_width, SCREEN_HEIGHT - 60))
        
        # Yellow shoulders
        pygame.draw.rect(screen, (234, 179, 8), (road_left - 10, 60, 10, SCREEN_HEIGHT - 60))
        pygame.draw.rect(screen, (234, 179, 8), (road_left + road_width, 60, 10, SCREEN_HEIGHT - 60))

        # Moving track dividers
        for offset in self.road_bars:
            y_pos = 60 + ((offset + self.track_scroll) % (SCREEN_HEIGHT - 60))
            pygame.draw.rect(screen, (255, 255, 255), (SCREEN_WIDTH // 2 - 5, y_pos, 10, 50))

        # Draw HUD status
        self.draw_hud("Đua Xe Toán Học - Math Racing")

        # Top performance indicators
        pygame.draw.rect(screen, (15, 23, 42), (40, 80, 200, 100), border_radius=8)
        speed_text = self.font_ui.render(f"Tốc độ: {self.speed:.1f} KM/H", True, COLOR_WARNING)
        screen.blit(speed_text, (55, 95))
        
        dist_text = self.font_ui.render(f"Quãng đường: {self.distance_traveled:.2f}m", True, (236, 239, 244))
        screen.blit(dist_text, (55, 135))

        # Render Question Cards
        if self.active_question:
            # Main Question Block
            q_panel = pygame.Rect(SCREEN_WIDTH // 2 - 250, 160, 500, 70)
            pygame.draw.rect(screen, (30, 41, 59), q_panel, border_radius=10)
            pygame.draw.rect(screen, COLOR_ACCENT, q_panel, width=3, border_radius=10)
            
            q_txt = self.font_math.render(self.active_question.get("question", ""), True, (248, 250, 252))
            screen.blit(q_txt, q_txt.get_rect(center=q_panel.center))

            # Symmetrical Answer Boxes
            choices = self.active_question.get("choices", [])
            box_width = 220
            box_height = 60
            coords = [
                (SCREEN_WIDTH // 2 - 230, 260), # Top-left
                (SCREEN_WIDTH // 2 + 10,  260), # Top-right
                (SCREEN_WIDTH // 2 - 230, 340), # Bottom-left
                (SCREEN_WIDTH // 2 + 10,  340)  # Bottom-right
            ]
            
            for idx, choice in enumerate(choices):
                if idx >= len(coords): break
                cx, cy = coords[idx]
                box_rect = pygame.Rect(cx, cy, box_width, box_height)
                
                # Highlight active selected index
                is_selected = (idx == self.selected_choice_idx)
                border_col = COLOR_ACCENT if is_selected else (148, 163, 184)
                bg_col = (51, 65, 85) if is_selected else (30, 41, 59)
                border_w = 4 if is_selected else 1
                
                pygame.draw.rect(screen, bg_col, box_rect, border_radius=6)
                pygame.draw.rect(screen, border_col, box_rect, width=border_w, border_radius=6)
                
                ans_txt = self.font_ui.render(f"{chr(65+idx)}. {choice}", True, (241, 245, 249))
                screen.blit(ans_txt, ans_txt.get_rect(center=box_rect.center))

        # Client Racing Car
        pygame.draw.rect(screen, COLOR_DANGER, (SCREEN_WIDTH // 2 - self.car_width // 2, self.player_y, self.car_width, self.car_height), border_radius=8)
        # Tires and spoilers
        pygame.draw.rect(screen, (0, 0, 0), (SCREEN_WIDTH // 2 - self.car_width // 2 - 8, self.player_y + 10, 8, 20))
        pygame.draw.rect(screen, (0, 0, 0), (SCREEN_WIDTH // 2 + self.car_width // 2, self.player_y + 10, 8, 20))
        pygame.draw.rect(screen, (0, 0, 0), (SCREEN_WIDTH // 2 - self.car_width // 2 - 8, self.player_y + 70, 8, 20))
        pygame.draw.rect(screen, (0, 0, 0), (SCREEN_WIDTH // 2 + self.car_width // 2, self.player_y + 70, 8, 20))

        # Instructions Footer
        ins_text = self.font_ui.render("Dùng phím TRÁI / PHẢI chọn đáp án và phím [ENTER] để TĂNG TỐC!", True, (241, 245, 249))
        screen.blit(ins_text, (SCREEN_WIDTH // 2 - ins_text.get_width() // 2, SCREEN_HEIGHT - 50))

        if self.is_game_over:
            self.draw_game_over()
