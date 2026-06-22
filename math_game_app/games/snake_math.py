import pygame
import random
import sys
import os
from typing import Dict, Any, List, Tuple

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config.settings import SCREEN_WIDTH, SCREEN_HEIGHT, COLOR_ACCENT, COLOR_DANGER, COLOR_SUCCESS
from games.base_game import BaseGame

class Food:
    def __init__(self, text: str, is_correct: bool, grid_pos: Tuple[int, int]):
        self.text = text
        self.is_correct = is_correct
        self.grid_pos = grid_pos

class SnakeMath(BaseGame):
    def __init__(self, screen: pygame.Surface, score_manager: Any, question_manager: Any):
        super().__init__(screen, score_manager, question_manager)
        
        # Grid parameters
        self.grid_size = 20
        self.cols = SCREEN_WIDTH // self.grid_size
        self.rows = (SCREEN_HEIGHT - 120) // self.grid_size
        self.start_y = 120
        
        # Snake representation (nested coordinates)
        self.snake: List[Tuple[int, int]] = [(20, 15), (19, 15), (18, 15)]
        self.direction = (1, 0) # moving right
        self.next_direction = (1, 0)
        
        self.foods: List[Food] = []
        self.spawn_candy_options()
        self.tick_timer = 0
        self.move_delay = 120 # Milliseconds

    def spawn_candy_options(self) -> None:
        self.foods.clear()
        if not self.active_question:
            return

        choices = self.active_question.get("choices", [])
        correct = self.active_question.get("correct_answer", "")

        assigned_pos = set()
        
        for idx, choice in enumerate(choices):
            is_correct = (str(choice) == str(correct))
            
            # Find unique grid spot
            while True:
                gx = random.randint(2, self.cols - 3)
                gy = random.randint(2, self.rows - 3)
                pos = (gx, gy)
                
                # Verify non-overlap
                if pos not in assigned_pos and pos not in self.snake:
                    assigned_pos.add(pos)
                    break
                    
            f = Food(str(choice), is_correct, pos)
            self.foods.append(f)

    def handle_event(self, event: pygame.event.Event) -> None:
        if self.is_game_over:
            if event.type == pygame.KEYDOWN and event.key == pygame.K_ESCAPE:
                self.is_running = False
            return

        if event.type == pygame.KEYDOWN:
            if event.key in [pygame.K_UP, pygame.K_w] and self.direction != (0, 1):
                self.next_direction = (0, -1)
            elif event.key in [pygame.K_DOWN, pygame.K_s] and self.direction != (0, -1):
                self.next_direction = (0, 1)
            elif event.key in [pygame.K_LEFT, pygame.K_a] and self.direction != (1, 0):
                self.next_direction = (-1, 0)
            elif event.key in [pygame.K_RIGHT, pygame.K_d] and self.direction != (-1, 0):
                self.next_direction = (1, 0)
            elif event.key == pygame.K_ESCAPE:
                self.is_running = False

    def update(self) -> None:
        if self.is_game_over:
            return

        # Game is paced with grid tick loops instead of running too fast
        current_time = pygame.time.get_ticks()
        if current_time - self.tick_timer < self.move_delay:
            return
        self.tick_timer = current_time

        # Update absolute velocity vectors
        self.direction = self.next_direction
        
        # Calculate next head position
        head_x, head_y = self.snake[0]
        dx, dy = self.direction
        new_head = (head_x + dx, head_y + dy)

        # Boundary rules (Wrap around or Die)
        if new_head[0] < 0 or new_head[0] >= self.cols or new_head[1] < 0 or new_head[1] >= self.rows:
            self.is_game_over = True
            return

        # Body clash self-destruction
        if new_head in self.snake:
            self.is_game_over = True
            return

        # Prepend new head coordinate
        self.snake.insert(0, new_head)

        # Food target collision logic
        collided_food_idx = -1
        for idx, food in enumerate(self.foods):
            if new_head == food.grid_pos:
                collided_food_idx = idx
                break

        if collided_food_idx != -1:
            collided_food = self.foods[collided_food_idx]
            if collided_food.is_correct:
                # Earn score and grow
                self.score_manager.add_correct_answer(self.active_question.get("reward_points", 10))
                self.load_next_question()
                self.spawn_candy_options()
            else:
                # Wrong point and reload next question
                self.score_manager.add_wrong_answer()
                self.snake.pop() # do not grow on failure
                self.load_next_question()
                self.spawn_candy_options()
        else:
            # Shift body tail
            self.snake.pop()

        if self.score_manager.wrong_count >= 5:
            self.is_game_over = True

    def draw(self, screen: pygame.Surface) -> None:
        # Retro Grid Background
        screen.fill((17, 24, 39))

        # HUD top border
        self.draw_hud("Rắn Săn Mồi Toán Học - Snake Math")

        # Question Panel banner
        if self.active_question:
            q_panel = pygame.Rect(40, 70, SCREEN_WIDTH - 80, 44)
            pygame.draw.rect(screen, (31, 41, 55), q_panel, border_radius=4)
            q_text = self.font_ui.render(f"HÃY ĂN KẸO CHỨA ĐÁP ÁN:  {self.active_question.get('question', '')}", True, (251, 191, 36))
            screen.blit(q_text, (60, 80))

        # Grid sandbox frame border
        board_rect = pygame.Rect(0, self.start_y, SCREEN_WIDTH, SCREEN_HEIGHT - self.start_y)
        pygame.draw.rect(screen, (75, 85, 99), board_rect, width=2)

        # Render Food blocks
        for food in self.foods:
            # Translate local coordinates
            px = food.grid_pos[0] * self.grid_size
            py = self.start_y + (food.grid_pos[1] * self.grid_size)
            
            # Soft apple circles
            pygame.draw.circle(screen, (239, 68, 68) if food.is_correct else (107, 114, 128), (px + 10, py + 10), 10)
            
            # Floating answers
            lbl = self.font_ui.render(food.text, True, (255, 255, 255))
            screen.blit(lbl, (px - 5, py - 20))

        # Render Snake
        for idx, (bx, by) in enumerate(self.snake):
            px = bx * self.grid_size
            py = self.start_y + (by * self.grid_size)
            
            is_head = (idx == 0)
            color = (52, 211, 153) if is_head else (16, 185, 129)
            
            pygame.draw.rect(screen, color, (px + 1, py + 1, self.grid_size - 2, self.grid_size - 2), border_radius=4)
            if is_head:
                # Python cute eyes
                pygame.draw.circle(screen, (0, 0, 0), (px + 6, py + 6), 2)
                pygame.draw.circle(screen, (0, 0, 0), (px + 14, py + 6), 2)

        if self.is_game_over:
            self.draw_game_over()
