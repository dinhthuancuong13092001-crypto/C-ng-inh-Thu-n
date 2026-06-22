import sqlite3
import os
import sys
from typing import List, Dict, Any

# Adjust path context
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config.settings import DB_PATH

class DatabaseManager:
    def __init__(self):
        # Create directory if missing
        os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
        self.conn = sqlite3.connect(DB_PATH, check_same_thread=False)
        self.cursor = self.conn.cursor()
        self.create_tables()

    def create_tables(self) -> None:
        """Create high score and game play logs tables."""
        # Scoreboard tracking
        self.cursor.execute('''
            CREATE TABLE IF NOT EXISTS score_board (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                player_name TEXT NOT NULL,
                game_name TEXT NOT NULL,
                grade INTEGER NOT NULL,
                score INTEGER NOT NULL,
                correct_answers INTEGER NOT NULL,
                wrong_answers INTEGER NOT NULL,
                date_played TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        self.conn.commit()

    def insert_score(self, player_name: str, game_name: str, grade: int, score: int, correct: int, wrong: int) -> None:
        """Saves a play record into SQLite."""
        self.cursor.execute('''
            INSERT INTO score_board (player_name, game_name, grade, score, correct_answers, wrong_answers)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (player_name, game_name, grade, score, correct, wrong))
        self.conn.commit()

    def get_rankings(self, limit: int = 10) -> List[Dict[str, Any]]:
        """Queries highest scoring players on the database."""
        self.cursor.execute('''
            SELECT player_name, game_name, grade, score, correct_answers, wrong_answers, date_played
            FROM score_board
            ORDER BY score DESC
            LIMIT ?
        ''', (limit,))
        rows = self.cursor.fetchall()
        
        results = []
        for row in rows:
            results.append({
                "player_name": row[0],
                "game_name": row[1],
                "grade": row[2],
                "score": row[3],
                "correct_answers": row[4],
                "wrong_answers": row[5],
                "date_played": row[6]
            })
        return results

    def clear_scores(self) -> None:
        """Resets the history records."""
        self.cursor.execute('DELETE FROM score_board')
        self.conn.commit()

    def close(self) -> None:
        """Close connection."""
        self.conn.close()
