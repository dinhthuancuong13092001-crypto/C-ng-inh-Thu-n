import os
import json
from typing import Dict, Any, Optional

def load_json_file(file_path: str) -> Optional[Dict[str, Any]]:
    """Safely loads a JSON configurations file with exception blocks."""
    if not os.path.exists(file_path):
        return None
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception as e:
        print(f"Error reading JSON file {file_path}: {e}")
        return None

def save_json_file(file_path: str, data: Any) -> bool:
    """Saves serialized data securely."""
    try:
        os.makedirs(os.path.dirname(file_path), exist_ok=True)
        with open(file_path, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        return True
    except Exception as e:
        print(f"Error saving JSON file {file_path}: {e}")
        return False
