from typing import Dict, Any, List

def validate_question_format(q: Dict[str, Any]) -> bool:
    """Validates if a structured question meets standard specification."""
    required_keys = ["id", "question", "choices", "correct_answer"]
    for key in required_keys:
        if key not in q:
            return False
            
    # Check choices format
    if not isinstance(q["choices"], list) or len(q["choices"]) != 4:
        return False
        
    # Check answer is within choice matrix
    if str(q["correct_answer"]) not in [str(c) for c in q["choices"]]:
        return False
        
    return True

def validate_question_set(dataset: Dict[str, Any]) -> bool:
    """Checks completeness of metadata and questions lists."""
    if "questions" not in dataset or not isinstance(dataset["questions"], list):
        return False
        
    # All containing calculations must be valid
    for q in dataset["questions"]:
         if not validate_question_format(q):
              return False
              
    return True
