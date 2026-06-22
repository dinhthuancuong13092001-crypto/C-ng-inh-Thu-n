import pygame
import random
import sys
import os
from typing import Dict, Any, List

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config.settings import SCREEN_WIDTH, SCREEN_HEIGHT, COLOR_ACCENT, COLOR_DANGER, COLOR_SUCCESS
from games.base_game import BaseGame

class Asteroid:
    def __init__(self, text: str, is_correct: bool, x: float, y: float, speed: float):
        self.text = text
        self.is_correct = is_correct
        self.rect = pygame.Rect(x, y, 90, 90)
        self.speed = speed
        self.has_been_shot = False

    def update(self) -> None:
        self.rect.y += self.speed

class SpaceMathDefender(BaseGame):
    def __init__(self, screen: pygame.Surface, score_manager: Any, question_manager: Any):
        super().__init__(screen, score_manager, question_manager)
        self.player_x = SCREEN_WIDTH // 2
        self.player_width = 80
        self.player_height = 50
        self.asteroids: List[Asteroid] = []
        self.projectiles: List[pygame.Rect] = []
        self.spawn_asteroids()

    def spawn_asteroids(self) -> None:
        """Spawns 4 falling asteroids representing choices."""
        self.asteroids.clear()
        self.projectiles.clear()
        if not self.active_question:
            return

        choices = self.active_question.get("choices", [])
        correct = self.active_question.get("correct_answer", "")
        
        # Space out asteroid tracks
        tracks = [100, 320, 540, 760]
        random.shuffle(tracks)
        
        for idx, choice in enumerate(choices):
            if idx >= len(tracks):
                break
            is_correct = (str(choice) == str(correct))
            speed = random.uniform(1.2, 2.0)
            ast = Asteroid(str(choice), is_correct, tracks[idx], 80, speed)
            self.asteroids.append(ast)

    def handle_event(self, event: pygame.event.Event) -> None:
        if self.is_game_over:
            if event.type == pygame.KEYDOWN and event.key == pygame.K_ESCAPE:
                self.is_running = False
            return
            
        if event.type == pygame.KEYDOWN:
            if event.key == pygame.K_SPACE:
                # Shoot laser
                barrel_x = self.player_x + self.player_width // 2
                laser = pygame.Rect(barrel_x - 4, SCREEN_HEIGHT - 110, 8, 20)
                self.projectiles.append(laser)
            elif event.key == pygame.K_ESCAPE:
                self.is_running = False

    def update(self) -> None:
        if self.is_game_over:
            return

        # Player keyboard controls
        keys = pygame.key.get_pressed()
        if keys[pygame.K_LEFT] or keys[pygame.K_a]:
            self.player_x = max(20, self.player_x - 8)
        if keys[pygame.K_RIGHT] or keys[pygame.K_d]:
            self.player_x = min(SCREEN_WIDTH - 20 - self.player_width, self.player_x + 8)

        # Update Projectiles
        for proj in self.projectiles[:]:
            proj.y -= 10
            if proj.y < 60:
                self.projectiles.remove(proj)

        # Update Asteroids
        any_reached_bottom = False
        for ast in self.asteroids:
            ast.update()
            if ast.rect.y > SCREEN_HEIGHT - 150:
                any_reached_bottom = True

            # Laser Collisions
            for proj in self.projectiles[:]:
                if ast.rect.colliderect(proj):
                    # Explosions
                    if proj in self.projectiles:
                        self.projectiles.remove(proj)
                        
                    if ast.is_correct:
                        # Blast Correct asteroid!
                        self.score_manager.add_correct_answer(self.active_question.get("reward_points", 10))
                        self.load_next_question()
                        self.spawn_asteroids()
                        return
                    else:
                        # hit wrong answer
                        self.score_manager.add_wrong_answer()
                        self.load_next_question()
                        self.spawn_asteroids()
                        return

        # End round if they missed the solution
        if any_reached_bottom:
            self.score_manager.add_wrong_answer()
            self.load_next_question()
            self.spawn_asteroids()

        # Simple game over constraint (e.g. 5 misses)
        if self.score_manager.wrong_count >= 5:
            self.is_game_over = True

    def draw(self, screen: pygame.Surface) -> None:
        # Space background color
        screen.fill((15, 23, 42))
        
        # Stars
        for i in range(15):
            random.seed(i)
            rx = random.randint(0, SCREEN_WIDTH)
            ry = random.randint(60, SCREEN_HEIGHT)
            pygame.draw.circle(screen, (255, 255, 255), (rx, ry), 2)

        # Draw HUD
        self.draw_hud("Không Gian Thách Thức - Space Math Defender")

        # Draw Active Question Panel
        if self.active_question:
            panel_rect = pygame.Rect(200, 80, SCREEN_WIDTH - 400, 60)
            pygame.draw.rect(screen, (30, 41, 59), panel_rect, border_radius=8)
            pygame.draw.rect(screen, (136, 192, 208), panel_rect, width=2, border_radius=8)
            
            q_text = self.font_math.render(self.active_question.get("question", ""), True, (236, 239, 244))
            q_rect = q_text.get_rect(center=panel_rect.center)
            screen.blit(q_text, q_rect)

        # Draw Asteroids
        for ast in self.asteroids:
            # Drawn as detailed circular rocks
            pygame.draw.circle(screen, (71, 85, 105), ast.rect.center, 40)
            pygame.draw.circle(screen, COLOR_ACCENT, ast.rect.center, 40, width=2)
            
            # Draw asteroid labels
            num_text = self.font_math.render(ast.text, True, (241, 245, 249))
            num_rect = num_text.get_rect(center=ast.rect.center)
            screen.blit(num_text, num_rect)

        # Draw Laser projectiles
        for proj in self.projectiles:
            pygame.draw.rect(screen, COLOR_DANGER, proj)

        # Draw Ship turret
        turret_base = pygame.Rect(self.player_x, SCREEN_HEIGHT - 100, self.player_width, 40)
        pygame.draw.rect(screen, (100, 116, 139), turret_base, border_radius=6)
        pygame.draw.rect(screen, (148, 163, 184), (self.player_x + self.player_width // 2 - 8, SCREEN_HEIGHT - 120, 16, 20))

        # Instructions
        ins_text = self.font_ui.render("Dùng phím TRÁI / PHẢI di chuyển, phím [SPACE] để BẮN đáp số đúng!", True, (148, 163, 184))
        screen.blit(ins_text, (20, SCREEN_HEIGHT - 40))

        if self.is_game_over:
            self.draw_game_over()
