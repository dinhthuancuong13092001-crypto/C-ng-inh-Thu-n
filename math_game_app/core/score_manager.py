class ScoreManager:
    def __init__(self):
        self.player_name: str = "Người chơi"
        self.current_score: int = 0
        self.streak: int = 0
        self.correct_count: int = 0
        self.wrong_count: int = 0
        self.multiplier: float = 1.0

    def reset(self) -> None:
        """Resets active scorecard."""
        self.current_score = 0
        self.streak = 0
        self.correct_count = 0
        self.wrong_count = 0
        self.multiplier = 1.0

    def add_correct_answer(self, base_points: int) -> int:
        """Calculates rewards including streak multipliers."""
        self.streak += 1
        self.correct_count += 1
        
        # Streak rewards
        if self.streak >= 5:
            self.multiplier = 2.0
        elif self.streak >= 3:
            self.multiplier = 1.5
        else:
            self.multiplier = 1.0
            
        reward = int(base_points * self.multiplier)
        self.current_score += reward
        return reward

    def add_wrong_answer(self) -> None:
        """Breaks the current streak and increases incorrect flags."""
        self.streak = 0
        self.multiplier = 1.0
        self.wrong_count += 1

    def get_accuracy(self) -> float:
        """Calculates correctness ratio."""
        total = self.correct_count + self.wrong_count
        if total == 0:
            return 0.0
        return (self.correct_count / total) * 100.0
