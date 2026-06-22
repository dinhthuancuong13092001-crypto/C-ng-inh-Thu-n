import pygame
import random
import sys
import os
import math
from typing import Dict, Any, List, Optional

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config.settings import SCREEN_WIDTH, SCREEN_HEIGHT, COLOR_ACCENT, COLOR_DANGER, COLOR_SUCCESS, COLOR_WARNING
from games.base_game import BaseGame

class Particle:
    def __init__(self, x: float, y: float, color: tuple):
        self.x = x
        self.y = y
        self.vx = random.uniform(-4, 4)
        self.vy = random.uniform(-4, 4)
        self.radius = random.uniform(3, 7)
        self.color = color
        self.alpha = 255
        self.decay = random.uniform(5, 12)

    def update(self) -> bool:
        self.x += self.vx
        self.y += self.vy
        self.alpha = max(0, self.alpha - self.decay)
        self.radius = max(0.5, self.radius - 0.1)
        return self.alpha > 0

    def draw(self, screen: pygame.Surface) -> None:
        p_surf = pygame.Surface((int(self.radius * 2), int(self.radius * 2)), pygame.SRCALPHA)
        pygame.draw.circle(p_surf, (self.color[0], self.color[1], self.color[2], int(self.alpha)), (int(self.radius), int(self.radius)), int(self.radius))
        screen.blit(p_surf, (int(self.x - self.radius), int(self.y - self.radius)))

class LaserBeam:
    def __init__(self, y: int, is_correct: bool, target_x: float):
        self.y = y
        self.is_correct = is_correct
        self.target_x = target_x
        self.life = 15  # duration in frames
        self.max_life = 15

    def draw(self, screen: pygame.Surface, start_x: int) -> None:
        pct = self.life / self.max_life
        alpha = int(pct * 255)
        color = (34, 197, 94, alpha) if self.is_correct else (239, 68, 68, alpha)
        
        # Draw glowing path
        beam_surf = pygame.Surface((SCREEN_WIDTH, 14), pygame.SRCALPHA)
        # Gradient glowing laser line
        pygame.draw.line(beam_surf, color, (start_x, 7), (int(self.target_x), 7), 6)
        pygame.draw.line(beam_surf, (255, 255, 255, alpha), (start_x, 7), (int(self.target_x), 7), 2)
        screen.blit(beam_surf, (0, self.y - 7))

class Zombie:
    def __init__(self, text: str, is_correct: bool, x: float, y: float, speed: float, lane_idx: int):
        self.text = text
        self.is_correct = is_correct
        self.x = x
        self.y = y
        self.lane_idx = lane_idx
        self.rect = pygame.Rect(x, y - 35, 80, 70)
        self.speed = speed
        self.max_speed = speed
        self.wobble_offset = random.uniform(0, math.pi * 2)

    def update(self) -> None:
        self.x -= self.speed
        self.rect.x = int(self.x)

