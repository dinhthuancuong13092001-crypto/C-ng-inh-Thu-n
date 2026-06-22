class GameManager:
    """Manages high-level game states, global audio triggers, and exit routes."""
    def __init__(self, app_context):
        self.app = app_context
        self.active_mode = "MENU"
        
    def switch_game_mode(self, new_mode: str) -> None:
        self.active_mode = new_mode
