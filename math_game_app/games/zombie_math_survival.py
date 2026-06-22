import pygame
import random
import sys
import os
from typing import Dict, Any, List

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config.settings import SCREEN_WIDTH, SCREEN_HEIGHT, COLOR_ACCENT, COLOR_DANGER, COLOR_SUCCESS, COLOR_WARNING
from games.base_game import BaseGame

class Zombie:
    def __init__(self, text: str, is_correct: bool, x: float, y: float, speed: float):
        self.text = text
        self.is_correct = is_correct
        self.rect = pygame.Rect(x, y, 70, 70)
        self.speed = speed

    def update(self) -> None:
        self.rect.x -= self.speed

class ZombieMathSurvival(BaseGame):
    def __init__(self, screen: pygame.Surface, score_manager: Any, question_manager: Any):
        super().__init__(screen, score_manager, question_manager)
        self.defensive_wall_x = 200
        self.zombies: List[Zombie] = []
        self.projectiles: List[pygame.Rect] = []
        self.wall_hp = 3
        self.spawn_zombies()

    def spawn_zombies(self) -> None:
        self.zombies.clear()
        self.projectiles.clear()
        if not self.active_question:
            return

        choices = self.active_question.get("choices", [])
        correct = self.active_question.get("correct_answer", "")
        
        lanes = [150, 260, 370, 480]
        random.shuffle(lanes)

        for idx, choice in enumerate(choices):
            if idx >= len(lanes):
                break
            is_correct = (str(choice) == str(correct))
            speed = random.uniform(0.8, 1.5)
            z = Zombie(str(choice), is_correct, SCREEN_WIDTH + 50, lanes[idx], speed)
            self.zombies.append(z)

    def handle_event(self, event: pygame.event.Event) -> None:
        if self.is_game_over:
            if event.type == pygame.KEYDOWN and event.key == pygame.K_ESCAPE:
                self.is_running = False
            return

        if event.type == pygame.KEYDOWN:
            if event.key == pygame.K_1:
                self.shoot_lane(0)
            elif event.key == pygame.K_2:
                self.shoot_lane(1)
            elif event.key == pygame.K_3:
                self.shoot_lane(2)
            elif event.key == pygame.K_4:
                self.shoot_lane(3)
            elif event.key == pygame.K_ESCAPE:
                self.is_running = False

    def shoot_lane(self, choice_idx: int) -> None:
        if not self.active_question:
            return

        choices = self.active_question.get("choices", [])
        if choice_idx >= len(choices):
            return

        correct = self.active_question.get("correct_answer", "")
        selected = str(choices[choice_idx])

        # Spawn magical beam
        beam = pygame.Rect(self.defensive_wall_x, 150 + (choice_idx * 110) + 25, SCREEN_WIDTH - self.defensive_wall_x, 10)
        self.projectiles.append(beam)

        if selected == str(correct):
            self.score_manager.add_correct_answer(self.active_question.get("reward_points", 10))
            self.load_next_question()
            self.spawn_zombies()
        else:
            self.score_manager.add_wrong_answer()
            # Wrong shot stuns temporarily or loads another question
            self.load_next_question()
            self.spawn_zombies()

    def update(self) -> None:
        if self.is_game_over:
            return

        # Decay spell effects
        if self.projectiles:
            self.projectiles.clear() # lasers show for a brief single frame

        # Move Zombies
        reached_wall = False
        for z in self.zombies:
            z.update()
            if z.rect.x < self.defensive_wall_x:
                reached_wall = True

        if reached_wall:
            self.wall_hp -= 1
            self.score_manager.add_wrong_answer()
            if self.wall_hp <= 0:
                self.is_game_over = True
            else:
                self.load_next_question()
                self.spawn_zombies()

    def draw(self, screen: pygame.Surface) -> None:
        # Dim cemetery-like darkness
        screen.fill((16, 185, 129)) # green fields
        screen.fill((24, 24, 37))   # night shadow

        # Draw HUD
        self.draw_hud("Đấu Trường Sinh Tồn Zombie - Zombie Math")

        # Defensive brick wall
        pygame.draw.rect(screen, (100, 116, 139), (self.defensive_wall_x - 15, 100, 15, SCREEN_HEIGHT - 100))
        for line_y in range(100, SCREEN_HEIGHT, 15):
            pygame.draw.line(screen, (71, 85, 105), (self.defensive_wall_x - 15, line_y), (self.defensive_wall_x, line_y), width=2)

        # Draw Base HP Heart slots
        hp_text = self.font_ui.render(f"MÁU THÀNH: {'❤️' * self.wall_hp}", True, COLOR_DANGER)
        screen.blit(hp_text, (20, 80))

        # Lane separators
        for y_pos in [240, 350, 460]:
            pygame.draw.line(screen, (51, 65, 85), (self.defensive_wall_x, y_pos), (SCREEN_WIDTH, y_pos), width=2)

        # Question header
        if self.active_question:
            q_box = pygame.Rect(250, 80, 500, 50)
            pygame.draw.rect(screen, (30, 41, 59), q_box, border_radius=6)
            q_txt = self.font_math.render(self.active_question.get("question", ""), True, (253, 224, 71))
            screen.blit(q_txt, q_txt.get_rect(center=q_box.center))

        # Laser beam flashes
        for proj in self.projectiles:
            pygame.draw.rect(screen, (136, 192, 208), proj)

        # Zombie elements
        for i, z in enumerate(self.zombies):
            # Zombie green body
            pygame.draw.rect(screen, (5, 150, 105), z.rect, border_radius=8)
            pygame.draw.rect(screen, (52, 211, 153), z.rect, width=2, border_radius=8)
            
            # Draw eyes
            pygame.draw.circle(screen, (220, 38, 38), (z.rect.x + 20, z.rect.y + 20), 4)
            pygame.draw.circle(screen, (220, 38, 38), (z.rect.x + 50, z.rect.y + 20), 4)
            
            # Option numbers tag
            c_text = self.font_math.render(z.text, True, (255, 255, 255))
            screen.blit(c_text, c_text.get_rect(center=z.rect.center))

        # Control Instructions
        ins_txt = self.font_ui.render("Nhấn [1], [2], [3], [4] tương ứng để BẮN zombies đường 1, 2, 3, 4!", True, COLOR_WARNING)
        screen.blit(ins_txt, (self.defensive_wall_x + 50, SCREEN_HEIGHT - 40))

        if self.is_game_over:
            self.draw_game_over()
