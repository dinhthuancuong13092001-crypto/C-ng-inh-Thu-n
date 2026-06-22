class ScreenManager:
    """Orchestrates screen rendering, double buffers, and display layouts."""
    def __init__(self, surface):
        self.surface = surface
        self.current_screen = "MAIN_MENU"

    def change_screen(self, screen_name: str) -> None:
        self.current_screen = screen_name
