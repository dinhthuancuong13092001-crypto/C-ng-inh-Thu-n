import pygame
import sys
import os
from typing import Dict, Any, List, Optional

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config.settings import COLOR_BG, COLOR_TEXT_PRIMARY, SCREEN_WIDTH, SCREEN_HEIGHT
from core.score_manager import ScoreManager
from core.question_manager import QuestionManager

class BaseGame:
    def __init__(self, screen: pygame.Surface, score_manager: ScoreManager, question_manager: QuestionManager):
        self.screen = screen
        self.score_manager = score_manager
        self.question_manager = question_manager
        
        self.is_running = True
        self.is_paused = False
        self.is_game_over = False
        
        # Performance/Clock tracking
        self.clock = pygame.time.Clock()
        
        # Audio / Graphics placeholders (since local resources are optional, we build fallback rect painters)
        self.font_title = pygame.font.SysFont("Arial", 40, bold=True)
        self.font_ui = pygame.font.SysFont("Arial", 22)
        self.font_math = pygame.font.SysFont("Arial", 28, bold=True)

        # Tracking active loaded questions
        self.active_question: Optional[Dict[str, Any]] = None
        self.answered_ids: List[int] = []
        self.load_next_question()

    def load_next_question(self) -> None:
        """Loads a fresh active question from current selection."""
        self.active_question = self.question_manager.get_random_question(self.answered_ids)
        if self.active_question:
            self.answered_ids.append(self.active_question.get("id", 0))

    def handle_event(self, event: pygame.event.Event) -> None:
        """User interaction processor to override."""
        pass

    def update(self) -> None:
        """Tick state modifications to override."""
        pass

    def draw(self, screen: pygame.Surface) -> None:
        """Canvas rendering routines to override."""
        pass

    def draw_hud(self, title: str) -> None:
        """Renders standard UI status bar (Level, Score, Streak, Accuracy)."""
        # Outer hud band
        hud_bar = pygame.Rect(0, 0, SCREEN_WIDTH, 60)
        pygame.draw.rect(self.screen, (36, 41, 51), hud_bar)
        
        # Score Label
        score_text = self.font_ui.render(f"Điểm: {self.score_manager.current_score}", True, (136, 192, 208))
        self.screen.blit(score_text, (20, 18))
        
        # Streak Banner
        streak_text = self.font_ui.render(f"Chuỗi: x{self.score_manager.streak}", True, (235, 203, 139) if self.score_manager.streak > 0 else (216, 222, 233))
        self.screen.blit(streak_text, (180, 18))
        
        # Game Mode Title
        title_text = self.font_ui.render(title, True, (236, 239, 244))
        title_rect = title_text.get_rect(center=(SCREEN_WIDTH // 2, 30))
        self.screen.blit(title_text, title_rect)
        
        # Accuracy Indicator
        acc_text = self.font_ui.render(f"Tỷ lệ: {self.score_manager.get_accuracy():.1f}%", True, (163, 190, 140))
        self.screen.blit(acc_text, (SCREEN_WIDTH - 200, 18))

    def draw_game_over(self) -> None:
        """Overlays unified ending reports."""
        overlay = pygame.Surface((SCREEN_WIDTH, SCREEN_HEIGHT), pygame.SRCALPHA)
        overlay.fill((46, 52, 64, 230))
        self.screen.blit(overlay, (0, 0))
        
        # Ending Card
        card_rect = pygame.Rect(SCREEN_WIDTH // 2 - 250, SCREEN_HEIGHT // 2 - 200, 500, 400)
        pygame.draw.rect(self.screen, (59, 66, 82), card_rect, border_radius=12)
        pygame.draw.rect(self.screen, (136, 192, 208), card_rect, width=3, border_radius=12)
        
        # Game Over Text
        go_text = self.font_title.render("KẾT THÚC!", True, (191, 97, 106))
        go_rect = go_text.get_rect(center=(SCREEN_WIDTH // 2, SCREEN_HEIGHT // 2 - 140))
        self.screen.blit(go_text, go_rect)
        
        # Final scores
        details = [
            f"Tổng số điểm: {self.score_manager.current_score}",
            f"Số câu đúng: {self.score_manager.correct_count}",
            f"Số câu sai: {self.score_manager.wrong_count}",
            f"Tỷ lệ chính xác: {self.score_manager.get_accuracy():.1f}%"
        ]
        
        y_offset = -60
        for info in details:
            info_text = self.font_ui.render(info, True, (236, 239, 244))
            info_rect = info_text.get_rect(center=(SCREEN_WIDTH // 2, SCREEN_HEIGHT // 2 + y_offset))
            self.screen.blit(info_text, info_rect)
            y_offset += 40
            
        # Restart keys instructions
        res_text = self.font_ui.render("Nhấn [ESC] để quay lại Menu", True, (235, 203, 139))
        res_rect = res_text.get_rect(center=(SCREEN_WIDTH // 2, SCREEN_HEIGHT // 2 + 130))
        self.screen.blit(res_text, res_rect)
