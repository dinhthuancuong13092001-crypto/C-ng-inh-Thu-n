import os
import json
import random
from typing import List, Dict, Any, Optional
import sys

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config.settings import QUESTIONS_DIR

class QuestionManager:
    def __init__(self):
        # Create directory if missing
        os.makedirs(QUESTIONS_DIR, exist_ok=True)
        self.active_questions: List[Dict[str, Any]] = []
        self.meta: Dict[str, Any] = {}

    def load_questions_from_file(self, filename: str) -> bool:
        """Loads and parses a specific JSON file."""
        filePath = os.path.join(QUESTIONS_DIR, filename)
        if not os.path.exists(filePath):
            return False
        
        try:
            with open(filePath, 'r', encoding='utf-8') as f:
                data = json.load(f)
                
            # Perform quick validations
            if "questions" in data and isinstance(data["questions"], list):
                self.active_questions = data["questions"]
                self.meta = data.get("metadata", {})
                return True
        except Exception as e:
            print(f"Error loading questions file {filename}: {e}")
        return False

    def load_matching_questions(self, grade: str, topic: str) -> bool:
        """Finds any JSON file matching selected Grade and Topic."""
        if not os.path.exists(QUESTIONS_DIR):
            return False

        files = [f for f in os.listdir(QUESTIONS_DIR) if f.endsWith('.json')]
        # Try to locate by prefix/slug
        for filename in files:
            filePath = os.path.join(QUESTIONS_DIR, filename)
            try:
                with open(filePath, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                meta = data.get("metadata", {})
                if str(meta.get("grade")) == str(grade) and (topic.lower() in meta.get("topic", "").lower() or meta.get("topic", "").lower() in topic.lower()):
                    self.active_questions = data["questions"]
                    self.meta = meta
                    return True
            except:
                continue

        # Fallback to the first available file
        if files:
            return self.load_questions_from_file(files[0])
            
        return False

    def get_questions_pool(self) -> List[Dict[str, Any]]:
        """Returns loaded active equations."""
        if not self.active_questions:
            # Generate static fallback pool so the game doesn't crash
            return [
                {
                    "id": 99,
                    "grade": 3,
                    "topic": "Fallback",
                    "difficulty": "easy",
                    "question": "12 + 8 = ?",
                    "choices": ["18", "20", "22", "24"],
                    "correct_answer": "20",
                    "explanation": "12 cộng 8 bằng 20.",
                    "reward_points": 10,
                    "time_limit_seconds": 15
                }
            ]
        return self.active_questions

    def get_random_question(self, answered_ids: List[int]) -> Optional[Dict[str, Any]]:
        """Selects a random question that has not been answered yet."""
        pool = self.get_questions_pool()
        unanswered = [q for q in pool if q.get("id") not in answered_ids]
        if not unanswered:
            # Reset pool if all are answered
            unanswered = pool
            answered_ids.clear()
        
        return random.choice(unanswered) if unanswered else None
