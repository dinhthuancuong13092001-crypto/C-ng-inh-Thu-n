import os
import json
import random
from typing import Optional, Any, Dict, List
from dotenv import load_dotenv

# Try importing the official SDK
try:
    import google.generativeai as genai
    SDK_AVAILABLE = True
except ImportError:
    SDK_AVAILABLE = False

load_dotenv()

class GeminiClient:
    def __init__(self):
        self.keys_file = "gemini_keys.txt"
        self.api_keys: List[str] = []
        self.is_configured = False
        self.load_keys()

    def load_keys(self) -> None:
        """Loads API keys from gemini_keys.txt first, falls back to env variable."""
        self.api_keys = []
        if os.path.exists(self.keys_file):
            try:
                with open(self.keys_file, "r", encoding="utf-8") as f:
                    for line in f:
                        key = line.strip()
                        if key and not key.startswith("#"):
                            self.api_keys.append(key)
            except Exception as e:
                print(f"Error reading {self.keys_file}: {e}")
        
        # Fallback to env key if file is empty or missing
        if not self.api_keys:
            env_key = os.getenv("GEMINI_API_KEY")
            if env_key:
                self.api_keys.append(env_key)

        self.is_configured = SDK_AVAILABLE and len(self.api_keys) > 0

    def save_key(self, new_key: str) -> bool:
        """Appends a new API key to gemini_keys.txt and reloads keys."""
        new_key = new_key.strip()
        if not new_key:
            return False
            
        # Avoid duplicate
        self.load_keys()
        if new_key in self.api_keys:
            return True
            
        try:
            with open(self.keys_file, "a", encoding="utf-8") as f:
                f.write(f"\n{new_key}")
            self.load_keys()
            return True
        except Exception as e:
            print(f"Failed to save API key to local file: {e}")
            return False

    def clear_all_keys(self) -> None:
        """Clears all custom saved keys."""
        try:
            if os.path.exists(self.keys_file):
                os.remove(self.keys_file)
            self.api_keys = []
            env_key = os.getenv("GEMINI_API_KEY")
            if env_key:
                self.api_keys.append(env_key)
            self.is_configured = SDK_AVAILABLE and len(self.api_keys) > 0
        except Exception as e:
            print(f"Failed to clear key file: {e}")

    def generate_content(self, system_instruction: str, prompt: str) -> Optional[str]:
        """Calls Gemini API with rotative keys."""
        if not SDK_AVAILABLE:
            print("Google Generative AI SDK is not installed.")
            return None
            
        self.load_keys()
        if not self.api_keys:
            print("No Gemini API Keys found. Please configure them.")
            return None
            
        # Rotate: pick one randomly
        chosen_key = random.choice(self.api_keys)
        try:
            genai.configure(api_key=chosen_key)
            
            # Use 'gemini-2.5-flash' for maximum reliability and speed
            model = genai.GenerativeModel(
                model_name="gemini-2.5-flash",
                generation_config={
                    "temperature": 0.8,
                    "top_p": 0.95,
                    "response_mime_type": "application/json"
                },
                system_instruction=system_instruction
            )
            
            response = model.generate_content(prompt)
            if response and response.text:
                return response.text
        except Exception as e:
            print(f"Error calling Gemini with key ({chosen_key[:6]}...): {e}")
            
        return None
