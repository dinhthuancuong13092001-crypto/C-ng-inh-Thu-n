import os
import json
from typing import Optional, Any, Dict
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
        self.api_key = os.getenv("GEMINI_API_KEY")
        self.is_configured = False
        
        if SDK_AVAILABLE and self.api_key:
            try:
                genai.configure(api_key=self.api_key)
                self.is_configured = True
            except Exception as e:
                print(f"Failed to configure Google GenAI client: {e}")

    def generate_content(self, system_instruction: str, prompt: str) -> Optional[str]:
        """Calls Gemini API with strict structured formats."""
        if not self.is_configured:
            print("Gemini client is not configured. SDK missing or API key absent.")
            return None
            
        try:
            # We target the recommended general reasoning model 'gemini-3.5-flash'
            model = genai.GenerativeModel(
                model_name="gemini-3.5-flash",
                generation_config={
                    "temperature": 0.7,
                    "top_p": 0.95,
                    "response_mime_type": "application/json"
                },
                system_instruction=system_instruction
            )
            
            response = model.generate_content(prompt)
            if response and response.text:
                return response.text
        except Exception as e:
            print(f"Error calling Gemini Generative API: {e}")
            
        return None
