import pygame
from typing import List
from ui.button import Button

class MenuPanel:
    """Renders modular sets of interactive layouts on a Pygame layout."""
    def __init__(self, title: str, buttons: List[Button]):
        self.title = title
        self.buttons = buttons

    def draw(self, screen: pygame.Surface) -> None:
        for btn in self.buttons:
            btn.draw(screen)
