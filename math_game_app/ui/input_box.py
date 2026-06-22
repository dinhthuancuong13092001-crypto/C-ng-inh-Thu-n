import pygame

class InputBox:
    def __init__(self, x: int, y: int, width: int, height: int, text: str = '', max_chars: int = 18):
        self.rect = pygame.Rect(x, y, width, height)
        self.color_inactive = pygame.Color('lightskyblue3')
        self.color_active = pygame.Color('dodgerblue2')
        self.color = self.color_inactive
        self.text = text
        self.font = pygame.font.SysFont("Arial", 22)
        self.txt_surface = self.font.render(text, True, self.color)
        self.active = False
        self.max_chars = max_chars

    def handle_event(self, event: pygame.event.Event) -> None:
        if event.type == pygame.MOUSEBUTTONDOWN:
            # Toggle active state on click
            if self.rect.collidepoint(event.pos):
                self.active = not self.active
            else:
                self.active = False
            self.color = self.color_active if self.active else self.color_inactive
            
        if event.type == pygame.KEYDOWN:
            if self.active:
                if event.key == pygame.K_RETURN:
                    # Clear active
                    self.active = False
                    self.color = self.color_inactive
                elif event.key == pygame.K_BACKSPACE:
                    self.text = self.text[:-1]
                else:
                    # Bound input length
                    if len(self.text) < self.max_chars:
                        self.text += event.unicode
                # Re-render
                self.txt_surface = self.font.render(self.text, True, (236, 239, 244))

    def update(self) -> None:
        # Resize width dynamically if needed
        width = max(self.rect.width, self.txt_surface.get_width() + 20)
        self.rect.width = width

    def draw(self, screen: pygame.Surface) -> None:
        # Fill base background
        pygame.draw.rect(screen, (36, 41, 51), self.rect, border_radius=4)
        
        # Render text string
        screen.blit(self.txt_surface, (self.rect.x + 8, self.rect.y + (self.rect.height - self.txt_surface.get_height()) // 2))
        
        # Draw bounding border
        pygame.draw.rect(screen, self.color, self.rect, 2, border_radius=4)
