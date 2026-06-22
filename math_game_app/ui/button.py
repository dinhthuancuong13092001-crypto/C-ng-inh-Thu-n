import pygame
from typing import Tuple, Callable, Optional

class Button:
    def __init__(self, x: int, y: int, width: int, height: int, text: str, 
                 bg_color: Tuple[int, int, int] = (59, 66, 82),
                 hover_color: Tuple[int, int, int] = (76, 86, 106),
                 text_color: Tuple[int, int, int] = (236, 239, 244),
                 font_size: int = 20,
                 action: Optional[Callable[[], None]] = None):
        self.rect = pygame.Rect(x, y, width, height)
        self.text = text
        self.bg_color = bg_color
        self.hover_color = hover_color
        self.text_color = text_color
        self.font = pygame.font.SysFont("Arial", font_size, bold=True)
        self.action = action
        self.is_hovered = False

    def draw(self, screen: pygame.Surface) -> None:
        """Render the button cleanly with smooth corner scaling."""
        color = self.hover_color if self.is_hovered else self.bg_color
        
        # Rounded box
        pygame.draw.rect(screen, color, self.rect, border_radius=6)
        
        # Border
        pygame.draw.rect(screen, (136, 192, 208) if self.is_hovered else (76, 86, 106), self.rect, width=2, border_radius=6)
        
        # Text label centering
        txt_surf = self.font.render(self.text, True, self.text_color)
        txt_rect = txt_surf.get_rect(center=self.rect.center)
        screen.blit(txt_surf, txt_rect)

    def handle_event(self, event: pygame.event.Event) -> None:
        """Determines if the button was clicked."""
        if event.type == pygame.MOUSEMOTION:
            self.is_hovered = self.rect.collidepoint(event.pos)
        elif event.type == pygame.MOUSEBUTTONDOWN and event.button == 1: # Left click
            if self.rect.collidepoint(event.pos) and self.action:
                self.action()
                # Simple retro beep
                pygame.display.flip()
