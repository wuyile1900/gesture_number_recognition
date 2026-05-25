from dataclasses import dataclass
from typing import Optional


@dataclass
class RecognitionRecord:
    id: Optional[int] = None
    number: int = 0
    confidence: float = 0.0
    created_at: Optional[str] = None
