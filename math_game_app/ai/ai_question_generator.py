import os
import json
import sys
from typing import Optional, Dict, Any

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config.settings import QUESTIONS_DIR
from ai.gemini_client import GeminiClient
from ai.prompt_builder import PromptBuilder

class AIQuestionGenerator:
    def __init__(self):
        self.client = GeminiClient()

    def generate_and_save(self, grade: str, topic: str, difficulty: str, question_count: int, game_mode: str) -> Optional[str]:
        """Queries Gemini with Vietnamese structure prompt and saves to local json."""
        if not self.client.is_configured:
            print("Cannot generate questions since GeminiClient is offline.")
            return None

        system_instruction = PromptBuilder.build_system_instruction()
        prompt = PromptBuilder.build_prompt(grade, topic, difficulty, question_count, game_mode)

        # Query the client model
        raw_output = self.client.generate_content(system_instruction, prompt)
        if not raw_output:
            return None

        try:
            # Clean possible JSON code blocks wrapping output
            clean_text = raw_output.strip()
            if clean_text.startswith("```json"):
                clean_text = clean_text[7:]
            if clean_text.endswith("```"):
                clean_text = clean_text[:-3]
            clean_text = clean_text.strip()

            # Parse and validate structure
            data = json.loads(clean_text)
            if "questions" not in data or "metadata" not in data:
                print("Missing vital fields 'metadata' or 'questions' in AI response.")
                return None

            # Generate target filename
            safe_topic = "".join([c if c.isalnum() else "_" for c in topic.lower()]).strip("_")
            filename = f"grade_{grade}_{safe_topic}_ai.json"
            
            os.makedirs(QUESTIONS_DIR, exist_ok=True)
            filePath = os.path.join(QUESTIONS_DIR, filename)

            # Write formatted data
            with open(filePath, 'w', encoding='utf-8') as f:
                json.dump(data, f, ensure_ascii=False, indent=2)

            return filename

        except Exception as e:
            print(f"Failed to process and save generated questions: {e}")
            print(f"Raw output was:\n{raw_output}")
            
        return None
