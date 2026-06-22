import pygame
from ui.button import Button

class DialogPanel:
    """An alert dialog popup to report score results or errors."""
    def __init__(self, x: int, y: int, width: int, height: int, message: str):
        self.rect = pygame.Rect(x, y, width, height)
        self.message = message
        self.font = pygame.font.SysFont("Arial", 20)
        self.close_btn = Button(x + width // 2 - 50, y + height - 60, 100, 36, "Đóng")

    def draw(self, screen: pygame.Surface) -> None:
        # Dark panel
        pygame.draw.rect(screen, (30, 41, 59), self.rect, border_radius=8)
        pygame.draw.rect(screen, (235, 203, 139), self.rect, width=2, border_radius=8)
        
        # Draw message text
        txt = self.font.render(self.message, True, (236, 239, 244))
        screen.blit(txt, txt.get_rect(center=(self.rect.centerx, self.rect.centery - 20)))
        
        # Close button
        self.close_btn.draw(screen)

    def handle_event(self, event: pygame.event.Event) -> bool:
        """Returns True if user closed the dialog."""
        clicked = False
        def close_action():
             nonlocal clicked
             clicked = True
        self.close_btn.action = close_action
        self.close_btn.handle_event(event)
        return clicked