class ZombieMathSurvival(BaseGame):
    def __init__(self, screen: pygame.Surface, score_manager: Any, question_manager: Any):
        super().__init__(screen, score_manager, question_manager)
        self.defensive_wall_x = 210
        self.zombies: List[Zombie] = []
        self.particles: List[Particle] = []
        self.lasers: List[LaserBeam] = []
        self.wall_hp = 3
        self.max_wall_hp = 3
        self.shake_intensity = 0
        self.lanes = [170, 280, 390, 500]  # center Y for 4 lanes
        
        # Background mood parameters
        self.bg_stars = [(random.randint(0, SCREEN_WIDTH), random.randint(60, SCREEN_HEIGHT)) for _ in range(30)]
        self.spawn_zombies()

    def spawn_zombies(self) -> None:
        self.zombies.clear()
        if not self.active_question:
            return

        choices = self.active_question.get("choices", [])
        correct = self.active_question.get("correct_answer", "")

        # To avoid easy layout guessing, choices list itself is what maps to 1,2,3,4
        # We spawn a zombie for each of the choices sequentially in the lanes
        for idx, choice in enumerate(choices):
            if idx >= len(self.lanes):
                break
            is_correct = (str(choice) == str(correct))
            # Increase speed slightly with score
            base_speed = 0.6 + min(1.2, self.score_manager.current_score * 0.005)
            speed = random.uniform(base_speed, base_speed + 0.4)
            
            z = Zombie(
                str(choice), 
                is_correct, 
                SCREEN_WIDTH + 40, 
                self.lanes[idx], 
                speed,
                lane_idx=idx
            )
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
        is_right = (selected == str(correct))

        target_y = self.lanes[choice_idx]
        
        # Find the zombie currently crawling in this lane
        target_zombie = None
        for z in self.zombies:
            if z.lane_idx == choice_idx:
                target_zombie = z
                break

        target_x = target_zombie.x if target_zombie else SCREEN_WIDTH

        # Create Laser visual effect
        self.lasers.append(LaserBeam(target_y, is_right, target_x))

        if is_right:
            # Add particles at zombie location
            for _ in range(25):
                self.particles.append(Particle(target_x + 40, target_y, (34, 197, 94)))
                self.particles.append(Particle(target_x + 40, target_y, (253, 224, 71)))
            
            self.score_manager.add_correct_answer(self.active_question.get("reward_points", 15))
            self.load_next_question()
            self.spawn_zombies()
        else:
            # Trigger screen shake and red sparks
            self.shake_intensity = 15
            for _ in range(15):
                self.particles.append(Particle(target_x + 40, target_y, (239, 68, 68)))
                self.particles.append(Particle(self.defensive_wall_x, target_y, (239, 68, 68)))
            
            self.score_manager.add_wrong_answer()
            self.wall_hp -= 1
            if self.wall_hp <= 0:
                self.is_game_over = True
            else:
                self.load_next_question()
                self.spawn_zombies()

    def update(self) -> None:
        if self.is_game_over:
            return

        # Handle screen shake decay
        if self.shake_intensity > 0:
            self.shake_intensity -= 1

        # Move lasers
        for beam in self.lasers[:]:
            beam.life -= 1
            if beam.life <= 0:
                self.lasers.remove(beam)

        # Update particles
        self.particles = [p for p in self.particles if p.update()]

        # Move Zombies
        reached_wall = False
        offending_zombie_x = self.defensive_wall_x
        for z in self.zombies:
            z.update()
            if z.x < self.defensive_wall_x:
                reached_wall = True
                offending_zombie_x = z.x

        if reached_wall:
            # Damage calculation
            self.wall_hp -= 1
            self.shake_intensity = 20
            
            # Spawn red wall debris
            for _ in range(30):
                self.particles.append(Particle(self.defensive_wall_x, random.randint(100, SCREEN_HEIGHT), (239, 68, 68)))
                self.particles.append(Particle(self.defensive_wall_x, random.randint(100, SCREEN_HEIGHT), (148, 163, 184)))

            self.score_manager.add_wrong_answer()
            if self.wall_hp <= 0:
                self.is_game_over = True
            else:
                self.load_next_question()
                self.spawn_zombies()

    def draw(self, screen: pygame.Surface) -> None:
        # Incorporate screen shake
        dx = random.randint(-self.shake_intensity, self.shake_intensity) if self.shake_intensity > 0 else 0
        dy = random.randint(-self.shake_intensity, self.shake_intensity) if self.shake_intensity > 0 else 0

        # Base night background
        temp_surf = pygame.Surface((SCREEN_WIDTH, SCREEN_HEIGHT))
        temp_surf.fill((15, 23, 42)) # Deep Slate Blue Night
        
        # Stars
        for star in self.bg_stars:
            pygame.draw.circle(temp_surf, (148, 163, 184, 150), star, 1)

        # Draw nice lanes with textures
        for y_pos in self.lanes:
            pygame.draw.rect(temp_surf, (30, 41, 59), (self.defensive_wall_x, y_pos - 40, SCREEN_WIDTH - self.defensive_wall_x, 80))
            pygame.draw.line(temp_surf, (51, 65, 85), (self.defensive_wall_x, y_pos - 40), (SCREEN_WIDTH, y_pos - 40), width=1)
            pygame.draw.line(temp_surf, (51, 65, 85), (self.defensive_wall_x, y_pos + 40), (SCREEN_WIDTH, y_pos + 40), width=1)
            # Center dotted lane guidance
            for lx in range(self.defensive_wall_x, SCREEN_WIDTH, 40):
                pygame.draw.line(temp_surf, (71, 85, 105), (lx, y_pos), (lx + 20, y_pos), 2)

        # Draw Castle Watchtower wall on the left
        wall_color = (71, 85, 105) # Slate brick
        shadow_color = (51, 65, 85)
        accent_color = (56, 189, 248) # Sky blue core energy
        
        pygame.draw.rect(temp_surf, shadow_color, (0, 60, self.defensive_wall_x, SCREEN_HEIGHT - 60))
        pygame.draw.rect(temp_surf, wall_color, (0, 60, self.defensive_wall_x - 8, SCREEN_HEIGHT - 60))
        
        # Watchtower battlements & towers for each lane
        for idx, y_pos in enumerate(self.lanes):
            # Tower shooter pad
            pad_rect = pygame.Rect(self.defensive_wall_x - 30, y_pos - 30, 25, 60)
            pygame.draw.rect(temp_surf, (148, 163, 184), pad_rect, border_radius=4)
            pygame.draw.rect(temp_surf, (100, 116, 139), pad_rect, width=2, border_radius=4)
            # Core energy orb inside the shooter pad
            pygame.draw.circle(temp_surf, accent_color, (self.defensive_wall_x - 18, y_pos), 6)
            # Tower index label
            idx_surf = self.font_ui.render(f"Tháp {idx+1}", True, (255, 255, 255))
            temp_surf.blit(idx_surf, (30, y_pos - 10))
            # Shooter barrel
            pygame.draw.rect(temp_surf, (148, 163, 184), (self.defensive_wall_x - 10, y_pos - 4, 15, 8))

        # Brick lines on the main castle wall
        for cy in range(65, SCREEN_HEIGHT, 30):
            pygame.draw.line(temp_surf, shadow_color, (0, cy), (self.defensive_wall_x - 8, cy), 2)
            for cx in range(30, self.defensive_wall_x - 10, 50):
                pygame.draw.line(temp_surf, shadow_color, (cx + (cy % 20), cy), (cx + (cy % 20), cy + 30), 1)

        # Active Question Display Card
        if self.active_question:
            q_box = pygame.Rect(SCREEN_WIDTH // 2 - 250, 75, 500, 55)
            pygame.draw.rect(temp_surf, (15, 23, 42), q_box, border_radius=12)
            pygame.draw.rect(temp_surf, COLOR_ACCENT, q_box, width=3, border_radius=12)
            
            q_txt = self.font_math.render(self.active_question.get("question", ""), True, (253, 224, 71))
            temp_surf.blit(q_txt, q_txt.get_rect(center=q_box.center))

        # HUD rendering onto temp_surf
        # (We will draw hud directly inside base_game later so we can blit it)
        
        # Render Zombie visual components
        for i, z in enumerate(self.zombies):
            # Slow wobble float effect 
            wobble = math.sin(pygame.time.get_ticks() * 0.005 + z.wobble_offset) * 3
            z_rect = pygame.Rect(z.rect.x, z.rect.y + int(wobble), z.rect.width, z.rect.height)

            # Draw green zombie shield / skin
            pygame.draw.rect(temp_surf, (16, 185, 129), z_rect, border_radius=12)
            pygame.draw.rect(temp_surf, (52, 211, 153), z_rect, width=2, border_radius=12)
            
            # Draw glowing cyber eyes
            pygame.draw.circle(temp_surf, (239, 68, 68), (z_rect.x + 22, z_rect.y + 22), 5)
            pygame.draw.circle(temp_surf, (239, 68, 68), (z_rect.x + 58, z_rect.y + 22), 5)
            pygame.draw.circle(temp_surf, (255, 255, 255), (z_rect.x + 22, z_rect.y + 22), 2)
            pygame.draw.circle(temp_surf, (255, 255, 255), (z_rect.x + 58, z_rect.y + 22), 2)

            # Draw scary cybernetic details (metal jaw or hairline)
            pygame.draw.rect(temp_surf, (100, 116, 139), (z_rect.x + 15, z_rect.y + 45, 50, 12), border_radius=4)
            # scary teeth
            for tx in range(z_rect.x + 20, z_rect.x + 60, 8):
                pygame.draw.line(temp_surf, (255, 255, 255), (tx, z_rect.y + 45), (tx, z_rect.y + 57), 2)

            # Draw option label placard (Answers text)
            c_text = self.font_math.render(z.text, True, (255, 255, 255))
            text_rect = c_text.get_rect(center=z_rect.center)
            
            # Text backup shadow for high legibility
            shadow_text = self.font_math.render(z.text, True, (0, 0, 0))
            temp_surf.blit(shadow_text, (text_rect.x + 2, text_rect.y + 2))
            temp_surf.blit(c_text, text_rect)

            # Add key indicator bubble above zombie 
            key_label = self.font_ui.render(f"Phím [{z.lane_idx + 1}]", True, COLOR_WARNING)
            temp_surf.blit(key_label, (z_rect.x + 4, z_rect.y - 25))

        # Render Active lasers
        for beam in self.lasers:
            beam.draw(temp_surf, self.defensive_wall_x)

        # Render active particle items
        for p in self.particles:
            p.draw(temp_surf)

        # Render Wall HP Hearts and Shield Capacity
        hp_bar_width = 160
        hp_pct = max(0, self.wall_hp / self.max_wall_hp)
        pygame.draw.rect(temp_surf, (30, 41, 59), (20, 100, hp_bar_width, 14), border_radius=7)
        pygame.draw.rect(temp_surf, (239, 68, 68), (20, 100, int(hp_bar_width * hp_pct), 14), border_radius=7)
        # Hearts Label
        hp_text = self.font_ui.render(f"SỨC KHỎE THÀNH: {self.wall_hp} / {self.max_wall_hp} ❤️", True, (253, 224, 71))
        temp_surf.blit(hp_text, (20, 75))

        # Blit shaken scene onto display
        screen.blit(temp_surf, (dx, dy))

        # Draw HUD overlays at absolute (0,0) (No shake)
        self.draw_hud("Tháp Canh Thây Ma - Zombie Defense")

        # Instruction bar at details bottom
        ctrl_rect = pygame.Rect(self.defensive_wall_x + 20, SCREEN_HEIGHT - 48, SCREEN_WIDTH - self.defensive_wall_x - 40, 36)
        pygame.draw.rect(screen, (30, 41, 59, 180), ctrl_rect, border_radius=18)
        ins_txt = self.font_ui.render("Nhấn [1], [2], [3], [4] tương ứng để BẮN zombies đường 1, 2, 3, 4!", True, (148, 163, 184))
        screen.blit(ins_txt, ins_txt.get_rect(center=ctrl_rect.center))

        if self.is_game_over:
            self.draw_game_over()
